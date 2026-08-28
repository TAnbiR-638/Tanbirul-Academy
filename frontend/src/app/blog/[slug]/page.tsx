import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getPublishedPost } from '@/lib/data';
import { formatDate, toParagraphs } from '@/lib/format';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  return { title: post?.title ?? 'Post' };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);

  // A draft is a 404 here, exactly like a post that does not exist.
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-2xl">
      <p className="text-sm text-slate-500">
        <Link href="/blog" className="hover:text-slate-800">
          Blog
        </Link>{' '}
        / {formatDate(post.publishedDate)}
      </p>

      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{post.title}</h1>

      <p className="mt-3 text-sm text-slate-600">
        {post.author ? `By ${post.author.fullName || post.author.username}` : 'Tanbirul Academy'}
      </p>

      {post.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImageUrl}
          alt=""
          className="mt-6 w-full rounded-xl border border-slate-200 object-cover"
        />
      ) : null}

      <div className="mt-8 space-y-4 text-base leading-relaxed text-slate-700">
        {toParagraphs(post.body).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
}
