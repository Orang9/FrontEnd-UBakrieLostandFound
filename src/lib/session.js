// Aturan sesi login: auto logout setelah 10 menit tanpa interaksi.
// Token dari backend juga berlaku 10 menit dan diperpanjang selama pengguna aktif.
export const SESSION_IDLE_MS = 10 * 60 * 1000;
// Perpanjang token bila sudah berumur lebih dari 2 menit dan pengguna masih aktif.
export const TOKEN_REFRESH_AFTER_MS = 2 * 60 * 1000;

export const LAST_ACTIVITY_KEY = 'ubakrie-lf-last-activity';
export const LOGOUT_REASON_KEY = 'ubakrie-lf-logout-reason';
export const SESSION_EXPIRED_EVENT = 'ubakrie:session-expired';

export function readLastActivity() {
  try {
    return Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function writeLastActivity(time = Date.now()) {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(time));
  } catch {
    /* penyimpanan tidak tersedia: abaikan */
  }
}

export function setLogoutReason(reason) {
  try {
    if (reason) sessionStorage.setItem(LOGOUT_REASON_KEY, reason);
    else sessionStorage.removeItem(LOGOUT_REASON_KEY);
  } catch {
    /* abaikan */
  }
}

export function takeLogoutReason() {
  try {
    const reason = sessionStorage.getItem(LOGOUT_REASON_KEY);
    sessionStorage.removeItem(LOGOUT_REASON_KEY);
    return reason;
  } catch {
    return null;
  }
}

export const LOGOUT_MESSAGES = {
  idle: 'Anda otomatis keluar karena tidak ada aktivitas selama 10 menit. Silakan masuk kembali.',
  expired: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
};
