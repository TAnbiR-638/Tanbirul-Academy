import type { ReactNode } from 'react';

import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { AdminNav } from '@/components/admin-nav';

/**
 * The admin panel. Admin only - and every endpoint it uses is registered with the
 * admin-only policy on the backend, so the gate here is convenience, not security.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole([ROLES.ADMIN]);

  return (
    <div>
      <AdminNav />
      {children}
    </div>
  );
}
