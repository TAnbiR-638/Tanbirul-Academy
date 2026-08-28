'use strict';

const { factories } = require('@strapi/strapi');

const UID = 'api::enrollment.enrollment';

module.exports = factories.createCoreService(UID, ({ strapi }) => ({
  /** The single enrollment row for a (student, course) pair, or null. */
  async findFor(studentId, courseDocumentId) {
    const [enrollment] = await strapi.documents(UID).findMany({
      filters: {
        student: { id: studentId },
        course: { documentId: courseDocumentId },
      },
      limit: 1,
    });

    return enrollment ?? null;
  },

  async isEnrolled(studentId, courseDocumentId) {
    return Boolean(await this.findFor(studentId, courseDocumentId));
  },
}));
