/* ============================================================
   Sidebar Controller (Vanilla JS)
   ============================================================ */

import { getAuth, logout } from '../state/auth.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { navigate } from '../router.js';

export async function renderSidebar(containerSelector = '#sidebar-slot', routeProjectId = null) {
  const container = await mountTemplate(containerSelector, '/components/sidebar.html');
  if (!container) return;

  const { user } = getAuth();
  const activeProjectId = routeProjectId || localStorage.getItem('activeProjectId') || 'demo-project';
  const currentPath = window.location.pathname;

  const avatarEl = $('#sidebar-avatar', container);
  const nameEl = $('#sidebar-user-name', container);
  const emailEl = $('#sidebar-user-email', container);
  if (avatarEl) avatarEl.textContent = user?.name ? user.name[0].toUpperCase() : 'U';
  if (nameEl) nameEl.textContent = user?.name || 'Loading user...';
  if (emailEl) emailEl.textContent = user?.email || 'email@example.com';

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: 'layout-dashboard',
      description: 'Overview & metrics'
    },
    {
      name: 'Analyze New Project',
      path: '/analyze',
      icon: 'plus-circle',
      description: 'Upload GitHub repository'
    },
    {
      name: 'Project Report',
      path: `/project/${activeProjectId}/report`,
      icon: 'file-bar-chart-2',
      description: 'Full evaluation review'
    },
    {
      name: 'Viva Practice',
      path: `/project/${activeProjectId}/viva`,
      icon: 'message-square',
      description: 'AI-generated defense questions'
    },
    {
      name: 'Presentation Script',
      path: `/project/${activeProjectId}/script`,
      icon: 'file-text',
      description: 'Saves slideshow script'
    },
    {
      name: 'Code Explanation',
      path: `/project/${activeProjectId}/explanation`,
      icon: 'code',
      description: 'Line-by-line breakdown'
    },
    {
      name: 'Project Score',
      path: `/project/${activeProjectId}/score`,
      icon: 'award',
      description: 'Rubric grading breakdown'
    }
  ];

  const navList = $('#sidebar-nav-list', container);
  if (navList) {
    navList.innerHTML = menuItems.map((item) => {
      const isActive = currentPath === item.path;
      return `
        <a href="${escapeHtml(item.path)}" data-link class="sidebar-link ${isActive ? 'active' : ''}">
          <span class="sidebar-link-icon" style="margin-top: 2px;">${iconSvg(item.icon, 'icon-lg')}</span>
          <div>
            <span class="sidebar-link-title">${escapeHtml(item.name)}</span>
            <span class="sidebar-link-desc">${escapeHtml(item.description)}</span>
          </div>
        </a>
      `;
    }).join('');
  }

  const existingMobileNav = container.querySelector('.mobile-workspace-nav');
  if (existingMobileNav) existingMobileNav.remove();

  const mobileNav = document.createElement('div');
  mobileNav.className = 'mobile-workspace-nav no-print';
  mobileNav.innerHTML = menuItems.map((item) => {
    const isActive = currentPath === item.path;
    return `
      <a href="${escapeHtml(item.path)}" data-link class="mobile-workspace-pill ${isActive ? 'active' : ''}">
        ${iconSvg(item.icon, 'icon-sm')}
        <span>${escapeHtml(item.name)}</span>
      </a>
    `;
  }).join('');
  container.appendChild(mobileNav);

  $('#sidebar-logout-btn', container)?.addEventListener('click', () => {
    logout();
    navigate('/');
  });
}
