import { getSession } from '@/lib/session';
import { homePathFor } from '@/lib/roles';
import { listCourses, listPublishedPosts } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { CourseCard } from '@/components/course-card';
import { Card, LinkButton } from '@/components/ui';
import Link from 'next/link';

/** The public landing page: what the platform is, plus a taste of the content. */
export default async function HomePage() {
  const [user, courses, posts] = await Promise.all([
    getSession(),
    listCourses({ page: 1 }),
    listPublishedPosts({ page: 1 }),
  ]);

  const featured = courses.data.slice(0, 3);
  const latestPosts = posts.data.slice(0, 2);

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold tracking-wide text-brand-700 uppercase">
            Learning management system
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            Learn, teach and track it all in one place.
          </h1>
          <p className="mt-4 max-w-xl text-base text-slate-600">
            Tanbirul Academy hosts courses with ordered lessons, auto-graded quizzes and progress you can
            actually see. Instructors run their own courses, content managers look after the catalogue and
            the blog, and admins keep an eye on the whole platform.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            {user ? (
              <LinkButton href={homePathFor(user.role)}>Go to my dashboard</LinkButton>
            ) : (
              <LinkButton href="/register">Create a free account</LinkButton>
            )}
            <LinkButton href="/courses" variant="secondary">
              Browse courses
            </LinkButton>
          </div>
        </div>

        <Card className="p-6">
          <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
            Who does what
          </h2>
          <dl className="mt-4 space-y-4 text-sm">
            {[
              {
                role: 'Student',
                text: 'Enroll in courses, work through lessons in order, mark them complete and take the quiz.',
              },
              {
                role: 'Instructor',
                text: 'Build your own courses, lessons and quizzes, and follow your students’ progress.',
              },
              {
                role: 'Content Manager',
                text: 'Manage every course in the catalogue and write the blog.',
              },
              {
                role: 'Admin',
                text: 'Everything a content manager can do, plus users, roles and platform statistics.',
              },
            ].map((entry) => (
              <div key={entry.role} className="flex gap-3">
                <dt className="w-32 shrink-0 font-medium text-slate-900">{entry.role}</dt>
                <dd className="text-slate-600">{entry.text}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      {featured.length > 0 ? (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Fresh from the catalogue</h2>
              <p className="mt-1 text-sm text-slate-600">
                {courses.meta.total} course{courses.meta.total === 1 ? '' : 's'} available right now.
              </p>
            </div>
            <Link href="/courses" className="text-sm font-medium text-brand-700 hover:text-brand-800">
              See all →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((course) => (
              <CourseCard key={course.id} course={course} href={`/courses/${course.slug}`} />
            ))}
          </div>
        </section>
      ) : null}

      {latestPosts.length > 0 ? (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold text-slate-900">From the blog</h2>
            <Link href="/blog" className="text-sm font-medium text-brand-700 hover:text-brand-800">
              All posts →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {latestPosts.map((post) => (
              <Card key={post.id} className="p-6">
                <p className="text-xs text-slate-500">{formatDate(post.publishedDate)}</p>
                <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                  <Link href={`/blog/${post.slug}`} className="hover:text-brand-700">
                    {post.title}
                  </Link>
                </h3>
                {post.excerpt ? <p className="mt-2 text-sm text-slate-600">{post.excerpt}</p> : null}
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
