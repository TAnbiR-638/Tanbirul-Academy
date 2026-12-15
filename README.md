# Tanbirul Academy

A Learning Management System with four roles, course and lesson management, enrollment,
per-student progress tracking, auto-graded quizzes, an admin panel and a blog.

<img width="1796" height="867" alt="image" src="https://github.com/user-attachments/assets/dcc6c1df-6e37-4fcf-8fc1-e8da475e009c" />

| | |
| --- | --- |
| Live app (Vercel) | _add the deployed URL here_ |
| Live API (Railway) | _add the deployed URL here_ |

---

## Stack

Exactly the two pieces the brief mandates, and nothing else.

| Layer | Technology |
| --- | --- |
| Frontend | **Next.js 15** (App Router, React 19, TypeScript), deployed on **Vercel** |
| Backend / CMS | **Strapi 5** (JavaScript), deployed on **Railway** |
| Database | Postgres (Docker locally, Railway in production); SQLite as a zero-setup fallback |
| Local services | Docker Compose: Postgres + Mailpit (catches password-reset emails) |
| Styling | Tailwind CSS |

Few runtime dependencies: the frontend ships `next`, `react`, `react-dom` and `next-themes`
(light/dark toggle), and the backend ships Strapi, its official email and upload providers,
and database drivers. There is no separate API layer, state library, ORM, auth library,
component library or test framework.

## Repository layout

```
backend/                 Strapi 5 application
  src/
    api/                 One folder per content type: schema, routes, controller, service
      account/           Registration with role selection, /account/me
      admin-panel/       Stats, user list, role assignment, user deletion (Admin only)
      blog-post/         Public list + drafts visible only to their editors
      course/            Catalogue, staff library, student progress
      lesson/            Ordered lessons inside a course
      enrollment/        Student <-> course links
      lesson-progress/   One row per completed lesson - the source of every percentage
      quiz/              One quiz per course, plus the auto-grader
      quiz-attempt/      Stored results, viewable later
    rbac/                roles.js and permissions.js - the permission matrix as data
    bootstrap/           Creates the roles, syncs the matrix, seeds the first admin
    policies/has-role.js The route-level role gate
    utils/               Ownership helpers, response DTOs, populate presets, slugify
  config/                server, database, middlewares, plugins
  database/migrations/   Data repairs Strapi runs once each on boot (see below)

frontend/                Next.js application
  src/
    app/                 Routes (Server Components)
      (public)           /, /courses, /courses/[slug], /blog, /blog/[slug], /login, /register
      my-courses/        Student: enrolled courses with progress
      my-results/        Student: past quiz attempts
      learn/[slug]/      Student: lesson player, lesson pages, quiz
      manage/            Staff: courses, lessons, quizzes, student progress, blog
      admin/             Admin: statistics, users and roles
    actions/             Server Actions - the only place the browser can mutate data
    components/          Presentational + form components
    lib/                 api client, session, data readers, role helpers, formatters
    middleware.ts        Cheap signed-in/out redirect (not the security boundary)

scripts/                 API test suite + PowerShell smoke tests (see "Verifying it works")
docker-compose.yml       Local Postgres + Mailpit; full stack with --profile app
backend/Dockerfile       Strapi image (used by compose and by Railway)
frontend/Dockerfile      Next.js standalone image (compose only; Vercel builds its own)
```

---

## Running it locally

Requires Node.js 18-22 (Strapi 5's supported range), npm, and Docker Desktop.

### 0. Services (Docker) - Postgres + Mailpit

```bash
docker compose up -d
```

| Service | Address | Notes |
| --- | --- | --- |
| Postgres 16 | `localhost:5433` | db `tanbirul_academy`, user/password `strapi` / `strapi`. Port 5433 so it never collides with a Postgres you already run. |
| Mailpit | http://localhost:8025 | Inbox for every email the backend sends (password resets). SMTP on `localhost:1025`. |

Data lives in the `pgdata` volume. `docker compose down` keeps it; `docker compose down -v`
wipes it (the next backend boot re-seeds).

> No Docker? In `backend/.env` switch to the commented SQLite block
> (`DATABASE_CLIENT=sqlite`). Everything except the reset-password email works the same.

### 1. Backend (Strapi) - port 1337

```bash
cd backend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run develop
```

Fill in the secrets in `.env` before the first boot. Each one can be generated with:

```bash
node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"
```

`APP_KEYS` wants four comma-separated values; the rest want one each.

On first boot the backend:

1. syncs its schema (Strapi generates the tables from the content-type definitions),
2. runs any unapplied file in `database/migrations/`,
3. creates the four LMS roles (`admin`, `content_manager`, `instructor`, `student`),
4. writes the permission matrix from `src/rbac/permissions.js` into Strapi's permission table,
5. pins the auth settings (`src/bootstrap/auth-settings.js`): the plugin's own
   `/auth/local/register` is closed, and the reset-password email links to
   `FRONTEND_URL/reset-password`,
6. creates the first Admin account (there would otherwise be no way in, since only an
   Admin can grant the Admin role),
7. seeds demo courses, lessons, quizzes and blog posts when `SEED_DEMO_DATA=true`.

The seed is idempotent: the admin is only created when no admin exists, and the demo
content only when there are no courses.

Strapi's own admin UI is at http://localhost:1337/admin if you want to inspect the data.
It is not part of the product - the LMS admin panel is the Next.js `/admin` route.

### Whole stack in Docker (optional)

Runs Postgres, Mailpit, Strapi and Next.js as containers - the closest thing to the
deployed setup. Needs `backend/.env` to exist (for the secrets); the compose file
overrides its database and SMTP addresses with the container ones.

```bash
docker compose --profile app up -d --build
```

Stop the host-run `npm run develop` / `npm run dev` first - the containers use ports
1337 and 3000.

### Database migrations

Strapi owns the schema, so `backend/database/migrations/` holds **data** migrations only -
repairs for rows that a schema sync cannot fix by itself:

| Migration                             | Repairs                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `...01.backfill-lesson-progress-course` | Progress rows with no `course` link, from before the link was denormalized |
| `...02.backfill-blog-post-published-date` | Published posts with an empty `publishedDate`                          |
| `...03.backfill-missing-slugs`         | Courses and blog posts with an empty `slug`                              |

Strapi runs each file once, in filename order, and records it in the `strapi_migrations`
table - there is no separate migrate command. To see what has run:

```sql
select name, time from strapi_migrations order by time desc;
```

Every file guards on the tables existing, only touches rows that are actually broken, and
uses Knex query building rather than raw SQL so it behaves the same on SQLite and Postgres.
`backend/database/migrations/README.md` covers the conventions and how to add one.

### 2. Frontend (Next.js) - port 3000

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

To give each visitor their own login rate limit locally too, put the same `PROXY_SECRET` in
`backend/.env` and `frontend/.env.local`.

`STRAPI_URL` defaults to `http://localhost:1337`, so no `.env.local` is needed for local
development. Create one from `.env.example` if your backend runs elsewhere.

### Forgot password, locally

`/forgot-password` sends a real email through SMTP. Locally it lands in Mailpit - open
http://localhost:8025, click the link, and `/reset-password` sets the new password.

### Demo accounts

Seeded when `SEED_DEMO_DATA=true`:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@tanbirulacademy.com` | `Admin12345` |
| Content Manager | `manager@tanbirulacademy.com` | `Manager12345` |
| Instructor | `instructor@tanbirulacademy.com` | `Teach12345` |
| Student | `student@tanbirulacademy.com` | `Learn12345` |
| Student (second) | `student2@tanbirulacademy.com` | `Learn12345` |

Both students are enrolled in the same course and only the first has completed a lesson,
so the progress screens visibly show per-student numbers rather than a shared course
counter. New sign-ups may choose Student or Instructor; the Content Manager and Admin
roles can only be granted by an Admin from `/admin/users`, where an Admin can also add
accounts directly (a new teacher, a student, another manager) with any role.

---

## Roles and permissions

| Capability | Admin | Content Manager | Instructor | Student |
| --- | :---: | :---: | :---: | :---: |
| Manage users and roles (add, change role, delete) | yes | no | no | no |
| Create / edit / delete courses | yes (any) | yes (any) | own only | no |
| Create / edit / delete lessons | yes (any) | yes (any) | own courses | no |
| Create / edit / delete quizzes | yes (any) | yes (any) | own courses | no |
| Mark written exam answers | yes (any) | yes (any) | own courses | no |
| View student progress | all students | all students | own courses | own only |
| Write and manage blog posts | yes | yes | no | no |
| Enroll in courses | no | no | no | yes |
| Take quizzes | no | no | no | yes |

### How it is enforced

Hiding a button is not access control, so every rule is enforced on the backend and a
request has to clear three independent layers:

1. **Permission matrix** - `backend/src/rbac/permissions.js` lists the exact API actions
   each role may reach. `src/bootstrap/permissions.js` writes it into Strapi's
   users-permissions table on every boot, so the database matches the file.
2. **Route policy** - each route declares `policies: ['global::has-role', ...]` with the
   roles it accepts (`backend/src/policies/has-role.js`). A Student calling
   `POST /api/courses` is rejected before the controller runs.
3. **Controller ownership check** - a role cannot express "own courses only", so the
   controllers re-read the record and compare owners (`backend/src/utils/authz.js`).
   An Instructor editing someone else's course is refused even though their role is
   allowed to edit courses.

On the frontend, the `ta_token` JWT lives in an **httpOnly cookie**. Every Strapi call is
made from a Server Component or a Server Action - the browser never holds the token and
never talks to Strapi directly. `middleware.ts` only checks whether a cookie exists so
that signed-out visitors are redirected quickly; each page then re-checks the role
server-side via `requireRole()`.

---

## Features

### Core requirements

- **Authentication with role selection.** `/register` lets a visitor sign up as a Student
  or an Instructor; `/login` signs in. The backend re-validates the requested role, so a
  crafted request cannot self-assign Admin.
- **Role-based protected routes.** Enforced on the backend as described above, not by
  hiding UI. Each role also lands on its own home: Admin -> `/admin`, Content Manager and
  Instructor -> `/manage`, Student -> `/my-courses`.
- **Course management.** Create, edit and delete courses with a title, description and
  cover image; add, reorder, edit and delete lessons inside a course. The cover is a
  PNG, JPG or WebP picked from the device (2 MB at most) or a link. The backend checks the
  file's own bytes rather than its name, and deletes the old file when a cover is replaced
  or removed or its course is deleted, so each course stores at most one cover.
- **Enrollment.** Students enroll from a course page. Enrolled courses live on a separate
  **My Courses** page, apart from the public catalogue.
- **Lessons viewed in sequence.** The course player lists lessons in order, marks which
  are done, and each lesson page carries previous/next navigation.

### Differentiators

- **Progress tracking.** Every completed lesson is one row of
  `(student, lesson, course, completedAt)`. The percentage is *derived* on read, never
  stored - so it cannot drift when a lesson is added or deleted, when a request is
  retried, or when two tabs submit at once. Because it is stored in Strapi and not in
  local state, it survives refreshes and sign-outs, and it is genuinely per student per
  course. A completion row whose lesson has since been deleted is ignored, so the
  percentage can never exceed 100. The logic lives in one service
  (`backend/src/api/lesson-progress/services/lesson-progress.js`), so the number a student
  sees and the number their instructor sees are computed by the same code.
- **Quiz / exam with MCQ and written questions.** Each question is either multiple choice
  or written. MCQ questions have up to four options and an optional answer explanation,
  which students see only in the review after submitting. Students receive the
  quiz with `correctIndex` stripped out (`quizForStudent` in `backend/src/utils/dto.js`),
  submit only the option indexes they picked, and the comparison happens on the server
  against the quiz read fresh from the database - a score cannot be forged. The result is
  immediate, with a per-question review, and every attempt is stored in `quiz-attempt`
  and viewable later on **My Results**. Staff see attempt scores on their course's
  student list.
- **Written answers, marked by staff.** A written answer is stored as *awaiting review*;
  the attempt's status is `pending_review` and it has no pass/fail verdict yet. On the
  course's **Grading** tab, the course owner (or an Admin / Content Manager) marks each
  written answer right or wrong with optional feedback, next to the model answer that
  only staff can see. The score is recomputed from every row on the server
  (`backend/src/utils/grading.js`), so a marker cannot change an MCQ grade. The student
  sees the final score and the feedback on **My Results**.
- **Admin panel.** `/admin` shows platform statistics (users, users by role, courses,
  lessons, enrollments, quizzes, quiz attempts, published vs draft posts), all counted by
  Strapi so the dashboard cannot drift from the database. `/admin/users` lists every
  account with search, adds new accounts with any role, changes anyone's role, and
  deletes accounts. Strapi refuses to let
  an admin change or delete their own account or remove the last admin. Admins also see
  every course and every blog post through the shared staff area.
- **Blog.** Admins and Content Managers write, edit, publish, unpublish and delete posts.
  Drafts are filtered out of the public query **on the server**, so an unpublished post is
  absent from `/blog` and returns 404 by slug - it is not merely hidden in the UI.

---

## API surface

All paths are prefixed with `/api`. "Staff" means Admin, Content Manager or Instructor.

| Method | Path | Who |
| --- | --- | --- |
| `POST` | `/auth/local` | public (login, Strapi plugin route) |
| `POST` | `/auth/forgot-password`, `/auth/reset-password` | public (Strapi plugin routes) |
| `POST` | `/account/register` | public (sign-up with role selection) |
| `GET` | `/account/me` | any signed-in user |
| `GET` | `/courses`, `/courses/:idOrSlug` | public |
| `GET` | `/courses/mine` | staff (own courses for an Instructor) |
| `POST` `PUT` `DELETE` | `/courses`, `/courses/:idOrSlug` | staff (+ ownership check) |
| `POST` | `/courses/:idOrSlug/cover` | staff (+ ownership check) - multipart image, field `files` |
| `GET` | `/courses/:idOrSlug/progress` | staff (+ ownership check) |
| `GET` | `/courses/:idOrSlug/my-progress` | student |
| `GET` | `/lessons/:documentId` | any signed-in user (+ enrollment or ownership) |
| `POST` `PUT` `DELETE` | `/lessons`, `/lessons/:documentId` | staff (+ ownership check) |
| `POST` | `/enrollments` | student |
| `GET` | `/enrollments/me` | student |
| `POST` | `/lesson-progresses/complete`, `/lesson-progresses/uncomplete` | student |
| `GET` | `/courses/:courseId/quiz` | staff with the key, student without it |
| `PUT` `DELETE` | `/courses/:courseId/quiz` | staff (+ ownership check) |
| `POST` | `/courses/:courseId/quiz/submit` | student (enrolled) |
| `GET` | `/quiz-attempts/me` | student |
| `GET` | `/quiz-attempts/course/:courseId` | staff (+ ownership check) |
| `PUT` | `/quiz-attempts/:id/grade` | staff (+ ownership check) - mark written answers |
| `GET` | `/blog-posts`, `/blog-posts/:idOrSlug` | public (published only) |
| `GET` | `/blog-posts/mine`, `/blog-posts/editor/:idOrSlug` | Admin + Content Manager |
| `POST` `PUT` `DELETE` | `/blog-posts`, `/blog-posts/:idOrSlug` | Admin + Content Manager |
| `GET` | `/admin-panel/stats`, `/admin-panel/users` | Admin |
| `POST` | `/admin-panel/users` | Admin - add a user with any role |
| `PUT` | `/admin-panel/users/:id/role` | Admin |
| `DELETE` | `/admin-panel/users/:id` | Admin |

---

## Deployment

### Backend on Railway

1. New project -> deploy from this repo, root directory `backend`. Railway finds
   `backend/Dockerfile` and builds the image from it (the same one `docker compose`
   uses locally).
2. Add a **Postgres** service. Railway injects `DATABASE_URL`, which switches Strapi's
   database client from SQLite to Postgres automatically (`backend/config/database.js`).
3. With the Dockerfile there is nothing to configure for build/start. (Without it, use
   build command `npm run build` and start command `npm run start`.)
4. Environment variables:

   | Variable | Value |
   | --- | --- |
   | `APP_KEYS` | four generated secrets, comma separated |
   | `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY`, `JWT_SECRET` | one generated secret each |
   | `JWT_EXPIRES_IN` | `7d` |
   | `DATABASE_SSL` | `true` |
   | `PUBLIC_URL` | the Railway URL |
   | `IS_PROXIED` | `true` |
   | `CORS_ORIGINS` | the Vercel URL |
   | `FRONTEND_URL` | the Vercel URL (link in the reset-password email) |
   | `PROXY_SECRET` | one generated secret, the same value as on Vercel |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `EMAIL_FROM` | any SMTP provider, e.g. Gmail with an app password |
   | `CLOUDINARY_NAME`, `CLOUDINARY_KEY`, `CLOUDINARY_SECRET` | needed to keep uploaded covers: without them files go to the container's disk, which is wiped on every deploy unless a Railway volume is mounted at `/opt/app/public/uploads` |
   | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD` | the first admin's credentials |
   | `SEED_DEMO_DATA` | `true` for a demo deployment, `false` once real content exists |

   `HOST` and `PORT` are provided by Railway.

Each deploy boots Strapi, which syncs the schema and applies any new file in
`database/migrations/` before serving traffic - no migrate step to run by hand.

To move local SQLite content into the Railway Postgres instead of reseeding, create a
transfer token in the deployed admin UI and run from `backend/`:

```bash
npx strapi transfer --to https://your-backend.up.railway.app/admin
```

### Frontend on Vercel

1. Import the repo, root directory `frontend`. The framework preset is detected as Next.js.
2. Two environment variables:

   | Variable | Value |
   | --- | --- |
   | `STRAPI_URL` | the Railway backend URL, no trailing slash and no `/api` |
   | `PROXY_SECRET` | the same value as on Railway |

   Strapi allows 10 sign-ins per minute per address, and sees every website visitor
   behind the Next.js server's address. With `PROXY_SECRET` set on both sides, Next.js
   passes on the visitor's own address and each visitor gets their own limit. Without it
   everything works, but all visitors share one limit.

3. Deploy, then put the resulting Vercel URL into the backend's `CORS_ORIGINS` and
   `FRONTEND_URL` and redeploy the backend.

---

## Verifying it works

### API test suite (74 tests)

`scripts/api.test.mjs` runs on Node's built-in test runner (no dependencies) against the
running backend. Start Postgres + Mailpit and the backend first, then from the repo root:

```bash
node --test scripts/api.test.mjs
```

| Group | What it proves |
| --- | --- |
| 1. Authentication | sign-up per role, no self-assigned Admin/Content Manager, validation, Strapi's own register route closed, login, `/account/me`, forgot → email in Mailpit → reset → login |
| 2. Permission matrix | every row of the matrix for Admin, Content Manager, Instructor, Student and anonymous - including "own courses only" and a role change taking effect immediately |
| 3. Course management | lesson order, text + video URL, lesson bodies not leaked publicly, validation, unique slugs, ownership on create, no owner or author emails in public responses, cover upload (type, size, ownership, file cleanup), cascade delete |
| 4. Enrollment | idempotent enroll, My Courses, lessons gated by enrollment, lessons in sequence |
| 5. Progress | 0% start, 3 of 5 = 60%, no double counting, per student, persists across sessions, uncomplete, staff view agrees, lesson deletion recomputes, empty course = 0% |
| 6. Quiz | validation, answer key and model answers never sent to students, explanations only after submitting, auto-grading, partial and unanswered, forged scores ignored, stored results, written answers pending → marked by the owner only, MCQ grades cannot be overridden |
| 7. Blog | drafts hidden from list and URL, publish / unpublish, Admin controls all posts, a Content Manager only their own, unique slugs |
| 8. Admin panel | stats add up, add user with any role, search, cannot change own role or delete self, deleting a user cleans learner data and reassigns courses |
| 9. Corner cases | bad ids, owners and NUL characters never crash the server, malformed bodies, odd paging, length limits, `Mine` / Bangla / markup titles, unsafe video links, double clicks and double sign-ups store one row, deleted users' tokens, ambiguous quiz keys, stored results survive quiz edits, unsafe file names, 404s everywhere |
| 10. Rate limit | repeated failed logins are throttled (429), and a made-up visitor address does not get around it |

Every record it creates carries a run id and is deleted at the end, so it can run against
the demo database repeatedly. Env overrides: `API_URL`, `MAILPIT_URL`, `ADMIN_EMAIL`,
`ADMIN_PASSWORD`. The last group fills Strapi's login rate limit (10 per minute), so wait
a minute before running the smoke scripts after it.

### Website test suite (27 tests)

`scripts/pages.test.mjs` needs the frontend running too. It opens every page as every
role and submits the forms the way a browser without JavaScript does:

```bash
node --test scripts/pages.test.mjs
```

It covers public pages and 404s, who may open what, refused tokens, escaping of user text,
lessons and quizzes not leaking answers, and the register, login, forgot-password and course
(with cover upload) forms. Run the two suites one after the other, not together: they share
the login rate limit, and wait up to a minute when it is used up.

### Smoke scripts

Three PowerShell scripts in `scripts/` exercise the running app end to end. Start both
servers first, then (override the targets with `API_URL` / `SITE_URL` if needed):

```powershell
./scripts/smoke-rbac.ps1      # 26 probes: every endpoint against every role
./scripts/smoke-features.ps1  # progress maths, quiz grading, draft invisibility
./scripts/smoke-pages.ps1     # every page rendered once per role, status + content
```

Strapi rate-limits logins, so wait about a minute between script runs.

- `smoke-rbac.ps1` asserts each endpoint's status code for anonymous, Student,
  Instructor, Content Manager and Admin callers - for example that a Student gets 403 on
  `POST /courses` and an Admin gets 403 on `POST /enrollments`.
- `smoke-features.ps1` completes a lesson and checks the count and percentage move, that
  the write agrees with a fresh read, that un-completing reverses it, and that the second
  student's percentage is unaffected. It then submits an all-correct and an all-wrong quiz
  attempt, checks the written answer waits for a mark, marks it, expects 100% / 0%,
  confirms students never receive `correctIndex` or model answers while staff do, and
  creates a draft post to confirm it is absent from the public list and 404 by slug before
  publishing and cleaning it up.
- `smoke-pages.ps1` signs in as each role and asserts the status code and a distinctive
  phrase for every page, including that wrong-role and signed-out requests redirect.

Type checking and the production build:

```bash
cd frontend && npm run typecheck && npm run build
```

---

## Notes on the code

- **Server Components read, Server Actions write.** No client-side data fetching, so the
  JWT stays in an httpOnly cookie and never reaches the browser.
- **Derived over stored.** Progress percentages and admin statistics are always computed
  from rows, never cached in a counter column that would need repairing.
- **One place per rule.** Roles live in `rbac/roles.js` (mirrored in `lib/roles.ts`), the
  permission matrix in `rbac/permissions.js`, ownership checks in `utils/authz.js`, and
  the response shapes in `utils/dto.js`.
- **The answer key never leaves the server.** Two DTOs for the same quiz - one for staff
  with `correctIndex`, one for students without it.
