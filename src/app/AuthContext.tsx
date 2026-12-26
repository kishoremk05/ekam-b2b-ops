import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_MATRIX } from '../lib/permissions';
import { supabase } from '../lib/supabase';
import type {
  AccessLevel,
  AccessLogEntry,
  AppRole,
  PermissionKey,
  UserProfile,
} from '../types/erp';

interface SignUpInput {
  email: string;
  password: string;
  name: string;
  role: AppRole;
  allowedCities: string[] | null;
}

interface AuthContextValue {
  user: UserProfile;
  users: UserProfile[];
  role: AppRole;
  isLoading: boolean;
  isAuthenticated: boolean;
  matrix: Record<AppRole, Record<PermissionKey, AccessLevel>>;
  accessLogs: AccessLogEntry[];
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (input: SignUpInput) => Promise<{ error?: string; needsEmailConfirm?: boolean }>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updatePermission: (role: AppRole, key: PermissionKey, next: AccessLevel) => Promise<{ error?: string }>;
  updateMemberRole: (userId: string, role: AppRole, allowedCities: string[] | null) => Promise<void>;
  logAccess: (action: string, blocked?: boolean) => Promise<void>;
  can: (key: PermissionKey) => AccessLevel;
  refreshAuthData: () => Promise<void>;
}

const EMPTY_USER: UserProfile = {
  id: '',
  name: 'Guest',
  role: 'desk',
  title: 'Unauthenticated',
  location: 'Office',
  allowedCities: null,
  avatarColor: '#D9771E',
  isActive: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(EMPTY_USER);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [matrix, setMatrix] = useState<Record<AppRole, Record<PermissionKey, AccessLevel>>>(
    DEFAULT_MATRIX,
  );
  const [accessLogs, setAccessLogs] = useState<AccessLogEntry[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const loadAuthData = async (uid: string, fallbackMeta?: Record<string, unknown>) => {
    if (!supabase) return;

    const { data: ownRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (ownRow) {
      setUser({
        id: ownRow.id,
        name: ownRow.name,
        role: ownRow.role as AppRole,
        title: ownRow.title ?? 'Staff',
        location: ownRow.location ?? 'Office',
        phone: ownRow.phone ?? undefined,
        allowedCities: ownRow.allowed_cities ?? null,
        avatarColor: ownRow.avatar_color ?? '#D9771E',
        isActive: ownRow.is_active,
      });
    } else if (fallbackMeta) {
      const r = (fallbackMeta.role as AppRole) || 'desk';
      setUser({
        id: uid,
        name: String(fallbackMeta.name || 'User'),
        role: r,
        title: `${r.toUpperCase()} Staff`,
        location: 'Office',
        allowedCities: Array.isArray(fallbackMeta.allowed_cities)
          ? (fallbackMeta.allowed_cities as string[])
          : null,
        avatarColor: '#D9771E',
        isActive: true,
      });
    }

    const [{ data: allProfiles }, { data: perms }, { data: logs }] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: true }),
      supabase.from('role_permissions').select('*'),
      supabase
        .from('access_logs')
        .select('id, user_id, action, created_at, profiles(name)')
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

    if (allProfiles) {
      setUsers(
        allProfiles.map((p) => ({
          id: p.id,
          name: p.name,
          role: p.role as AppRole,
          title: p.title ?? 'Staff',
          location: p.location ?? 'Office',
          phone: p.phone ?? undefined,
          allowedCities: p.allowed_cities ?? null,
          avatarColor: p.avatar_color ?? '#D9771E',
          isActive: p.is_active,
        })),
      );
    }

    if (perms && perms.length > 0) {
      const nextMatrix = structuredClone(DEFAULT_MATRIX);
      for (const row of perms) {
        const r = row.role as AppRole;
        const k = row.permission_key as PermissionKey;
        if (nextMatrix[r] && k in nextMatrix[r]) {
          nextMatrix[r][k] = row.access as AccessLevel;
        }
      }
      setMatrix(nextMatrix);
    }

    if (logs) {
      setAccessLogs(
        logs.map((l) => {
          const prof = Array.isArray(l.profiles) ? l.profiles[0] : l.profiles;
          return {
            id: String(l.id),
            userId: l.user_id ?? '',
            userName: (prof as { name?: string } | null)?.name ?? 'System',
            action: l.action,
            createdAt: new Date(l.created_at).toLocaleString(),
          };
        }),
      );
    }
  };

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      const sess = data.session;
      if (sess?.user) {
        setSessionUserId(sess.user.id);
        await loadAuthData(sess.user.id, sess.user.user_metadata);
      }
      setIsLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setSessionUserId(session.user.id);
        await loadAuthData(session.user.id, session.user.user_metadata);
      } else {
        setSessionUserId(null);
        setUser(EMPTY_USER);
        setUsers([]);
        setAccessLogs([]);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase is not configured in .env' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signUp = async (input: SignUpInput) => {
    if (!supabase) return { error: 'Supabase is not configured in .env' };
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          name: input.name,
          role: input.role,
          allowed_cities: input.allowedCities,
        },
      },
    });
    if (error) {
      const msg = error.message || '';
      if (msg.toLowerCase().includes('rate limit') || error.status === 429) {
        return {
          error:
            'Signup confirmation email rate limit reached. Please try again later or ask the Owner to create your account in Team & Access.',
        };
      }
      if (msg.toLowerCase().includes('invalid') && msg.toLowerCase().includes('email')) {
        return {
          error: 'Please enter a valid, deliverable email address (reserved domains like .test are rejected).',
        };
      }
      return { error: msg };
    }
    if (!data.session) {
      return { needsEmailConfirm: true };
    }
    return {};
  };

  const resetPassword = async (email: string): Promise<{ error?: string }> => {
    if (!supabase) return { error: 'Supabase is not configured in .env' };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) {
      if (error.status === 429 || error.message.toLowerCase().includes('rate limit')) {
        return { error: 'Password reset email rate limit reached. Please wait a few minutes and try again.' };
      }
      return { error: error.message };
    }
    return {};
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setSessionUserId(null);
    setUser(EMPTY_USER);
  };

  const logAccess = async (action: string, blocked = false) => {
    if (!supabase || !sessionUserId) return;
    await supabase.from('access_logs').insert({
      user_id: sessionUserId,
      action,
      metadata: blocked ? { blocked: true } : {},
    });
    setAccessLogs((prev) => [
      {
        id: String(Date.now()),
        userId: sessionUserId,
        userName: user.name,
        action,
        blocked,
        createdAt: 'Just now',
      },
      ...prev,
    ]);
  };

  const updatePermission = async (
    targetRole: AppRole,
    key: PermissionKey,
    next: AccessLevel,
  ): Promise<{ error?: string }> => {
    if (targetRole === 'owner' || !supabase) return {};
    const { error } = await supabase
      .from('role_permissions')
      .upsert({ role: targetRole, permission_key: key, access: next });
    if (error) {
      return { error: error.message };
    }
    setMatrix((prev) => ({
      ...prev,
      [targetRole]: { ...prev[targetRole], [key]: next },
    }));
    await logAccess(`Updated ${key} for ${targetRole} to "${next}"`);
    return {};
  };

  const updateMemberRole = async (
    userId: string,
    nextRole: AppRole,
    allowedCities: string[] | null,
  ) => {
    if (!supabase) return;
    await supabase
      .from('profiles')
      .update({ role: nextRole, allowed_cities: allowedCities })
      .eq('id', userId);
    await loadAuthData(sessionUserId ?? userId);
    await logAccess(`Updated team member role to ${nextRole}`);
  };

  const refreshAuthData = async () => {
    if (sessionUserId) await loadAuthData(sessionUserId);
  };

  const can = (key: PermissionKey): AccessLevel => matrix[user.role]?.[key] ?? 'none';

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        role: user.role,
        isLoading,
        isAuthenticated: Boolean(sessionUserId),
        matrix,
        accessLogs,
        theme,
        toggleTheme,
        signIn,
        signUp,
        resetPassword,
        signOut,
        updatePermission,
        updateMemberRole,
        logAccess,
        can,
        refreshAuthData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
