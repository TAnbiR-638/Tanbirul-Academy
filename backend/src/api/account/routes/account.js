'use strict';

module.exports = {
  type: 'content-api',
  routes: [
    // Sign-up has to work while logged out.
    { method: 'POST', path: '/account/register', handler: 'account.register', config: { auth: false } },
    // Any signed-in role may read its own profile.
    { method: 'GET', path: '/account/me', handler: 'account.me' },
  ],
};
