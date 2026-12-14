/* ============================================================
   Analyze New Project Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';
import { navigate } from '../router.js';

const STEPS = [
  "Contacting GitHub REST API...",
  "Cloning repository metadata...",
  "Retrieving recursive file trees...",
  "Detecting technology stack configurations...",
  "Evaluating files importance score...",
  "Saving details to secure database..."
];

export async function renderAnalyzePage(appEl, _params, isStale) {
  await mountTemplate(appEl, '/pages/analyze.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot')
  ]);
  if (isStale()) return;

  const formCard = $('#analyze-form-card', appEl);
  const progressCard = $('#analyze-progress-card', appEl);
  const form = $('#analyze-form', appEl);
  const repoInput = $('#analyze-repo-url', appEl);
  const nameInput = $('#analyze-proj-name', appEl);
  const errorEl = $('#analyze-error', appEl);
  const stepsListEl = $('#analyze-steps-list', appEl);

  let currentStep = 0;

  function renderSteps() {
    if (!stepsListEl) return;
    stepsListEl.innerHTML = STEPS.map((step, idx) => {
      const isDone = idx < currentStep;
      const isCurrent = idx === currentStep;

      const indicator = isDone
        ? `<span class="text-emerald-400">${iconSvg('check-circle-2', 'icon-md')}</span>`
        : isCurrent
        ? `<span class="text-indigo-400 animate-spin" style="display:inline-flex;">${iconSvg('loader-2', 'icon-md')}</span>`
        : `<div style="width:1rem; height:1rem; border-radius:9999px; border:1px solid rgba(255,255,255,0.15); flex-shrink:0;"></div>`;

      const textClass = isDone
        ? 'text-slate-400'
        : isCurrent
        ? 'text-white'
        : 'text-slate-500';
      const textStyle = isDone
        ? 'text-decoration: line-through;'
        : isCurrent
        ? 'font-weight:700;'
        : '';

      return `
        <div class="flex items-center gap-3" style="font-size: 0.75rem; font-weight: 500;">
          ${indicator}
          <span class="${textClass}" style="${textStyle}">${escapeHtml(step)}</span>
        </div>
      `;
    }).join('');
  }

  function showError(msg) {
    if (!errorEl) return;
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl?.classList.add('hidden');

    const repoUrl = repoInput.value.trim();
    const projectName = nameInput.value.trim();

    if (!repoUrl) {
      showError('Please provide a GitHub repository URL');
      return;
    }
    if (!projectName) {
      showError('Please provide a Project Display Name');
      return;
    }

    formCard?.classList.add('hidden');
    progressCard?.classList.remove('hidden');
    currentStep = 0;
    renderSteps();

    const progressInterval = setInterval(() => {
      if (currentStep < STEPS.length - 1) {
        currentStep += 1;
        renderSteps();
      }
    }, 700);

    try {
      const response = await ApiService.post('/repo/analyze', {
        repo_url: repoUrl,
        project_name: projectName
      });

      clearInterval(progressInterval);
      currentStep = STEPS.length;
      renderSteps();

      localStorage.setItem('activeProjectId', response.id);

      const savedProjects = localStorage.getItem('projects');
      const projectsList = savedProjects ? JSON.parse(savedProjects) : [];
      const filteredList = projectsList.filter(p => p.id !== response.id);
      filteredList.push({
        id: response.id.toString(),
        name: response.project_name,
        repoUrl: response.repo_url,
        created: response.created_at.split('T')[0],
        vivaCount: 15,
        scriptCount: 5,
        score: 85,
        lang: (response.tech_stack || '').split(',')[0] || 'Generic'
      });
      localStorage.setItem('projects', JSON.stringify(filteredList));

      setTimeout(() => {
        if (!isStale()) {
          navigate(`/project/${response.id}/report`);
        }
      }, 500);
    } catch (err) {
      clearInterval(progressInterval);
      progressCard?.classList.add('hidden');
      formCard?.classList.remove('hidden');
      console.error(err);
      showError(err.message || 'An error occurred while parsing the repository. Please verify the URL.');
    }
  });
}
