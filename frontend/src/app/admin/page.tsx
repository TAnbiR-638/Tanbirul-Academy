import type { Metadata } from 'next';

import { getAdminStats } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { Card, LinkButton, PageHeader, SectionTitle, StatCard } from '@/components/ui';

export const metadata: Metadata = { title: 'Admin panel' };

/**
 * Platform statistics. Every number is counted by Strapi in
 * `GET /api/admin-panel/stats`, so the dashboard cannot drift from the database.
 *
 * The role check is repeated here rather than left to the layout: a layout and its
 * page render in parallel, so without it this page would fetch admin data (and be
 * refused) while the layout is still deciding to redirect.
 */
export default async function AdminOverviewPage() {
  await requireRole([ROLES.ADMIN]);
  const stats = await getAdminStats();

  return (
    <div>
      <PageHeader
        title="Admin panel"
        description="How the platform is doing right now."
        actions={<LinkButton href="/admin/users">Manage users</LinkButton>}
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={stats.totalUsers} hint="Across all four roles" />
        <StatCard label="Courses" value={stats.courses} hint={`${stats.lessons} lessons in total`} />
        <StatCard label="Enrollments" value={stats.enrollments} hint="Student ↔ course links" />
        <StatCard
          label="Quiz attempts"
          value={stats.quizAttempts}
          hint={`${stats.quizzes} quizzes published`}
        />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <SectionTitle hint="Change anyone's role from the users page.">Users by role</SectionTitle>

          <Card className="divide-y divide-slate-100">
            {stats.usersByRole.map((entry) => (
              <div key={entry.role} className="flex items-center justify-between px-5 py-3.5">
                <span className="text-sm text-slate-700">{entry.label}</span>
                <span className="text-sm font-semibold text-slate-900">{entry.count}</span>
              </div>
            ))}
          </Card>
        </div>

        <div>
          <SectionTitle hint="Drafts are invisible to the public until published.">Blog</SectionTitle>

          <Card className="divide-y divide-slate-100">
            <div className="flex items-center justify-between px-5 py-3.5">
              <span className="text-sm text-slate-700">Published</span>
              <span className="text-sm font-semibold text-slate-900">{stats.blogPosts.published}</span>
            </div>
            <div className="flex items-center justify-between px-5 py-3.5">
              <span className="text-sm text-slate-700">Drafts</span>
              <span className="text-sm font-semibold text-slate-900">{stats.blogPosts.draft}</span>
            </div>
          </Card>

          <div className="mt-4 flex flex-wrap gap-2">
            <LinkButton href="/manage/blog" variant="secondary" size="sm">
              Open the blog editor
            </LinkButton>
            <LinkButton href="/manage" variant="secondary" size="sm">
              Open all courses
            </LinkButton>
          </div>
        </div>
      </div>
    </div>
  );
}
