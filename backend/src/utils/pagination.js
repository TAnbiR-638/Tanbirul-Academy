'use strict';

const MAX_PAGE = 100000;
const MAX_PAGE_SIZE = 50;

const clampInt = (value, fallback, max) =>
  Math.min(max, Math.max(1, Math.floor(Number(value)) || fallback));

/** Whole, in-range paging numbers from whatever the query string contained. */
const pageParams = (query, defaultPageSize) => ({
  page: clampInt(query.page, 1, MAX_PAGE),
  pageSize: clampInt(query.pageSize, defaultPageSize, MAX_PAGE_SIZE),
});

module.exports = { pageParams };
