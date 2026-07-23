import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import type { UserProfile } from "../types/user";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (phone: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// supabase-js throws FunctionsHttpError on any non-2xx response, discarding
// the parsed body — the actual `{ error: "..." }` message our edge
// functions return has to be read back off the raw Response in `context`.
async function extractFunctionErrorMessage(error: unknown): Promise<string> {
  if (error && typeof error === "object" && "context" in error) {
    try {
      const response = (error as { context: Response }).context;
      const body = await response.clone().json();
      if (typeof body?.error === "string") {
        return body.error;
      }
    } catch {
      // fall through to the generic messages below
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

async function fetchProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from("users")
    .select("id, phone, name, role, is_active, must_change_password, photo_url")
    .eq("id", userId)
    .single();

  if (error || !data) {
    return null;
  }
  return data as UserProfile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        const profile = await fetchProfile(session.user.id);
        if (isMounted) setUser(profile);
      }
      if (isMounted) setLoading(false);
    }

    loadInitialSession();

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session?.user) {
        if (isMounted) setUser(null);
        return;
      }
      const profile = await fetchProfile(session.user.id);
      if (isMounted) setUser(profile);
    });

    return () => {
      isMounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (phone: string, password: string) => {
    const { data, error } = await supabase.functions.invoke("login", {
      body: { phone, password },
    });

    if (error) {
      return { error: await extractFunctionErrorMessage(error) };
    }
    if (!data?.session) {
      return { error: "Login failed. Please try again." };
    }

    const { error: setSessionError } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });

    if (setSessionError) {
      return { error: setSessionError.message };
    }

    setUser(data.user as UserProfile);
    return { error: null };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const changePassword = useCallback(async (newPassword: string) => {
    const { data, error } = await supabase.functions.invoke("change-password", {
      body: { new_password: newPassword },
    });

    if (error) {
      return { error: await extractFunctionErrorMessage(error) };
    }
    if (!data?.success) {
      return { error: "Could not change password." };
    }

    setUser((current) => (current ? { ...current, must_change_password: false } : current));
    return { error: null };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
