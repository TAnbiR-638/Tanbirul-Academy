'use strict';

const { ROLES, PLATFORM_ROLES } = require('../rbac/roles');

const roleOf = (user) => user?.role?.type ?? null;

const isAdmin = (user) => roleOf(user) === ROLES.ADMIN;
const isInstructor = (user) => roleOf(user) === ROLES.INSTRUCTOR;
const isStudent = (user) => roleOf(user) === ROLES.STUDENT;

/** Admin + Content Manager act across the whole platform. */
const hasPlatformReach = (user) => PLATFORM_ROLES.includes(roleOf(user));

/**
 * Course ownership rule straight out of the matrix:
 *   Admin / Content Manager -> any course
 *   Instructor              -> only courses they own
 *   Student                 -> never
 * `course.owner` must be populated by the caller.
 */
const canManageCourse = (user, course) => {
  if (!user || !course) return false;
  if (hasPlatformReach(user)) return true;
  if (isInstructor(user)) return course.owner?.id === user.id;
  return false;
};

/**
 * Blog rule: Admin controls every post, a Content Manager controls the posts
 * they authored. Instructors and students have no write access at all.
 */
const canManageBlogPost = (user, post) => {
  if (!user || !post) return false;
  if (isAdmin(user)) return true;
  if (roleOf(user) === ROLES.CONTENT_MANAGER) return post.author?.id === user.id;
  return false;
};

module.exports = {
  roleOf,
  isAdmin,
  isInstructor,
  isStudent,
  hasPlatformReach,
  canManageCourse,
  canManageBlogPost,
};
