'use server';

import { revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';

import { ApiError, strapiFetch, TAGS } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import type { ActionState } from '@/lib/types';

/**
 * Enrollment is student-only. `courseId` may be a slug or a documentId - the
 * backend resolves either, and takes the student from the JWT rather than the
 * form, so nobody can enroll somebody else.
 */
export async function enrollAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole([ROLES.STUDENT]);

  const courseId = formData.get('courseId');
  const slug = formData.get('slug');

  if (typeof courseId !== 'string' || !courseId) {
    return { ok: false, message: 'Missing course reference' };
  }

  try {
    await strapiFetch('/enrollments', { method: 'POST', body: { courseId } });
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError ? error.message : 'Could not enroll you in this course',
    };
  }

  revalidateTag(TAGS.myCourses);
  revalidateTag(TAGS.courses);
  redirect(`/learn/${typeof slug === 'string' && slug ? slug : courseId}`);
}
