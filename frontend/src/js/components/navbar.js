/* ============================================================
   Navbar Controller (Vanilla JS)
   ============================================================ */

import { getAuth, logout } from '../state/auth.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { navigate } from '../router.js';

export function applySavedTheme() {
  const theme = localStorage.getItem('theme') || 'dark';
  if (theme === 'light') {
    document.documentElement.classList.add('light');
  } else {
    document.documentElement.classList.remove('light');
  }
  return theme;
}

function toggleTheme(root) {
  const current = localStorage.getItem('theme') || 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  localStorage.setItem('theme', next);
  applySavedTheme();
  updateThemeIcons(root, next);
}

function updateThemeIcons(root, theme) {
  const iconEl = $('#nav-theme-icon', root);
  const btnEl = $('#nav-theme-btn', root);
  const mobileIconEl = $('#nav-mobile-theme-icon', root);
  const mobileLabelEl = $('#nav-mobile-theme-label', root);

  if (iconEl) {
    iconEl.innerHTML = theme === 'light'
      ? iconSvg('moon', 'icon-md text-indigo-400')
      : iconSvg('sun', 'icon-md text-amber-400');
  }
  if (btnEl) {
    btnEl.title = theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode';
  }
  if (mobileIconEl) {
    mobileIconEl.innerHTML = theme === 'light'
      ? iconSvg('moon', 'icon-sm text-indigo-400')
      : iconSvg('sun', 'icon-sm text-amber-400');
  }
  if (mobileLabelEl) {
    mobileLabelEl.textContent = theme === 'light' ? 'Dark Mode' : 'Light Mode';
  }
}

export async function renderNavbar(containerSelector = '#navbar-slot') {
  const container = await mountTemplate(containerSelector, '/components/navbar.html');
  if (!container) return;

  const theme = applySavedTheme();
  updateThemeIcons(container, theme);

  const activeProjectId = localStorage.getItem('activeProjectId');
  const solutionPath = activeProjectId && activeProjectId !== 'null' && activeProjectId !== 'undefined'
    ? `/project/${activeProjectId}/report`
    : '/dashboard';

  const solLink = $('#nav-solution-link', container);
  const mobileSolLink = $('#nav-mobile-solution-link', container);
  if (solLink) solLink.setAttribute('href', solutionPath);
  if (mobileSolLink) mobileSolLink.setAttribute('href', solutionPath);

  const { isAuthenticated, user } = getAuth();
  const authSection = $('#nav-auth-section', container);
  const mobileAuthSection = $('#nav-mobile-auth-section', container);

  if (isAuthenticated) {
    if (authSection) {
      authSection.innerHTML = `
        <a href="/dashboard" data-link class="nav-dashboard-link">
          ${iconSvg('layout-dashboard', 'icon-md text-indigo-400')}
          <span>Dashboard</span>
        </a>
        <div class="nav-divider"></div>
        <span class="nav-user-greeting">Hi, ${escapeHtml(user?.name || 'User')}</span>
        <button type="button" id="nav-logout-btn" class="btn btn-danger btn-sm">
          ${iconSvg('log-out', 'icon-md')}
          <span>Logout</span>
        </button>
      `;
    }
    if (mobileAuthSection) {
      const mobileProjId = (activeProjectId && activeProjectId !== 'null' && activeProjectId !== 'undefined') ? activeProjectId : 'demo-project';
      mobileAuthSection.innerHTML = `
        <div class="space-y-3">
          <div class="text-slate-400" style="font-size: 0.875rem; font-weight: 500; padding: 0 0.5rem;">
            Logged in as <span class="text-white" style="font-weight: 600;">${escapeHtml(user?.name || 'User')}</span>
          </div>
          <a href="/dashboard" data-link class="flex items-center gap-2 text-indigo-400" style="padding: 0.4rem 0.5rem; font-size: 0.95rem; font-weight: 500;">
            ${iconSvg('layout-dashboard', 'icon-lg')}
            <span>Dashboard</span>
          </a>
          <a href="/analyze" data-link class="nav-mobile-link" style="padding: 0.35rem 0.5rem; font-size: 0.875rem;">Analyze New Project</a>
          <a href="/project/${escapeHtml(mobileProjId)}/report" data-link class="nav-mobile-link" style="padding: 0.35rem 0.5rem; font-size: 0.875rem;">Project Report</a>
          <a href="/project/${escapeHtml(mobileProjId)}/viva" data-link class="nav-mobile-link" style="padding: 0.35rem 0.5rem; font-size: 0.875rem;">Viva Practice</a>
          <a href="/project/${escapeHtml(mobileProjId)}/script" data-link class="nav-mobile-link" style="padding: 0.35rem 0.5rem; font-size: 0.875rem;">Presentation Script</a>
          <a href="/project/${escapeHtml(mobileProjId)}/explanation" data-link class="nav-mobile-link" style="padding: 0.35rem 0.5rem; font-size: 0.875rem;">Code Explanation</a>
          <a href="/project/${escapeHtml(mobileProjId)}/score" data-link class="nav-mobile-link" style="padding: 0.35rem 0.5rem; font-size: 0.875rem;">Project Score</a>
          <button type="button" id="nav-mobile-logout-btn" class="btn btn-danger btn-md" style="width: 100%;">
            ${iconSvg('log-out', 'icon-lg')}
            <span>Logout</span>
          </button>
        </div>
      `;
    }
  } else {
    if (authSection) {
      authSection.innerHTML = `
        <a href="/login" data-link class="nav-link" style="padding: 0.5rem 1rem;">Sign In</a>
        <a href="/signup" data-link class="btn btn-primary btn-md">Get Started</a>
      `;
    }
    if (mobileAuthSection) {
      mobileAuthSection.innerHTML = `
        <div class="flex flex-col gap-2">
          <a href="/login" data-link class="nav-mobile-link text-center" style="padding: 0.625rem;">Sign In</a>
          <a href="/signup" data-link class="btn btn-primary btn-md" style="width: 100%;">Get Started</a>
        </div>
      `;
    }
  }

  $('#nav-theme-btn', container)?.addEventListener('click', () => toggleTheme(container));
  $('#nav-mobile-theme-btn', container)?.addEventListener('click', () => toggleTheme(container));

  const mobileToggle = $('#nav-mobile-toggle', container);
  const mobileDrawer = $('#nav-mobile-drawer', container);
  const mobileIcon = $('#nav-mobile-icon', container);
  let isOpen = false;

  mobileToggle?.addEventListener('click', () => {
    isOpen = !isOpen;
    if (mobileDrawer) mobileDrawer.classList.toggle('hidden', !isOpen);
    if (mobileIcon) {
      mobileIcon.innerHTML = isOpen ? iconSvg('x', 'icon-xl') : iconSvg('menu', 'icon-xl');
    }
  });

  container.querySelectorAll('.nav-mobile-drawer a[data-link]').forEach((link) => {
    link.addEventListener('click', () => {
      isOpen = false;
      mobileDrawer?.classList.add('hidden');
    });
  });

  const doLogout = () => {
    logout();
    navigate('/');
  };

  $('#nav-logout-btn', container)?.addEventListener('click', doLogout);
  $('#nav-mobile-logout-btn', container)?.addEventListener('click', doLogout);
}
