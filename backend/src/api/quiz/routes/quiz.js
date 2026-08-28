'use strict';

const { ROLES, STAFF_ROLES } = require('../../../rbac/roles');

const roleGate = (roles) => [{ name: 'global::has-role', config: { roles } }];

const staffOnly = roleGate(STAFF_ROLES);
const studentOnly = roleGate([ROLES.STUDENT]);
const anySignedIn = roleGate([...STAFF_ROLES, ROLES.STUDENT]);

/** A quiz always belongs to exactly one course, so it is addressed through it. */
module.exports = {
  type: 'content-api',
  routes: [
    {
      method: 'GET',
      path: '/courses/:courseId/quiz',
      handler: 'quiz.findByCourse',
      config: { policies: anySignedIn },
    },
    {
      method: 'PUT',
      path: '/courses/:courseId/quiz',
      handler: 'quiz.upsert',
      config: { policies: staffOnly },
    },
    {
      method: 'DELETE',
      path: '/courses/:courseId/quiz',
      handler: 'quiz.delete',
      config: { policies: staffOnly },
    },
    {
      method: 'POST',
      path: '/courses/:courseId/quiz/submit',
      handler: 'quiz.submit',
      config: { policies: studentOnly },
    },
  ],
};
