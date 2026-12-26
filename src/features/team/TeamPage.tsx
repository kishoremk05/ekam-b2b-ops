import React, { useState } from 'react';
import { Lock, MapPin, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useErp } from '../../lib/erpStore';
import { getInitials } from '../../lib/formatters';
import { PERMISSION_LIST, ROLES_META } from '../../lib/permissions';
import { supabase } from '../../lib/supabase';
import type { AccessLevel, AppRole } from '../../types/erp';

const LEVEL_ORDER: AccessLevel[] = ['none', 'view', 'city', 'full'];

function nextLevel(cur: AccessLevel): AccessLevel {
  const idx = LEVEL_ORDER.indexOf(cur);
  return LEVEL_ORDER[(idx + 1) % LEVEL_ORDER.length];
}

const LEVEL_BADGE: Record<AccessLevel, { label: string; cls: string }> = {
  full: { label: 'Full', cls: 'bg-[var(--pis-50)] text-[var(--pis)]' },
  city: { label: 'City only', cls: 'bg-[var(--ind-50)] text-[var(--ind)]' },
  view: { label: 'View', cls: 'bg-[var(--amb-50)] text-[var(--amb)]' },
  none: { label: 'Hidden', cls: 'bg-[var(--bg2)] text-[var(--mut)]' },
};

export const TeamPage: React.FC = () => {
  const { user, users, matrix, accessLogs, can, updatePermission, updateMemberRole, refreshAuthData } =
    useAuth();
  const { showToast } = useErp();

  const [createOpen, setCreateOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<AppRole>('desk');
  const [staffCities, setStaffCities] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const sessionRes = supabase ? await supabase.auth.getSession() : null;
      const accessToken = sessionRes?.data.session?.access_token;
      if (!accessToken) {
        setCreateError('Active session token not found.');
        return;
      }

      const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
      const res = await fetch(`${apiBase}/api/team/create-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          name: staffName.trim(),
          email: staffEmail.trim(),
          password: staffPassword,
          role: staffRole,
          allowedCities:
            staffRole === 'owner' || !staffCities.trim()
              ? null
              : staffCities
                  .split(',')
                  .map((c) => c.trim())
                  .filter(Boolean),
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setCreateError(payload.error || 'Failed to create staff account');
        return;
      }

      await refreshAuthData();
      showToast(`Staff account created for ${staffName.trim()}`);
      setCreateOpen(false);
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setStaffCities('');
    } catch {
      setCreateError('Network error while contacting provisioning server.');
    } finally {
      setCreating(false);
    }
  }

  if (can('team') === 'none') {
    return (
      <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-12 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--rose-50)] text-[var(--rose)]">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="text-[17px] font-semibold">Team &amp; Access is restricted</h3>
        <p className="mt-1.5 text-[var(--mut)]">
          Only Owners can view or modify staff permissions and access audit logs.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-tight">Team &amp; Access</h1>
          <p className="mt-1 max-w-2xl text-[var(--ink2)]">
            Party data stays confidential. Each role sees only what its job needs—enforced in
            Supabase Row-Level Security, including city-wise filtering and masked phone numbers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user.role === 'owner' && (
            <button
              type="button"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--pri)] px-3.5 py-2 text-xs font-bold text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add Staff Account
            </button>
          )}
        </div>
      </div>

      {/* Team Members */}
      <div className="grid gap-4 md:grid-cols-2">
        {users.map((u) => (
          <div
            key={u.id}
            className="flex items-center gap-3.5 rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm"
          >
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[15px] font-semibold text-white"
              style={{ backgroundColor: u.avatarColor }}
            >
              {getInitials(u.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{u.name}</span>
                <span className="rounded-full bg-[var(--pri-50)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--pri-d)]">
                  {ROLES_META[u.role].name}
                </span>
              </div>
              <div className="mt-0.5 text-[12.5px] text-[var(--mut)]">
                {u.title} · {u.location}
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11.5px] text-[var(--ink2)]">
                <MapPin className="h-3 w-3 text-[var(--mut)]" />
                {u.allowedCities ? `Cities: ${u.allowedCities.join(', ')}` : 'All cities'}
              </div>
            </div>
            {u.id !== user.id && (
              <select
                value={u.role}
                onChange={(e) =>
                  void updateMemberRole(u.id, e.target.value as AppRole, u.allowedCities)
                }
                className="rounded-[8px] border border-[var(--line2)] bg-[var(--bg)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--ink)]"
              >
                {(Object.keys(ROLES_META) as AppRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLES_META[r].name}
                  </option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>

      {/* Permission Matrix */}
      <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--pri)]" />
            <h3 className="text-[15px] font-semibold">Who can see and do what</h3>
          </div>
          <span className="text-[12px] text-[var(--mut)]">Click any non-owner cell to cycle</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-[11.5px] uppercase tracking-wider text-[var(--mut)]">
                <th className="px-4 py-2.5 font-semibold">Permission</th>
                {(Object.keys(ROLES_META) as AppRole[]).map((r) => (
                  <th key={r} className="px-3 py-2.5 text-center font-semibold">
                    {ROLES_META[r].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_LIST.map((perm) => (
                <tr key={perm.key} className="border-b border-[var(--line)] last:border-b-0">
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{perm.label}</div>
                    <div className="text-[11.5px] text-[var(--mut)]">{perm.description}</div>
                  </td>
                  {(Object.keys(ROLES_META) as AppRole[]).map((r) => {
                    const level = matrix[r][perm.key];
                    const badge = LEVEL_BADGE[level];
                    const locked = r === 'owner';
                    return (
                      <td key={r} className="px-3 py-2.5 text-center">
                        <button
                          disabled={locked}
                          onClick={async () => {
                            const res = await updatePermission(r, perm.key, nextLevel(level));
                            if (res?.error) {
                              showToast(`Permission update failed: ${res.error}`);
                            }
                          }}
                          className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] font-semibold transition-opacity ${badge.cls} ${
                            locked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:opacity-80'
                          }`}
                        >
                          {badge.label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Access Audit Log */}
      <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3.5">
          <h3 className="text-[15px] font-semibold">Access Audit Log</h3>
          <span className="text-[12px] text-[var(--mut)]">Recent security events</span>
        </div>
        <div>
          {accessLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 last:border-b-0"
            >
              <div>
                <div className="text-[13px] font-medium">{log.action}</div>
                <div className="text-[11.5px] text-[var(--mut)]">
                  {log.userName} · {log.createdAt}
                </div>
              </div>
              {log.blocked && (
                <span className="rounded-full bg-[var(--rose-50)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--rose)]">
                  Blocked
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Add Staff Account</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {createError && (
              <div className="mb-3 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose-50)] px-3 py-2 text-xs font-semibold text-[var(--rose)]">
                {createError}
              </div>
            )}
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Full Name</label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Email</label>
                <input
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink2)]">Role</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as AppRole)}
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  {(Object.keys(ROLES_META) as AppRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLES_META[r].name}
                    </option>
                  ))}
                </select>
              </div>
              {staffRole !== 'owner' && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink2)]">
                    Allowed Cities (optional, comma-separated)
                  </label>
                  <input
                    type="text"
                    value={staffCities}
                    onChange={(e) => setStaffCities(e.target.value)}
                    placeholder="e.g. Lucknow, Kanpur"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {creating ? 'Creating...' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
