'use strict';

const { factories } = require('@strapi/strapi');

const { canManageBlogPost, isAdmin } = require('../../../utils/authz');
const { blogPostSummary, blogPostDetail } = require('../../../utils/dto');
const POPULATE = require('../../../utils/populate');
const { uniqueSlug } = require('../../../utils/slug');

const UID = 'api::blog-post.blog-post';

const PUBLISHED = 'published';
const DRAFT = 'draft';

const trimmed = (value) => (typeof value === 'string' ? value.trim() : undefined);

module.exports = factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * GET /blog-posts - the public blog index.
   * The `status: published` filter is applied server side, so a draft is not
   * merely hidden in the UI: it is never part of the response at all.
   */
  async find(ctx) {
    const page = Math.max(1, Number(ctx.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(ctx.query.pageSize) || 9));
    const filters = { status: PUBLISHED };

    const [posts, total] = await Promise.all([
      strapi.documents(UID).findMany({
        filters,
        populate: POPULATE.BLOG_POST,
        sort: 'publishedDate:desc',
        start: (page - 1) * pageSize,
        limit: pageSize,
      }),
      strapi.documents(UID).count({ filters }),
    ]);

    return {
      data: posts.map(blogPostSummary),
      meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    };
  },

  /** GET /blog-posts/:idOrSlug - public, published posts only. */
  async findOne(ctx) {
    const post = await strapi.service(UID).findByIdOrSlug(ctx.params.idOrSlug, POPULATE.BLOG_POST);

    if (!post || post.status !== PUBLISHED) return ctx.notFound('Post not found');
    return { data: blogPostDetail(post) };
  },

  /**
   * GET /blog-posts/mine - the editor's list, drafts included.
   * Admin sees every post on the platform; a Content Manager sees the posts
   * they authored.
   */
  async mine(ctx) {
    const user = ctx.state.user;
    const filters = isAdmin(user) ? {} : { author: { id: user.id } };

    const posts = await strapi.documents(UID).findMany({
      filters,
      populate: POPULATE.BLOG_POST,
      sort: 'updatedAt:desc',
      limit: 200,
    });

    return { data: posts.map(blogPostSummary) };
  },

  /** GET /blog-posts/editor/:idOrSlug - full post (draft or not) for editing. */
  async findOneForEditor(ctx) {
    const post = await strapi.service(UID).findByIdOrSlug(ctx.params.idOrSlug, POPULATE.BLOG_POST);

    if (!post) return ctx.notFound('Post not found');
    if (!canManageBlogPost(ctx.state.user, post)) {
      return ctx.forbidden('You can only edit your own posts');
    }

    return { data: blogPostDetail(post) };
  },

  async create(ctx) {
    const user = ctx.state.user;
    const { title, excerpt, body, coverImageUrl, status } = ctx.request.body ?? {};

    if (!trimmed(title)) return ctx.badRequest('A post title is required');
    if (!trimmed(body)) return ctx.badRequest('A post body is required');

    const nextStatus = status === PUBLISHED ? PUBLISHED : DRAFT;

    const post = await strapi.documents(UID).create({
      data: {
        title: trimmed(title),
        slug: await uniqueSlug(strapi, UID, title),
        excerpt: trimmed(excerpt) ?? '',
        body: trimmed(body),
        coverImageUrl: trimmed(coverImageUrl) || null,
        status: nextStatus,
        publishedDate: nextStatus === PUBLISHED ? new Date().toISOString() : null,
        author: user.id,
      },
      populate: POPULATE.BLOG_POST,
    });

    ctx.status = 201;
    return { data: blogPostDetail(post) };
  },

  async update(ctx) {
    const user = ctx.state.user;
    const post = await strapi.service(UID).findByIdOrSlug(ctx.params.idOrSlug, POPULATE.BLOG_POST);

    if (!post) return ctx.notFound('Post not found');
    if (!canManageBlogPost(user, post)) {
      return ctx.forbidden('You can only edit your own posts');
    }

    const { title, excerpt, body, coverImageUrl, status } = ctx.request.body ?? {};
    const data = {};

    if (trimmed(title) && trimmed(title) !== post.title) {
      data.title = trimmed(title);
      data.slug = await uniqueSlug(strapi, UID, data.title, post.documentId);
    }
    if (excerpt !== undefined) data.excerpt = trimmed(excerpt) ?? '';
    if (trimmed(body)) data.body = trimmed(body);
    if (coverImageUrl !== undefined) data.coverImageUrl = trimmed(coverImageUrl) || null;

    if (status === PUBLISHED || status === DRAFT) {
      data.status = status;
      // First publish stamps the date; unpublishing keeps it so re-publishing
      // does not reshuffle the blog order unexpectedly.
      if (status === PUBLISHED && !post.publishedDate) {
        data.publishedDate = new Date().toISOString();
      }
    }

    const updated = await strapi.documents(UID).update({
      documentId: post.documentId,
      data,
      populate: POPULATE.BLOG_POST,
    });

    return { data: blogPostDetail(updated) };
  },

  async delete(ctx) {
    const user = ctx.state.user;
    const post = await strapi.service(UID).findByIdOrSlug(ctx.params.idOrSlug, POPULATE.BLOG_POST);

    if (!post) return ctx.notFound('Post not found');
    if (!canManageBlogPost(user, post)) {
      return ctx.forbidden('You can only delete your own posts');
    }

    await strapi.documents(UID).delete({ documentId: post.documentId });
    return { data: { id: post.documentId, deleted: true } };
  },
}));
