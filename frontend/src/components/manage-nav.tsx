'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ROLES, type Role } from '@/lib/roles';

/**
 * The sub-navigation of the staff area. "Blog" only appears for the roles that may
 * write posts - Instructors manage courses only.
 */
export function ManageNav({ role, showBlog }: { role: Role | null; showBlog: boolean }) {
  const pathname = usePathname();

  const links = [
    { href: '/manage', label: role === ROLES.INSTRUCTOR ? 'My courses' : 'Courses' },
    ...(showBlog ? [{ href: '/manage/blog', label: 'Blog' }] : []),
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav className="mb-8 flex gap-1 border-b border-slate-200 pb-px" aria-label="Staff area">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(link.href) ? 'page' : undefined}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition ${
            isActive(link.href)
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
