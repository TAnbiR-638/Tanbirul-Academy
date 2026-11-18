'use strict';

const { ensureRoles } = require('./bootstrap/roles');
const { syncPermissions } = require('./bootstrap/permissions');
const { seed } = require('./bootstrap/seed');
const { syncAuthSettings } = require('./bootstrap/auth-settings');

module.exports = {
  register() {},

  /**
   * Boot order matters: the roles have to exist before permissions can be
   * attached to them, and both have to exist before a user can be created with
   * a role. Every step is idempotent, so this runs safely on every restart.
   */
  async bootstrap({ strapi }) {
    await ensureRoles(strapi);
    await syncPermissions(strapi);
    await syncAuthSettings(strapi);
    await seed(strapi);
  },
};
