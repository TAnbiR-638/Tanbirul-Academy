'use client';

import { useState, useTransition } from 'react';

import { submitQuizAction } from '@/actions/quiz';
import type { QuizForStudent, QuizResult } from '@/lib/types';
import { Alert, Badge, Button, Card } from './ui';

/**
 * Taking the quiz.
 *
 * The component holds the picked option per question and posts only those
 * indexes. It never receives `correctIndex` beforehand - the score and the
 * per-question review both come back from the backend after grading.
 */
export function QuizForm({
  courseId,
  quiz,
}: {
  courseId: string;
  quiz: QuizForStudent;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.questions.map(() => null));
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const answeredCount = answers.filter((answer) => answer !== null).length;

  const pick = (questionIndex: number, optionIndex: number) => {
    setAnswers((current) => current.map((value, index) => (index === questionIndex ? optionIndex : value)));
  };

  const submit = () => {
    setError(null);

    startTransition(async () => {
      const response = await submitQuizAction(courseId, answers);

      if (!response.ok) {
        setError(response.message);
        return;
      }

      setResult(response.result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const retake = () => {
    setResult(null);
    setAnswers(quiz.questions.map(() => null));
  };

  if (result) {
    return <QuizResultView result={result} onRetake={retake} />;
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {quiz.questions.length} question{quiz.questions.length === 1 ? '' : 's'} · pass mark{' '}
        {quiz.passingScore}% · answered {answeredCount} of {quiz.questions.length}
      </p>

      {quiz.questions.map((question, questionIndex) => (
        <Card key={question.index} className="p-5">
          <fieldset>
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">
              {questionIndex + 1}. {question.prompt}
            </legend>

            <div className="mt-3 space-y-2">
              {question.options.map((option, optionIndex) => (
                <label
                  key={optionIndex}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm transition hover:border-brand-400 dark:hover:border-brand-500 has-checked:border-brand-500 dark:has-checked:border-brand-400 has-checked:bg-brand-50 dark:has-checked:bg-brand-900/30"
                >
                  <input
                    type="radio"
                    name={`question-${questionIndex}`}
                    checked={answers[questionIndex] === optionIndex}
                    onChange={() => pick(questionIndex, optionIndex)}
                  />
                  <span className="text-slate-700 dark:text-slate-300">{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
      ))}

      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={submit} disabled={pending}>
          {pending ? 'Grading…' : 'Submit answers'}
        </Button>
        {answeredCount < quiz.questions.length ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Unanswered questions are marked wrong — you can retake the quiz afterwards.
          </p>
        ) : null}
      </div>
    </div>
  );
}

function QuizResultView({ result, onRetake }: { result: QuizResult; onRetake: () => void }) {
  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Your score</p>
            <p className="mt-1 text-4xl font-semibold text-slate-900 dark:text-white">{result.percentage}%</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {result.score} of {result.totalQuestions} correct · pass mark {result.passingScore}%
            </p>
          </div>

          <Badge tone={result.passed ? 'success' : 'warning'}>
            {result.passed ? 'Passed' : 'Not passed yet'}
          </Badge>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={onRetake}>
            Retake the quiz
          </Button>
        </div>

        <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
          This attempt is saved — you can find it again under “My Results”.
        </p>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Review</h2>

        {result.review.map((answer) => (
          <Card key={answer.questionIndex} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {answer.questionIndex + 1}. {answer.prompt}
              </p>
              <Badge tone={answer.isCorrect ? 'success' : 'danger'}>
                {answer.isCorrect ? 'Correct' : 'Wrong'}
              </Badge>
            </div>

            <ul className="mt-3 space-y-1.5 text-sm">
              {answer.options.map((option, optionIndex) => {
                const isAnswerKey = optionIndex === answer.correctIndex;
                const isPicked = optionIndex === answer.selectedIndex;

                return (
                  <li
                    key={optionIndex}
                    className={`rounded-lg px-3 py-1.5 ${
                      isAnswerKey
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 border border-transparent dark:border-emerald-900/50'
                        : isPicked
                          ? 'bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-400 border border-transparent dark:border-red-900/50'
                          : 'text-slate-600 dark:text-slate-400 border border-transparent'
                    }`}
                  >
                    {option}
                    {isAnswerKey ? <span className="ml-2 text-xs font-medium">correct answer</span> : null}
                    {isPicked && !isAnswerKey ? (
                      <span className="ml-2 text-xs font-medium">your answer</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {answer.selectedIndex === null ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">You left this question unanswered.</p>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
