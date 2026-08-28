'use strict';

const { ALL_ROLES, ROLE_NAMES } = require('../rbac/roles');

const DESCRIPTIONS = {
  admin: 'Full control of the platform, including users and their roles.',
  content_manager: 'Creates and manages courses, lessons, quizzes and blog posts.',
  instructor: 'Manages the lessons and quizzes of their own courses.',
  student: 'Enrolls in courses, views lessons, takes quizzes, tracks progress.',
};

/**
 * The four LMS roles are created in code, not clicked together in the admin UI,
 * so a fresh database (a new Railway deploy, a teammate cloning the repo) always
 * comes up with exactly the same roles.
 */
const ensureRoles = async (strapi) => {
  const roleQuery = strapi.db.query('plugin::users-permissions.role');
  const created = [];

  for (const type of ALL_ROLES) {
    const existing = await roleQuery.findOne({ where: { type } });
    if (existing) continue;

    await roleQuery.create({
      data: { name: ROLE_NAMES[type], description: DESCRIPTIONS[type], type },
    });
    created.push(type);
  }

  if (created.length) {
    strapi.log.info(`[tanbirul-academy] created roles: ${created.join(', ')}`);
  }
};

module.exports = { ensureRoles };
