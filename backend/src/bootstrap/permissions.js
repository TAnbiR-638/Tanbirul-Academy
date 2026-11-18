'use strict';

const { PERMISSIONS_BY_ROLE, DENIED_PLUGIN_ACTIONS } = require('../rbac/permissions');

/**
 * Pushes the permission matrix into the users-permissions tables on every boot.
 *
 * It syncs rather than only adding: any `api::*` permission that is not in the
 * matrix gets removed again. That way the Strapi permission grid can never
 * drift into granting more than src/rbac/permissions.js says - including after
 * somebody ticks an extra box in the admin UI by hand.
 *
 * Plugin-level actions (`plugin::*`) are added but not pruned, since the
 * users-permissions plugin owns those defaults - except the ones listed in
 * DENIED_PLUGIN_ACTIONS, which are removed from every role.
 */
const syncPermissions = async (strapi) => {
  const roleQuery = strapi.db.query('plugin::users-permissions.role');
  const permissionQuery = strapi.db.query('plugin::users-permissions.permission');

  const denied = await permissionQuery.findMany({ where: { action: { $in: DENIED_PLUGIN_ACTIONS } } });
  for (const permission of denied) {
    await permissionQuery.delete({ where: { id: permission.id } });
  }

  for (const [roleType, allowedActions] of Object.entries(PERMISSIONS_BY_ROLE)) {
    const role = await roleQuery.findOne({ where: { type: roleType } });
    if (!role) continue;

    const allowed = new Set(allowedActions);
    const current = await permissionQuery.findMany({ where: { role: { id: role.id } } });
    const currentActions = new Set(current.map((permission) => permission.action));

    for (const action of allowed) {
      if (currentActions.has(action)) continue;
      await permissionQuery.create({ data: { action, role: role.id } });
    }

    const stale = current.filter(
      (permission) => permission.action.startsWith('api::') && !allowed.has(permission.action)
    );

    for (const permission of stale) {
      await permissionQuery.delete({ where: { id: permission.id } });
    }
  }

  strapi.log.info('[tanbirul-academy] role permissions synced with the permission matrix');
};

module.exports = { syncPermissions };
