'use strict';

const { factories } = require('@strapi/strapi');

const UID = 'api::lesson-progress.lesson-progress';

/**
 * Progress tracking lives here, in one service, so the number shown to a
 * student and the number shown to their instructor can never drift apart.
 *
 * Storage model: one row per (student, lesson) that has been completed. There
 * is no counter to keep in sync - the percentage is always derived, which is
 * why it survives refreshes, re-enrollments and lesson edits.
 */
module.exports = factories.createCoreService(UID, ({ strapi }) => ({
  /** Raw completion rows for one student in one course. */
  async rowsFor(studentId, courseDocumentId) {
    return strapi.documents(UID).findMany({
      filters: {
        student: { id: studentId },
        course: { documentId: courseDocumentId },
      },
      populate: { lesson: true },
      limit: 500,
    });
  },

  /**
   * completed / total / percentage for one student in one course.
   * `course.lessons` must be populated by the caller.
   *
   * A completion row whose lesson has since been deleted is ignored, so the
   * percentage can never exceed 100 after a course is edited.
   */
  async progressFor(studentId, course) {
    const lessonIds = new Set((course.lessons ?? []).map((lesson) => lesson.documentId));
    const rows = await this.rowsFor(studentId, course.documentId);

    const completedLessonIds = rows
      .map((row) => row.lesson?.documentId)
      .filter((lessonId) => lessonId && lessonIds.has(lessonId));

    return this.summarise(completedLessonIds, lessonIds.size);
  },

  /** completed count + total -> the shape the frontend renders. */
  summarise(lessonIds, total) {
    // A lesson counts once, even if older data holds two rows for it.
    const completedLessonIds = [...new Set(lessonIds)];
    const completed = completedLessonIds.length;
    return {
      completed,
      total,
      percentage: total === 0 ? 0 : Math.round((completed / total) * 100),
      completedLessonIds,
    };
  },

  /**
   * Completion rows for every student of a course, grouped by student id.
   * Used by the instructor/admin "student progress" screen so that N students
   * cost one query instead of N.
   */
  async rowsByStudentForCourse(courseDocumentId) {
    const rows = await strapi.documents(UID).findMany({
      filters: { course: { documentId: courseDocumentId } },
      populate: { lesson: true, student: true },
      limit: 5000,
    });

    return rows.reduce((grouped, row) => {
      const studentId = row.student?.id;
      const lessonId = row.lesson?.documentId;
      if (!studentId || !lessonId) return grouped;

      if (!grouped.has(studentId)) grouped.set(studentId, []);
      grouped.get(studentId).push(lessonId);
      return grouped;
    }, new Map());
  },
}));
