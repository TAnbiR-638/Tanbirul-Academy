'use strict';

const { slugify } = require('../../src/utils/slug');

/**
 * Gives every course and post a slug.
 *
 * Slugs are how the public URLs address a course (`/courses/:slug`) and a post
 * (`/blog/:slug`). They are `uid` fields, which Strapi's admin panel fills in
 * from the title - but this app writes through the Document Service, so the
 * slug is generated in code (src/utils/slug.js). A row written by anything that
 * skipped that step has an empty slug and is unreachable by URL.
 *
 * Rebuilding it from the title is enough, with the same numeric suffix on
 * collision that the runtime helper uses, so two courses called the same thing
 * do not end up fighting over one address.
 */

const TABLES = ['courses', 'blog_posts'];

/** Rows with no usable slug. An empty string counts: the column is NOT NULL. */
const findUnslugged = (knex, table) =>
  knex(table)
    .where((builder) => builder.whereNull('slug').orWhere('slug', ''))
    .select('id', 'title');

module.exports = {
  async up(knex) {
    for (const table of TABLES) {
      if (!(await knex.schema.hasTable(table))) continue;

      const rows = await findUnslugged(knex, table);
      if (rows.length === 0) continue;

      // Load the slugs already in use once, then reserve each new one as it is
      // handed out, so this loop cannot generate the same slug twice.
      const taken = new Set(
        (await knex(table).whereNotNull('slug').select('slug')).map((row) => row.slug)
      );

      for (const row of rows) {
        const base = slugify(row.title) || 'untitled';
        let slug = base;
        let suffix = 2;

        while (taken.has(slug)) {
          slug = `${base}-${suffix}`;
          suffix += 1;
        }

        taken.add(slug);
        await knex(table).where('id', row.id).update({ slug });
      }

      console.log(`[migration] generated ${rows.length} missing slug(s) in ${table}`);
    }
  },

  async down() {},
};
