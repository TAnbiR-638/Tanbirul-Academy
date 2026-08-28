'use strict';

const { factories } = require('@strapi/strapi');

const UID = 'api::blog-post.blog-post';

module.exports = factories.createCoreService(UID, ({ strapi }) => ({
  async findByIdOrSlug(idOrSlug, populate = {}) {
    const [post] = await strapi.documents(UID).findMany({
      filters: { $or: [{ slug: idOrSlug }, { documentId: idOrSlug }] },
      populate,
      limit: 1,
    });

    return post ?? null;
  },
}));
