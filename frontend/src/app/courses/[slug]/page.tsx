import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getCourse, getMyCourseProgress } from '@/lib/data';
import { getSession } from '@/lib/session';
import { canManageCourse } from '@/lib/can';
import { isStudent } from '@/lib/roles';
import { plural, toParagraphs } from '@/lib/format';
import { EnrollButton } from '@/components/enroll-button';
import { ProgressBar } from '@/components/progress-bar';
import { Badge, Card, LinkButton } from '@/components/ui';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug);
  return { title: course?.title ?? 'Course' };
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [course, user] = await Promise.all([getCourse(slug), getSession()]);
  if (!course) notFound();

  // A 403 from the backend comes back as null, which is exactly "not enrolled".
  const myProgress = isStudent(user?.role) ? await getMyCourseProgress(slug) : null;
  const manageable = canManageCourse(user, course);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <div>
        <p className="text-sm text-slate-500">
          <Link href="/courses" className="hover:text-slate-800">
            Courses
          </Link>{' '}
          / {course.title}
        </p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{course.title}</h1>

        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>
            {course.owner
              ? `Taught by ${course.owner.fullName || course.owner.username}`
              : 'No instructor assigned'}
          </span>
          <Badge>{plural(course.lessonCount, 'lesson')}</Badge>
          {course.hasQuiz ? <Badge tone="success">Quiz included</Badge> : null}
          <Badge>{plural(course.enrollmentCount, 'student')}</Badge>
        </p>

        {course.description
          ? toParagraphs(course.description).map((paragraph, index) => (
              <p key={index} className="mt-4 text-slate-700">
                {paragraph}
              </p>
            ))
          : null}

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-slate-900">Lessons</h2>
          <p className="mt-1 text-sm text-slate-600">
            {myProgress || manageable
              ? 'Lessons are taken in order.'
              : 'Enroll to open the lessons and track your progress.'}
          </p>

          {course.lessons.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-sm text-slate-600">
              No lessons have been added to this course yet.
            </p>
          ) : (
            <ol className="mt-4 space-y-2">
              {course.lessons.map((lesson, index) => {
                const done = myProgress?.progress.completedLessonIds.includes(lesson.id) ?? false;

                return (
                  <li key={lesson.id}>
                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                        {index + 1}
                      </span>

                      <span className="flex-1 text-sm font-medium text-slate-800">
                        {myProgress ? (
                          <Link href={`/learn/${course.slug}/lessons/${lesson.id}`} className="hover:text-brand-700">
                            {lesson.title}
                          </Link>
                        ) : (
                          lesson.title
                        )}
                      </span>

                      {lesson.hasVideo ? <Badge>Video</Badge> : null}
                      {done ? <Badge tone="success">Completed</Badge> : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="p-5">
          {myProgress ? (
            <div className="space-y-4">
              <ProgressBar progress={myProgress.progress} />
              <LinkButton href={`/learn/${course.slug}`} className="w-full">
                {myProgress.progress.completed > 0 ? 'Continue learning' : 'Start learning'}
              </LinkButton>
            </div>
          ) : isStudent(user?.role) ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Enroll to unlock the lessons, mark your progress and take the quiz.
              </p>
              <EnrollButton courseId={course.id} slug={course.slug} />
            </div>
          ) : user ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Only students enroll in courses. Your role is for building and managing them.
              </p>
              {manageable ? (
                <LinkButton href={`/manage/courses/${course.id}`} variant="secondary" className="w-full">
                  Edit this course
                </LinkButton>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Sign in as a student to enroll in this course.</p>
              <LinkButton href={`/login?next=/courses/${course.slug}`} className="w-full">
                Log in to enroll
              </LinkButton>
              <LinkButton href="/register" variant="secondary" className="w-full">
                Create an account
              </LinkButton>
            </div>
          )}
        </Card>

        {course.coverImageUrl ? (
          <Card className="overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={course.coverImageUrl} alt="" className="h-40 w-full object-cover" />
          </Card>
        ) : null}
      </aside>
    </div>
  );
}
