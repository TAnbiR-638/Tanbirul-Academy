import 'server-only';

import { strapiFetch, strapiFetchOptional, TAGS } from './api';
import type {
  AdminStats,
  BlogPostDetail,
  BlogPostSummary,
  CourseDetail,
  CourseStudentProgress,
  CourseSummary,
  EnrollmentWithProgress,
  LessonDetail,
  ManagedUser,
  MyCourseProgress,
  Paginated,
  QuizForStaff,
  QuizForStudent,
  StoredAttempt,
} from './types';

/**
 * Every read the pages need, in one place.
 *
 * Public data is fetched without a token and tagged so mutations can revalidate
 * it. Anything that depends on who is asking is fetched with `no-store`, because
 * two users must never be served each other's cached response.
 */

const PRIVATE = { cache: 'no-store' } as const;

const query = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
};

// ---------------------------------------------------------------- courses ----

export const listCourses = (params: { page?: number; q?: string } = {}) =>
  strapiFetch<Paginated<CourseSummary>>(`/courses${query({ page: params.page, q: params.q })}`, {
    auth: false,
    tags: [TAGS.courses],
  });

export const getCourse = (idOrSlug: string) =>
  strapiFetchOptional<{ data: CourseDetail }>(`/courses/${idOrSlug}`, {
    auth: false,
    tags: [TAGS.courses, TAGS.course(idOrSlug)],
  }).then((response) => response?.data ?? null);

/** Admin / Content Manager get every course; an Instructor gets their own. */
export const listStaffCourses = () =>
  strapiFetch<{ data: CourseSummary[] }>('/courses/mine', PRIVATE).then((response) => response.data);

export const getCourseStudentProgress = (idOrSlug: string) =>
  strapiFetchOptional<{ data: CourseStudentProgress }>(`/courses/${idOrSlug}/progress`, PRIVATE).then(
    (response) => response?.data ?? null
  );

export const getMyCourseProgress = (idOrSlug: string) =>
  strapiFetchOptional<{ data: MyCourseProgress }>(`/courses/${idOrSlug}/my-progress`, PRIVATE).then(
    (response) => response?.data ?? null
  );

// ---------------------------------------------------------------- lessons ----

export const getLesson = (lessonId: string) =>
  strapiFetchOptional<{ data: LessonDetail }>(`/lessons/${lessonId}`, PRIVATE).then(
    (response) => response?.data ?? null
  );

// ------------------------------------------------------------ enrollments ----

export const listMyEnrollments = () =>
  strapiFetch<{ data: EnrollmentWithProgress[] }>('/enrollments/me', PRIVATE).then(
    (response) => response.data
  );

// ------------------------------------------------------------------ quizzes ----

/** Students receive the questions without the answer key; staff receive it. */
export const getQuizForStudent = (courseId: string) =>
  strapiFetchOptional<{ data: QuizForStudent | null }>(`/courses/${courseId}/quiz`, PRIVATE).then(
    (response) => response?.data ?? null
  );

export const getQuizForStaff = (courseId: string) =>
  strapiFetchOptional<{ data: QuizForStaff | null }>(`/courses/${courseId}/quiz`, PRIVATE).then(
    (response) => response?.data ?? null
  );

export const listMyAttempts = () =>
  strapiFetch<{ data: StoredAttempt[] }>('/quiz-attempts/me', PRIVATE).then((response) => response.data);

export const listCourseAttempts = (courseId: string) =>
  strapiFetchOptional<{ data: StoredAttempt[] }>(`/quiz-attempts/course/${courseId}`, PRIVATE).then(
    (response) => response?.data ?? []
  );

// ------------------------------------------------------------------- blog ----

export const listPublishedPosts = (params: { page?: number } = {}) =>
  strapiFetch<Paginated<BlogPostSummary>>(`/blog-posts${query({ page: params.page })}`, {
    auth: false,
    tags: [TAGS.blog],
  });

export const getPublishedPost = (idOrSlug: string) =>
  strapiFetchOptional<{ data: BlogPostDetail }>(`/blog-posts/${idOrSlug}`, {
    auth: false,
    tags: [TAGS.blog],
  }).then((response) => response?.data ?? null);

/** The editor list - drafts included. Admin sees all posts, a CM sees their own. */
export const listEditablePosts = () =>
  strapiFetch<{ data: BlogPostSummary[] }>('/blog-posts/mine', PRIVATE).then((response) => response.data);

export const getPostForEditor = (idOrSlug: string) =>
  strapiFetchOptional<{ data: BlogPostDetail }>(`/blog-posts/editor/${idOrSlug}`, PRIVATE).then(
    (response) => response?.data ?? null
  );

// ------------------------------------------------------------ admin panel ----

export const getAdminStats = () =>
  strapiFetch<{ data: AdminStats }>('/admin-panel/stats', PRIVATE).then((response) => response.data);

export const listUsers = (search?: string) =>
  strapiFetch<{ data: ManagedUser[] }>(`/admin-panel/users${query({ q: search })}`, PRIVATE).then(
    (response) => response.data
  );
