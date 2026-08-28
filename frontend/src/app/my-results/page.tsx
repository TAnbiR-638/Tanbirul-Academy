import type { Metadata } from 'next';
import Link from 'next/link';

import { listMyAttempts } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { formatDateTime } from '@/lib/format';
import { Badge, Card, EmptyState, LinkButton, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'My Results' };

/**
 * Stored quiz attempts. Each one keeps the graded answers, so a result can be
 * opened again long after it was submitted.
 */
export default async function MyResultsPage() {
  await requireRole([ROLES.STUDENT]);
  const attempts = await listMyAttempts();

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
        <div className="space-y-4">
          {attempts.map((attempt) => (
            <Card key={attempt.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">{attempt.courseTitle ?? 'Course'}</h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {formatDateTime(attempt.submittedAt)} · {attempt.score} of {attempt.totalQuestions}{' '}
                    correct
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Badge tone={attempt.percentage >= 60 ? 'success' : 'warning'}>
                    {attempt.percentage}%
                  </Badge>
                  {attempt.courseId ? (
                    <Link
                      href={`/learn/${attempt.courseId}/quiz`}
                      className="text-sm font-medium text-brand-700 hover:text-brand-800"
                    >
                      Retake →
                    </Link>
                  ) : null}
                </div>
              </div>

              {attempt.review.length > 0 ? (
                <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-sm font-medium text-slate-700">
                    See the answers
                  </summary>

                  <ul className="mt-3 space-y-3">
                    {attempt.review.map((answer) => (
                      <li key={answer.questionIndex} className="text-sm">
                        <p className="font-medium text-slate-800">
                          {answer.questionIndex + 1}. {answer.prompt}
                        </p>
                        <p className="mt-1 text-slate-600">
                          Your answer:{' '}
                          <span className={answer.isCorrect ? 'text-emerald-700' : 'text-red-700'}>
                            {answer.selectedIndex === null
                              ? 'not answered'
                              : answer.options[answer.selectedIndex]}
                          </span>
                        </p>
                        {!answer.isCorrect ? (
                          <p className="text-slate-600">
                            Correct answer:{' '}
                            <span className="text-emerald-700">{answer.options[answer.correctIndex]}</span>
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
