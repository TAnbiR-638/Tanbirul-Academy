'use strict';

const { ROLES, ALL_ROLES, ROLE_NAMES } = require('../../../rbac/roles');
const { userBrief } = require('../../../utils/dto');

const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';

const userQuery = () => strapi.db.query(USER_UID);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * The admin dashboard. Every route here is behind `has-role: [admin]`, so a
 * content manager, instructor or student gets a 403 from the server even if
 * they type the URL directly - the UI hiding the link is not the control.
 */
module.exports = {
  /** GET /admin-panel/stats - the numbers on the dashboard cards. */
  async stats(ctx) {
    const usersByRole = await Promise.all(
      ALL_ROLES.map(async (role) => ({
        role,
        label: ROLE_NAMES[role],
        count: await userQuery().count({ where: { role: { type: role } } }),
      }))
    );

    const [courses, lessons, enrollments, quizzes, attempts, publishedPosts, draftPosts] =
      await Promise.all([
        strapi.documents('api::course.course').count({}),
        strapi.documents('api::lesson.lesson').count({}),
        strapi.documents('api::enrollment.enrollment').count({}),
        strapi.documents('api::quiz.quiz').count({}),
        strapi.documents('api::quiz-attempt.quiz-attempt').count({}),
        strapi.documents('api::blog-post.blog-post').count({ filters: { status: 'published' } }),
        strapi.documents('api::blog-post.blog-post').count({ filters: { status: 'draft' } }),
      ]);

    return {
      data: {
        usersByRole,
        totalUsers: usersByRole.reduce((sum, entry) => sum + entry.count, 0),
        courses,
        lessons,
        enrollments,
        quizzes,
        quizAttempts: attempts,
        blogPosts: { published: publishedPosts, draft: draftPosts },
      },
    };
  },

  /** GET /admin-panel/users - the full user list with an optional search. */
  async users(ctx) {
    const search = typeof ctx.query.q === 'string' ? ctx.query.q.trim() : '';

    const where = search
      ? {
          $or: [
            { email: { $containsi: search } },
            { username: { $containsi: search } },
            { fullName: { $containsi: search } },
          ],
        }
      : {};

    const users = await userQuery().findMany({
      where,
      populate: { role: true },
      orderBy: { createdAt: 'desc' },
      limit: 500,
    });

    return {
      data: users.map((user) => ({
        ...userBrief(user),
        roleLabel: ROLE_NAMES[user.role?.type] ?? user.role?.name ?? 'No role',
        blocked: user.blocked,
        createdAt: user.createdAt,
      })),
    };
  },

  /**
   * POST /admin-panel/users  { fullName, email, password, role }
   * An admin adds an account directly - a new teacher, a student enrolled by
   * the school, another content manager. Unlike public sign-up, any of the four
   * roles may be given here, because only an admin can reach this route.
   */
  async createUser(ctx) {
    const body = ctx.request.body ?? {};

    const fullName = trimmed(body.fullName);
    const email = trimmed(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const roleType = trimmed(body.role);

    if (!fullName) return ctx.badRequest('A name is required');
    if (!EMAIL_PATTERN.test(email)) return ctx.badRequest('Enter a valid email address');
    if (password.length < 8) return ctx.badRequest('Password must be at least 8 characters');
    if (!ALL_ROLES.includes(roleType)) {
      return ctx.badRequest(`role must be one of: ${ALL_ROLES.join(', ')}`);
    }

    if (await userQuery().findOne({ where: { email } })) {
      return ctx.badRequest('An account with that email already exists');
    }

    const role = await strapi.db.query(ROLE_UID).findOne({ where: { type: roleType } });
    if (!role) return ctx.internalServerError('Roles are not set up yet');

    const baseUsername = email.split('@')[0];
    const usernameTaken = await userQuery().findOne({ where: { username: baseUsername } });

    const user = await strapi.plugin('users-permissions').service('user').add({
      username: usernameTaken ? `${baseUsername}-${Date.now().toString().slice(-4)}` : baseUsername,
      email,
      password,
      fullName,
      provider: 'local',
      confirmed: true,
      blocked: false,
      role: role.id,
    });

    ctx.status = 201;
    return {
      data: {
        ...userBrief({ ...user, role }),
        roleLabel: ROLE_NAMES[roleType],
        blocked: false,
        createdAt: user.createdAt,
      },
    };
  },

  /**
   * PUT /admin-panel/users/:id/role  { role }
   * An admin cannot change their own role - that is the one move that could
   * lock the platform out of having any admin at all.
   */
  async updateUserRole(ctx) {
    const actingAdmin = ctx.state.user;
    const targetId = Number(ctx.params.id);
    const nextRole = ctx.request.body?.role;

    if (!Number.isInteger(targetId)) return ctx.badRequest('Invalid user id');
    if (!ALL_ROLES.includes(nextRole)) {
      return ctx.badRequest(`role must be one of: ${ALL_ROLES.join(', ')}`);
    }
    if (targetId === actingAdmin.id) {
      return ctx.badRequest('You cannot change your own role');
    }

    const target = await userQuery().findOne({ where: { id: targetId }, populate: { role: true } });
    if (!target) return ctx.notFound('User not found');

    const role = await strapi.db.query(ROLE_UID).findOne({ where: { type: nextRole } });
    if (!role) return ctx.badRequest('That role does not exist');

    // Demoting the last remaining admin would leave nobody able to promote.
    if (target.role?.type === ROLES.ADMIN && nextRole !== ROLES.ADMIN) {
      const adminCount = await userQuery().count({ where: { role: { type: ROLES.ADMIN } } });
      if (adminCount <= 1) return ctx.badRequest('The platform must keep at least one admin');
    }

    const updated = await userQuery().update({
      where: { id: targetId },
      data: { role: role.id },
      populate: { role: true },
    });

    return { data: { ...userBrief(updated), roleLabel: ROLE_NAMES[nextRole] } };
  },

  /**
   * DELETE /admin-panel/users/:id
   * Learner records go with the user; authored content does not just vanish -
   * courses and posts are handed to the admin doing the deletion.
   */
  async deleteUser(ctx) {
    const actingAdmin = ctx.state.user;
    const targetId = Number(ctx.params.id);

    if (!Number.isInteger(targetId)) return ctx.badRequest('Invalid user id');
    if (targetId === actingAdmin.id) return ctx.badRequest('You cannot delete your own account');

    const target = await userQuery().findOne({ where: { id: targetId }, populate: { role: true } });
    if (!target) return ctx.notFound('User not found');

    if (target.role?.type === ROLES.ADMIN) {
      const adminCount = await userQuery().count({ where: { role: { type: ROLES.ADMIN } } });
      if (adminCount <= 1) return ctx.badRequest('The platform must keep at least one admin');
    }

    // Learner data is meaningless without the learner.
    for (const uid of [
      'api::lesson-progress.lesson-progress',
      'api::quiz-attempt.quiz-attempt',
      'api::enrollment.enrollment',
    ]) {
      const rows = await strapi.documents(uid).findMany({
        filters: { student: { id: targetId } },
        limit: 5000,
      });
      for (const row of rows) {
        await strapi.documents(uid).delete({ documentId: row.documentId });
      }
    }

    // Authored content is reassigned so students do not lose their courses.
    const ownedCourses = await strapi.documents('api::course.course').findMany({
      filters: { owner: { id: targetId } },
      limit: 1000,
    });
    for (const course of ownedCourses) {
      await strapi.documents('api::course.course').update({
        documentId: course.documentId,
        data: { owner: actingAdmin.id },
      });
    }

    const ownedPosts = await strapi.documents('api::blog-post.blog-post').findMany({
      filters: { author: { id: targetId } },
      limit: 1000,
    });
    for (const post of ownedPosts) {
      await strapi.documents('api::blog-post.blog-post').update({
        documentId: post.documentId,
        data: { author: actingAdmin.id },
      });
    }

    await userQuery().delete({ where: { id: targetId } });

    return {
      data: {
        id: targetId,
        deleted: true,
        reassignedCourses: ownedCourses.length,
        reassignedPosts: ownedPosts.length,
      },
    };
  },
};
