import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  ChevronDown,
  ClipboardList,
  FileText,
  Flame,
  Home,
  IndianRupee,
  Layers,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Radar,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { useErp } from '../lib/erpStore';
import { getInitials } from '../lib/formatters';
import { ROLES_META } from '../lib/permissions';
import { canAccessRoute } from '../lib/routePermissions';
import type { PermissionKey } from '../types/erp';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  perm?: PermissionKey;
  badge?: string;
}

const NAV_GROUPS: { group: string; items: NavItem[] }[] = [
  {
    group: 'Start',
    items: [
      { to: '/today', label: 'Today', icon: Home },
    ],
  },
  {
    group: 'Sales & Orders',
    items: [
      { to: '/orders', label: 'Orders', icon: ShoppingCart, perm: 'orders' },
      { to: '/wa', label: 'WhatsApp desk', icon: MessageCircle, perm: 'orders' },
      { to: '/dispatch', label: 'Packing & dispatch', icon: Truck, perm: 'dispatch' },
      { to: '/radar', label: 'Reorder radar', icon: Radar, perm: 'party_names' },
      { to: '/complaints', label: 'Complaints', icon: AlertTriangle, perm: 'orders' },
    ],
  },
  {
    group: 'Kitchen',
    items: [
      { to: '/production', label: "Today's production", icon: Flame, perm: 'production' },
      { to: '/stock', label: 'Ready stock', icon: Snowflake, perm: 'production' },
      { to: '/recipes', label: 'Recipes & cost', icon: BookOpen, perm: 'recipes' },
      { to: '/rm', label: 'Raw material', icon: Layers, perm: 'raw_material' },
      { to: '/audit', label: 'Stock audit', icon: Scale, perm: 'raw_material' },
      { to: '/purchase', label: 'Purchase', icon: ClipboardList, perm: 'raw_material' },
    ],
  },
  {
    group: 'Money',
    items: [
      { to: '/invoices', label: 'Invoices', icon: FileText, perm: 'invoices_payments' },
      { to: '/payments', label: 'Payments & dues', icon: IndianRupee, perm: 'invoices_payments' },
      { to: '/expenses', label: 'Expenses', icon: ClipboardList, perm: 'reports_gst' },
      { to: '/pnl', label: 'Profit & loss', icon: TrendingUp, perm: 'reports_gst' },
      { to: '/reports', label: 'Sales & GST reports', icon: TrendingUp, perm: 'reports_gst' },
    ],
  },
  {
    group: 'Setup',
    items: [
      { to: '/parties', label: 'Parties', icon: Users, perm: 'party_names' },
      { to: '/leads', label: 'New parties (leads)', icon: Star, perm: 'leads' },
      { to: '/escalations', label: 'Follow-ups & escalations', icon: Bell },
      { to: '/ask', label: 'Ask Ekam', icon: Sparkles },
      { to: '/team', label: 'Team & access', icon: ShieldCheck, perm: 'team' },
      { to: '/settings', label: 'Settings', icon: Settings, perm: 'team' },
      { to: '/m', label: 'Floor phone app', icon: Smartphone },
    ],
  },
];

export const AppShell: React.FC = () => {
  const { user, role, theme, toggleTheme, signOut, can } = useAuth();
  const { visibleOrders, visibleDrafts, visibleComplaints, escalations } = useErp();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Start: true,
    'Sales & Orders': true,
    Kitchen: false,
    Money: false,
    Setup: false,
  });

  function toggleGroup(group: string) {
    setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  }

  useEffect(() => {
    const activeGroup = NAV_GROUPS.find((grp) =>
      grp.items.some((item) => location.pathname === item.to),
    );
    if (activeGroup && activeGroup.group !== 'Start') {
      setOpenGroups((prev) =>
        prev[activeGroup.group] ? prev : { ...prev, [activeGroup.group]: true },
      );
    }
  }, [location.pathname]);

  const liveBadges: Record<string, number> = {
    '/orders': visibleOrders.filter((o) => o.stage < 4).length,
    '/wa': visibleDrafts.filter((d) => d.status === 'pending').length,
    '/complaints': visibleComplaints.filter((c) => c.status !== 'resolved').length,
    '/escalations': escalations.filter((e) => e.status === 'open').length,
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-[var(--line)] bg-[var(--card)] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center gap-2.5">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="1" y="1" width="14" height="14" rx="4" fill="#E8871E" />
              <rect x="17" y="1" width="14" height="14" rx="4" fill="#C2185B" />
              <rect x="1" y="17" width="14" height="14" rx="4" fill="#3949AB" />
              <rect x="17" y="17" width="14" height="14" rx="4" fill="#00897B" />
              <rect
                x="11.5"
                y="11.5"
                width="9"
                height="9"
                rx="1.5"
                transform="rotate(45 16 16)"
                fill="#fff"
              />
            </svg>
            <div>
              <div className="font-display text-[16px] font-bold leading-tight">Kunafa Bros</div>
              <div className="font-mono-code text-[11px] text-[var(--mut)]">
                ERP · Operations
              </div>
            </div>
          </div>
          <button
            className="rounded-lg p-1.5 text-[var(--mut)] hover:bg-[var(--bg2)] lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-5 space-y-1">
          {NAV_GROUPS.map((grp) => {
            const visibleItems = grp.items.filter((item) => canAccessRoute(item.to, can));
            if (visibleItems.length === 0) return null;
            const isOpen = grp.group === 'Start' || Boolean(openGroups[grp.group]);
            return (
              <div key={grp.group} className="pt-2">
                {grp.group === 'Start' ? (
                  <div className="px-2.5 pb-1 font-mono-code text-[10.5px] uppercase tracking-wider text-[var(--mut)]">
                    {grp.group}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleGroup(grp.group)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono-code text-[10.5px] uppercase tracking-wider text-[var(--mut)] hover:bg-[var(--bg2)] hover:text-[var(--ink)]"
                  >
                    <span>{grp.group}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                    />
                  </button>
                )}
                {isOpen && (
                  <div className="mt-0.5 space-y-0.5">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            `relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                              isActive
                                ? 'bg-[var(--pri-50)] font-semibold text-[var(--pri-d)]'
                                : 'text-[var(--ink2)] hover:bg-[var(--bg2)]'
                            }`
                          }
                        >
                          <Icon className="h-[17px] w-[17px] shrink-0" />
                          <span className="truncate">{item.label}</span>
                          {liveBadges[item.to] > 0 && (
                            <span className="ml-auto rounded-full bg-[var(--bg2)] px-2 py-0.5 font-mono-code text-[11px] font-semibold text-[var(--mut)]">
                              {liveBadges[item.to]}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-[60px] items-center gap-3 border-b border-[var(--line)] bg-[var(--bg)]/90 px-4 backdrop-blur-md lg:px-6">
          <button
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--line)] bg-[var(--card)] lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="hidden max-w-[420px] flex-1 items-center gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 h-9 sm:flex">
            <Search className="h-4 w-4 text-[var(--mut)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search parties, orders, products..."
              className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--mut)]"
            />
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--line)] bg-[var(--card)] hover:border-[var(--line2)]"
              title="Toggle light/dark theme"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Signed-in User Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--card)] pr-2.5 pl-1.5 text-[13px] hover:border-[var(--line2)]"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full font-display text-[11px] font-semibold text-white"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {getInitials(user.name)}
                </span>
                <span className="hidden sm:inline">
                  <span className="font-semibold">{user.name}</span>{' '}
                  <span className="text-[var(--mut)]">· {ROLES_META[role].name}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--mut)]" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-11 z-50 w-[300px] overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--card)] shadow-xl">
                    <div className="border-b border-[var(--line)] px-3.5 py-3">
                      <div className="text-[13px] font-semibold">{user.name}</div>
                      <div className="text-[11.5px] font-semibold text-[var(--pri)]">
                        {ROLES_META[role].name}
                      </div>
                      <div className="mt-1 text-[11.5px] text-[var(--mut)]">
                        {ROLES_META[role].desc}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        void signOut();
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[var(--rose)] hover:bg-[var(--rose-50)]"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 pb-20 lg:px-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
