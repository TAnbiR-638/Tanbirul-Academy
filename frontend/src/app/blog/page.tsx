import type { Metadata } from 'next';
import Link from 'next/link';

import { listPublishedPosts } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { Pagination } from '@/components/pagination';
import { Card, EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Blog' };

/**
 * Anyone can read the blog. Only published posts ever reach this page - the
 * backend filters drafts out of the response, so there is nothing to leak.
 */
export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const { data: posts, meta } = await listPublishedPosts({ page });

  return (
    <div>
      <PageHeader title="Blog" description="Notes, updates and study tips from the Tanbirul Academy team." />

      {posts.length === 0 ? (
        <EmptyState title="Nothing published yet" description="The first post is on its way." />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Card key={post.id} className="flex h-full flex-col overflow-hidden transition hover:shadow-md">
                {post.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.coverImageUrl} alt="" className="h-36 w-full object-cover" loading="lazy" />
                ) : null}

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs text-slate-500">{formatDate(post.publishedDate)}</p>
                  <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                    <Link href={`/blog/${post.slug}`} className="hover:text-brand-700">
                      {post.title}
                    </Link>
                  </h2>
                  {post.excerpt ? <p className="mt-2 text-sm text-slate-600">{post.excerpt}</p> : null}

                  <p className="mt-auto pt-4 text-xs text-slate-500">
                    {post.author ? `By ${post.author.fullName || post.author.username}` : 'Tanbirul Academy'}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <Pagination page={meta.page} pageCount={meta.pageCount} basePath="/blog" />
        </>
      )}
    </div>
  );
}
