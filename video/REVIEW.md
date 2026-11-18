# REVIEW — Tanbirul Academy summary film (storyline A, 180 s, 1920x1080, 30 fps)

## Creative calls
- Storyline A, "One course, four people": one course ("Modern JavaScript Foundations")
  travels through every role. Not built: B (permission-matrix zoom), C (one request's
  journey) — both in STORYLINES.md.
- Every product frame is a real screenshot of the running app (Docker stack), captured
  by driving it as each role: Ayesha's account was reset so the film shows a genuine
  first enrollment, real progress 0 → 25 → 75 → 100 %, a real exam submission
  (3/4 MCQ + 1 written, "awaiting review"), Rafid's real mark + feedback, Nusrat's
  real draft → publish, the Admin's real add-user and role change.
- Text + music, no voice (the person's choice). Space Grotesk / Inter = the app's own type.
- Enforcement scene uses a real 403 path from the code: an Instructor editing another
  owner's course passes the permission table and route policy and is stopped by
  `canManageCourse` with the real message "You can only edit your own courses".

## Measured
- `hyperframes check`: 0 errors. Kept warnings:
  - `line_unread` on the code panel (6.5 s vs a 7.1 s word-count floor) — the viewer
    only needs the highlighted line; panel carries `data-hold`.
  - `duplicate_media_discovery_risk` — the blog list screenshot is used twice on purpose
    (draft, then the Publish click).
  - `timeline_track_too_dense` — advisory; scenes kept whole so each beat edits in one file.
- `snapshot --review`: beat, seam and phone sheets read; every title legible at 360 px.

## Looked at only
- Seams: whip (intro→build, exam→blog), carry-across (build→learn), zoom through
  "Take the quiz" (learn→exam), blur swap (blog→admin), colour flood (admin→server
  world, stack→end card).

## Not checked
- Sound: SFX placed on their peaks from `hyperframes audio` measurements, never heard.
  No music bed yet (needs HeyGen sign-in for the catalog).

## Weakest shot / with more time
- Titles all enter with the same per-word blur; vary 2–3 of them (whole-line blur on the
  dark scenes, per-letter on names).
- Build scene's new-course form framing is estimated, not measured (push to 900,480).

## Render (delivered)
- `renders/tanbirul-academy-summary.mp4` — 1920x1080, 30 fps, 180 s (5400 frames), CRF 16, 39 MB.
- Rendered "as is" at the person's request: sound effects only, no music bed.
- Measured on the file: −15.7 LUFS integrated, true peak −4.9 dBTP, no clipping, 40 onsets.
  Not listened to.
- Frames at 2 s, 60 s, 104 s, 157 s and 178 s pulled from the MP4 and checked against the preview.
