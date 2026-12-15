const { MAX_UPLOAD_BYTES } = require('../src/utils/image-upload');

module.exports = ({ env }) => [
  'strapi::logger',
  'strapi::errors',
  { name: 'global::visitor-ip', config: { secret: env('PROXY_SECRET', '') } },
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': ["'self'", 'data:', 'blob:', 'res.cloudinary.com'],
          'media-src': ["'self'", 'data:', 'blob:', 'res.cloudinary.com'],
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      // Only the deployed Next.js app (and localhost during dev) may call the API.
      origin: env.array('CORS_ORIGINS', ['http://localhost:3000']),
      headers: ['Content-Type', 'Authorization', 'Origin', 'Accept'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  {
    name: 'strapi::body',
    // Storage limit: anything larger is refused with 413 (Strapi allows 200 MB).
    config: { formidable: { maxFileSize: MAX_UPLOAD_BYTES } },
  },
  'global::reject-null-bytes',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];
