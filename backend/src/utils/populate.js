'use strict';

/** Populate presets, kept in one place so every controller loads the same shape. */

const OWNER = { owner: { populate: { role: true } } };

const COURSE_SUMMARY = {
  ...OWNER,
  coverImage: true,
  lessons: { fields: ['id'] },
  quiz: { fields: ['id'] },
  enrollments: { fields: ['id'] },
};

const COURSE_DETAIL = {
  ...OWNER,
  coverImage: true,
  lessons: true,
  quiz: { fields: ['id'] },
  enrollments: { fields: ['id'] },
};

const LESSON_DETAIL = {
  course: { populate: OWNER },
};

const QUIZ_WITH_COURSE = {
  questions: true,
  course: { populate: OWNER },
};

const BLOG_POST = {
  author: { populate: { role: true } },
};

module.exports = {
  OWNER,
  COURSE_SUMMARY,
  COURSE_DETAIL,
  LESSON_DETAIL,
  QUIZ_WITH_COURSE,
  BLOG_POST,
};
