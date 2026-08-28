import type { Role } from './roles';

export type SessionUser = {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role | null;
};

export type Paginated<T> = {
  data: T[];
  meta: { page: number; pageSize: number; total: number; pageCount: number };
};

export type CourseSummary = {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  owner: SessionUser | null;
  lessonCount: number;
  hasQuiz: boolean;
  enrollmentCount: number;
};

export type LessonSummary = {
  id: string;
  title: string;
  order: number;
  hasVideo: boolean;
};

export type CourseDetail = CourseSummary & { lessons: LessonSummary[] };

export type LessonDetail = LessonSummary & {
  content: string;
  videoUrl: string | null;
  courseId: string | null;
  courseTitle: string | null;
};

export type Progress = {
  completed: number;
  total: number;
  percentage: number;
  completedLessonIds: string[];
};

export type EnrollmentWithProgress = {
  id: string;
  enrolledAt: string;
  course: CourseSummary;
  progress: Progress;
};

export type AttemptSummary = {
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
};

export type MyCourseProgress = {
  course: { id: string; title: string; slug: string; hasQuiz: boolean };
  lessons: LessonSummary[];
  progress: Progress;
  latestAttempt: AttemptSummary | null;
};

export type StudentProgressRow = {
  student: SessionUser;
  enrolledAt: string;
  progress: Progress;
  quiz: AttemptSummary | null;
};

export type CourseStudentProgress = {
  course: { id: string; title: string; slug: string; totalLessons: number };
  students: StudentProgressRow[];
};

/** What a student receives: options, but no answer key. */
export type QuizQuestionForStudent = {
  index: number;
  prompt: string;
  options: string[];
};

/** What staff receive while editing: the answer key included. */
export type QuizQuestionForStaff = QuizQuestionForStudent & { correctIndex: number };

export type QuizForStudent = {
  id: string;
  title: string;
  passingScore: number;
  questions: QuizQuestionForStudent[];
};

export type QuizForStaff = Omit<QuizForStudent, 'questions'> & {
  questions: QuizQuestionForStaff[];
};

export type GradedAnswer = {
  questionIndex: number;
  prompt: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
};

export type QuizResult = {
  id: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  passingScore: number;
  submittedAt: string;
  review: GradedAnswer[];
};

export type StoredAttempt = {
  id: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
  courseId: string | null;
  courseTitle: string | null;
  student: SessionUser | null;
  review: GradedAnswer[];
};

export type BlogStatus = 'draft' | 'published';

export type BlogPostSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string | null;
  status: BlogStatus;
  publishedDate: string | null;
  author: SessionUser | null;
};

export type BlogPostDetail = BlogPostSummary & { body: string };

export type AdminStats = {
  usersByRole: { role: Role; label: string; count: number }[];
  totalUsers: number;
  courses: number;
  lessons: number;
  enrollments: number;
  quizzes: number;
  quizAttempts: number;
  blogPosts: { published: number; draft: number };
};

export type ManagedUser = SessionUser & {
  roleLabel: string;
  blocked: boolean;
  createdAt: string;
};

/** Shape returned by every Server Action in src/actions. */
export type ActionState = { ok: boolean; message: string } | null;
