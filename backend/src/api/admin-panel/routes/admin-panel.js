'use strict';

const { ROLES } = require('../../../rbac/roles');

const adminOnly = [{ name: 'global::has-role', config: { roles: [ROLES.ADMIN] } }];

module.exports = {
  type: 'content-api',
  routes: [
    { method: 'GET', path: '/admin-panel/stats', handler: 'admin-panel.stats', config: { policies: adminOnly } },
    { method: 'GET', path: '/admin-panel/users', handler: 'admin-panel.users', config: { policies: adminOnly } },
    { method: 'POST', path: '/admin-panel/users', handler: 'admin-panel.createUser', config: { policies: adminOnly } },
    {
      method: 'PUT',
      path: '/admin-panel/users/:id/role',
      handler: 'admin-panel.updateUserRole',
      config: { policies: adminOnly },
    },
    {
      method: 'DELETE',
      path: '/admin-panel/users/:id',
      handler: 'admin-panel.deleteUser',
      config: { policies: adminOnly },
    },
  ],
};
