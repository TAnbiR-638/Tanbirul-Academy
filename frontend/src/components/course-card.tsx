import Link from 'next/link';
import type { ReactNode } from 'react';

import { plural } from '@/lib/format';
import type { CourseSummary, Progress } from '@/lib/types';
import { Badge, Card } from './ui';
import { ProgressBar } from './progress-bar';

/**
 * One course, used by the catalogue, "My Courses" and the manage lists.
 * `progress` is only passed where a student's own progress makes sense.
 */
export function CourseCard({
  course,
  href,
  progress,
  footer,
}: {
  course: CourseSummary;
  href: string;
  progress?: Progress;
  footer?: ReactNode;
}) {
  return (
    <Card className="flex h-full flex-col overflow-hidden transition hover:shadow-md">
      <Link href={href} className="block">
        {course.coverImageUrl ? (
          // Covers are plain URLs entered by staff, so a normal <img> keeps it simple.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.coverImageUrl}
            alt=""
            className="h-40 w-full bg-slate-100 object-cover"
            loading="lazy"
          />
        ) : (
          <div
            className="grid h-40 w-full place-items-center text-3xl font-bold"
            style={{ background: 'linear-gradient(135deg, #0a1a18, #0f766e)', color: 'rgba(94,234,212,0.4)' }}
          >
            {course.title.slice(0, 1).toUpperCase()}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone="brand">{plural(course.lessonCount, 'lesson')}</Badge>
          {course.hasQuiz ? <Badge tone="success">Quiz</Badge> : null}
        </div>

        <h3 className="text-base font-semibold text-slate-900" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          <Link href={href} className="transition-colors hover:text-brand-700">
            {course.title}
          </Link>
        </h3>

        {course.description ? (
          <p className="mt-1.5 line-clamp-3 text-sm text-slate-600">{course.description}</p>
        ) : null}

        <p className="mt-3 text-xs text-slate-500">
          {course.owner ? `Instructor: ${course.owner.fullName || course.owner.username}` : 'No instructor'}
          {' · '}
          {plural(course.enrollmentCount, 'student')}
        </p>

        {progress ? (
          <div className="mt-4">
            <ProgressBar progress={progress} size="sm" />
          </div>
        ) : null}

        {footer ? <div className="mt-4 flex flex-wrap gap-2 pt-1">{footer}</div> : null}
      </div>
    </Card>
  );
}
