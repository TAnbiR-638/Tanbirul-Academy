'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Tabs shared by the three pages of one course in the staff area. */
export function CourseManageTabs({ courseId }: { courseId: string }) {
  const pathname = usePathname();
  const base = `/manage/courses/${courseId}`;

  const tabs = [
    { href: base, label: 'Content' },
    { href: `${base}/quiz`, label: 'Quiz' },
    { href: `${base}/students`, label: 'Students' },
  ];

  return (
    <nav className="mb-8 flex gap-1 rounded-lg bg-slate-100 p-1" aria-label="Course sections">
      {tabs.map((tab) => {
        const active = pathname === tab.href;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
