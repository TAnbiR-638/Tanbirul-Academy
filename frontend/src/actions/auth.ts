'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { ApiError, AUTH_COOKIE, strapiFetch } from '@/lib/api';
import { SESSION_COOKIE_OPTIONS } from '@/lib/session';
import { SIGNUP_ROLES, type Role } from '@/lib/roles';
import type { ActionState, SessionUser } from '@/lib/types';

type AuthResponse = { jwt: string; user: SessionUser };

const asString = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '');

const storeToken = async (jwt: string) => {
  (await cookies()).set(AUTH_COOKIE, jwt, SESSION_COOKIE_OPTIONS);
};

/**
 * Where to land after signing in. Only in-app paths are accepted, so a crafted
 * `?next=https://evil.example` cannot turn the login form into an open redirect.
 * `/dashboard` then forwards each role to its own home.
 */
const safeNext = (value: FormDataEntryValue | null): string => {
  const next = asString(value);
  return next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
};

/**
 * Login and sign-up both end with the JWT in an httpOnly cookie. The token is
 * therefore invisible to client JavaScript - no localStorage, no XSS token theft.
 */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const identifier = asString(formData.get('identifier'));
  const password = asString(formData.get('password'));

  if (!identifier || !password) {
    return { ok: false, message: 'Enter your email and password' };
  }

  try {
    const auth = await strapiFetch<AuthResponse>('/auth/local', {
      method: 'POST',
      auth: false,
      body: { identifier, password },
    });

    await storeToken(auth.jwt);
  } catch (error) {
    const message =
      error instanceof ApiError && error.status === 400
        ? 'Those credentials do not match an account'
        : 'Could not sign you in. Please try again.';
    return { ok: false, message };
  }

  // redirect() throws by design, so it has to sit outside the try block.
  redirect(safeNext(formData.get('next')));
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const fullName = asString(formData.get('fullName'));
  const email = asString(formData.get('email'));
  const password = asString(formData.get('password'));
  const role = asString(formData.get('role')) as Role;

  if (!fullName || !email || !password) {
    return { ok: false, message: 'Name, email and password are all required' };
  }
  if (password.length < 8) {
    return { ok: false, message: 'Password must be at least 8 characters' };
  }
  // The backend rejects admin / content_manager here too - this is only so the
  // user gets a message instead of a raw 400.
  if (!SIGNUP_ROLES.includes(role)) {
    return { ok: false, message: 'Choose whether you are joining to learn or to teach' };
  }

  try {
    const auth = await strapiFetch<AuthResponse>('/account/register', {
      method: 'POST',
      auth: false,
      body: { fullName, email, password, role },
    });

    await storeToken(auth.jwt);
  } catch (error) {
    const message = error instanceof ApiError ? error.message : 'Could not create your account';
    return { ok: false, message };
  }

  redirect('/dashboard');
}

export async function logoutAction() {
  (await cookies()).delete(AUTH_COOKIE);
  redirect('/');
}
