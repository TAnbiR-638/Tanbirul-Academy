import Link from 'next/link';

import { logoutAction } from '@/actions/auth';
import { getSession } from '@/lib/session';
import { ROLE_LABELS, ROLES, canManageBlog, isAdmin, isStaff, isStudent } from '@/lib/roles';
import type { Role } from '@/lib/roles';
import { LinkButton } from './ui';
import { SubmitButton } from './submit-button';

type NavLink = { href: string; label: string };

/** Which links a role actually has somewhere to go to. */
function navLinksFor(role: Role | null): NavLink[] {
  const links: NavLink[] = [
    { href: '/courses', label: 'Courses' },
    { href: '/blog', label: 'Blog' },
  ];

  if (isStudent(role)) {
    links.push({ href: '/my-courses', label: 'My Courses' }, { href: '/my-results', label: 'My Results' });
  }
  if (isStaff(role)) {
    links.push({ href: '/manage', label: role === ROLES.INSTRUCTOR ? 'My Teaching' : 'Manage' });
  }
  if (canManageBlog(role)) {
    links.push({ href: '/manage/blog', label: 'Blog Editor' });
  }
  if (isAdmin(role)) {
    links.push({ href: '/admin', label: 'Admin' });
  }

  return links;
}

export async function SiteHeader() {
  const user = await getSession();
  const links = navLinksFor(user?.role ?? null);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            TA
          </span>
          <span>Tanbirul Academy</span>
        </Link>

        <nav aria-label="Main" className="flex flex-1 flex-wrap items-center gap-1 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{user.fullName || user.username}</p>
              <p className="text-xs text-slate-500">
                {user.role ? ROLE_LABELS[user.role] : 'No role assigned'}
              </p>
            </div>
            <form action={logoutAction}>
              <SubmitButton variant="secondary" size="sm" pendingLabel="Signing out…">
                Sign out
              </SubmitButton>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <LinkButton href="/login" variant="secondary" size="sm">
              Log in
            </LinkButton>
            <LinkButton href="/register" size="sm">
              Sign up
            </LinkButton>
          </div>
        )}
      </div>
    </header>
  );
}
