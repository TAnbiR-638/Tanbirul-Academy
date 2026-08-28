'use strict';

/**
 * The four LMS roles. These strings are the `type` of the users-permissions
 * roles created on boot (see src/bootstrap/roles.js) and they are the only
 * role identifiers used anywhere in the backend or the frontend.
 */
const ROLES = {
  ADMIN: 'admin',
  CONTENT_MANAGER: 'content_manager',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

const ROLE_NAMES = {
  [ROLES.ADMIN]: 'Admin',
  [ROLES.CONTENT_MANAGER]: 'Content Manager',
  [ROLES.INSTRUCTOR]: 'Instructor',
  [ROLES.STUDENT]: 'Student',
};

const ALL_ROLES = Object.values(ROLES);

/** Roles that may create/curate content. Students are never in this list. */
const STAFF_ROLES = [ROLES.ADMIN, ROLES.CONTENT_MANAGER, ROLES.INSTRUCTOR];

/** Roles with platform-wide content reach (no ownership restriction). */
const PLATFORM_ROLES = [ROLES.ADMIN, ROLES.CONTENT_MANAGER];

/**
 * Roles a visitor is allowed to pick on the public sign-up form.
 * admin and content_manager are deliberately excluded - only an existing admin
 * can grant those, from the admin panel. Otherwise anyone could self-promote.
 */
const SELF_SIGNUP_ROLES = [ROLES.STUDENT, ROLES.INSTRUCTOR];

module.exports = {
  ROLES,
  ROLE_NAMES,
  ALL_ROLES,
  STAFF_ROLES,
  PLATFORM_ROLES,
  SELF_SIGNUP_ROLES,
};
