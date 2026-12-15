'use strict';

const { factories } = require('@strapi/strapi');

const UID = 'api::course.course';

module.exports = factories.createCoreService(UID, ({ strapi }) => ({
  /**
   * Public pages address a course by slug, management pages by documentId.
   * One resolver keeps both working without duplicating routes.
   */
  async findByIdOrSlug(idOrSlug, populate = {}) {
    const [course] = await strapi.documents(UID).findMany({
      filters: { $or: [{ slug: idOrSlug }, { documentId: idOrSlug }] },
      populate,
      limit: 1,
    });

    return course ?? null;
  },

  /**
   * Points the course at a new cover (an upload, a link, or neither) and deletes
   * the file it replaces, so a course never holds more than one stored cover.
   * `course.coverImage` must be populated by the caller.
   */
  async setCover(course, { file = null, url = null }, populate = {}) {
    const updated = await strapi.documents(UID).update({
      documentId: course.documentId,
      data: { coverImage: file?.id ?? null, coverImageUrl: url },
      populate,
    });

    if (course.coverImage) await strapi.plugin('upload').service('upload').remove(course.coverImage);
    return updated;
  },

  /**
   * Deleting a course must not leave orphans behind: lessons, the quiz,
   * enrollments, completion rows and quiz attempts all belong to it. Strapi
   * would only unlink them, so the cleanup is explicit here. The same goes for
   * an uploaded cover file.
   */
  async deleteWithChildren(documentId) {
    const children = [
      'api::lesson-progress.lesson-progress',
      'api::quiz-attempt.quiz-attempt',
      'api::enrollment.enrollment',
      'api::lesson.lesson',
      'api::quiz.quiz',
    ];

    for (const childUid of children) {
      const rows = await strapi.documents(childUid).findMany({
        filters: { course: { documentId } },
        fields: ['id'],
        limit: 5000,
      });

      for (const row of rows) {
        await strapi.documents(childUid).delete({ documentId: row.documentId });
      }
    }

    const course = await strapi.documents(UID).findOne({ documentId, populate: { coverImage: true } });
    await strapi.documents(UID).delete({ documentId });
    if (course?.coverImage) await strapi.plugin('upload').service('upload').remove(course.coverImage);
  },
}));
