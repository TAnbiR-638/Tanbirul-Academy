import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getCourseStudentProgress } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { STAFF_ROLES } from '@/lib/roles';
import { formatDate } from '@/lib/format';
import { CourseManageTabs } from '@/components/course-manage-tabs';
import { ProgressBar } from '@/components/progress-bar';
import { Badge, Card, EmptyState, LinkButton, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Student progress' };

/**
 * Per-student progress for one course.
 *
 * `GET /api/courses/:id/progress` is the gate: Admin and Content Manager may read
 * any course, an Instructor only their own, and a Student never - so a missing
 * response here means "not yours", not "not found".
 */
export default async function CourseStudentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireRole(STAFF_ROLES);

  const report = await getCourseStudentProgress(id);
  if (!report) notFound();

  const { course, students } = report;
  const finished = students.filter((row) => row.progress.percentage === 100).length;

  return (
    <div>
      <PageHeader
        title={`Students · ${course.title}`}
        description={`${students.length} enrolled · ${finished} finished all ${course.totalLessons} lessons`}
      />

      <CourseManageTabs courseId={course.id} />

      {students.length === 0 ? (
        <EmptyState
          title="Nobody has enrolled yet"
          description="Progress shows up here as soon as students join the course."
          action={
            <LinkButton href={`/courses/${course.slug}`} variant="secondary">
              View the course page
            </LinkButton>
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-5 py-3 font-medium">Enrolled</th>
                <th className="w-64 px-5 py-3 font-medium">Lessons completed</th>
                <th className="px-5 py-3 font-medium">Quiz</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {students.map((row) => (
                <tr key={row.student.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">
                      {row.student.fullName || row.student.username}
                    </p>
                    <p className="text-xs text-slate-500">{row.student.email}</p>
                  </td>

                  <td className="px-5 py-4 text-slate-600">{formatDate(row.enrolledAt)}</td>

                  <td className="px-5 py-4">
                    <ProgressBar progress={row.progress} size="sm" />
                  </td>

                  <td className="px-5 py-4">
                    {row.quiz ? (
                      <div className="flex flex-col items-start gap-1">
                        <Badge tone="brand">
                          {row.quiz.score}/{row.quiz.totalQuestions} · {row.quiz.percentage}%
                        </Badge>
                        <span className="text-xs text-slate-500">{formatDate(row.quiz.submittedAt)}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Not attempted</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
