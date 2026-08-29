import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Tanbirul Academy',
    template: '%s · Tanbirul Academy',
  },
  description:
    'Tanbirul Academy is a premium learning management system. Master courses, ace quizzes, and track your progress.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col" style={{ background: '#f8fafb' }}>
        <SiteHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
