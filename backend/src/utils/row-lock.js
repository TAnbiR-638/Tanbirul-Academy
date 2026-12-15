'use strict';

/**
 * Runs `work` in a transaction while holding a lock on one row, so simultaneous
 * requests that need the same row (a double click, two tabs) run one after the
 * other. "Create it unless it exists" is only safe with that guarantee.
 * SQLite has no row locks and ignores FOR UPDATE; it allows one writer anyway.
 */
const withRowLock = (strapi, uid, where, work) =>
  strapi.db.transaction(async ({ trx }) => {
    const { tableName } = strapi.db.metadata.get(uid);
    await trx(tableName).where(where).forUpdate().select('id');
    return work();
  });

/** One student's enrollments and completions are written one at a time. */
const withUserLock = (strapi, userId, work) =>
  withRowLock(strapi, 'plugin::users-permissions.user', { id: userId }, work);

module.exports = { withRowLock, withUserLock };
