'use strict';

const { ROLES } = require('../../../rbac/roles');

const studentOnly = [{ name: 'global::has-role', config: { roles: [ROLES.STUDENT] } }];

module.exports = {
  type: 'content-api',
  routes: [
    {
      method: 'POST',
      path: '/lesson-progresses/complete',
      handler: 'lesson-progress.complete',
      config: { policies: studentOnly },
    },
    {
      method: 'POST',
      path: '/lesson-progresses/uncomplete',
      handler: 'lesson-progress.uncomplete',
      config: { policies: studentOnly },
    },
  ],
};
