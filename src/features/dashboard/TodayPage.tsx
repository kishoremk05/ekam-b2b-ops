import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Database,
  Flame,
  Lock,
  MessageCircle,
  Radar,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { formatINR } from '../../lib/formatters';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ROLES_META } from '../../lib/permissions';

export const TodayPage: React.FC = () => {
  const { user, role, can } = useAuth();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-tight">
            Good morning, {user.name}
          </h1>
          <p className="mt-1 text-[var(--ink2)]">
            Viewing as <b>{ROLES_META[role].name}</b>
            {user.allowedCities ? ` · Filtered to: ${user.allowedCities.join(', ')}` : ' · All cities'}
          </p>
        </div>
        {can('orders') === 'full' && (
          <Link
            to="/orders"
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[var(--pri)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--pri-d)]"
          >
            + New order
          </Link>
        )}
      </div>

      {/* Supabase status notice */}
      {!isSupabaseConfigured && (
        <div className="flex items-start gap-3 rounded-[12px] border border-[var(--ind)]/25 bg-[var(--ind-50)] px-4 py-3 text-[13px] text-[var(--ink2)]">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ind)]" />
          <div>
            <b>Week 1 Foundation Active (Demo Mode):</b> Add{' '}
            <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono-code text-[12px]">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono-code text-[12px]">
              VITE_SUPABASE_ANON_KEY
            </code>{' '}
            to <code className="font-mono-code text-[12px]">.env</code> and run the SQL migrations in{' '}
            <code className="font-mono-code text-[12px]">supabase/migrations/</code> to connect your
            live database.
          </div>
        </div>
      )}

      {/* Role restriction notice */}
      {role !== 'owner' && (
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--line2)] bg-[var(--card)] px-4 py-3 text-[13px] text-[var(--ink2)]">
          <Lock className="h-4 w-4 text-[var(--pri)]" />
          <span>
            {ROLES_META[role].desc}
            {can('party_phones') === 'none' && ' Customer phone numbers are masked.'}
          </span>
        </div>
      )}

      {/* Summary Banner */}
      <div className="rounded-[14px] border border-[var(--line)] border-l-4 border-l-[var(--pri)] bg-[var(--card)] p-4 shadow-sm">
        <div className="font-display text-[18px] font-medium leading-snug">
          <b className="text-[var(--pri-d)]">10 orders open</b>
          {can('pricing') !== 'none' ? ` worth ${formatINR(184200)}` : ''}. 3 night orders captured
          on WhatsApp are waiting for confirmation, 1 order is flagged below MOQ, and 3 regular
          parties have gone quiet.
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/orders"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--pri-50)] text-[var(--pri-d)]">
              <ShoppingCart className="h-3.5 w-3.5" />
            </span>
            Open orders
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">10</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">
            {can('pricing') !== 'none' ? `${formatINR(184200)} · ` : ''}2 not confirmed
          </div>
        </Link>

        <Link
          to="/dispatch"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--teal-50)] text-[var(--teal)]">
              <Truck className="h-3.5 w-3.5" />
            </span>
            Leaving today
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">5</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">Bus 6:30 pm · Train 10:00 pm</div>
        </Link>

        <Link
          to="/production"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--rose-50)] text-[var(--rose)]">
              <Flame className="h-3.5 w-3.5" />
            </span>
            Below minimum stock
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">3 of 8</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">Cheese, Nutella, Party Tray</div>
        </Link>

        <Link
          to="/radar"
          className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--line2)]"
        >
          <div className="flex items-center gap-2 text-[12px] text-[var(--mut)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ind-50)] text-[var(--ind)]">
              <Radar className="h-3.5 w-3.5" />
            </span>
            Late or gone quiet
          </div>
          <div className="mt-2 font-display text-[26px] font-semibold">3</div>
          <div className="mt-1 text-[12px] text-[var(--ink2)]">Reminders ready on WhatsApp</div>
        </Link>
      </div>

      {/* Action Queue */}
      <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3.5">
          <h3 className="text-[15px] font-semibold">Needs attention</h3>
          <span className="text-[12px] text-[var(--mut)]">Sample action queue</span>
        </div>
        <div>
          <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ind-50)] text-[var(--ind)]">
              <MessageCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold">
                Night order from Desert Rose Cafe (WhatsApp AI Draft)
              </div>
              <div className="text-[12px] text-[var(--mut)]">
                200 Pista, 150 Nutella, 6 kg Dubai Filling · Needs confirmation
              </div>
            </div>
            <Link
              to="/wa"
              className="rounded-[8px] bg-[var(--pri)] px-3 py-1.5 text-[12px] font-semibold text-white"
            >
              Review
            </Link>
          </div>

          <div className="flex items-center gap-3 px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--rose-50)] text-[var(--rose)]">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold">
                MOQ Alert: Order SO-2148 is below Minimum Order Quantity
              </div>
              <div className="text-[12px] text-[var(--mut)]">
                15 Party Trays ordered (MOQ: 20) · Owner approval or surcharge needed
              </div>
            </div>
            <Link
              to="/orders"
              className="rounded-[8px] border border-[var(--line2)] px-3 py-1.5 text-[12px] font-semibold hover:bg-[var(--bg2)]"
            >
              Open
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
