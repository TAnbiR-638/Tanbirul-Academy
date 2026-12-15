'use strict';

const { ROLES } = require('../rbac/roles');
const { withRowLock } = require('./row-lock');

const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';

/** `username`, or `username-2`, `username-3`... when it is taken. */
const freeUsername = async (strapi, username) => {
  let candidate = username;
  for (let suffix = 2; ; suffix += 1) {
    const taken = await strapi.db.query(USER_UID).findOne({ where: { username: candidate } });
    if (!taken) return candidate;
    candidate = `${username}-${suffix}`;
  }
};

/**
 * Creates an account, or returns null when the email is already registered.
 * Used by public sign-up and by the admin panel; the caller validates the input.
 *
 * The database has no unique index on the email, so creations are serialised on
 * one shared row. Without it, a double-submitted form made two accounts.
 */
const createAccount = (strapi, { fullName, email, password, username, role }) =>
  withRowLock(strapi, ROLE_UID, { type: ROLES.STUDENT }, async () => {
    if (await strapi.db.query(USER_UID).findOne({ where: { email } })) return null;

    // `user.add` hashes the password with the plugin's own bcrypt settings, so
    // no password ever reaches the database in plain text.
    return strapi.plugin('users-permissions').service('user').add({
      username: await freeUsername(strapi, username || email.split('@')[0]),
      email,
      password,
      fullName,
      provider: 'local',
      confirmed: true,
      blocked: false,
      role: role.id,
    });
  });

module.exports = { createAccount };
