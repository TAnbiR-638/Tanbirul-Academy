# Database migrations

Strapi owns the schema: every table and column here is created from the
`schema.json` files under `src/api/*/content-types/`, and Strapi syncs them on
boot. So these files are **data** migrations, not DDL - they repair or backfill
rows that an older shape of the data left behind.

Strapi runs every file in this folder once, in filename order, during boot, and
records the ones it has run in the `strapi_migrations` table. A file is never
re-run, so each one must be safe to run against data it has already touched.

## Rules every migration here follows

1. **Guard on the tables existing.** Migrations can run before Strapi has
   created a table (a brand new database, a newly added content type), so each
   one returns early rather than throwing.
2. **Only touch rows that need it.** Every statement is filtered to the broken
   rows, so running it on healthy data is a no-op.
3. **Cross-dialect.** Written with the Knex query builder rather than raw SQL,
   because the same file has to run on SQLite locally and Postgres in
   production.
4. **No `down`.** Strapi only ever calls `up`. `down` is present and empty so
   the file shape is not misleading.

On a fresh database seeded by `src/bootstrap/seed.js` all three migrations find
nothing to do and complete instantly. That is the expected result - they exist
for databases that predate the current shape.

## What each one does

| File | Repairs |
| --- | --- |
| `...00.00.01.backfill-lesson-progress-course.js` | Completion rows missing the denormalised course link, which would be invisible to every progress query |
| `...00.00.02.backfill-blog-post-published-date.js` | Published posts with no publish date, which sort to the bottom of the blog |
| `...00.00.03.backfill-missing-slugs.js` | Courses and posts with an empty slug, which are unreachable by URL |

## Adding one

Create a file named `<sortable-timestamp>.<what-it-does>.js`:

```js
'use strict';

module.exports = {
  async up(knex) {
    if (!(await knex.schema.hasTable('some_table'))) return;
    // ...only touch the rows that are wrong
  },

  async down() {},
};
```

Then restart the backend. Check it ran with:

```sql
select name, time from strapi_migrations order by time desc;
```

## Moving data between databases

Migrations do not move data between engines - Strapi's own transfer does.
To copy a local SQLite database into the deployed Postgres one:

```bash
# in backend/, with the remote URL and a transfer token from the Strapi admin panel
npx strapi transfer --to https://your-backend.up.railway.app/admin
```

`npx strapi export` and `npx strapi import` do the same thing through a file if
you would rather not connect the two directly.
