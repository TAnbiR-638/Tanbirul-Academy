'use strict';

/**
 * Gives every completion row its course link.
 *
 * A lesson-progress row carries both the lesson it belongs to and the course
 * that lesson sits in. The course is denormalised on purpose: it lets a
 * percentage be read with one filtered query instead of joining through the
 * lesson table for every student.
 *
 * The cost of denormalising is that a row written before the course link
 * existed - or written directly against the database - has a lesson but no
 * course, and every progress query filters on the course. Such a row is
 * invisible: the student completed the lesson, and their percentage does not
 * move.
 *
 * The course is recoverable, because a lesson belongs to exactly one course.
 * This walks progress -> lesson -> course and writes the missing link.
 */

const PROGRESS = 'lesson_progresses';
const PROGRESS_LESSON = 'lesson_progresses_lesson_lnk';
const PROGRESS_COURSE = 'lesson_progresses_course_lnk';
const LESSON_COURSE = 'lessons_course_lnk';

module.exports = {
  async up(knex) {
    for (const table of [PROGRESS, PROGRESS_LESSON, PROGRESS_COURSE, LESSON_COURSE]) {
      // A table can be absent on a brand new database, where there is by
      // definition nothing to repair.
      if (!(await knex.schema.hasTable(table))) return;
    }

    const unlinked = await knex(`${PROGRESS} as progress`)
      .join(`${PROGRESS_LESSON} as progress_lesson`, 'progress_lesson.lesson_progress_id', 'progress.id')
      .join(`${LESSON_COURSE} as lesson_course`, 'lesson_course.lesson_id', 'progress_lesson.lesson_id')
      .leftJoin(`${PROGRESS_COURSE} as progress_course`, 'progress_course.lesson_progress_id', 'progress.id')
      .whereNull('progress_course.id')
      .whereNotNull('lesson_course.course_id')
      .select('progress.id as progress_id', 'lesson_course.course_id as course_id');

    if (unlinked.length === 0) return;

    // One row per progress record; a lesson belongs to a single course, so the
    // join above cannot produce two courses for the same completion.
    await knex(PROGRESS_COURSE).insert(
      unlinked.map((row) => ({
        lesson_progress_id: row.progress_id,
        course_id: row.course_id,
      }))
    );

    // console rather than strapi.log: migrations run while the database layer is
    // coming up, before the logger is guaranteed to be attached.
    console.log(`[migration] linked ${unlinked.length} lesson-progress row(s) to their course`);
  },

  async down() {},
};
