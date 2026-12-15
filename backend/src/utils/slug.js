'use strict';

/** `/courses/mine` and `/blog-posts/mine` are routes, so no record may take that slug. */
const RESERVED_SLUGS = ['mine'];

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Builds a slug that is unique for the given collection. Because we write
 * through the Document Service rather than the admin panel, Strapi's `uid`
 * field does not auto-generate for us - so we do it here and add a numeric
 * suffix on collision.
 */
const uniqueSlug = async (strapi, uid, title, excludeDocumentId = null) => {
  const base = slugify(title) || 'untitled';
  let candidate = RESERVED_SLUGS.includes(base) ? `${base}-1` : base;
  let suffix = 2;

  /* eslint-disable no-await-in-loop */
  while (true) {
    const matches = await strapi.documents(uid).findMany({
      filters: { slug: candidate },
      fields: ['slug'],
      limit: 1,
    });

    const taken = matches.some((entry) => entry.documentId !== excludeDocumentId);
    if (!taken) return candidate;

    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  /* eslint-enable no-await-in-loop */
};

module.exports = { slugify, uniqueSlug };
