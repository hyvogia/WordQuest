import { createContext, useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export interface IUser {
  user_id: number;
  username: string;
  created_at: string;
}

export interface IUsersContext {
  currentUser: IUser | null;
  expiresAt: number | null;
  sessionLoading: boolean;
  setAuthSession: (user: IUser | null, expiresAt: number | null) => void;
  logout: (redirectTo?: string) => Promise<void>;
}

const initialUsersContext: IUsersContext = {
  currentUser: null,
  expiresAt: null,
  sessionLoading: true,
  setAuthSession: () => {},
  logout: async () => {},
};

export const UsersContext = createContext<IUsersContext>(initialUsersContext);

export function UsersProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<IUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const setAuthSession = useCallback((user: IUser | null, nextExpiresAt: number | null) => {
    setCurrentUser(user);
    setExpiresAt(nextExpiresAt);
  }, []);

  const logout = useCallback(async (redirectTo?: string) => {
    try {
      await fetch(`${API_URL}/users/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout request error:", err);
    } finally {
      setCurrentUser(null);
      setExpiresAt(null);
      if (redirectTo) {
        navigate(redirectTo);
      }
    }
  }, [navigate]);

  useEffect(() => {
    const ac = new AbortController();

    fetch(`${API_URL}/users/session`, {
      credentials: "include",
      signal: ac.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          setCurrentUser(null);
          setExpiresAt(null);
          return;
        }
        const data = (await res.json()) as { user: IUser; expiresAt: number | null };
        setCurrentUser(data.user);
        setExpiresAt(data.expiresAt ?? null);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          console.error("Session check failed:", err);
        }
      })
      .finally(() => {
        setSessionLoading(false);
      });

    return () => ac.abort();
  }, []);

  useEffect(() => {
    if (!currentUser || !expiresAt) return;

    const remainingMs = Math.max(0, expiresAt - Date.now());
    const timer = window.setTimeout(() => {
      const isHostRoute =
        location.pathname === "/host-dashboard" ||
        location.pathname === "/create-quiz" ||
        location.pathname === "/host-room";
      let redirectPath: string | undefined;
      if (isHostRoute) {
        redirectPath = "/login";
      }
      void logout(redirectPath);
    }, remainingMs);

    return () => window.clearTimeout(timer);
  }, [currentUser, expiresAt, location.pathname, logout]);

  return (
    <UsersContext.Provider value={{ currentUser, expiresAt, sessionLoading, setAuthSession, logout }}>
      {children}
    </UsersContext.Provider>
  );
}
