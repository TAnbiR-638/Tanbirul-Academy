'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * Admin sub-navigation. Courses and Blog point at the shared staff area, where an
 * Admin already sees every course and every post.
 */
const LINKS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/users', label: 'Users & roles' },
  { href: '/manage', label: 'All courses' },
  { href: '/manage/blog', label: 'All blog posts' },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="mb-8 flex flex-wrap gap-1 border-b border-slate-200 pb-px" aria-label="Admin panel">
      {LINKS.map((link) => {
        const active = pathname === link.href;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition ${
              active
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
