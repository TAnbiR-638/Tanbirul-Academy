import Link from 'next/link';

import { logoutAction } from '@/actions/auth';
import { getSession } from '@/lib/session';
import { ROLE_LABELS, ROLES, canManageBlog, isAdmin, isStaff, isStudent } from '@/lib/roles';
import type { Role } from '@/lib/roles';
import { SubmitButton } from './submit-button';

type NavLink = { href: string; label: string };

function navLinksFor(role: Role | null): NavLink[] {
  const links: NavLink[] = [
    { href: '/courses', label: 'Courses' },
    { href: '/blog', label: 'Blog' },
  ];

  if (isStudent(role)) {
    links.push({ href: '/my-courses', label: 'My Courses' }, { href: '/my-results', label: 'Results' });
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
    <header
      className="sticky top-0 z-50"
      style={{
        background: 'rgba(3,10,9,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(20,184,166,0.15)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3.5">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl text-sm font-bold text-white"
            style={{
              background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
              boxShadow: '0 0 16px rgba(20,184,166,0.4)',
            }}
          >
            TA
          </span>
          <span
            className="text-base font-semibold"
            style={{ fontFamily: 'Space Grotesk, sans-serif', color: '#f0fdfa' }}
          >
            Tanbirul <span style={{ color: '#2dd4bf' }}>Academy</span>
          </span>
        </Link>

        {/* Nav links */}
        <nav aria-label="Main" className="flex flex-1 flex-wrap items-center gap-0.5 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav-dark-link rounded-lg px-3 py-2 font-medium transition-all duration-200"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Auth area */}
        {user ? (
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium" style={{ color: '#f0fdfa' }}>
                {user.fullName || user.username}
              </p>
              <p className="text-xs" style={{ color: '#5eead4' }}>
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
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200"
              style={{ color: '#2dd4bf', border: '1px solid rgba(20,184,166,0.35)' }}
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200"
              style={{
                background: 'linear-gradient(135deg, #14b8a6, #0d9488)',
                color: '#fff',
                boxShadow: '0 0 16px rgba(20,184,166,0.35)',
              }}
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

