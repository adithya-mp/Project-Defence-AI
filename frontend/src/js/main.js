/* ============================================================
   Application Entry Point (Vanilla JS)
   ============================================================ */

import { initAuth } from './state/auth.js';
import { applySavedTheme } from './components/navbar.js';
import { initRouter, renderRoute } from './router.js';

async function bootstrap() {
  applySavedTheme();
  initRouter();
  const publicPaths = ['/', '/features', '/login', '/signup'];
  if (localStorage.getItem('token') && !publicPaths.includes(window.location.pathname)) {
    const appEl = document.getElementById('app');
    if (appEl) {
      appEl.innerHTML = `
        <div class="page-shell items-center justify-center">
          <div class="spinner spinner-lg"></div>
          <p class="text-slate-400 animate-pulse" style="margin-top: 1rem; font-weight: 500;">Verifying credentials...</p>
        </div>
      `;
    }
  }
  await initAuth();
  await renderRoute();
}

bootstrap();
