import type { Metadata } from 'next';

import { listMyEnrollments } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { CourseCard } from '@/components/course-card';
import { EmptyState, LinkButton, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'My Courses' };

/**
 * "My Courses" is deliberately separate from the catalogue: it lists only the
 * courses this student enrolled in, each with their own progress.
 */
export default async function MyCoursesPage() {
  await requireRole([ROLES.STUDENT]);
  const enrollments = await listMyEnrollments();

  return (
    <div>
      <PageHeader
        title="My Courses"
        description="Everything you are enrolled in, with how far you have got."
        actions={
          <LinkButton href="/courses" variant="secondary">
            Find more courses
          </LinkButton>
        }
      />

      {enrollments.length === 0 ? (
        <EmptyState
          title="You are not enrolled in anything yet"
          description="Browse the catalogue and enroll in your first course."
          action={<LinkButton href="/courses">Browse courses</LinkButton>}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {enrollments.map((enrollment) => (
            <CourseCard
              key={enrollment.id}
              course={enrollment.course}
              href={`/learn/${enrollment.course.slug}`}
              progress={enrollment.progress}
              footer={
                <LinkButton href={`/learn/${enrollment.course.slug}`} size="sm">
                  {enrollment.progress.completed > 0 ? 'Continue' : 'Start'}
                </LinkButton>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
