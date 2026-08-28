import type { Metadata } from 'next';
import Link from 'next/link';

import { RegisterForm } from '@/components/register-form';
import { Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Sign up' };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Create your account</h1>
      <p className="mt-2 text-sm text-slate-600">
        Pick the role you need — you can always be moved to another one by an admin.
      </p>

      <Card className="mt-6 p-6">
        <RegisterForm />
      </Card>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link href="/login" className="font-medium text-brand-700 hover:text-brand-800">
          Log in
        </Link>
      </p>
    </div>
  );
}
