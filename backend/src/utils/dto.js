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

/** A course owner or blog author as anyone may see them: no email address. */
const publicProfile = (user) => {
  if (!user) return null;
  const { email, ...profile } = userBrief(user);
  return profile;
};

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
  // An uploaded cover wins over a pasted link.
  coverImageUrl: course.coverImage?.url ?? course.coverImageUrl ?? null,
  hasUploadedCover: Boolean(course.coverImage),
  owner: publicProfile(course.owner),
  lessonCount: course.lessons?.length ?? 0,
  hasQuiz: Boolean(course.quiz),
  enrollmentCount: course.enrollments?.length ?? 0,
});

const courseDetail = (course) => ({
  ...courseSummary(course),
  lessons: [...(course.lessons ?? [])].sort(byOrder).map(lessonSummary),
});

const typeOf = (question) => (question?.type === 'written' ? 'written' : 'mcq');

/** Quiz shape for a student: options are listed, the answer key and explanations are not. */
const quizForStudent = (quiz) => ({
  id: quiz.documentId,
  title: quiz.title,
  passingScore: quiz.passingScore ?? 60,
  questions: (quiz.questions ?? []).map((question, index) => ({
    index,
    type: typeOf(question),
    prompt: question.prompt,
    options: typeOf(question) === 'mcq' ? (question.options ?? []) : [],
  })),
});

/** Quiz shape for staff editing it: the answer key and model answers are included. */
const quizForStaff = (quiz) => ({
  id: quiz.documentId,
  title: quiz.title,
  passingScore: quiz.passingScore ?? 60,
  questions: (quiz.questions ?? []).map((question, index) => ({
    index,
    type: typeOf(question),
    prompt: question.prompt,
    options: typeOf(question) === 'mcq' ? (question.options ?? []) : [],
    correctIndex: typeOf(question) === 'mcq' ? question.correctIndex : null,
    modelAnswer: question.modelAnswer ?? null,
    explanation: question.explanation ?? null,
  })),
});

/**
 * Review rows written by older versions of the grader have no `type`; they
 * were all MCQ. Normalising here keeps the frontend contract stable.
 */
const reviewRows = (answers) =>
  (Array.isArray(answers) ? answers : []).map((row) => ({
    ...row,
    type: row.type === 'written' ? 'written' : 'mcq',
    answerText: row.answerText ?? null,
    explanation: row.explanation ?? null,
    feedback: row.feedback ?? '',
  }));

const quizAttempt = (attempt) => {
  const status = attempt.status === 'pending_review' ? 'pending_review' : 'graded';
  const passingScore = attempt.quiz?.passingScore ?? 60;
  const review = reviewRows(attempt.answers);

  return {
    id: attempt.documentId,
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    percentage: attempt.percentage,
    status,
    pendingCount: review.filter((row) => row.isCorrect === null).length,
    passingScore,
    passed: status === 'graded' ? attempt.percentage >= passingScore : null,
    submittedAt: attempt.submittedAt,
    gradedAt: attempt.gradedAt ?? null,
    courseId: attempt.course?.documentId ?? null,
    courseTitle: attempt.course?.title ?? null,
    courseSlug: attempt.course?.slug ?? null,
    student: userBrief(attempt.student),
    review,
  };
};

const blogPostSummary = (post) => ({
  id: post.documentId,
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt ?? '',
  coverImageUrl: post.coverImageUrl ?? null,
  status: post.status,
  publishedDate: post.publishedDate ?? null,
  author: publicProfile(post.author),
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
  reviewRows,
  blogPostSummary,
  blogPostDetail,
  byOrder,
};
