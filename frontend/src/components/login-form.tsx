'use client';

import { useActionState } from 'react';

import { loginAction } from '@/actions/auth';
import { Alert, Field } from './ui';
import { SubmitButton } from './submit-button';

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Field label="Email" htmlFor="identifier">
        <input
          id="identifier"
          name="identifier"
          type="email"
          className="field"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </Field>

      <Field label="Password" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          className="field"
          autoComplete="current-password"
          required
        />
      </Field>

      {state && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

      <SubmitButton className="w-full" pendingLabel="Signing in…">
        Log in
      </SubmitButton>
    </form>
  );
}
