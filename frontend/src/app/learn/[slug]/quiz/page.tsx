import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { getMyCourseProgress, getQuizForStudent } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { QuizForm } from '@/components/quiz-form';
import { EmptyState, LinkButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Course quiz' };

/**
 * The quiz page. The questions arrive without the answer key, and the score is
 * produced by the backend on submit - see backend/src/api/quiz/controllers/quiz.js.
 */
export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireRole([ROLES.STUDENT]);

  const [courseProgress, quiz] = await Promise.all([getMyCourseProgress(slug), getQuizForStudent(slug)]);

  if (!courseProgress) redirect(`/courses/${slug}`);

  const { course } = courseProgress;

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm text-slate-500">
        <Link href={`/learn/${course.slug}`} className="hover:text-slate-800">
          {course.title}
        </Link>{' '}
        / Quiz
      </p>

      <h1 className="mt-2 mb-6 text-3xl font-semibold tracking-tight text-slate-900">
        {quiz?.title ?? 'Course quiz'}
      </h1>

      {quiz && quiz.questions.length > 0 ? (
        <QuizForm courseId={course.slug} quiz={quiz} />
      ) : (
        <EmptyState
          title="This course has no quiz yet"
          description="Once the instructor adds one, it will show up here."
          action={<LinkButton href={`/learn/${course.slug}`}>Back to the lessons</LinkButton>}
        />
      )}
    </div>
  );
}
