'use client';

import { useState, useTransition } from 'react';

import { deleteQuizAction, saveQuizAction, type QuizDraft } from '@/actions/quiz';
import type { ActionState, QuizForStaff } from '@/lib/types';
import { Alert, Button, Card, Field } from './ui';

/**
 * The quiz builder. Questions live in local state while they are being edited and
 * are sent as one payload on save, which keeps the whole quiz consistent - Strapi
 * replaces the question list in a single write.
 */

type DraftQuestion = { prompt: string; options: string[]; correctIndex: number };

const OPTION_COUNT = 4;

const blankQuestion = (): DraftQuestion => ({
  prompt: '',
  options: Array.from({ length: OPTION_COUNT }, () => ''),
  correctIndex: 0,
});

const toDraftQuestions = (quiz: QuizForStaff | null): DraftQuestion[] => {
  if (!quiz || quiz.questions.length === 0) return [blankQuestion()];

  return quiz.questions.map((question) => ({
    prompt: question.prompt,
    // Pad short option lists so every question renders the same four rows.
    options: Array.from({ length: Math.max(OPTION_COUNT, question.options.length) }, (_, index) =>
      question.options[index] ?? ''
    ),
    correctIndex: question.correctIndex,
  }));
};

export function QuizEditor({ courseId, quiz }: { courseId: string; quiz: QuizForStaff | null }) {
  const [title, setTitle] = useState(quiz?.title ?? 'Course quiz');
  const [passingScore, setPassingScore] = useState(quiz?.passingScore ?? 60);
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => toDraftQuestions(quiz));
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();

  const patchQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((current) =>
      current.map((question, position) => (position === index ? { ...question, ...patch } : question))
    );
  };

  const patchOption = (questionIndex: number, optionIndex: number, value: string) => {
    setQuestions((current) =>
      current.map((question, position) =>
        position === questionIndex
          ? {
              ...question,
              options: question.options.map((option, slot) => (slot === optionIndex ? value : option)),
            }
          : question
      )
    );
  };

  const addQuestion = () => setQuestions((current) => [...current, blankQuestion()]);

  const removeQuestion = (index: number) => {
    setQuestions((current) =>
      current.length === 1 ? current : current.filter((_, position) => position !== index)
    );
  };

  const save = () => {
    // Blank options are dropped, so a question can have fewer than four choices.
    const draft: QuizDraft = {
      title: title.trim() || 'Course quiz',
      passingScore,
      questions: questions.map((question) => {
        const options = question.options.map((option) => option.trim());
        const kept = options.filter(Boolean);
        const correct = options[question.correctIndex]?.trim() ?? '';

        return {
          prompt: question.prompt.trim(),
          options: kept,
          // Indexes shift when empty options are removed - re-find the answer.
          correctIndex: Math.max(0, kept.indexOf(correct)),
        };
      }),
    };

    const empty = draft.questions.find(
      (question) => !question.prompt || question.options.length < 2
    );

    if (empty) {
      setState({ ok: false, message: 'Every question needs a prompt and at least two options' });
      return;
    }

    startTransition(async () => {
      setState(await saveQuizAction(courseId, draft));
    });
  };

  const remove = () => {
    if (!window.confirm('Delete this quiz? Existing attempts stay in the students’ results.')) return;

    startTransition(async () => {
      const result = await deleteQuizAction(courseId);
      setState(result);

      if (result?.ok) {
        setTitle('Course quiz');
        setPassingScore(60);
        setQuestions([blankQuestion()]);
      }
    });
  };

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <Field label="Quiz title" htmlFor="quiz-title">
            <input
              id="quiz-title"
              className="field"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>

          <Field label="Pass mark (%)" htmlFor="quiz-passing-score">
            <input
              id="quiz-passing-score"
              type="number"
              min={0}
              max={100}
              className="field"
              value={passingScore}
              onChange={(event) => setPassingScore(Number(event.target.value))}
            />
          </Field>
        </div>
      </Card>

      <ol className="space-y-4">
        {questions.map((question, questionIndex) => (
          <li key={questionIndex}>
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Question {questionIndex + 1}</h3>
                {questions.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeQuestion(questionIndex)}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>

              <Field label="Prompt" htmlFor={`prompt-${questionIndex}`}>
                <input
                  id={`prompt-${questionIndex}`}
                  className="field"
                  value={question.prompt}
                  placeholder="What do you want to ask?"
                  onChange={(event) => patchQuestion(questionIndex, { prompt: event.target.value })}
                />
              </Field>

              <fieldset className="mt-4">
                <legend className="field-label">Options — select the correct one</legend>

                <div className="space-y-2">
                  {question.options.map((option, optionIndex) => (
                    <label key={optionIndex} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`correct-${questionIndex}`}
                        className="h-4 w-4 accent-brand-600 dark:accent-brand-400"
                        checked={question.correctIndex === optionIndex}
                        onChange={() => patchQuestion(questionIndex, { correctIndex: optionIndex })}
                        aria-label={`Mark option ${optionIndex + 1} as correct`}
                      />
                      <input
                        className="field"
                        value={option}
                        placeholder={`Option ${optionIndex + 1}${optionIndex > 1 ? ' (optional)' : ''}`}
                        onChange={(event) => patchOption(questionIndex, optionIndex, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            </Card>
          </li>
        ))}
      </ol>

      {state ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? 'Saving…' : 'Save quiz'}
        </Button>

        <Button type="button" variant="secondary" onClick={addQuestion} disabled={pending}>
          Add question
        </Button>

        {quiz ? (
          <Button type="button" variant="danger" onClick={remove} disabled={pending}>
            Delete quiz
          </Button>
        ) : null}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Saving replaces the whole question list. Students only ever receive the prompts and options —
        the correct answers stay on the server and grading happens there.
      </p>
    </div>
  );
}
