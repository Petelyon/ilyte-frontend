import { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from "react";
import {
  setAuthTokenGetter,
  setUnauthorizedHandler,
  signup as apiSignup,
  login as apiLogin,
  refreshToken as apiRefreshToken,
  logout as apiLogout,
  getCurrentUser,
  ApiError,
  type UserOut,
  type UserRole,
} from "@workspace/api-client-react";

export type AuthUser = UserOut;

interface SignupInput {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  role?: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (input: SignupInput) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const ACCESS_TOKEN_KEY = "ilyte_access_token";
const REFRESH_TOKEN_KEY = "ilyte_refresh_token";

function getStoredAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}
function getStoredRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}
function storeTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}
function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    // FastAPI validation errors come back as an array under `detail`;
    // plain HTTPExceptions come back as a string under `detail`.
    const detail = (err.data as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string };
      if (first?.msg) return first.msg;
    }
    return err.message;
  }
  return fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Access token lives only in memory — refresh token is the only thing
  // persisted across reloads, matching how the rotating single-use
  // refresh token is meant to be used.
  //
  // We track it in BOTH a ref and state: the ref is what the registered
  // token-getter actually reads (see below), because it's updated
  // synchronously the instant we know a new token — no waiting for a
  // re-render. State is kept alongside purely so the rest of the
  // component tree re-renders when auth status changes (e.g.
  // `isLoggedIn`). Using state alone here previously caused a real bug:
  // calling `getCurrentUser()` immediately after `setAccessToken()`
  // would fire before the state update had propagated to a `useEffect`
  // that re-registered the token getter, so that first post-login
  // request went out with the OLD token and 401'd — silently "fixed"
  // by the auto-refresh-on-401 handler, but as an unnecessary extra
  // round trip masking the real bug.
  const accessTokenRef = useRef<string | null>(getStoredAccessToken());
  const [, setAccessTokenVersion] = useState(0);

  function setAccessToken(token: string | null) {
    accessTokenRef.current = token;
    setAccessTokenVersion((v) => v + 1);
  }

  // Register once — reads the ref at call-time, so it always sees the
  // latest token regardless of render/effect timing.
  useEffect(() => {
    setAuthTokenGetter(() => accessTokenRef.current);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      const storedRefresh = getStoredRefreshToken();
      if (!storedRefresh) return null;
      try {
        const tokens = await apiRefreshToken({ refresh_token: storedRefresh });
        storeTokens(tokens.access_token, tokens.refresh_token);
        setAccessToken(tokens.access_token);
        return tokens.access_token;
      } catch {
        // Refresh token is invalid/expired/revoked — session is over.
        clearTokens();
        setAccessToken(null);
        setUser(null);
        return null;
      }
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // On mount: if we have a stored refresh token but no live session yet,
  // try to establish one (covers page reloads — access token is
  // in-memory only and doesn't survive a refresh).
  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      const storedRefresh = getStoredRefreshToken();
      if (!storedRefresh) {
        setIsLoading(false);
        return;
      }
      try {
        const tokens = await apiRefreshToken({ refresh_token: storedRefresh });
        if (cancelled) return;
        storeTokens(tokens.access_token, tokens.refresh_token);
        setAccessToken(tokens.access_token);
        const me = await getCurrentUser();
        if (cancelled) return;
        setUser(me);
      } catch {
        if (!cancelled) {
          clearTokens();
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const tokens = await apiLogin({ username: email, password });
      storeTokens(tokens.access_token, tokens.refresh_token);
      setAccessToken(tokens.access_token);
      const me = await getCurrentUser();
      setUser(me);
      return { success: true };
    } catch (err) {
      return { success: false, error: errorMessage(err, "Login failed. Please try again.") };
    }
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    try {
      await apiSignup({
        full_name: input.fullName,
        email: input.email,
        phone_number: input.phoneNumber || undefined,
        password: input.password,
        role: input.role,
      });
      // Signup doesn't log the user in server-side — follow up with a
      // normal login so we go through the same token-issuing path.
      return await login(input.email, input.password);
    } catch (err) {
      return { success: false, error: errorMessage(err, "Could not create your account.") };
    }
  }, [login]);

  const logout = useCallback(() => {
    const storedRefresh = getStoredRefreshToken();
    if (storedRefresh) {
      // Best-effort — revoke server-side, but don't block clearing local
      // state on it (the user should be logged out locally regardless).
      apiLogout({ refresh_token: storedRefresh }).catch(() => {});
    }
    clearTokens();
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoggedIn: !!user, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
