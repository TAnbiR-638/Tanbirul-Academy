'use strict';

const { factories } = require('@strapi/strapi');

const { courseSummary } = require('../../../utils/dto');
const POPULATE = require('../../../utils/populate');
const { withUserLock } = require('../../../utils/row-lock');

const UID = 'api::enrollment.enrollment';
const COURSE_UID = 'api::course.course';

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * POST /enrollments  { courseId }
   * The student is taken from the JWT, never from the body - otherwise anyone
   * could enroll somebody else.
   */
  async create(ctx) {
    const user = ctx.state.user;
    const courseId = ctx.request.body?.courseId;

    if (!courseId || typeof courseId !== 'string') return ctx.badRequest('courseId is required');

    const course = await strapi.service(COURSE_UID).findByIdOrSlug(courseId, POPULATE.COURSE_SUMMARY);
    if (!course) return ctx.notFound('Course not found');

    // Enrolling twice is a no-op instead of an error: double clicks and stale
    // tabs are normal, and the table stays one row per (student, course).
    const { enrollment, alreadyEnrolled } = await withUserLock(strapi, user.id, async () => {
      const existing = await strapi.service(UID).findFor(user.id, course.documentId);
      if (existing) return { enrollment: existing, alreadyEnrolled: true };

      const created = await strapi.documents(UID).create({
        data: {
          student: user.id,
          course: course.id,
          enrolledAt: new Date().toISOString(),
        },
      });
      return { enrollment: created, alreadyEnrolled: false };
    });

    ctx.status = alreadyEnrolled ? 200 : 201;
    return {
      data: { id: enrollment.documentId, course: courseSummary(course), alreadyEnrolled },
    };
  },

  /**
   * GET /enrollments/me
   * Powers "My Courses": every enrolled course plus that student's progress.
   * All completion rows are fetched once and grouped, so the response costs two
   * queries no matter how many courses the student is enrolled in.
   */
  async me(ctx) {
    const user = ctx.state.user;
    const progressService = strapi.service('api::lesson-progress.lesson-progress');

    const [enrollments, progressRows] = await Promise.all([
      strapi.documents(UID).findMany({
        filters: { student: { id: user.id } },
        populate: { course: { populate: POPULATE.COURSE_DETAIL } },
        sort: 'enrolledAt:desc',
        limit: 200,
      }),
      strapi.documents('api::lesson-progress.lesson-progress').findMany({
        filters: { student: { id: user.id } },
        populate: { lesson: true, course: true },
        limit: 5000,
      }),
    ]);

    const completedByCourse = progressRows.reduce((grouped, row) => {
      const courseId = row.course?.documentId;
      const lessonId = row.lesson?.documentId;
      if (!courseId || !lessonId) return grouped;

      if (!grouped.has(courseId)) grouped.set(courseId, []);
      grouped.get(courseId).push(lessonId);
      return grouped;
    }, new Map());

    const data = enrollments
      .filter((enrollment) => enrollment.course)
      .map((enrollment) => {
        const course = enrollment.course;
        const lessonIds = new Set((course.lessons ?? []).map((lesson) => lesson.documentId));
        const completed = (completedByCourse.get(course.documentId) ?? []).filter((lessonId) =>
          lessonIds.has(lessonId)
        );

        return {
          id: enrollment.documentId,
          enrolledAt: enrollment.enrolledAt,
          course: courseSummary(course),
          progress: progressService.summarise(completed, lessonIds.size),
        };
      });

    return { data };
  },
}));
