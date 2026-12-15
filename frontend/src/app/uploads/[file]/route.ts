import { STRAPI_URL } from '@/lib/api';

/**
 * Serves covers stored on Strapi's local disk.
 *
 * The browser never talks to Strapi directly (and cannot reach it inside Docker),
 * so the relative `/uploads/...` URLs Strapi stores are passed through here. With
 * Cloudinary configured the URLs are absolute and this route is not used.
 */
const IMAGE_NAME = /^[\w-]+\.(png|jpe?g|webp)$/i;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!IMAGE_NAME.test(file)) return new Response('Not found', { status: 404 });

  const upstream = await fetch(`${STRAPI_URL}/uploads/${file}`, { cache: 'no-store' });
  if (!upstream.ok) return new Response('Not found', { status: 404 });

  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      // File names carry a unique hash, so a name never changes its content.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
