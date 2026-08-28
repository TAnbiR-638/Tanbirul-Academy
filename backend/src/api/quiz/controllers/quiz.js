'use strict';

const { factories } = require('@strapi/strapi');

const { canManageCourse, isStudent } = require('../../../utils/authz');
const { quizForStaff, quizForStudent } = require('../../../utils/dto');
const POPULATE = require('../../../utils/populate');

const UID = 'api::quiz.quiz';
const COURSE_UID = 'api::course.course';
const ATTEMPT_UID = 'api::quiz-attempt.quiz-attempt';

const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Validates and normalises the quiz payload coming from the editor.
 * Returns { questions } on success or { error } with a human readable reason.
 */
const parseQuestions = (raw) => {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: 'A quiz needs at least one question' };
  }

  const questions = [];

  for (let i = 0; i < raw.length; i += 1) {
    const question = raw[i] ?? {};
    const label = `Question ${i + 1}`;

    const prompt = trimmed(question.prompt);
    if (!prompt) return { error: `${label}: the question text is required` };

    const options = (Array.isArray(question.options) ? question.options : [])
      .map(trimmed)
      .filter(Boolean);

    if (options.length < 2) return { error: `${label}: give at least two options` };

    const correctIndex = Number(question.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      return { error: `${label}: mark which option is the correct answer` };
    }

    questions.push({ prompt, options, correctIndex });
  }

  return { questions };
};

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * GET /courses/:courseId/quiz
   * Staff who own the course get the answer key; a student gets the same quiz
   * with `correctIndex` stripped out, so the answers never reach the browser.
   */
  async findByCourse(ctx) {
    const user = ctx.state.user;
    const course = await strapi.service(COURSE_UID).findByIdOrSlug(ctx.params.courseId, {
      ...POPULATE.OWNER,
      quiz: { populate: { questions: true } },
    });

    if (!course) return ctx.notFound('Course not found');

    const canManage = canManageCourse(user, course);

    if (isStudent(user)) {
      const enrolled = await strapi
        .service('api::enrollment.enrollment')
        .isEnrolled(user.id, course.documentId);

      if (!enrolled) return ctx.forbidden('Enroll in this course to take its quiz');
    } else if (!canManage) {
      return ctx.forbidden('You do not have access to this quiz');
    }

    if (!course.quiz) return { data: null };

    return {
      data: canManage ? quizForStaff(course.quiz) : quizForStudent(course.quiz),
    };
  },

  /**
   * PUT /courses/:courseId/quiz
   * One quiz per course, so this is a single upsert instead of create+update.
   */
  async upsert(ctx) {
    const user = ctx.state.user;
    const course = await strapi.service(COURSE_UID).findByIdOrSlug(ctx.params.courseId, {
      ...POPULATE.OWNER,
      quiz: true,
    });

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only manage quizzes of your own courses');
    }

    const body = ctx.request.body ?? {};
    const { questions, error } = parseQuestions(body.questions);
    if (error) return ctx.badRequest(error);

    const passingScore = Number.isInteger(Number(body.passingScore))
      ? Math.min(100, Math.max(0, Number(body.passingScore)))
      : 60;

    const data = {
      title: trimmed(body.title) || `${course.title} quiz`,
      passingScore,
      questions,
      course: course.id,
    };

    const quiz = course.quiz
      ? await strapi.documents(UID).update({
          documentId: course.quiz.documentId,
          data,
          populate: { questions: true },
        })
      : await strapi.documents(UID).create({ data, populate: { questions: true } });

    return { data: quizForStaff(quiz) };
  },

  async delete(ctx) {
    const user = ctx.state.user;
    const course = await strapi.service(COURSE_UID).findByIdOrSlug(ctx.params.courseId, {
      ...POPULATE.OWNER,
      quiz: true,
    });

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only manage quizzes of your own courses');
    }
    if (!course.quiz) return ctx.notFound('This course has no quiz');

    const attempts = await strapi.documents(ATTEMPT_UID).findMany({
      filters: { quiz: { documentId: course.quiz.documentId } },
      limit: 5000,
    });

    for (const attempt of attempts) {
      await strapi.documents(ATTEMPT_UID).delete({ documentId: attempt.documentId });
    }

    await strapi.documents(UID).delete({ documentId: course.quiz.documentId });
    return { data: { deleted: true } };
  },

  /**
   * POST /courses/:courseId/quiz/submit
   *
   * Auto-grading. The browser only ever sends the option index it picked; the
   * comparison against `correctIndex` happens here, against the copy of the
   * quiz read fresh from the database. A student cannot send a score, and
   * cannot see the answer key beforehand, so the grade cannot be forged.
   */
  async submit(ctx) {
    const user = ctx.state.user;
    const course = await strapi.service(COURSE_UID).findByIdOrSlug(ctx.params.courseId, {
      quiz: { populate: { questions: true } },
    });

    if (!course) return ctx.notFound('Course not found');
    if (!course.quiz) return ctx.notFound('This course has no quiz');

    const enrolled = await strapi
      .service('api::enrollment.enrollment')
      .isEnrolled(user.id, course.documentId);

    if (!enrolled) return ctx.forbidden('Enroll in this course to take its quiz');

    const submitted = ctx.request.body?.answers;
    if (!Array.isArray(submitted)) {
      return ctx.badRequest('answers must be an array of selected option indexes');
    }

    const questions = course.quiz.questions ?? [];
    if (questions.length === 0) return ctx.badRequest('This quiz has no questions yet');

    // Grade question by question. An unanswered question counts as wrong
    // rather than blocking the submission, which keeps partial attempts usable.
    let score = 0;
    const review = questions.map((question, index) => {
      const raw = submitted[index];
      const selectedIndex = Number.isInteger(raw) && raw >= 0 ? raw : null;
      const isCorrect = selectedIndex !== null && selectedIndex === question.correctIndex;

      if (isCorrect) score += 1;

      return {
        questionIndex: index,
        prompt: question.prompt,
        options: question.options ?? [],
        selectedIndex,
        correctIndex: question.correctIndex,
        isCorrect,
      };
    });

    const totalQuestions = questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const attempt = await strapi.documents(ATTEMPT_UID).create({
      data: {
        student: user.id,
        quiz: course.quiz.id,
        course: course.id,
        score,
        totalQuestions,
        percentage,
        answers: review,
        submittedAt: new Date().toISOString(),
      },
    });

    return {
      data: {
        id: attempt.documentId,
        score,
        totalQuestions,
        percentage,
        passed: percentage >= (course.quiz.passingScore ?? 60),
        passingScore: course.quiz.passingScore ?? 60,
        submittedAt: attempt.submittedAt,
        review,
      },
    };
  },
}));
