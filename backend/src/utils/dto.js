'use strict';

/**
 * Every controller in this project returns hand-built plain objects instead of
 * raw Strapi entities. Two reasons:
 *   1. Nothing can leak by accident - `correctIndex` and user credentials are
 *      simply never put into a response shape a student can reach.
 *   2. The frontend gets one stable contract per resource instead of Strapi's
 *      populate-dependent output.
 */

const userBrief = (user) =>
  user
    ? {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName || user.username,
        role: user.role?.type ?? null,
      }
    : null;

const lessonSummary = (lesson) => ({
  id: lesson.documentId,
  title: lesson.title,
  order: lesson.order,
  hasVideo: Boolean(lesson.videoUrl),
});

const lessonDetail = (lesson) => ({
  ...lessonSummary(lesson),
  content: lesson.content ?? '',
  videoUrl: lesson.videoUrl ?? null,
  courseId: lesson.course?.documentId ?? null,
  courseTitle: lesson.course?.title ?? null,
});

const byOrder = (a, b) => a.order - b.order || a.id - b.id;

const courseSummary = (course) => ({
  id: course.documentId,
  title: course.title,
  slug: course.slug,
  description: course.description ?? '',
  coverImageUrl: course.coverImageUrl ?? null,
  owner: userBrief(course.owner),
  lessonCount: course.lessons?.length ?? 0,
  hasQuiz: Boolean(course.quiz),
  enrollmentCount: course.enrollments?.length ?? 0,
});

const courseDetail = (course) => ({
  ...courseSummary(course),
  lessons: [...(course.lessons ?? [])].sort(byOrder).map(lessonSummary),
});

/** Quiz shape for a student: options are listed, the answer key is not. */
const quizForStudent = (quiz) => ({
  id: quiz.documentId,
  title: quiz.title,
  passingScore: quiz.passingScore ?? 60,
  questions: (quiz.questions ?? []).map((question, index) => ({
    index,
    prompt: question.prompt,
    options: question.options ?? [],
  })),
});

/** Quiz shape for staff editing it: the answer key is included. */
const quizForStaff = (quiz) => ({
  id: quiz.documentId,
  title: quiz.title,
  passingScore: quiz.passingScore ?? 60,
  questions: (quiz.questions ?? []).map((question, index) => ({
    index,
    prompt: question.prompt,
    options: question.options ?? [],
    correctIndex: question.correctIndex,
  })),
});

const quizAttempt = (attempt) => ({
  id: attempt.documentId,
  score: attempt.score,
  totalQuestions: attempt.totalQuestions,
  percentage: attempt.percentage,
  submittedAt: attempt.submittedAt,
  courseId: attempt.course?.documentId ?? null,
  courseTitle: attempt.course?.title ?? null,
  student: userBrief(attempt.student),
});

const blogPostSummary = (post) => ({
  id: post.documentId,
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt ?? '',
  coverImageUrl: post.coverImageUrl ?? null,
  status: post.status,
  publishedDate: post.publishedDate ?? null,
  author: userBrief(post.author),
});

const blogPostDetail = (post) => ({
  ...blogPostSummary(post),
  body: post.body ?? '',
});

module.exports = {
  userBrief,
  lessonSummary,
  lessonDetail,
  courseSummary,
  courseDetail,
  quizForStudent,
  quizForStaff,
  quizAttempt,
  blogPostSummary,
  blogPostDetail,
  byOrder,
};
