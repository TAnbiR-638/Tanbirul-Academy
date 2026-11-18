# Tanbirul Academy — 3-minute summary film: storylines

Facts every storyline uses (from the repo, nothing invented): Next.js 15 + Strapi 5,
four roles (Admin, Content Manager, Instructor, Student), permission matrix enforced in
three backend layers (permission table → route policy → controller ownership check),
courses + ordered lessons (text or video URL), enrollment + My Courses, progress stored as
one row per completed lesson and derived on read, MCQ auto-graded on the server + written
answers marked by staff, admin panel (stats, add users, change roles), blog draft →
publish, Docker Compose (Postgres + Mailpit), Vercel + Railway targets.
Demo people are the seeded accounts: Rafid (instructor), Ayesha (student), Nusrat
(content manager), Platform Admin.

## A. One course, four people  ← recommended

Device: one worked example — a single course travels through every role. Form:
object-to-object chain (each shot ends on the element that opens the next).

The viewer follows "Modern JavaScript Foundations" from Rafid creating it, to Ayesha
enrolling and finishing lessons, to her exam being graded, to Nusrat's blog post and the
Admin's dashboard. Every feature is shown doing its job on the same course, so the film is
a story, not a feature list.

- First 2 s: Ayesha's empty "My Courses" page with the line "Ayesha wants to learn
  JavaScript." — the Enroll button already under the cursor.
- Beats: hook (Ayesha's need) → Rafid builds the course, lessons, MCQ + written exam →
  Ayesha enrolls, progress bar climbs 0 → 25 → 50 → 100% and survives a refresh → exam:
  MCQ graded instantly, written "awaiting review" → Rafid marks it, score lands →
  Nusrat drafts then publishes a post (draft invisible to the public) → Admin: stats,
  add a teacher, change a role → how it's enforced (3 backend layers, one diagram) →
  under the hood (Next.js ⇄ Strapi ⇄ Postgres, Docker, Vercel/Railway) → end card.
- Look: the app's own light ground (#f8fafb), brand teal #14b8a6 rationed, Space Grotesk
  titles over Inter, real screenshots of the running app, framed as a browser window.
- Sound: calm, steady instrumental bed; soft UI clicks on each action; one lift at the
  score reveal.

## B. The permission matrix

Device: the object is the explanation — the 4×8 permission matrix. Form: an endless zoom.

The matrix fills the frame; the camera dives into one cell ("Instructor · edit lessons ·
own courses") and finds the real screen behind it, then the backend check that guards it,
then pulls back to the grid and dives into the next cell. Technical and bold; strongest on
the access-control story the brief stresses, weaker on the student journey.

- First 2 s: the empty grid, a ✅ and a ❌ stamping into the first two cells.
- Beats: grid → dive per role (Student, Instructor, Content Manager, Admin) → each dive
  shows UI + the 403 a wrong role gets → progress + grading as the "own only" cells →
  Docker/deploy → full grid filled → end card.
- Look: graph-paper white, ink-black grid, teal ticks, red crosses; screenshots inside cells.
- Sound: minimal pulse, a stamp sound per cell.

## C. One request's journey

Device: one real piece of data travels — Ayesha's quiz submission. Form: one continuous
take along the path.

The camera rides the submit click from the browser into a Server Action, past the
httpOnly cookie, through Strapi's route policy and controller, into Postgres where the
attempt is stored, and back to the score on screen. Then it widens out from that one
request to the rest of the platform.

- First 2 s: the "Submit answers" button pressed, the click becoming a glowing packet.
- Beats: click → Next.js server → Strapi policy → grader → Postgres row → score back →
  widen: the other roles' screens built from the same pattern → Docker/deploy → end card.
- Look: dark ink-blue ground, teal path line, code shown as real snippets from the repo.
- Sound: electronic, rising as the packet travels.
