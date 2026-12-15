'use strict';

const { ROLES } = require('./roles');

/**
 * The permission matrix, written out as the exact API actions each role may
 * reach. On boot these are pushed into the users-permissions permission table
 * (src/bootstrap/permissions.js), so Strapi's own gate matches the spec.
 *
 * Two more layers sit on top of this:
 *   1. route policies  - `global::has-role` re-checks the role per route.
 *   2. controllers     - ownership checks ("own courses only", "own progress
 *                        only"), because a role alone cannot express those.
 *
 * A request has to clear all three to succeed.
 */

// Reading the catalogue and the published blog needs no account at all.
const PUBLIC_ACTIONS = [
  'api::course.course.find',
  'api::course.course.findOne',
  'api::blog-post.blog-post.find',
  'api::blog-post.blog-post.findOne',
  // Login + sign-up must be reachable while logged out.
  'plugin::users-permissions.auth.callback',
  'plugin::users-permissions.auth.connect',
  'api::account.account.register',
];

// Every signed-in user can read their own account and browse the catalogue.
const COMMON_AUTHENTICATED_ACTIONS = [
  ...PUBLIC_ACTIONS.filter((action) => action.startsWith('api::')),
  'api::account.account.me',
  'plugin::users-permissions.user.me',
];

const MANAGE_COURSE_ACTIONS = [
  'api::course.course.create',
  'api::course.course.update',
  'api::course.course.uploadCover',
  'api::course.course.delete',
  'api::course.course.mine',
  'api::lesson.lesson.findOne',
  'api::lesson.lesson.create',
  'api::lesson.lesson.update',
  'api::lesson.lesson.delete',
  'api::quiz.quiz.findByCourse',
  'api::quiz.quiz.upsert',
  'api::quiz.quiz.delete',
];

const VIEW_STUDENT_PROGRESS_ACTIONS = [
  'api::course.course.studentProgress',
  'api::quiz-attempt.quiz-attempt.byCourse',
  // Written answers are marked by the staff who may manage the course.
  'api::quiz-attempt.quiz-attempt.grade',
];

const MANAGE_BLOG_ACTIONS = [
  'api::blog-post.blog-post.mine',
  'api::blog-post.blog-post.findOneForEditor',
  'api::blog-post.blog-post.create',
  'api::blog-post.blog-post.update',
  'api::blog-post.blog-post.delete',
];

const ADMIN_PANEL_ACTIONS = [
  'api::admin-panel.admin-panel.stats',
  'api::admin-panel.admin-panel.users',
  'api::admin-panel.admin-panel.createUser',
  'api::admin-panel.admin-panel.updateUserRole',
  'api::admin-panel.admin-panel.deleteUser',
];

const STUDENT_ACTIONS = [
  'api::enrollment.enrollment.create',
  'api::enrollment.enrollment.me',
  'api::lesson.lesson.findOne',
  'api::lesson-progress.lesson-progress.complete',
  'api::lesson-progress.lesson-progress.uncomplete',
  'api::course.course.myProgress',
  'api::quiz.quiz.findByCourse',
  'api::quiz.quiz.submit',
  'api::quiz-attempt.quiz-attempt.me',
];

const PERMISSIONS_BY_ROLE = {
  public: PUBLIC_ACTIONS,

  [ROLES.ADMIN]: [
    ...COMMON_AUTHENTICATED_ACTIONS,
    ...MANAGE_COURSE_ACTIONS,
    ...VIEW_STUDENT_PROGRESS_ACTIONS,
    ...MANAGE_BLOG_ACTIONS,
    ...ADMIN_PANEL_ACTIONS,
  ],

  [ROLES.CONTENT_MANAGER]: [
    ...COMMON_AUTHENTICATED_ACTIONS,
    ...MANAGE_COURSE_ACTIONS,
    ...VIEW_STUDENT_PROGRESS_ACTIONS,
    ...MANAGE_BLOG_ACTIONS,
  ],

  // Same content actions as a Content Manager, but the controllers narrow every
  // one of them down to courses this instructor owns. No blog, no admin panel.
  [ROLES.INSTRUCTOR]: [
    ...COMMON_AUTHENTICATED_ACTIONS,
    ...MANAGE_COURSE_ACTIONS,
    ...VIEW_STUDENT_PROGRESS_ACTIONS,
  ],

  [ROLES.STUDENT]: [...COMMON_AUTHENTICATED_ACTIONS, ...STUDENT_ACTIONS],
};

/**
 * Plugin actions that must stay switched off even though the users-permissions
 * plugin enables them by default. They are removed on every boot.
 *
 * `auth.register` is the plugin's own sign-up (POST /auth/local/register). It
 * would create accounts with the generic "authenticated" role and bypass the
 * role rules of POST /account/register, so it is closed for everyone.
 */
const DENIED_PLUGIN_ACTIONS = ['plugin::users-permissions.auth.register'];

module.exports = { PERMISSIONS_BY_ROLE, DENIED_PLUGIN_ACTIONS };
