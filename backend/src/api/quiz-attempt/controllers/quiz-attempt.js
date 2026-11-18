'use strict';

const { factories } = require('@strapi/strapi');

const { canManageCourse } = require('../../../utils/authz');
const { quizAttempt } = require('../../../utils/dto');
const { applyMarks, summarise } = require('../../../utils/grading');
const POPULATE = require('../../../utils/populate');

const UID = 'api::quiz-attempt.quiz-attempt';
const COURSE_UID = 'api::course.course';

const ATTEMPT_POPULATE = {
  student: { populate: { role: true } },
  course: true,
  quiz: { fields: ['passingScore'] },
};

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * GET /quiz-attempts/me
   * A student's own results, newest first. The filter is built from the JWT so
   * one student can never read another student's results.
   */
  async me(ctx) {
    const user = ctx.state.user;

    const attempts = await strapi.documents(UID).findMany({
      filters: { student: { id: user.id } },
      populate: ATTEMPT_POPULATE,
      sort: 'submittedAt:desc',
      limit: 100,
    });

    // `answers` was written by the grader, so replaying it is safe here: the
    // attempt is already submitted and scored.
    return { data: attempts.map(quizAttempt) };
  },

  /**
   * GET /quiz-attempts/course/:courseId
   * Every attempt on one course - Admin / Content Manager for any course,
   * Instructor only for courses they own.
   */
  async byCourse(ctx) {
    const user = ctx.state.user;
    const course = await strapi.service(COURSE_UID).findByIdOrSlug(ctx.params.courseId, POPULATE.OWNER);

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only view results for your own courses');
    }

    const attempts = await strapi.documents(UID).findMany({
      filters: { course: { documentId: course.documentId } },
      populate: ATTEMPT_POPULATE,
      sort: 'submittedAt:desc',
      limit: 500,
    });

    return { data: attempts.map(quizAttempt) };
  },

  /**
   * PUT /quiz-attempts/:id/grade  { grades: [{ questionIndex, correct, feedback }] }
   *
   * Marks the written answers of one attempt. Same reach as viewing results:
   * Admin / Content Manager for any course, Instructor for their own. The score
   * is recomputed from every row, so MCQ marks cannot be overwritten here.
   */
  async grade(ctx) {
    const user = ctx.state.user;

    const attempt = await strapi.documents(UID).findOne({
      documentId: ctx.params.id,
      populate: { ...ATTEMPT_POPULATE, course: { populate: POPULATE.OWNER } },
    });

    if (!attempt || !attempt.course) return ctx.notFound('Attempt not found');
    if (!canManageCourse(user, attempt.course)) {
      return ctx.forbidden('You can only grade attempts in your own courses');
    }

    const grades = ctx.request.body?.grades;
    if (!Array.isArray(grades) || grades.length === 0) {
      return ctx.badRequest('grades must be a non-empty array');
    }

    const review = applyMarks(Array.isArray(attempt.answers) ? attempt.answers : [], grades);
    const { score, totalQuestions, percentage, status } = summarise(review);

    const updated = await strapi.documents(UID).update({
      documentId: attempt.documentId,
      data: {
        answers: review,
        score,
        totalQuestions,
        percentage,
        status,
        gradedAt: status === 'graded' ? new Date().toISOString() : null,
      },
      populate: ATTEMPT_POPULATE,
    });

    return { data: quizAttempt(updated) };
  },
}));
