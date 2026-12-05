import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { apiClient } from '../../lib/apiClient.js';
import {
  SESSION_EXPIRED_EVENT,
  SESSION_IDLE_MS,
  TOKEN_REFRESH_AFTER_MS,
  readLastActivity,
  setLogoutReason,
  writeLastActivity,
} from '../../lib/session.js';

const STORAGE_KEY = 'ubakrie-lf-auth';
const AuthContext = createContext(null);
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'];

function readStoredSession() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return { user: null, token: null };

  try {
    const session = JSON.parse(stored);
    if (typeof session.token !== 'string' || !session.user) {
      throw new Error('Invalid stored authentication session.');
    }
    // Sesi yang ditinggal lebih dari 10 menit (mis. tab ditutup) tidak dipulihkan.
    const lastActivity = readLastActivity();
    if (lastActivity && Date.now() - lastActivity >= SESSION_IDLE_MS) {
      localStorage.removeItem(STORAGE_KEY);
      setLogoutReason('idle');
      return { user: null, token: null };
    }
    return session;
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
    console.error('Could not restore authentication session.', error);
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);
  const tokenIssuedAt = useRef(Date.now());
  const refreshing = useRef(false);

  const login = useCallback(({ user, token }) => {
    if (!user || typeof token !== 'string' || token.length === 0) {
      throw new TypeError('Login requires a user and a non-empty token.');
    }
    const nextSession = { user, token };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    writeLastActivity();
    setLogoutReason(null);
    tokenIssuedAt.current = Date.now();
    setSession(nextSession);
  }, []);

  const logout = useCallback((reason) => {
    localStorage.removeItem(STORAGE_KEY);
    setLogoutReason(typeof reason === 'string' ? reason : null);
    setSession({ user: null, token: null });
  }, []);

  const isAuthenticated = Boolean(session.user && session.token);

  // Pantau aktivitas pengguna: logout otomatis setelah 10 menit diam,
  // dan perpanjang token di backend selama pengguna masih aktif.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    if (!readLastActivity()) writeLastActivity();

    let lastWrite = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - lastWrite < 5000) return;
      lastWrite = now;
      writeLastActivity(now);

      if (!refreshing.current && now - tokenIssuedAt.current >= TOKEN_REFRESH_AFTER_MS) {
        refreshing.current = true;
        apiClient
          .post('/auth/refresh')
          .then(({ data }) => {
            if (typeof data?.token !== 'string') return;
            tokenIssuedAt.current = Date.now();
            setSession((current) => {
              if (!current.user) return current;
              const next = { ...current, token: data.token };
              localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
              return next;
            });
          })
          .catch(() => {
            /* 401 ditangani interceptor (event sesi berakhir) */
          })
          .finally(() => {
            refreshing.current = false;
          });
      }
    };

    const checkIdle = () => {
      // Pakai waktu aktivitas bersama (localStorage) agar tab lain ikut terhitung.
      if (Date.now() - readLastActivity() >= SESSION_IDLE_MS) logout('idle');
    };

    const onExpired = () => logout('expired');
    const onStorage = (event) => {
      // Logout di tab lain ikut mengeluarkan tab ini.
      if (event.key === STORAGE_KEY && !event.newValue) logout();
    };

    ACTIVITY_EVENTS.forEach((name) =>
      window.addEventListener(name, onActivity, { passive: true }),
    );
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', checkIdle);
    const timer = window.setInterval(checkIdle, 15_000);

    return () => {
      ACTIVITY_EVENTS.forEach((name) =>
        window.removeEventListener(name, onActivity),
      );
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', checkIdle);
      window.clearInterval(timer);
    };
  }, [isAuthenticated, logout]);

  const value = useMemo(
    () => ({
      user: session.user,
      token: session.token,
      isAuthenticated,
      login,
      logout,
    }),
    [session, isAuthenticated, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
