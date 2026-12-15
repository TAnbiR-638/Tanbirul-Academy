'use strict';

const { factories } = require('@strapi/strapi');

const { canManageCourse, hasPlatformReach } = require('../../../utils/authz');
const { courseSummary, courseDetail, userBrief, lessonSummary, byOrder } = require('../../../utils/dto');
const { detectImageType } = require('../../../utils/image-upload');
const POPULATE = require('../../../utils/populate');
const { isDbId } = require('../../../utils/db-id');
const { pageParams } = require('../../../utils/pagination');
const { uniqueSlug } = require('../../../utils/slug');
const { STAFF_ROLES } = require('../../../rbac/roles');

const UID = 'api::course.course';
const BAD_OWNER = 'The course owner must be an existing staff member';

const trimmed = (value) => (typeof value === 'string' ? value.trim() : undefined);

const attemptStatus = (attempt) => (attempt.status === 'pending_review' ? 'pending_review' : 'graded');

/** The id of the staff member a course may be handed to, or null if `ownerId` is not one. */
const findOwnerId = async (strapi, ownerId) => {
  const id = Number(ownerId);
  if (!isDbId(id)) return null;

  const owner = await strapi.db
    .query('plugin::users-permissions.user')
    .findOne({ where: { id }, populate: { role: true } });
  return STAFF_ROLES.includes(owner?.role?.type) ? id : null;
};

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /** Public catalogue, with search + pagination. */
  async find(ctx) {
    const { page, pageSize } = pageParams(ctx.query, 12);
    const search = trimmed(ctx.query.q);

    const filters = search
      ? { $or: [{ title: { $containsi: search } }, { description: { $containsi: search } }] }
      : {};

    const [courses, total] = await Promise.all([
      strapi.documents(UID).findMany({
        filters,
        populate: POPULATE.COURSE_SUMMARY,
        sort: 'createdAt:desc',
        start: (page - 1) * pageSize,
        limit: pageSize,
      }),
      strapi.documents(UID).count({ filters }),
    ]);

    return {
      data: courses.map(courseSummary),
      meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    };
  },

  /** Course detail incl. the lesson list (titles only - lesson bodies are gated). */
  async findOne(ctx) {
    const course = await strapi
      .service(UID)
      .findByIdOrSlug(ctx.params.idOrSlug, POPULATE.COURSE_DETAIL);

    if (!course) return ctx.notFound('Course not found');
    return { data: courseDetail(course) };
  },

  /**
   * The staff course library.
   * Admin / Content Manager see everything, an Instructor sees only their own -
   * enforced here rather than by a query the client could tamper with.
   */
  async mine(ctx) {
    const user = ctx.state.user;

    const filters = hasPlatformReach(user) ? {} : { owner: { id: user.id } };

    const courses = await strapi.documents(UID).findMany({
      filters,
      populate: POPULATE.COURSE_SUMMARY,
      sort: 'createdAt:desc',
      limit: 200,
    });

    return { data: courses.map(courseSummary) };
  },

  async create(ctx) {
    const user = ctx.state.user;
    const { title, description, coverImageUrl, ownerId } = ctx.request.body ?? {};

    if (!trimmed(title)) return ctx.badRequest('A course title is required');

    // Instructors always own what they create. Admin / Content Manager may hand
    // a course to an instructor, and default to owning it themselves.
    const owner = hasPlatformReach(user) && ownerId ? await findOwnerId(strapi, ownerId) : user.id;
    if (!owner) return ctx.badRequest(BAD_OWNER);

    const course = await strapi.documents(UID).create({
      data: {
        title: trimmed(title),
        slug: await uniqueSlug(strapi, UID, title),
        description: trimmed(description) ?? '',
        coverImageUrl: trimmed(coverImageUrl) || null,
        owner,
      },
      populate: POPULATE.COURSE_DETAIL,
    });

    ctx.status = 201;
    return { data: courseDetail(course) };
  },

  async update(ctx) {
    const user = ctx.state.user;
    const course = await strapi
      .service(UID)
      .findByIdOrSlug(ctx.params.idOrSlug, POPULATE.COURSE_DETAIL);

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only edit your own courses');
    }

    const { title, description, coverImageUrl, ownerId } = ctx.request.body ?? {};
    const data = {};

    if (trimmed(title)) {
      data.title = trimmed(title);
      // Keep the slug in step with the title, but only when the title changed.
      if (data.title !== course.title) {
        data.slug = await uniqueSlug(strapi, UID, data.title, course.documentId);
      }
    }
    if (description !== undefined) data.description = trimmed(description) ?? '';
    if (ownerId !== undefined && hasPlatformReach(user)) {
      data.owner = await findOwnerId(strapi, ownerId);
      if (!data.owner) return ctx.badRequest(BAD_OWNER);
    }

    let updated = await strapi.documents(UID).update({
      documentId: course.documentId,
      data,
      populate: POPULATE.COURSE_DETAIL,
    });

    // Sending a link (or an empty one) replaces an uploaded cover.
    if (coverImageUrl !== undefined) {
      updated = await strapi
        .service(UID)
        .setCover(course, { url: trimmed(coverImageUrl) || null }, POPULATE.COURSE_DETAIL);
    }

    return { data: courseDetail(updated) };
  },

  /**
   * POST /courses/:idOrSlug/cover  (multipart, one image in the field "files")
   *
   * The size limit is applied by the body parser; the type is read from the
   * file's bytes. The field has to be called "files": that is the one whose
   * temporary copy Strapi cleans up after the request.
   */
  async uploadCover(ctx) {
    const user = ctx.state.user;
    const course = await strapi
      .service(UID)
      .findByIdOrSlug(ctx.params.idOrSlug, POPULATE.COURSE_DETAIL);

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only edit your own courses');
    }

    const upload = ctx.request.files?.files;
    if (!upload || Array.isArray(upload)) return ctx.badRequest('Send exactly one image file');

    const type = await detectImageType(upload.filepath);
    if (!type) return ctx.badRequest('The cover must be a PNG, JPG or WebP image');

    const name = `cover-${course.slug}.${type.ext}`;
    const [file] = await strapi.plugin('upload').service('upload').upload({
      data: { fileInfo: { name } },
      files: {
        filepath: upload.filepath,
        originalFilename: name,
        mimetype: type.mime,
        size: upload.size,
      },
    });

    const updated = await strapi.service(UID).setCover(course, { file }, POPULATE.COURSE_DETAIL);
    return { data: courseDetail(updated) };
  },

  async delete(ctx) {
    const user = ctx.state.user;
    const course = await strapi.service(UID).findByIdOrSlug(ctx.params.idOrSlug, POPULATE.OWNER);

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only delete your own courses');
    }

    await strapi.service(UID).deleteWithChildren(course.documentId);
    return { data: { id: course.documentId, deleted: true } };
  },

  /**
   * Progress of every enrolled student in one course.
   * Admin / Content Manager: any course. Instructor: own courses only.
   */
  async studentProgress(ctx) {
    const user = ctx.state.user;
    const course = await strapi
      .service(UID)
      .findByIdOrSlug(ctx.params.idOrSlug, { ...POPULATE.COURSE_DETAIL, enrollments: true });

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only view progress for your own courses');
    }

    const totalLessons = course.lessons?.length ?? 0;
    const progressService = strapi.service('api::lesson-progress.lesson-progress');

    // Two grouped queries instead of two per student.
    const [completionsByStudent, enrollments, attempts] = await Promise.all([
      progressService.rowsByStudentForCourse(course.documentId),
      strapi.documents('api::enrollment.enrollment').findMany({
        filters: { course: { documentId: course.documentId } },
        populate: { student: { populate: { role: true } } },
        limit: 1000,
      }),
      strapi.documents('api::quiz-attempt.quiz-attempt').findMany({
        filters: { course: { documentId: course.documentId } },
        populate: { student: true },
        limit: 5000,
      }),
    ]);

    const bestByStudent = attempts.reduce((best, attempt) => {
      const studentId = attempt.student?.id;
      if (!studentId) return best;
      const current = best.get(studentId);
      if (!current || attempt.percentage > current.percentage) best.set(studentId, attempt);
      return best;
    }, new Map());

    const validLessonIds = new Set((course.lessons ?? []).map((lesson) => lesson.documentId));

    const students = enrollments
      .filter((enrollment) => enrollment.student)
      .map((enrollment) => {
        const studentId = enrollment.student.id;
        const completed = (completionsByStudent.get(studentId) ?? []).filter((lessonId) =>
          validLessonIds.has(lessonId)
        );
        const bestAttempt = bestByStudent.get(studentId);
        const pendingReviews = attempts.filter(
          (attempt) => attempt.student?.id === studentId && attempt.status === 'pending_review'
        ).length;

        return {
          student: userBrief(enrollment.student),
          enrolledAt: enrollment.enrolledAt,
          progress: progressService.summarise(completed, totalLessons),
          pendingReviews,
          quiz: bestAttempt
            ? {
                score: bestAttempt.score,
                totalQuestions: bestAttempt.totalQuestions,
                percentage: bestAttempt.percentage,
                submittedAt: bestAttempt.submittedAt,
                status: attemptStatus(bestAttempt),
              }
            : null,
        };
      })
      .sort((a, b) => b.progress.percentage - a.progress.percentage);

    return {
      data: {
        course: { id: course.documentId, title: course.title, slug: course.slug, totalLessons },
        students,
      },
    };
  },

  /** A student's own progress in one course - the data behind "My Courses". */
  async myProgress(ctx) {
    const user = ctx.state.user;
    const course = await strapi
      .service(UID)
      .findByIdOrSlug(ctx.params.idOrSlug, POPULATE.COURSE_DETAIL);

    if (!course) return ctx.notFound('Course not found');

    const enrolled = await strapi
      .service('api::enrollment.enrollment')
      .isEnrolled(user.id, course.documentId);

    if (!enrolled) return ctx.forbidden('Enroll in this course first');

    const progress = await strapi
      .service('api::lesson-progress.lesson-progress')
      .progressFor(user.id, course);

    const attempts = await strapi.documents('api::quiz-attempt.quiz-attempt').findMany({
      filters: { student: { id: user.id }, course: { documentId: course.documentId } },
      sort: 'submittedAt:desc',
      limit: 20,
    });

    return {
      data: {
        course: {
          id: course.documentId,
          title: course.title,
          slug: course.slug,
          hasQuiz: Boolean(course.quiz),
        },
        lessons: [...(course.lessons ?? [])].sort(byOrder).map(lessonSummary),
        progress,
        latestAttempt: attempts[0]
          ? {
              score: attempts[0].score,
              totalQuestions: attempts[0].totalQuestions,
              percentage: attempts[0].percentage,
              submittedAt: attempts[0].submittedAt,
              status: attemptStatus(attempts[0]),
            }
          : null,
      },
    };
  },
}));
