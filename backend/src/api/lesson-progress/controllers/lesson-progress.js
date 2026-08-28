'use strict';

const { factories } = require('@strapi/strapi');

const POPULATE = require('../../../utils/populate');

const UID = 'api::lesson-progress.lesson-progress';
const LESSON_UID = 'api::lesson.lesson';

/**
 * Loads the lesson, checks the student is enrolled in its course, and hands
 * back both. Every action here needs exactly this, so it lives in one helper.
 */
const loadLessonForStudent = async (strapi, ctx) => {
  const lessonId = ctx.request.body?.lessonId;
  if (!lessonId) return { error: ctx.badRequest('lessonId is required') };

  const lesson = await strapi.documents(LESSON_UID).findOne({
    documentId: lessonId,
    populate: { course: { populate: POPULATE.COURSE_DETAIL } },
  });

  if (!lesson || !lesson.course) return { error: ctx.notFound('Lesson not found') };

  const enrolled = await strapi
    .service('api::enrollment.enrollment')
    .isEnrolled(ctx.state.user.id, lesson.course.documentId);

  if (!enrolled) return { error: ctx.forbidden('Enroll in this course first') };

  return { lesson, course: lesson.course };
};

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * POST /lesson-progresses/complete  { lessonId }
   *
   * Marks one lesson done for the signed-in student. Writing a row is
   * idempotent: if the row already exists we keep it, so a double click or a
   * refresh-and-click-again cannot count the same lesson twice. That is what
   * makes the percentage trustworthy.
   */
  async complete(ctx) {
    const { lesson, course, error } = await loadLessonForStudent(strapi, ctx);
    if (error) return error;

    const user = ctx.state.user;

    const [existing] = await strapi.documents(UID).findMany({
      filters: { student: { id: user.id }, lesson: { documentId: lesson.documentId } },
      limit: 1,
    });

    if (!existing) {
      await strapi.documents(UID).create({
        data: {
          student: user.id,
          lesson: lesson.id,
          // Denormalised on purpose: course progress is then one query instead
          // of a join through every lesson of the course.
          course: course.id,
          completedAt: new Date().toISOString(),
        },
      });
    }

    const progress = await strapi.service(UID).progressFor(user.id, course);
    return { data: { lessonId: lesson.documentId, completed: true, progress } };
  },

  /** POST /lesson-progresses/uncomplete  { lessonId } - undo a completion. */
  async uncomplete(ctx) {
    const { lesson, course, error } = await loadLessonForStudent(strapi, ctx);
    if (error) return error;

    const user = ctx.state.user;

    const rows = await strapi.documents(UID).findMany({
      filters: { student: { id: user.id }, lesson: { documentId: lesson.documentId } },
      limit: 10,
    });

    for (const row of rows) {
      await strapi.documents(UID).delete({ documentId: row.documentId });
    }

    const progress = await strapi.service(UID).progressFor(user.id, course);
    return { data: { lessonId: lesson.documentId, completed: false, progress } };
  },
}));
