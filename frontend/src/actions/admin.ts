'use server';

import { revalidateTag } from 'next/cache';

import { ApiError, strapiFetch, TAGS } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { ROLES, type Role } from '@/lib/roles';
import type { ActionState } from '@/lib/types';

const asString = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '');

const failure = (error: unknown, fallback: string): ActionState => ({
  ok: false,
  message: error instanceof ApiError ? error.message : fallback,
});

const refresh = () => {
  revalidateTag(TAGS.adminUsers);
  revalidateTag(TAGS.adminStats);
};

const KNOWN_ROLES = Object.values(ROLES) as Role[];

/**
 * Assigning roles is admin-only. Strapi refuses to let an admin change their own
 * role or remove the last admin, so those guards do not live here.
 */
export async function updateUserRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole([ROLES.ADMIN]);

  const userId = asString(formData.get('userId'));
  const role = asString(formData.get('role')) as Role;

  if (!userId) return { ok: false, message: 'Missing user reference' };
  if (!KNOWN_ROLES.includes(role)) return { ok: false, message: 'Unknown role' };

  try {
    await strapiFetch(`/admin-panel/users/${userId}/role`, { method: 'PUT', body: { role } });
  } catch (error) {
    return failure(error, 'Could not change the role');
  }

  refresh();
  return { ok: true, message: 'Role updated' };
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole([ROLES.ADMIN]);

  const userId = asString(formData.get('userId'));
  if (!userId) return { ok: false, message: 'Missing user reference' };

  try {
    await strapiFetch(`/admin-panel/users/${userId}`, { method: 'DELETE' });
  } catch (error) {
    return failure(error, 'Could not delete the user');
  }

  refresh();
  revalidateTag(TAGS.courses);
  revalidateTag(TAGS.blogManage);
  return { ok: true, message: 'User deleted' };
}
