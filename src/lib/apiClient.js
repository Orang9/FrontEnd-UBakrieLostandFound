import axios from 'axios';
import { env } from './env.js';
import { SESSION_EXPIRED_EVENT } from './session.js';

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { Accept: 'application/json' },
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const session = localStorage.getItem('ubakrie-lf-auth');
  if (session) {
    const { token } = JSON.parse(session);
    if (token) config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

// Token kedaluwarsa/tidak valid pada request yang membawa token: akhiri sesi.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = Boolean(error?.config?.headers?.Authorization);
    const isLogin = /\/auth\/(admin\/)?login$/.test(error?.config?.url ?? '');
    if (error?.response?.status === 401 && sentToken && !isLogin) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);
