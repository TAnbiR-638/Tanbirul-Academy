'use strict';

const { factories } = require('@strapi/strapi');

const { canManageCourse, isStudent } = require('../../../utils/authz');
const { lessonDetail } = require('../../../utils/dto');
const POPULATE = require('../../../utils/populate');

const UID = 'api::lesson.lesson';
const COURSE_UID = 'api::course.course';

const trimmed = (value) => (typeof value === 'string' ? value.trim() : undefined);

/** Students get this as a link, so only web addresses are accepted. */
const isWebUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
const BAD_VIDEO_URL = 'The video link must start with http:// or https://';

/** Loads the lesson together with its course + owner, which every check needs. */
const loadLesson = (strapi, documentId) =>
  strapi.documents(UID).findOne({ documentId, populate: POPULATE.LESSON_DETAIL });

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * Lesson bodies are the paid part of the product, so this is the one read
   * endpoint with a content gate: staff who may manage the course, or a student
   * who is actually enrolled. Nobody else, token or not.
   */
  async findOne(ctx) {
    const user = ctx.state.user;
    const lesson = await loadLesson(strapi, ctx.params.documentId);

    if (!lesson || !lesson.course) return ctx.notFound('Lesson not found');

    if (isStudent(user)) {
      const enrolled = await strapi
        .service('api::enrollment.enrollment')
        .isEnrolled(user.id, lesson.course.documentId);

      if (!enrolled) return ctx.forbidden('Enroll in this course to view its lessons');
    } else if (!canManageCourse(user, lesson.course)) {
      return ctx.forbidden('You do not have access to this lesson');
    }

    return { data: lessonDetail(lesson) };
  },

  async create(ctx) {
    const user = ctx.state.user;
    const { courseId, title, content, videoUrl, order } = ctx.request.body ?? {};

    if (!courseId || typeof courseId !== 'string') return ctx.badRequest('courseId is required');
    if (!trimmed(title)) return ctx.badRequest('A lesson title is required');
    if (trimmed(videoUrl) && !isWebUrl(trimmed(videoUrl))) return ctx.badRequest(BAD_VIDEO_URL);

    const course = await strapi.documents(COURSE_UID).findOne({
      documentId: courseId,
      populate: { ...POPULATE.OWNER, lessons: true },
    });

    if (!course) return ctx.notFound('Course not found');
    if (!canManageCourse(user, course)) {
      return ctx.forbidden('You can only add lessons to your own courses');
    }

    // Append to the end of the course unless an explicit position was sent.
    const nextOrder =
      Number(order) > 0
        ? Number(order)
        : (course.lessons ?? []).reduce((max, lesson) => Math.max(max, lesson.order ?? 0), 0) + 1;

    const lesson = await strapi.documents(UID).create({
      data: {
        title: trimmed(title),
        content: trimmed(content) ?? '',
        videoUrl: trimmed(videoUrl) || null,
        order: nextOrder,
        course: course.id,
      },
      populate: POPULATE.LESSON_DETAIL,
    });

    ctx.status = 201;
    return { data: lessonDetail(lesson) };
  },

  async update(ctx) {
    const user = ctx.state.user;
    const lesson = await loadLesson(strapi, ctx.params.documentId);

    if (!lesson || !lesson.course) return ctx.notFound('Lesson not found');
    if (!canManageCourse(user, lesson.course)) {
      return ctx.forbidden('You can only edit lessons of your own courses');
    }

    const { title, content, videoUrl, order } = ctx.request.body ?? {};
    const data = {};

    if (trimmed(videoUrl) && !isWebUrl(trimmed(videoUrl))) return ctx.badRequest(BAD_VIDEO_URL);

    if (trimmed(title)) data.title = trimmed(title);
    if (content !== undefined) data.content = trimmed(content) ?? '';
    if (videoUrl !== undefined) data.videoUrl = trimmed(videoUrl) || null;
    if (Number(order) > 0) data.order = Number(order);

    const updated = await strapi.documents(UID).update({
      documentId: lesson.documentId,
      data,
      populate: POPULATE.LESSON_DETAIL,
    });

    return { data: lessonDetail(updated) };
  },

  async delete(ctx) {
    const user = ctx.state.user;
    const lesson = await loadLesson(strapi, ctx.params.documentId);

    if (!lesson || !lesson.course) return ctx.notFound('Lesson not found');
    if (!canManageCourse(user, lesson.course)) {
      return ctx.forbidden('You can only delete lessons of your own courses');
    }

    // Completion rows for a deleted lesson would otherwise linger and skew
    // nothing visibly, but they are dead weight - drop them with the lesson.
    const progressRows = await strapi
      .documents('api::lesson-progress.lesson-progress')
      .findMany({ filters: { lesson: { documentId: lesson.documentId } }, limit: 5000 });

    for (const row of progressRows) {
      await strapi.documents('api::lesson-progress.lesson-progress').delete({
        documentId: row.documentId,
      });
    }

    await strapi.documents(UID).delete({ documentId: lesson.documentId });
    return { data: { id: lesson.documentId, deleted: true } };
  },
}));
