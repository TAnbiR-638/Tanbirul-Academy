import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { getLesson, getMyCourseProgress } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { toEmbedUrl, toParagraphs } from '@/lib/format';
import { LessonCompleteToggle } from '@/components/lesson-complete-toggle';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}): Promise<Metadata> {
  const { lessonId } = await params;
  const lesson = await getLesson(lessonId);
  return { title: lesson?.title ?? 'Lesson' };
}

/**
 * One lesson, in sequence.
 *
 * Both requests are gated on the backend: the progress endpoint is students-only
 * and enrollment-checked, and the lesson body is only returned to someone
 * enrolled in the course (or to staff who manage it).
 */
export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  await requireRole([ROLES.STUDENT]);

  const [courseProgress, lesson] = await Promise.all([getMyCourseProgress(slug), getLesson(lessonId)]);

  if (!courseProgress) redirect(`/courses/${slug}`);
  if (!lesson) notFound();

  const { course, lessons, progress } = courseProgress;
  const position = lessons.findIndex((item) => item.id === lesson.id);
  const previous = position > 0 ? lessons[position - 1] : null;
  const next = position >= 0 && position < lessons.length - 1 ? lessons[position + 1] : null;
  const embedUrl = lesson.videoUrl ? toEmbedUrl(lesson.videoUrl) : null;

  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-sm text-slate-500">
        <Link href={`/learn/${course.slug}`} className="hover:text-slate-800">
          {course.title}
        </Link>
        {position >= 0 ? ` · Lesson ${position + 1} of ${lessons.length}` : null}
      </p>

      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{lesson.title}</h1>

      {embedUrl ? (
        <div className="mt-6 aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
          <iframe
            src={embedUrl}
            title={lesson.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : lesson.videoUrl ? (
        <p className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
          <a
            href={lesson.videoUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-brand-700 hover:text-brand-800"
          >
            Open the lesson video ↗
          </a>
        </p>
      ) : null}

      {lesson.content ? (
        <div className="mt-8 space-y-4 text-base leading-relaxed text-slate-700">
          {toParagraphs(lesson.content).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-slate-500">This lesson has no written notes.</p>
      )}

      <div className="mt-10">
        <LessonCompleteToggle
          lessonId={lesson.id}
          courseSlug={course.slug}
          initialCompleted={progress.completedLessonIds.includes(lesson.id)}
          initialProgress={progress}
        />
      </div>

      <nav className="mt-8 flex items-center justify-between gap-4 border-t border-slate-200 pt-6 text-sm">
        {previous ? (
          <Link
            href={`/learn/${course.slug}/lessons/${previous.id}`}
            className="font-medium text-slate-700 hover:text-brand-700"
          >
            ← {previous.title}
          </Link>
        ) : (
          <span className="text-slate-400">Start of the course</span>
        )}

        {next ? (
          <Link
            href={`/learn/${course.slug}/lessons/${next.id}`}
            className="text-right font-medium text-slate-700 hover:text-brand-700"
          >
            {next.title} →
          </Link>
        ) : course.hasQuiz ? (
          <Link
            href={`/learn/${course.slug}/quiz`}
            className="text-right font-medium text-brand-700 hover:text-brand-800"
          >
            Take the course quiz →
          </Link>
        ) : (
          <span className="text-slate-400">End of the course</span>
        )}
      </nav>
    </article>
  );
}
