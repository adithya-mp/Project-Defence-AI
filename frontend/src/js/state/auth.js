/* ============================================================
   Authentication State Manager (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';

const authState = {
  user: null,
  loading: true,
};

const listeners = new Set();

function notify() {
  for (const fn of listeners) {
    fn(getAuth());
  }
}

export function getAuth() {
  return {
    user: authState.user,
    loading: authState.loading,
    isAuthenticated: !!authState.user,
  };
}

export function subscribeAuth(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function initAuth() {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      authState.user = await ApiService.get('/auth/me');
    } catch (error) {
      console.error('Failed to validate session token', error);
      localStorage.removeItem('token');
      authState.user = null;
    }
  }
  authState.loading = false;
  notify();
}

export async function login(email, password) {
  authState.loading = true;
  notify();
  try {
    const response = await ApiService.post('/auth/login', { email, password });
    localStorage.setItem('token', response.access_token);
    const userData = await ApiService.get('/auth/me');
    authState.user = userData;
    return userData;
  } catch (error) {
    localStorage.removeItem('token');
    authState.user = null;
    throw error;
  } finally {
    authState.loading = false;
    notify();
  }
}

export async function signup(name, email, password) {
  authState.loading = true;
  notify();
  try {
    await ApiService.post('/auth/register', { name, email, password });
    return await login(email, password);
  } finally {
    authState.loading = false;
    notify();
  }
}

export function logout() {
  localStorage.removeItem('token');
  authState.user = null;
  notify();
}
