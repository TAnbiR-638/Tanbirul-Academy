'use strict';

const MAX_DB_INT = 2147483647;

/** A number Postgres can look up in an integer id column; anything bigger is an error there. */
const isDbId = (value) => Number.isInteger(value) && value > 0 && value <= MAX_DB_INT;

module.exports = { isDbId };
