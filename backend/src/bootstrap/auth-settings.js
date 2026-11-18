'use strict';

/**
 * Users-permissions "advanced settings", kept in code instead of being clicked
 * together in the Strapi admin, so every environment behaves the same.
 *
 *   allow_register: false
 *     The plugin's own POST /auth/local/register would create an account with
 *     the generic "authenticated" role and skip our role rules. Sign-up goes
 *     through POST /account/register only.
 *
 *   email_reset_password
 *     The link inside the "forgot password" email. It must point at the Next.js
 *     page that collects the new password (frontend/src/app/reset-password).
 */
const syncAuthSettings = async (strapi) => {
  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });

  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
  const advanced = (await store.get({ key: 'advanced' })) || {};

  await store.set({
    key: 'advanced',
    value: {
      ...advanced,
      unique_email: true,
      allow_register: false,
      email_confirmation: false,
      email_reset_password: `${frontendUrl}/reset-password`,
    },
  });

  // Friendlier sender + copy for the reset email.
  const emailTemplates = (await store.get({ key: 'email' })) || {};
  const from = process.env.EMAIL_FROM || process.env.SMTP_USERNAME || 'no-reply@tanbirulacademy.local';

  if (emailTemplates.reset_password) {
    emailTemplates.reset_password.options = {
      ...emailTemplates.reset_password.options,
      from: { name: 'Tanbirul Academy', email: from },
      response_email: from,
      object: 'Reset your Tanbirul Academy password',
      message: [
        '<p>We received a request to reset your password.</p>',
        '<p>Use the link below to choose a new one:</p>',
        '<p><a href="<%= URL %>?code=<%= TOKEN %>">Reset my password</a></p>',
        '<p>If you did not ask for this, you can ignore this email.</p>',
        '<p>— Tanbirul Academy</p>',
      ].join('\n'),
    };
    await store.set({ key: 'email', value: emailTemplates });
  }
};

module.exports = { syncAuthSettings };
