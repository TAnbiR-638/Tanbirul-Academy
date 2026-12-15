import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { AUTH_COOKIE, strapiFetchOptional } from './api';
import type { SessionUser } from './types';
import type { Role } from './roles';
import { homePathFor } from './roles';

/**
 * Session handling.
 *
 * The role always comes from the backend (`GET /api/account/me`, resolved from
 * the JWT), never from anything the browser could edit. `cache` makes it one
 * request per render even if five components ask for it.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const response = await strapiFetchOptional<{ data: SessionUser }>('/account/me', {
    cache: 'no-store',
  });

  return response?.data ?? null;
});

/** Page-level guard: any signed-in user. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  // The middleware only lets signed-out visitors through, so the visitor has a
  // cookie the backend refuses. `expired` makes the middleware drop it - a plain
  // /login would bounce them straight back here, forever.
  if (!user) redirect('/login?expired=1');
  return user;
}

/**
 * Page-level guard by role. This is the second gate, not the only one - the
 * matching Strapi route rejects the request as well, so a hand-crafted API call
 * gets a 403 even though there is no page to render.
 */
export async function requireRole(allowed: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.role || !allowed.includes(user.role)) redirect(homePathFor(user.role));
  return user;
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 24 * 7,
};
