'use strict';

const { ROLES, STAFF_ROLES } = require('../../../rbac/roles');

const roleGate = (roles) => [{ name: 'global::has-role', config: { roles } }];

module.exports = {
  type: 'content-api',
  routes: [
    {
      method: 'GET',
      path: '/quiz-attempts/me',
      handler: 'quiz-attempt.me',
      config: { policies: roleGate([ROLES.STUDENT]) },
    },
    {
      method: 'GET',
      path: '/quiz-attempts/course/:courseId',
      handler: 'quiz-attempt.byCourse',
      config: { policies: roleGate(STAFF_ROLES) },
    },
    {
      method: 'PUT',
      path: '/quiz-attempts/:id/grade',
      handler: 'quiz-attempt.grade',
      config: { policies: roleGate(STAFF_ROLES) },
    },
  ],
};
