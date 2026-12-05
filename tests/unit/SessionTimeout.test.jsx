import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../src/app/providers/AuthProvider.jsx';
import {
  LAST_ACTIVITY_KEY,
  SESSION_IDLE_MS,
  takeLogoutReason,
} from '../../src/lib/session.js';

function Status() {
  const { isAuthenticated } = useAuth();
  return <p>{isAuthenticated ? 'masuk' : 'keluar'}</p>;
}

const session = { token: 'token-uji', user: { id: 1, role: 'user' } };

describe('Sesi login 10 menit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('logout otomatis setelah 10 menit tanpa interaksi', () => {
    localStorage.setItem('ubakrie-lf-auth', JSON.stringify(session));
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    render(
      <AuthProvider>
        <Status />
      </AuthProvider>,
    );
    expect(screen.getByText('masuk')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(SESSION_IDLE_MS + 20_000));

    expect(screen.getByText('keluar')).toBeInTheDocument();
    expect(localStorage.getItem('ubakrie-lf-auth')).toBeNull();
    expect(takeLogoutReason()).toBe('idle');
  });

  it('tetap masuk selama ada interaksi', () => {
    localStorage.setItem('ubakrie-lf-auth', JSON.stringify(session));
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    render(
      <AuthProvider>
        <Status />
      </AuthProvider>,
    );
    for (let minute = 0; minute < 15; minute += 1) {
      act(() => {
        vi.advanceTimersByTime(60_000);
        window.dispatchEvent(new Event('keydown'));
      });
    }
    expect(screen.getByText('masuk')).toBeInTheDocument();
  });

  it('tidak memulihkan sesi yang ditinggal lebih dari 10 menit', () => {
    localStorage.setItem('ubakrie-lf-auth', JSON.stringify(session));
    localStorage.setItem(
      LAST_ACTIVITY_KEY,
      String(Date.now() - SESSION_IDLE_MS - 1000),
    );
    render(
      <AuthProvider>
        <Status />
      </AuthProvider>,
    );
    expect(screen.getByText('keluar')).toBeInTheDocument();
  });
});
