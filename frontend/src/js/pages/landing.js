/* ============================================================
   Landing Page Controller (Vanilla JS)
   ============================================================ */

import { mountTemplate, $ } from '../utils/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { getAuth } from '../state/auth.js';
import { navigate } from '../router.js';

export async function renderLandingPage(appEl, _params, isStale) {
  await mountTemplate(appEl, '/pages/landing.html');
  if (isStale()) return;

  await renderNavbar('#navbar-slot');
  if (isStale()) return;

  const { isAuthenticated } = getAuth();
  const getStartedLink = $('#hero-get-started', appEl);
  if (getStartedLink) {
    getStartedLink.setAttribute('href', isAuthenticated ? '/dashboard' : '/signup');
  }

  $('#hero-demo-btn', appEl)?.addEventListener('click', () => {
    localStorage.setItem('activeProjectId', 'demo-project');
    localStorage.setItem('demoLoaded', 'true');
    if (getAuth().isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  });
}
