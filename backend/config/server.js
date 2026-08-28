module.exports = ({ env }) => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  // Railway serves the app behind its own proxy, so Strapi needs the public
  // URL to build correct absolute links and to trust X-Forwarded-* headers.
  url: env('PUBLIC_URL', undefined),
  proxy: env.bool('IS_PROXIED', false),
  app: {
    keys: env.array('APP_KEYS'),
  },
});
