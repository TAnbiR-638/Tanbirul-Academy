import type { Metadata } from 'next';
import Link from 'next/link';

import { listEditablePosts } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { BLOG_ROLES, ROLES } from '@/lib/roles';
import { formatDate } from '@/lib/format';
import { setBlogStatusAction, deleteBlogPostAction } from '@/actions/blog';
import { ActionForm } from '@/components/action-form';
import { Badge, Card, EmptyState, LinkButton, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Blog editor' };

/**
 * The blog editor list - drafts included. Only Admin and Content Manager get here;
 * an Instructor is redirected away. Admins see every post, a Content Manager sees
 * their own, which is what `GET /api/blog-posts/mine` returns.
 */
export default async function ManageBlogPage() {
  const user = await requireRole(BLOG_ROLES);
  const posts = await listEditablePosts();

  const drafts = posts.filter((post) => post.status === 'draft').length;

  return (
    <div>
      <PageHeader
        title="Blog"
        description={
          user.role === ROLES.ADMIN
            ? `Every post on the platform · ${drafts} in draft.`
            : `Your posts · ${drafts} in draft.`
        }
        actions={<LinkButton href="/manage/blog/new">Write a post</LinkButton>}
      />

      {posts.length === 0 ? (
        <EmptyState
          title="No posts yet"
          description="Write your first post. It stays a draft until you publish it."
          action={<LinkButton href="/manage/blog/new">Write a post</LinkButton>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Post</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Published</th>
                <th className="px-5 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {posts.map((post) => (
                <tr key={post.id}>
                  <td className="px-5 py-4">
                    <Link
                      href={`/manage/blog/${post.id}`}
                      className="font-medium text-slate-900 hover:text-brand-700"
                    >
                      {post.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {post.author ? post.author.fullName || post.author.username : 'Unknown author'}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    {post.status === 'published' ? (
                      <Badge tone="success">Published</Badge>
                    ) : (
                      <Badge tone="warning">Draft</Badge>
                    )}
                  </td>

                  <td className="px-5 py-4 text-slate-600">{formatDate(post.publishedDate)}</td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap justify-end gap-2">
                      <LinkButton href={`/manage/blog/${post.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>

                      <ActionForm
                        action={setBlogStatusAction}
                        fields={{
                          postId: post.id,
                          status: post.status === 'published' ? 'draft' : 'published',
                        }}
                        submitLabel={post.status === 'published' ? 'Unpublish' : 'Publish'}
                        pendingLabel="Working…"
                      />

                      {post.status === 'published' ? (
                        <LinkButton href={`/blog/${post.slug}`} variant="ghost" size="sm">
                          View
                        </LinkButton>
                      ) : null}

                      <ActionForm
                        action={deleteBlogPostAction}
                        fields={{ postId: post.id }}
                        submitLabel="Delete"
                        pendingLabel="Deleting…"
                        variant="danger"
                        confirm={`Delete "${post.title}"? This cannot be undone.`}
                      />
                    </div>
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
