'use strict';

const { ROLES } = require('../../../rbac/roles');

const studentOnly = [{ name: 'global::has-role', config: { roles: [ROLES.STUDENT] } }];

/** Only students enroll - the matrix gives every other role a ❌ here. */
module.exports = {
  type: 'content-api',
  routes: [
    { method: 'GET', path: '/enrollments/me', handler: 'enrollment.me', config: { policies: studentOnly } },
    { method: 'POST', path: '/enrollments', handler: 'enrollment.create', config: { policies: studentOnly } },
  ],
};
