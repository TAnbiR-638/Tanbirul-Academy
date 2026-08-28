import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500">
        <p>Tanbirul Academy — a learning management system.</p>
        <nav aria-label="Footer" className="flex gap-4">
          <Link href="/courses" className="hover:text-slate-800">
            Courses
          </Link>
          <Link href="/blog" className="hover:text-slate-800">
            Blog
          </Link>
        </nav>
      </div>
    </footer>
  );
}
