'use strict';

/**
 * Route-level role gate.
 *
 * Usage inside a route definition:
 *   config: { policies: [{ name: 'global::has-role', config: { roles: [...] } }] }
 *
 * Returning false makes Strapi answer 403 before the controller runs, so a
 * restricted action is blocked on the server even if the UI never hid a button.
 */
module.exports = (policyContext, config = {}) => {
  const user = policyContext.state.user;
  if (!user) return false;

  const allowedRoles = config.roles || [];
  return allowedRoles.includes(user.role?.type);
};
