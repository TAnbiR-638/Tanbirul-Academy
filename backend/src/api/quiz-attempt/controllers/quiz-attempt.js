'use strict';

const { factories } = require('@strapi/strapi');

const { canManageCourse } = require('../../../utils/authz');
const { quizAttempt } = require('../../../utils/dto');
const POPULATE = require('../../../utils/populate');

const UID = 'api::quiz-attempt.quiz-attempt';
const COURSE_UID = 'api::course.course';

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
      populate: { course: true },
      sort: 'submittedAt:desc',
      limit: 100,
    });

    return {
      data: attempts.map((attempt) => ({
        ...quizAttempt(attempt),
        // `answers` was written by the grader, so replaying it is safe here:
        // the attempt is already submitted and scored.
        review: Array.isArray(attempt.answers) ? attempt.answers : [],
      })),
    };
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
      populate: { student: { populate: { role: true } }, course: true },
      sort: 'submittedAt:desc',
      limit: 500,
    });

    return { data: attempts.map(quizAttempt) };
  },
}));
