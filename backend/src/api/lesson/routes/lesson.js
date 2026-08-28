'use strict';

const { ROLES, STAFF_ROLES } = require('../../../rbac/roles');

const roleGate = (roles) => [{ name: 'global::has-role', config: { roles } }];

const staffOnly = roleGate(STAFF_ROLES);
const anySignedIn = roleGate([...STAFF_ROLES, ROLES.STUDENT]);

module.exports = {
  type: 'content-api',
  routes: [
    // Enrollment / ownership is checked inside the controller.
    { method: 'GET', path: '/lessons/:documentId', handler: 'lesson.findOne', config: { policies: anySignedIn } },

    { method: 'POST', path: '/lessons', handler: 'lesson.create', config: { policies: staffOnly } },
    { method: 'PUT', path: '/lessons/:documentId', handler: 'lesson.update', config: { policies: staffOnly } },
    { method: 'DELETE', path: '/lessons/:documentId', handler: 'lesson.delete', config: { policies: staffOnly } },
  ],
};
