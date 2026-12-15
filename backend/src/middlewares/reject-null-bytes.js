'use strict';

/**
 * Postgres cannot store the NUL character: a query carrying one fails, and
 * inside a transaction that failure can take the whole process down. No real
 * input contains it, so such a request is refused before it reaches a controller.
 */
module.exports = () => async (ctx, next) => {
  const inUrl = /%00/.test(ctx.url);
  const inBody = ctx.request.body !== undefined && hasNullByte(ctx.request.body);

  if (inUrl || inBody) return ctx.badRequest('The request contains an invalid character');
  return next();
};

const hasNullByte = (value) => {
  if (typeof value === 'string') return value.includes('\0');
  if (value === null || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, entry]) => key.includes('\0') || hasNullByte(entry));
};
