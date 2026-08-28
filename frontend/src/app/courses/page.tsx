import type { Metadata } from 'next';

import { listCourses } from '@/lib/data';
import { CourseCard } from '@/components/course-card';
import { Pagination } from '@/components/pagination';
import { Button, EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Courses' };

/** The public catalogue. Search and paging are plain GET form parameters. */
export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const { data: courses, meta } = await listCourses({ page, q });

  return (
    <div>
      <PageHeader
        title="Courses"
        description="Browse everything published on Tanbirul Academy. Sign in as a student to enroll."
      />

      <form className="mb-8 flex flex-wrap gap-2" role="search">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search by title or description"
          aria-label="Search courses"
          className="field max-w-sm"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {courses.length === 0 ? (
        <EmptyState
          title={q ? `No courses match “${q}”` : 'No courses published yet'}
          description={q ? 'Try a different search term.' : 'Check back soon.'}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} href={`/courses/${course.slug}`} />
            ))}
          </div>

          <Pagination page={meta.page} pageCount={meta.pageCount} basePath="/courses" params={{ q }} />
        </>
      )}
    </div>
  );
}
