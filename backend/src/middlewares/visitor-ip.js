'use strict';

const { createHash, timingSafeEqual } = require('node:crypto');
const { isIP } = require('node:net');

const sha256 = (value) => createHash('sha256').update(value).digest();

/**
 * Gives each website visitor their own login rate limit.
 *
 * The browser never calls Strapi directly, so every sign-in arrives from the
 * Next.js server and Strapi would count all visitors as one client. Next.js
 * therefore sends the visitor's address in X-Visitor-IP. Anybody could send that
 * header, so it only counts together with the secret both servers share;
 * otherwise the request keeps the address it came from.
 */
module.exports = (config) => {
  const secret = config.secret ? sha256(config.secret) : null;

  return async (ctx, next) => {
    const visitorIp = ctx.get('x-visitor-ip');
    if (secret && isIP(visitorIp) && timingSafeEqual(sha256(ctx.get('x-proxy-secret')), secret)) {
      ctx.request.ip = visitorIp;
    }
    return next();
  };
};
