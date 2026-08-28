'use client';

import { useActionState } from 'react';

import { registerAction } from '@/actions/auth';
import { ROLES } from '@/lib/roles';
import { Alert, Field } from './ui';
import { SubmitButton } from './submit-button';

/**
 * Sign-up offers only the two self-service roles. Admin and Content Manager
 * accounts are assigned from the admin panel, and the backend enforces that -
 * posting `role=admin` here is rejected server-side.
 */
export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, null);

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Full name" htmlFor="fullName">
        <input
          id="fullName"
          name="fullName"
          className="field"
          autoComplete="name"
          placeholder="Your name"
          required
        />
      </Field>

      <Field label="Email" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          className="field"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </Field>

      <Field label="Password" htmlFor="password" hint="At least 8 characters.">
        <input
          id="password"
          name="password"
          type="password"
          className="field"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>

      <fieldset>
        <legend className="field-label">I am joining to</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-300 bg-white p-3 text-sm shadow-sm transition hover:border-brand-400 has-checked:border-brand-500 has-checked:bg-brand-50">
            <input type="radio" name="role" value={ROLES.STUDENT} defaultChecked className="mt-0.5" />
            <span>
              <span className="block font-medium text-slate-900">Learn</span>
              <span className="text-xs text-slate-600">Enroll in courses and take quizzes</span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-300 bg-white p-3 text-sm shadow-sm transition hover:border-brand-400 has-checked:border-brand-500 has-checked:bg-brand-50">
            <input type="radio" name="role" value={ROLES.INSTRUCTOR} className="mt-0.5" />
            <span>
              <span className="block font-medium text-slate-900">Teach</span>
              <span className="text-xs text-slate-600">Create your own courses and lessons</span>
            </span>
          </label>
        </div>
      </fieldset>

      {state && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

      <SubmitButton className="w-full" pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
