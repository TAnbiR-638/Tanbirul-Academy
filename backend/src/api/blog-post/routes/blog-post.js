'use strict';

const { ROLES } = require('../../../rbac/roles');

/** Only Admin and Content Manager touch the blog - see the permission matrix. */
const blogStaff = [
  { name: 'global::has-role', config: { roles: [ROLES.ADMIN, ROLES.CONTENT_MANAGER] } },
];

module.exports = {
  type: 'content-api',
  routes: [
    // ---- public ------------------------------------------------------------
    { method: 'GET', path: '/blog-posts', handler: 'blog-post.find', config: { auth: false } },

    // ---- editor (declared before /:idOrSlug so the literal paths win) -------
    { method: 'GET', path: '/blog-posts/mine', handler: 'blog-post.mine', config: { policies: blogStaff } },
    {
      method: 'GET',
      path: '/blog-posts/editor/:idOrSlug',
      handler: 'blog-post.findOneForEditor',
      config: { policies: blogStaff },
    },
    { method: 'POST', path: '/blog-posts', handler: 'blog-post.create', config: { policies: blogStaff } },

    // ---- public ------------------------------------------------------------
    { method: 'GET', path: '/blog-posts/:idOrSlug', handler: 'blog-post.findOne', config: { auth: false } },

    // ---- editor ------------------------------------------------------------
    {
      method: 'PUT',
      path: '/blog-posts/:idOrSlug',
      handler: 'blog-post.update',
      config: { policies: blogStaff },
    },
    {
      method: 'DELETE',
      path: '/blog-posts/:idOrSlug',
      handler: 'blog-post.delete',
      config: { policies: blogStaff },
    },
  ],
};
