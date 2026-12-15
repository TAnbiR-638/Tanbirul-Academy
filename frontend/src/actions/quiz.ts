'use server';

import { revalidateTag } from 'next/cache';

import { ApiError, strapiFetch, TAGS } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { ROLES, STAFF_ROLES } from '@/lib/roles';
import type { ActionState, QuestionType, QuizForStaff, QuizResult, StoredAttempt } from '@/lib/types';

export type QuizDraft = {
  title: string;
  passingScore: number;
  questions: {
    type: QuestionType;
    prompt: string;
    options: string[];
    correctIndex: number | null;
    modelAnswer: string;
    explanation: string;
  }[];
};

/** Per question: an option index (MCQ), the typed text (written), or null. */
export type SubmittedAnswer = number | string | null;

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
 * Submitting a quiz sends only the picked option indexes and written text. The
 * score comes back from Strapi, which is the only place that knows the answers.
 */
export async function submitQuizAction(
  courseId: string,
  answers: SubmittedAnswer[]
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

export type WrittenMark = { questionIndex: number; correct: boolean; feedback: string };

/**
 * Marking the written answers of one attempt. Strapi re-checks that the caller
 * may manage the attempt's course and recomputes the score from every row.
 */
export async function gradeAttemptAction(
  attemptId: string,
  courseId: string,
  grades: WrittenMark[]
): Promise<{ ok: true; attempt: StoredAttempt } | { ok: false; message: string }> {
  await requireRole(STAFF_ROLES);

  if (grades.length === 0) return { ok: false, message: 'Mark at least one answer first' };

  try {
    const response = await strapiFetch<{ data: StoredAttempt }>(`/quiz-attempts/${attemptId}/grade`, {
      method: 'PUT',
      body: { grades },
    });

    revalidateTag(TAGS.course(courseId));
    return { ok: true, attempt: response.data };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError ? error.message : 'Could not save the marks',
    };
  }
}
