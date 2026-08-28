import type { Metadata } from 'next';

import { listUsers } from '@/lib/data';
import { requireRole } from '@/lib/session';
import { ROLES } from '@/lib/roles';
import { formatDate } from '@/lib/format';
import { deleteUserAction } from '@/actions/admin';
import { ActionForm } from '@/components/action-form';
import { RoleSelect } from '@/components/role-select';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Users & roles' };

/**
 * Every account, with its role.
 *
 * Role assignment is the one thing only an Admin can do. Strapi also refuses to
 * let an admin change or delete their own account, or to remove the last admin -
 * that is why the acting admin's own row shows a plain label instead of a picker.
 *
 * The role check is repeated here rather than left to the layout, because a layout
 * and its page render in parallel.
 */
export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const me = await requireRole([ROLES.ADMIN]);
  const users = await listUsers(q);

  return (
    <div>
      <PageHeader
        title="Users & roles"
        description="Promote a Content Manager, hand someone the Instructor role, or remove an account."
      />

      <form className="mb-8 flex flex-wrap gap-2" role="search">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search by name, username or email"
          aria-label="Search users"
          className="field max-w-sm"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {users.length === 0 ? (
        <EmptyState
          title={q ? `No users match “${q}”` : 'No users yet'}
          description={q ? 'Try a different search term.' : undefined}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isMe = user.id === me?.id;

                return (
                  <tr key={user.id}>
                    <td className="px-5 py-4">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                        {user.fullName || user.username}
                        {isMe ? <Badge tone="brand">You</Badge> : null}
                        {user.blocked ? <Badge tone="danger">Blocked</Badge> : null}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">{formatDate(user.createdAt)}</td>

                    <td className="px-5 py-4">
                      <RoleSelect
                        userId={user.id}
                        currentRole={user.role}
                        disabled={isMe}
                        disabledHint="You cannot change your own role"
                      />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        {isMe ? (
                          <span className="text-xs text-slate-500">—</span>
                        ) : (
                          <ActionForm
                            action={deleteUserAction}
                            fields={{ userId: String(user.id) }}
                            submitLabel="Delete"
                            pendingLabel="Deleting…"
                            variant="danger"
                            confirm={`Delete ${user.email}? Their enrollments, progress and quiz attempts are removed, and anything they authored is reassigned to you.`}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
