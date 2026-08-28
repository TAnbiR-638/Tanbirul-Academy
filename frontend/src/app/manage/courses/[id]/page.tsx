import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { getCourse, getLesson } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { STAFF_ROLES } from '@/lib/roles';
import { canManageCourse } from '@/lib/can';
import { deleteCourseAction } from '@/actions/courses';
import { ActionForm } from '@/components/action-form';
import { CourseForm } from '@/components/course-form';
import { CourseManageTabs } from '@/components/course-manage-tabs';
import { LessonEditor } from '@/components/lesson-editor';
import { Card, PageHeader, SectionTitle } from '@/components/ui';
import type { LessonDetail } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const course = await getCourse(id);
  return { title: course ? `Edit ${course.title}` : 'Edit course' };
}

/**
 * Course editor: the course fields, its lessons, and deletion.
 *
 * The ownership check is repeated here only to send an Instructor away from a
 * course they do not own with a redirect instead of a 403 - every write below
 * is checked again by Strapi.
 */
export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole(STAFF_ROLES);
  const course = await getCourse(id);

  if (!course) notFound();
  if (!canManageCourse(user, course)) redirect('/manage');

  // The list endpoint returns lesson summaries; the editor needs the bodies too.
  const lessons = (await Promise.all(course.lessons.map((lesson) => getLesson(lesson.id)))).filter(
    (lesson): lesson is LessonDetail => lesson !== null
  );

  return (
    <div>
      <PageHeader title={course.title} description={`/courses/${course.slug}`} />

      <CourseManageTabs courseId={course.id} />

      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <SectionTitle>Course details</SectionTitle>
            <CourseForm course={course} />
          </Card>

          <Card className="p-6">
            <SectionTitle hint="Enrollments, progress, the quiz and its attempts go with it.">
              Danger zone
            </SectionTitle>

            <ActionForm
              action={deleteCourseAction}
              fields={{ courseId: course.id }}
              submitLabel="Delete course"
              pendingLabel="Deleting…"
              variant="danger"
              size="md"
              confirm={`Delete "${course.title}" and everything in it? This cannot be undone.`}
            />
          </Card>
        </div>

        <div>
          <SectionTitle hint="Students work through these in order.">Lessons</SectionTitle>
          <LessonEditor courseId={course.id} lessons={lessons} />
        </div>
      </div>
    </div>
  );
}
