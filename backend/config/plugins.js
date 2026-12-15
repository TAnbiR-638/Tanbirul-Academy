const { passwordProblem } = require('../src/utils/account-rules');

/**
 * Plugin configuration.
 *
 * Every external service has a local fallback, so the project boots with zero
 * accounts to create:
 *   - email:  any SMTP server. Locally that is Mailpit from docker-compose
 *             (localhost:1025, no auth, UI on http://localhost:8025).
 *   - upload: Cloudinary when CLOUDINARY_NAME is set, Strapi's local disk
 *             provider otherwise.
 */
module.exports = ({ env }) => {
  const smtpUser = env('SMTP_USERNAME', '');
  const smtpPort = env.int('SMTP_PORT', 1025);
  const emailFrom = env('EMAIL_FROM', smtpUser || 'no-reply@tanbirulacademy.local');

  const useCloudinary = Boolean(env('CLOUDINARY_NAME', ''));

  return {
    'users-permissions': {
      config: {
        jwt: {
          expiresIn: env('JWT_EXPIRES_IN', '7d'),
        },
        // Resetting a password follows the same rules as choosing one at sign-up.
        validationRules: {
          validatePassword: (password) => passwordProblem(password) === null,
        },
        // fullName is the only profile field we added to the user model.
        register: {
          allowedFields: ['fullName'],
        },
      },
    },

    email: {
      config: {
        provider: 'nodemailer',
        providerOptions: {
          host: env('SMTP_HOST', 'localhost'),
          port: smtpPort,
          // 465 is implicit TLS; 587/1025 upgrade (or not) via STARTTLS.
          secure: env.bool('SMTP_SECURE', smtpPort === 465),
          // Mailpit and most local relays accept mail without credentials.
          ...(smtpUser ? { auth: { user: smtpUser, pass: env('SMTP_PASSWORD', '') } } : {}),
        },
        settings: {
          defaultFrom: emailFrom,
          defaultReplyTo: emailFrom,
        },
      },
    },

    ...(useCloudinary
      ? {
          upload: {
            config: {
              provider: 'cloudinary',
              providerOptions: {
                cloud_name: env('CLOUDINARY_NAME'),
                api_key: env('CLOUDINARY_KEY'),
                api_secret: env('CLOUDINARY_SECRET'),
              },
              actionOptions: {
                upload: {},
                uploadStream: {},
                delete: {},
              },
            },
          },
        }
      : {}),
  };
};
