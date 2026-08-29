import type { Metadata } from 'next';
import Link from 'next/link';

import { listMyAttempts } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { formatDateTime } from '@/lib/format';
import { Badge, EmptyState, LinkButton, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'My Results' };

/**
 * Stored quiz attempts. Each one keeps the graded answers, so a result can be
 * opened again long after it was submitted.
 */
export default async function MyResultsPage() {
  await requireRole([ROLES.STUDENT]);
  const attempts = await listMyAttempts();

  const best = attempts.length > 0 ? Math.max(...attempts.map((a) => a.percentage)) : null;
  const avg =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
      : null;

  return (
    <div>
      <PageHeader title="My Results" description="Every quiz you have submitted, newest first." />

      {attempts.length === 0 ? (
        <EmptyState
          title="No quiz attempts yet"
          description="Take a course quiz and your score will show up here."
          action={<LinkButton href="/my-courses">Go to my courses</LinkButton>}
        />
      ) : (
        <>
          {/* Stats strip */}
          <div
            className="mb-8 flex flex-wrap gap-6 rounded-2xl p-5 bg-gradient-to-br from-brand-50 to-brand-100/50 border border-brand-200 dark:from-slate-900 dark:to-brand-950/20 dark:border-brand-900/50"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Attempts</p>
              <p className="mt-0.5 text-2xl font-bold text-brand-700 dark:text-brand-400" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {attempts.length}
              </p>
            </div>
            {best !== null ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Best score</p>
                <p className="mt-0.5 text-2xl font-bold text-brand-700 dark:text-brand-400" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {best}%
                </p>
              </div>
            ) : null}
            {avg !== null ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Average</p>
                <p className="mt-0.5 text-2xl font-bold text-brand-700 dark:text-brand-400" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {avg}%
                </p>
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            {attempts.map((attempt) => (
              <div
                key={attempt.id}
                className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm transition-shadow hover:shadow-md dark:hover:shadow-brand-900/10"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <h2
                      className="font-bold text-slate-900 dark:text-white"
                      style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                    >
                      {attempt.courseTitle ?? 'Course'}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                      {formatDateTime(attempt.submittedAt)} · {attempt.score} of {attempt.totalQuestions} correct
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Score circle */}
                    <div
                      className={`flex h-14 w-14 flex-col items-center justify-center rounded-full text-white shadow-sm ${attempt.percentage >= 60 ? 'bg-gradient-to-br from-emerald-500 to-emerald-600' : 'bg-gradient-to-br from-amber-500 to-amber-600'}`}
                    >
                      <span className="text-sm font-bold leading-none">{attempt.percentage}%</span>
                    </div>

                    <Badge tone={attempt.percentage >= 60 ? 'success' : 'warning'}>
                      {attempt.percentage >= 60 ? 'Passed' : 'Try again'}
                    </Badge>

                    {attempt.courseId ? (
                      <Link
                        href={`/learn/${attempt.courseId}/quiz`}
                        className="text-xs font-semibold text-brand-600 dark:text-brand-400 transition-colors"
                      >
                        Retake →
                      </Link>
                    ) : null}
                  </div>
                </div>

                {/* Answer review */}
                {attempt.review.length > 0 ? (
                  <details className="border-t border-slate-100 dark:border-slate-800">
                    <summary className="cursor-pointer px-5 py-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors select-none">
                      Review answers ({attempt.review.filter((a) => a.isCorrect).length}/{attempt.review.length} correct)
                    </summary>

                    <ul className="space-y-4 px-5 pb-5 pt-3">
                      {attempt.review.map((answer) => (
                        <li key={answer.questionIndex} className="text-sm">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {answer.questionIndex + 1}. {answer.prompt}
                          </p>

                          <div className="mt-1.5 flex items-start gap-2">
                            <span
                              className="mt-0.5 shrink-0 text-base"
                            >
                              {answer.isCorrect ? '✅' : '❌'}
                            </span>
                            <div>
                              <p className="text-slate-600 dark:text-slate-400">
                                Your answer:{' '}
                                <span className={answer.isCorrect ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'font-medium text-red-700 dark:text-red-400'}>
                                  {answer.selectedIndex === null
                                    ? 'not answered'
                                    : answer.options[answer.selectedIndex]}
                                </span>
                              </p>
                              {!answer.isCorrect ? (
                                <p className="text-slate-600 dark:text-slate-400">
                                  Correct:{' '}
                                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                    {answer.options[answer.correctIndex]}
                                  </span>
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
