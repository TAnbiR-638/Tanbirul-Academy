'use server';

import { revalidateTag } from 'next/cache';

import { ApiError, strapiFetch, TAGS } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { ROLES, STAFF_ROLES } from '@/lib/roles';
import type { ActionState, QuizForStaff, QuizResult } from '@/lib/types';

export type QuizDraft = {
  title: string;
  passingScore: number;
  questions: { prompt: string; options: string[]; correctIndex: number }[];
};

/**
 * The quiz editor is a stateful client component, so its action takes a typed
 * payload instead of FormData. Validation still happens on the backend - this
 * only shapes the request.
 */
export async function saveQuizAction(courseId: string, draft: QuizDraft): Promise<ActionState> {
  await requireRole(STAFF_ROLES);

  try {
    await strapiFetch<{ data: QuizForStaff }>(`/courses/${courseId}/quiz`, {
      method: 'PUT',
      body: draft,
    });
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError ? error.message : 'Could not save the quiz',
    };
  }

  revalidateTag(TAGS.courses);
  revalidateTag(TAGS.course(courseId));
  return { ok: true, message: 'Quiz saved' };
}

export async function deleteQuizAction(courseId: string): Promise<ActionState> {
  await requireRole(STAFF_ROLES);

  try {
    await strapiFetch(`/courses/${courseId}/quiz`, { method: 'DELETE' });
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError ? error.message : 'Could not delete the quiz',
    };
  }

  revalidateTag(TAGS.courses);
  revalidateTag(TAGS.course(courseId));
  return { ok: true, message: 'Quiz deleted' };
}

/**
 * Submitting a quiz sends only the picked option indexes. The score comes back
 * from Strapi, which is the only place that knows the correct answers.
 */
export async function submitQuizAction(
  courseId: string,
  answers: (number | null)[]
): Promise<{ ok: true; result: QuizResult } | { ok: false; message: string }> {
  await requireRole([ROLES.STUDENT]);

  try {
    const response = await strapiFetch<{ data: QuizResult }>(`/courses/${courseId}/quiz/submit`, {
      method: 'POST',
      body: { answers },
    });

    revalidateTag(TAGS.myCourses);
    return { ok: true, result: response.data };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError ? error.message : 'Could not submit the quiz',
    };
  }
}
