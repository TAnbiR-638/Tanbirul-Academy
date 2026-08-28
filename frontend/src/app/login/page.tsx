import type { Metadata } from 'next';
import Link from 'next/link';

import { LoginForm } from '@/components/login-form';
import { Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
      <p className="mt-2 text-sm text-slate-600">
        Sign in to reach your courses, progress and results.
      </p>

      <Card className="mt-6 p-6">
        <LoginForm next={next} />
      </Card>

      <p className="mt-4 text-center text-sm text-slate-600">
        New here?{' '}
        <Link href="/register" className="font-medium text-brand-700 hover:text-brand-800">
          Create an account
        </Link>
      </p>
    </div>
  );
}
