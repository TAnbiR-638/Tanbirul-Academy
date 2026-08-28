'use strict';

const { userBrief } = require('../../../utils/dto');
const { SELF_SIGNUP_ROLES, ROLE_NAMES } = require('../../../rbac/roles');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Sign-up and "who am I" live in their own tiny API rather than in an override
 * of the users-permissions plugin, because our sign-up has one extra rule:
 * the visitor picks a role, and only student / instructor are on offer.
 * admin and content_manager can only ever be granted from the admin panel.
 */
module.exports = {
  async register(ctx) {
    const body = ctx.request.body ?? {};

    const fullName = trimmed(body.fullName);
    const email = trimmed(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedRole = trimmed(body.role);
    const username = trimmed(body.username) || email.split('@')[0];

    if (!fullName) return ctx.badRequest('Your name is required');
    if (!EMAIL_PATTERN.test(email)) return ctx.badRequest('Enter a valid email address');
    if (password.length < 8) return ctx.badRequest('Password must be at least 8 characters');

    if (!SELF_SIGNUP_ROLES.includes(requestedRole)) {
      return ctx.badRequest(
        `Choose one of: ${SELF_SIGNUP_ROLES.map((role) => ROLE_NAMES[role]).join(', ')}`
      );
    }

    const userQuery = strapi.db.query('plugin::users-permissions.user');

    const [emailTaken, usernameTaken] = await Promise.all([
      userQuery.findOne({ where: { email } }),
      userQuery.findOne({ where: { username } }),
    ]);

    if (emailTaken) return ctx.badRequest('An account with that email already exists');

    const role = await strapi.db
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: requestedRole } });

    if (!role) return ctx.internalServerError('Roles are not set up yet');

    // `user.add` hashes the password with the plugin's own bcrypt settings, so
    // no password ever reaches the database in plain text.
    const user = await strapi.plugin('users-permissions').service('user').add({
      // Keep usernames unique without failing the sign-up over a display detail.
      username: usernameTaken ? `${username}-${Date.now().toString().slice(-4)}` : username,
      email,
      password,
      fullName,
      provider: 'local',
      confirmed: true,
      blocked: false,
      role: role.id,
    });

    const jwt = strapi.plugin('users-permissions').service('jwt').issue({ id: user.id });

    ctx.status = 201;
    return { jwt, user: userBrief({ ...user, role }) };
  },

  /**
   * The plugin's own /users/me does not include the role, and the whole
   * frontend routes on the role - so this endpoint returns it explicitly.
   */
  async me(ctx) {
    const user = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: ctx.state.user.id },
      populate: { role: true },
    });

    if (!user) return ctx.notFound('User not found');
    return { data: userBrief(user) };
  },
};
