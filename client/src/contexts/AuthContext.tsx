import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../config/supabase';

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  connectionError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  clearLocalSession: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/failed to fetch|net::err_name_not_resolved|networkerror|authretryablefetcherror/i.test(msg)) {
    return 'Cannot reach Supabase (DNS resolution failed). If using Supabase Free Tier, your project may be paused due to inactivity. Please open your Supabase Dashboard (https://supabase.com/dashboard) and click "Restore Project".';
  }
  return msg;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const clearLocalSession = () => {
    try {
      if (supabase) {
        void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      }
      // Purge all Supabase auth keys from localStorage to halt auto-refresh loops
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('sb-') || key.includes('supabase.auth.token'))) {
          localStorage.removeItem(key);
        }
      }
    } catch {}
    setSession(null);
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    // Safety timeout: Never keep the user stuck in loading for more than 2.5 seconds
    const safetyTimer = setTimeout(() => {
      if (isMounted && loading) {
        setLoading(false);
      }
    }, 2500);

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        clearTimeout(safetyTimer);
        if (error) {
          const userMsg = formatAuthError(error);
          console.warn('[Supabase Auth]', userMsg);
          if (/failed to fetch|err_name_not_resolved/i.test(error.message)) {
            setConnectionError(userMsg);
            clearLocalSession();
          }
          setSession(null);
        } else {
          setSession(data?.session ?? null);
          setConnectionError(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        clearTimeout(safetyTimer);
        const userMsg = formatAuthError(err);
        console.warn('[Supabase Auth Connection Issue]', userMsg);
        setConnectionError(userMsg);
        clearLocalSession();
        setSession(null);
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user: session?.user ?? null,
    session,
    loading,
    configured: isSupabaseConfigured,
    connectionError,
    clearLocalSession,
    signIn: async (email, password) => {
      if (!supabase) throw new Error('Supabase is not configured. See the setup instructions.');
      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(formatAuthError(error));
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    },
    signUp: async (name, email, password) => {
      if (!supabase) throw new Error('Supabase is not configured. See the setup instructions.');
      try {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: `${window.location.origin}/onboarding`,
          },
        });
        if (error) throw new Error(formatAuthError(error));
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    },
    signOut: async () => {
      if (!supabase) return;
      clearLocalSession();
      try {
        await supabase.auth.signOut();
      } catch {}
    },
    sendPasswordReset: async (email) => {
      if (!supabase) throw new Error('Supabase is not configured. See the setup instructions.');
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(formatAuthError(error));
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    },
  }), [session, loading, connectionError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
