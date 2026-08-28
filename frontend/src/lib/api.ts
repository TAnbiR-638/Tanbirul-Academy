import 'server-only';
import { cookies } from 'next/headers';

/**
 * The single place the frontend talks to Strapi.
 *
 * Everything goes through the server: the JWT lives in an httpOnly cookie, so
 * it is attached here and never handed to the browser. A user cannot read their
 * own token out of devtools, and no API call is made straight from client code.
 */

const STRAPI_URL = (process.env.STRAPI_URL ?? 'http://localhost:1337').replace(/\/$/, '');

export const AUTH_COOKIE = 'ta_token';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Send the signed-in user's JWT. Off for public endpoints. */
  auth?: boolean;
  /** Next.js cache tags, so a mutation can revalidate exactly what changed. */
  tags?: string[];
  cache?: RequestCache;
};

export const getToken = async () => (await cookies()).get(AUTH_COOKIE)?.value ?? null;

export async function strapiFetch<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, auth = true, tags, cache } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${STRAPI_URL}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    // Reads are tagged so they can be revalidated; writes are never cached.
    cache: cache ?? (method === 'GET' ? undefined : 'no-store'),
    next: method === 'GET' && tags ? { tags } : undefined,
  });

  const text = await response.text();
  const payload = text ? safeJson(text) : null;

  if (!response.ok) {
    throw new ApiError(errorMessage(payload, response.status), response.status);
  }

  return payload as T;
}

/**
 * For data a page can live without: a 401/403/404 becomes `null` instead of an
 * exception, so an optional panel can be skipped rather than crashing the page.
 */
export async function strapiFetchOptional<T>(path: string, options: Options = {}): Promise<T | null> {
  try {
    return await strapiFetch<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && [401, 403, 404].includes(error.status)) return null;
    throw error;
  }
}

const safeJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return { error: { message: text } };
  }
};

const errorMessage = (payload: unknown, status: number): string => {
  const fromStrapi = (payload as { error?: { message?: string } } | null)?.error?.message;
  if (fromStrapi) return fromStrapi;

  if (status === 401) return 'Please sign in to continue';
  if (status === 403) return 'Your role does not allow that action';
  if (status === 404) return 'Not found';
  return `Request failed (${status})`;
};

/** Cache tags used across the app, so revalidation stays consistent. */
export const TAGS = {
  courses: 'courses',
  course: (id: string) => `course:${id}`,
  myCourses: 'my-courses',
  blog: 'blog',
  blogManage: 'blog-manage',
  adminUsers: 'admin-users',
  adminStats: 'admin-stats',
};
