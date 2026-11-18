# SPEC — Tanbirul Academy: "One course, four people" (storyline A)

GOAL:    a stranger can retell how one course moves through all four roles of the LMS, and
         that every rule is enforced on the server — then remembers "Tanbirul Academy".
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps, MP4.
TIME:    180 s x 30 = 5400 frames. Music bed (catalog, when signed in) ~96-110 BPM; cuts follow
         motion, the payoff (Ayesha's 100% / Passed) lands on a strong beat near 1:45.

LOOK:    medium = the product's own UI, photographed as real screenshots (2160 x 1350, captured
         from the running app) inside a browser window.
         - ground: #F8FAFB flat (the app's page colour), no texture, no gradient.
         - ink: #0F172A for titles; #475569 for secondary lines.
         - accent: teal #0D9488 (text) / #14B8A6 (fills) — ONE highlighted word per title,
           progress fills, the end-card mark. Nothing else is teal.
         - "server world" (enforcement + stack scenes only): the app's own footer colour
           #030A09 filling the frame edge to edge, ink #ECFEFF, teal lines #2DD4BF. Entered by a
           colour flood, never a cut to black.
         - display: Space Grotesk 700, titles 64 px (5.9% of height), tracking -1.5%, max 2 lines,
           max ~8 words. Kicker (who is acting): Inter 400 30 px #475569.
           body/labels: Inter 700 26 px.
         - window: white #FFFFFF, radius 18 px, chrome bar 44 px #F1F5F9 with three 12 px dots
           (#CBD5E1), shadow 0 30px 60px rgba(15,23,42,0.14) + 0 2px 6px rgba(15,23,42,0.06).
         - layouts: SPLIT (title column x 120-680, window x 740-1840, 1100 x 732) and
           STAGE (title strip y 70-190, window 1560 x 1000 rising from y 230, bleeding off the
           bottom edge on purpose).
         - callout: ink label (#0F172A bg, white Inter 700 24 px, 10/16 px padding, radius 8)
           + 2 px teal leader line ending in a 10 px teal dot on the UI element.
OBJECTS: the browser window (product), the cursor (black arrow, white 2 px outline, 34 px),
         the progress number (Space Grotesk 700 220 px teal), the request path diagram
         (three stacked gates: "permission table", "route policy", "ownership check").
MOTION:  enter = expo.out 0.6 s; titles per word blur 6 px → 0, opacity 0 → 1, 0.13 s each,
         0.07 s apart, no translate; camera (pan/push inside the window) = power2.inOut
         1.2-2.0 s; exits = power3.in, 0.3 s (shorter than entries); cursor move = power3.inOut
         0.7 s, click = scale 1 → 0.86 → 1 over 0.16 s; in-window screen swap = blur swap
         (out 8 px blur/fade 0.18 s, in blur 8 → 0 0.18 s); whip between scenes = x ±220 px with
         12 px horizontal blur 0.3 s; zoom-through on the Enroll button 0.35 s power3.in.
SHOTS:   (scene / seconds / hero move / what is read / sound / hand-off)
  intro    0-12   catalogue in SPLIT, camera drifts down the cards 1.6 s / "Ayesha wants to learn
                  JavaScript" then the four names + roles type in one per 0.5 s / whoosh at 11.6 /
                  whip left into Rafid's world.
  build   12-40   Rafid's teaching page → new course form → lessons → exam editor (MCQ, then the
                  Written toggle + model answer) / 4 titles / clicks on the cursor, pop on callouts /
                  window slides out right on 39.7.
  learn   40-76   course page, cursor clicks Enroll → zoom through into the player at 0% → lesson,
                  Mark complete → progress number lands 25 → 75 → 100, refresh, still 100, then
                  the four stored rows → My Courses 100% / click, pops on numbers / blur swap.
  exam    76-108  quiz answered, written answer typed, submit → 75% "Awaiting review" → Rafid marks
                  Correct + feedback → saved → Ayesha's My Results "Passed" + feedback (PAYOFF,
                  normal speed, held 2.5 s) / riser into the payoff / whip.
  blog   108-128  Nusrat's form → Draft badge in her list → public blog without it → Publish click
                  → public blog with it / click, pop.
  admin  128-148  stats → Add user (Sadia, Instructor) → role select → "Role updated" / clicks.
  enforce 148-164 colour flood to server world; one request (Student → POST /api/courses)
                  travels down three gates and stops at 403; real has-role.js lines beside it /
                  whoosh on the flood, impact on 403.
  stack  164-174  Next.js (Vercel) ⇄ Strapi (Railway) ⇄ Postgres line diagram growing one node at a
                  time, then `docker compose up -d` with Postgres :5433 + Mailpit :8025.
  end    174-180  TA mark carried in from the stack diagram's centre, name types, one line, hold 3 s.
BANNED:  dark void with small floating things (the server world is full-bleed, filled by the
         diagram at ≥ 60% of the frame); glow, neon, particles; purple/blue gradients; glass cards;
         three cards in a row / KPI grids built by us (the app's own stat cards are product, OK);
         a title over a dimmed screenshot; every element fading + sliding up; titles moving
         after they land; breathing/floating loops; click rings; logo docked in a corner;
         "seamless", "unlock", "supercharge", "effortless".
QA:      2.0 (hook readable), 11.0 (four names), 22 (form), 36 (written toggle callout),
         44 (enroll click), 60 (100% number), 70 (rows diagram), 92 (awaiting review),
         104 (passed payoff), 118 (draft hidden), 126 (published), 140 (add user), 156 (403),
         170 (docker), 178 (end card).
