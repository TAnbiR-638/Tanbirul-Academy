import type { Metadata } from 'next';
import Link from 'next/link';

import { listStaffCourses } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES, STAFF_ROLES } from '@/lib/roles';
import { plural } from '@/lib/format';
import { Badge, Card, EmptyState, LinkButton, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Manage courses' };

/**
 * The staff course library. `GET /api/courses/mine` decides what belongs here:
 * Admins and Content Managers get every course, an Instructor gets only their own.
 */
export default async function ManageCoursesPage() {
  const user = await requireRole(STAFF_ROLES);
  const courses = await listStaffCourses();
  const isInstructor = user.role === ROLES.INSTRUCTOR;

  return (
    <div>
      <PageHeader
        title={isInstructor ? 'My teaching' : 'Courses'}
        description={
          isInstructor
            ? 'The courses you own. You can edit your own courses and see your own students.'
            : 'Every course on the platform. Create, edit and check student progress.'
        }
        actions={<LinkButton href="/manage/courses/new">New course</LinkButton>}
      />

      {courses.length === 0 ? (
        <EmptyState
          title="No courses yet"
          description="Create your first course, then add lessons and a quiz to it."
          action={<LinkButton href="/manage/courses/new">New course</LinkButton>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Course</th>
                <th className="px-5 py-3 font-medium">Lessons</th>
                <th className="px-5 py-3 font-medium">Students</th>
                <th className="px-5 py-3 font-medium">Quiz</th>
                <th className="px-5 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {courses.map((course) => (
                <tr key={course.id} className="align-middle">
                  <td className="px-5 py-4">
                    <Link
                      href={`/manage/courses/${course.id}`}
                      className="font-medium text-slate-900 hover:text-brand-700"
                    >
                      {course.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {course.owner
                        ? `Instructor: ${course.owner.fullName || course.owner.username}`
                        : 'No instructor'}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-slate-700">{course.lessonCount}</td>
                  <td className="px-5 py-4 text-slate-700">{course.enrollmentCount}</td>

                  <td className="px-5 py-4">
                    {course.hasQuiz ? <Badge tone="success">Ready</Badge> : <Badge>None</Badge>}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap justify-end gap-2">
                      <LinkButton href={`/manage/courses/${course.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <LinkButton href={`/manage/courses/${course.id}/quiz`} variant="secondary" size="sm">
                        Quiz
                      </LinkButton>
                      <LinkButton
                        href={`/manage/courses/${course.id}/students`}
                        variant="secondary"
                        size="sm"
                      >
                        Students
                      </LinkButton>
                      <LinkButton href={`/courses/${course.slug}`} variant="ghost" size="sm">
                        View
                      </LinkButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {courses.length > 0 ? (
        <p className="mt-4 text-xs text-slate-500">
          {plural(courses.length, 'course')} in your library.
        </p>
      ) : null}
    </div>
  );
}
