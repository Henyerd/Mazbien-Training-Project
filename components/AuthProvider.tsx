"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";

interface AuthValue {
  /** The signed-in account, or null when signed out (or still loading). */
  user: User | null;
  /** True until the browser has checked for a saved session. */
  loading: boolean;
  /** Whether the signed-in account is an admin. Null while that is still being checked. */
  isAdmin: boolean | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

/**
 * Keeps track of who is signed in. The session lives in the browser (Supabase
 * saves it and refreshes it), so it survives a page refresh. This only decides
 * what the pages show: the database enforces the real rules.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminCheck, setAdminCheck] = useState<{ userId: string; isAdmin: boolean } | null>(null);

  // The first event reports the saved session (or none); later ones report sign-in, sign-out and refreshes.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  // Only admins can read the admins table, so finding a row means "admin".
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setAdminCheck({ userId, isAdmin: !!data });
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, userId]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, [supabase]);

  const isAdmin = userId && adminCheck?.userId === userId ? adminCheck.isAdmin : null;
  const value = useMemo(
    () => ({ user, loading, isAdmin, signOut }),
    [user, loading, isAdmin, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
