import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { getMyCourseProgress } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { formatDateTime } from '@/lib/format';
import { ProgressBar } from '@/components/progress-bar';
import { Badge, Card, LinkButton, PageHeader } from '@/components/ui';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const progress = await getMyCourseProgress(slug);
  return { title: progress?.course.title ?? 'Learn' };
}

/**
 * The learner's course home: the ordered lesson list, what is done, and the quiz.
 * A student who is not enrolled gets a 403 from the backend, which lands them
 * back on the public course page.
 */
export default async function LearnCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireRole([ROLES.STUDENT]);

  const data = await getMyCourseProgress(slug);
  if (!data) redirect(`/courses/${slug}`);

  const { course, lessons, progress, latestAttempt } = data;
  const completed = new Set(progress.completedLessonIds);
  const nextLesson = lessons.find((lesson) => !completed.has(lesson.id)) ?? lessons[0];

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      <div>
        <PageHeader
          title={course.title}
          description="Work through the lessons in order and mark each one complete as you go."
        />

        {lessons.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-sm text-slate-600">
            The instructor has not added any lessons yet.
          </p>
        ) : (
          <ol className="space-y-2">
            {lessons.map((lesson, index) => {
              const done = completed.has(lesson.id);

              return (
                <li key={lesson.id}>
                  <Link
                    href={`/learn/${course.slug}/lessons/${lesson.id}`}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                        done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {done ? '✓' : index + 1}
                    </span>

                    <span className="flex-1 text-sm font-medium text-slate-800">{lesson.title}</span>

                    {lesson.hasVideo ? <Badge>Video</Badge> : null}
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="space-y-4 p-5">
          <ProgressBar progress={progress} />

          {nextLesson ? (
            <LinkButton href={`/learn/${course.slug}/lessons/${nextLesson.id}`} className="w-full">
              {progress.completed === 0
                ? 'Start first lesson'
                : progress.completed === progress.total
                  ? 'Review lessons'
                  : 'Continue where you left off'}
            </LinkButton>
          ) : null}

          <LinkButton href={`/courses/${course.slug}`} variant="ghost" size="sm" className="w-full">
            View public course page
          </LinkButton>
        </Card>

        {course.hasQuiz ? (
          <Card className="space-y-3 p-5">
            <h2 className="font-semibold text-slate-900">Course quiz</h2>

            {latestAttempt ? (
              <p className="text-sm text-slate-600">
                Last attempt: <span className="font-medium text-slate-900">{latestAttempt.percentage}%</span>{' '}
                ({latestAttempt.score}/{latestAttempt.totalQuestions}) on{' '}
                {formatDateTime(latestAttempt.submittedAt)}.
              </p>
            ) : (
              <p className="text-sm text-slate-600">
                Multiple choice, graded the moment you submit it.
              </p>
            )}

            <LinkButton href={`/learn/${course.slug}/quiz`} variant="secondary" className="w-full">
              {latestAttempt ? 'Retake the quiz' : 'Take the quiz'}
            </LinkButton>
          </Card>
        ) : null}
      </aside>
    </div>
  );
}
