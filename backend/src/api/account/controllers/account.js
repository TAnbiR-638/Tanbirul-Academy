'use strict';

const { createAccount } = require('../../../utils/create-account');
const { userBrief } = require('../../../utils/dto');
const { accountProblem } = require('../../../utils/account-rules');
const { SELF_SIGNUP_ROLES, ROLE_NAMES } = require('../../../rbac/roles');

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
    const username = trimmed(body.username);

    const problem = accountProblem({ fullName, email, password, username });
    if (problem) return ctx.badRequest(problem);

    if (!SELF_SIGNUP_ROLES.includes(requestedRole)) {
      return ctx.badRequest(
        `Choose one of: ${SELF_SIGNUP_ROLES.map((role) => ROLE_NAMES[role]).join(', ')}`
      );
    }

    const role = await strapi.db
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: requestedRole } });

    if (!role) return ctx.internalServerError('Roles are not set up yet');

    const user = await createAccount(strapi, { fullName, email, password, username, role });
    if (!user) return ctx.badRequest('An account with that email already exists');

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
