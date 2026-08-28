'use strict';

/**
 * Gives every published post a publish date.
 *
 * `publishedDate` is what the public blog sorts by, so a published post without
 * one sorts unpredictably - in Postgres nulls sort last by default, so it lands
 * at the bottom of the list no matter how recent it is.
 *
 * The date is recoverable to a sensible approximation: the row's own
 * `updated_at`, which is when it was last written, falling back to `created_at`.
 * Drafts are left alone - they are supposed to have no publish date, and the
 * publish action sets one.
 */

const BLOG_POSTS = 'blog_posts';

module.exports = {
  async up(knex) {
    if (!(await knex.schema.hasTable(BLOG_POSTS))) return;

    const repaired = await knex(BLOG_POSTS)
      .where('status', 'published')
      .whereNull('published_date')
      .update({
        published_date: knex.raw('coalesce(updated_at, created_at)'),
      });

    if (repaired > 0) {
      console.log(`[migration] set a publish date on ${repaired} published post(s)`);
    }
  },

  async down() {},
};
