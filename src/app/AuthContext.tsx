import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEFAULT_MATRIX, DEMO_USERS } from '../lib/permissions';
import type { AccessLevel, AccessLogEntry, AppRole, PermissionKey, UserProfile } from '../types/erp';

interface AuthContextValue {
  user: UserProfile;
  users: UserProfile[];
  role: AppRole;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  matrix: Record<AppRole, Record<PermissionKey, AccessLevel>>;
  accessLogs: AccessLogEntry[];
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  switchDemoRole: (role: AppRole) => void;
  updatePermission: (role: AppRole, key: PermissionKey, next: AccessLevel) => void;
  addTeamMember: (member: Omit<UserProfile, 'id' | 'isActive' | 'avatarColor'>) => void;
  logAccess: (action: string, blocked?: boolean) => void;
  can: (key: PermissionKey) => AccessLevel;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const INITIAL_LOGS: AccessLogEntry[] = [
  { id: '1', userId: 'u3', userName: 'Rohit', action: 'Opened Royal Sweets. Phone hidden; messaged from business number', createdAt: 'Yesterday, 7:30 pm' },
  { id: '2', userId: 'u2', userName: 'Sales Partner', action: 'Viewed leads pipeline (Lucknow, Kanpur)', createdAt: '2 days ago' },
  { id: '3', userId: 'u3', userName: 'Rohit', action: 'Tried to export party list', blocked: true, createdAt: '3 days ago' },
  { id: '4', userId: 'u4', userName: 'Imran', action: 'Viewed recipe: Pistachio Kunafa', createdAt: '3 days ago' },
  { id: '5', userId: 'u7', userName: 'Your CA', action: 'Downloaded GST summary for November', createdAt: '4 days ago' },
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserProfile[]>(DEMO_USERS);
  const [role, setRole] = useState<AppRole>('owner');
  const [matrix, setMatrix] = useState(DEFAULT_MATRIX);
  const [accessLogs, setAccessLogs] = useState<AccessLogEntry[]>(INITIAL_LOGS);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setSessionUserId(data.session.user.id);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUserId(session?.user?.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const user = useMemo(() => {
    return users.find((u) => u.role === role) ?? users[0];
  }, [users, role]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const switchDemoRole = (nextRole: AppRole) => {
    setRole(nextRole);
    const targetUser = users.find((u) => u.role === nextRole);
    if (targetUser) {
      setAccessLogs((prev) => [
        {
          id: String(Date.now()),
          userId: targetUser.id,
          userName: targetUser.name,
          action: `Switched active view to ${nextRole.toUpperCase()}`,
          createdAt: 'Just now',
        },
        ...prev,
      ]);
    }
  };

  const updatePermission = (targetRole: AppRole, key: PermissionKey, next: AccessLevel) => {
    if (targetRole === 'owner') return;
    setMatrix((prev) => ({
      ...prev,
      [targetRole]: {
        ...prev[targetRole],
        [key]: next,
      },
    }));
    setAccessLogs((prev) => [
      {
        id: String(Date.now()),
        userId: user.id,
        userName: user.name,
        action: `Updated ${key} for ${targetRole} to "${next}"`,
        createdAt: 'Just now',
      },
      ...prev,
    ]);
  };

  const addTeamMember = (member: Omit<UserProfile, 'id' | 'isActive' | 'avatarColor'>) => {
    const colors = ['#D9771E', '#3949AB', '#0F7C73', '#5B8A2B', '#C2185B', '#6D4C41'];
    const newUser: UserProfile = {
      ...member,
      id: `u${users.length + 1}`,
      isActive: true,
      avatarColor: colors[users.length % colors.length],
    };
    setUsers((prev) => [...prev, newUser]);
    setAccessLogs((prev) => [
      {
        id: String(Date.now()),
        userId: user.id,
        userName: user.name,
        action: `Invited ${member.name} (${member.role})`,
        createdAt: 'Just now',
      },
      ...prev,
    ]);
  };

  const logAccess = (action: string, blocked = false) => {
    setAccessLogs((prev) => [
      {
        id: String(Date.now()),
        userId: user.id,
        userName: user.name,
        action,
        blocked,
        createdAt: 'Just now',
      },
      ...prev,
    ]);
  };

  const can = (key: PermissionKey): AccessLevel => matrix[role]?.[key] ?? 'none';

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setSessionUserId(null);
  };

  const value: AuthContextValue = {
    user,
    users,
    role,
    isDemoMode: !isSupabaseConfigured || !sessionUserId,
    isAuthenticated: true, // Demo mode enabled by default until Supabase Auth is configured
    matrix,
    accessLogs,
    theme,
    toggleTheme,
    switchDemoRole,
    updatePermission,
    addTeamMember,
    logAccess,
    can,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
