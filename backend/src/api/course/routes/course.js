'use strict';

const { ROLES, STAFF_ROLES } = require('../../../rbac/roles');

const roleGate = (roles) => [{ name: 'global::has-role', config: { roles } }];

const staffOnly = roleGate(STAFF_ROLES);
const studentOnly = roleGate([ROLES.STUDENT]);

/**
 * Routes are written out by hand instead of using the core router so that the
 * role gate is visible next to every single endpoint. Static paths are declared
 * before `/:idOrSlug` because Koa matches in order.
 */
module.exports = {
  type: 'content-api',
  routes: [
    // ---- public ------------------------------------------------------------
    { method: 'GET', path: '/courses', handler: 'course.find', config: { auth: false } },

    // ---- staff -------------------------------------------------------------
    { method: 'GET', path: '/courses/mine', handler: 'course.mine', config: { policies: staffOnly } },
    { method: 'POST', path: '/courses', handler: 'course.create', config: { policies: staffOnly } },

    // ---- public ------------------------------------------------------------
    { method: 'GET', path: '/courses/:idOrSlug', handler: 'course.findOne', config: { auth: false } },

    // ---- staff (ownership re-checked in the controller) ---------------------
    { method: 'PUT', path: '/courses/:idOrSlug', handler: 'course.update', config: { policies: staffOnly } },
    { method: 'DELETE', path: '/courses/:idOrSlug', handler: 'course.delete', config: { policies: staffOnly } },
    {
      method: 'POST',
      path: '/courses/:idOrSlug/cover',
      handler: 'course.uploadCover',
      config: { policies: staffOnly },
    },
    {
      method: 'GET',
      path: '/courses/:idOrSlug/progress',
      handler: 'course.studentProgress',
      config: { policies: staffOnly },
    },

    // ---- student -----------------------------------------------------------
    {
      method: 'GET',
      path: '/courses/:idOrSlug/my-progress',
      handler: 'course.myProgress',
      config: { policies: studentOnly },
    },
  ],
};
