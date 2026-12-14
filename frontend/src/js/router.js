/* ============================================================
   Client-Side History Router & Route Guard (Vanilla JS)
   ============================================================ */

import { getAuth } from './state/auth.js';
import { renderLandingPage } from './pages/landing.js';
import { renderFeaturesPage } from './pages/features.js';
import { renderLoginPage } from './pages/login.js';
import { renderSignupPage } from './pages/signup.js';
import { renderDashboardPage } from './pages/dashboard.js';
import { renderAnalyzePage } from './pages/analyze.js';
import { renderReportPage } from './pages/report.js';
import { renderVivaPage } from './pages/viva.js';
import { renderScriptPage } from './pages/script.js';
import { renderExplanationPage } from './pages/explanation.js';
import { renderScorePage } from './pages/score.js';

let redirectAfterLogin = null;
let renderVersion = 0;

export function getRedirectAfterLogin() {
  const target = redirectAfterLogin;
  redirectAfterLogin = null;
  return target || '/dashboard';
}

export function navigate(path, { replace = false } = {}) {
  if (window.location.pathname === path) {
    renderRoute();
    return;
  }
  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
  window.scrollTo(0, 0);
  renderRoute();
}

function matchRoute(rawPathname) {
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : rawPathname;
  if (pathname === '/') return { handler: renderLandingPage, protected: false, params: {} };
  if (pathname === '/features') return { handler: renderFeaturesPage, protected: false, params: {} };
  if (pathname === '/login') return { handler: renderLoginPage, protected: false, params: {} };
  if (pathname === '/signup') return { handler: renderSignupPage, protected: false, params: {} };
  if (pathname === '/dashboard') return { handler: renderDashboardPage, protected: true, params: {} };
  if (pathname === '/analyze') return { handler: renderAnalyzePage, protected: true, params: {} };

  const projectMatch = pathname.match(/^\/project\/([^/]+)\/(report|viva|script|explanation|score)$/);
  if (projectMatch) {
    const id = decodeURIComponent(projectMatch[1]);
    const sub = projectMatch[2];
    const map = {
      report: renderReportPage,
      viva: renderVivaPage,
      script: renderScriptPage,
      explanation: renderExplanationPage,
      score: renderScorePage,
    };
    return { handler: map[sub], protected: true, params: { id } };
  }

  return null;
}

export async function renderRoute() {
  const version = ++renderVersion;
  const appEl = document.getElementById('app');
  if (!appEl) return;

  const pathname = window.location.pathname;
  const match = matchRoute(pathname);

  if (!match) {
    navigate('/', { replace: true });
    return;
  }

  const { isAuthenticated, loading } = getAuth();

  if (match.protected && loading) {
    appEl.innerHTML = `
      <div class="page-shell items-center justify-center">
        <div class="spinner spinner-lg"></div>
        <p class="text-slate-400 animate-pulse" style="margin-top: 1rem; font-weight: 500;">Verifying credentials...</p>
      </div>
    `;
    return;
  }

  if (match.protected && !isAuthenticated) {
    redirectAfterLogin = pathname;
    navigate('/login', { replace: true });
    return;
  }

  await match.handler(appEl, match.params, () => version !== renderVersion);
}

export function initRouter() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-link]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank') return;
    const href = link.getAttribute('href');
    if (href && href.startsWith('/')) {
      e.preventDefault();
      navigate(href);
    }
  });

  window.addEventListener('popstate', () => {
    renderRoute();
  });
}
