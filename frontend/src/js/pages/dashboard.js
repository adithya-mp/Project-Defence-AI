/* ============================================================
   Dashboard Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { showToast } from '../state/toast.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';
import { navigate } from '../router.js';

function createDemoProjectItem() {
  return {
    id: 'demo-project',
    name: 'E-Commerce Microservices Platform',
    repoUrl: 'https://github.com/demo/ecommerce-microservices',
    created: '2026-06-12',
    vivaCount: 15,
    scriptCount: 4,
    score: 88,
    gradeLabel: 'Excellent',
    techStack: ['Java', 'Spring Boot', 'Docker', 'PostgreSQL', 'Redis']
  };
}

export async function renderDashboardPage(appEl, _params, isStale) {
  await mountTemplate(appEl, '/pages/dashboard.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot')
  ]);
  if (isStale()) return;

  let projects = [];
  let loading = true;

  const clearBtn = $('#dashboard-clear-btn', appEl);
  const statsEl = $('#dashboard-stats', appEl);
  const contentEl = $('#dashboard-content', appEl);

  function renderStats() {
    const totalProjects = projects.length;
    const totalViva = projects.reduce((acc, curr) => acc + (curr.vivaCount || 0), 0);
    const totalScripts = projects.reduce((acc, curr) => acc + (curr.scriptCount || 0), 0);
    const scoredProjects = projects.filter(p => p.score !== null && p.score !== undefined);
    const averageScore = scoredProjects.length > 0
      ? Math.round(scoredProjects.reduce((acc, curr) => acc + curr.score, 0) / scoredProjects.length)
      : 0;

    if (clearBtn) {
      clearBtn.classList.toggle('hidden', totalProjects === 0);
    }

    const cards = [
      {
        title: 'Total Projects',
        value: totalProjects,
        icon: 'folder-git-2',
        colorClass: 'text-indigo-400',
        bgStyle: 'background: rgba(99,102,241,0.1); border-color: rgba(99,102,241,0.2);'
      },
      {
        title: 'Viva Questions',
        value: totalViva,
        icon: 'help-circle',
        colorClass: 'text-cyan-400',
        bgStyle: 'background: rgba(6,182,212,0.1); border-color: rgba(6,182,212,0.2);'
      },
      {
        title: 'Presentation Scripts',
        value: totalScripts,
        icon: 'file-text',
        colorClass: 'text-emerald-400',
        bgStyle: 'background: rgba(16,185,129,0.1); border-color: rgba(16,185,129,0.2);'
      },
      {
        title: 'Project Score',
        value: totalProjects > 0 ? `${averageScore}%` : 'N/A',
        icon: 'award',
        colorClass: 'text-amber-400',
        bgStyle: 'background: rgba(245,158,11,0.1); border-color: rgba(245,158,11,0.2);'
      }
    ];

    if (statsEl) {
      statsEl.innerHTML = cards.map((stat) => `
        <div class="glass-panel stat-card">
          <div>
            <p class="stat-label">${escapeHtml(stat.title)}</p>
            <p class="stat-value">${escapeHtml(stat.value)}</p>
          </div>
          <div class="stat-icon-box" style="${stat.bgStyle}">
            <span class="${stat.colorClass}">${iconSvg(stat.icon, 'icon-xl')}</span>
          </div>
        </div>
      `).join('');
    }
  }

  function getGradeClass(score) {
    if (score >= 90) return 'grade-excellent';
    if (score >= 70) return 'grade-good';
    if (score >= 50) return 'grade-average';
    return 'grade-poor';
  }

  function renderContent() {
    if (!contentEl) return;

    if (loading) {
      contentEl.innerHTML = `
        <div class="flex flex-col items-center justify-center" style="padding: 5rem 0;">
          <div class="spinner spinner-lg"></div>
          <p class="text-slate-400 animate-pulse" style="margin-top: 1rem; font-size: 0.875rem; font-weight: 500;">Loading repositories...</p>
        </div>
      `;
      return;
    }

    if (projects.length === 0) {
      contentEl.innerHTML = `
        <div class="glass-panel text-center container-max-3xl flex flex-col items-center" style="padding: 4rem 1.5rem; border-radius: 1.5rem; margin-top: 2rem;">
          <div class="icon-box icon-box-indigo" style="width: 4rem; height: 4rem; border: 1px solid rgba(99,102,241,0.2); margin-bottom: 1.5rem;">
            ${iconSvg('folder-git-2', 'icon-2xl')}
          </div>
          <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">No Projects Analyzed Yet</h3>
          <p class="text-slate-400" style="font-size: 0.875rem; max-width: 28rem; margin: 0 auto 2rem; line-height: 1.6;">
            Connect your repository to unlock structured viva questions, full code line explanations, grading scores, and presentation notes.
          </p>
          <div class="flex flex-wrap items-center justify-center gap-4">
            <a href="/analyze" data-link class="btn btn-primary btn-md">
              ${iconSvg('plus', 'icon-md')}
              <span>Analyze Your First Project</span>
            </a>
            <button type="button" id="dashboard-load-demo-btn" class="btn btn-secondary btn-md">
              <span>Load Demo Project</span>
            </button>
          </div>
        </div>
      `;

      $('#dashboard-load-demo-btn', contentEl)?.addEventListener('click', () => {
        const demo = [createDemoProjectItem()];
        localStorage.setItem('projects', JSON.stringify(demo));
        localStorage.setItem('activeProjectId', 'demo-project');
        localStorage.setItem('demoLoaded', 'true');
        projects = demo;
        renderStats();
        renderContent();
      });
      return;
    }

    contentEl.innerHTML = `
      <div class="glass-panel table-card">
        <div class="table-header-bar">
          <h3 class="text-white" style="font-weight: 700; font-size: 1rem;">Your Active Repositories</h3>
          <span class="pill-badge">${projects.length} ${projects.length === 1 ? 'repository' : 'repositories'} analyzed</span>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Project Name</th>
                <th>Tech Stack</th>
                <th>Metrics Generated</th>
                <th>Project Grade</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${projects.map((proj) => {
                const techList = proj.techStack && proj.techStack.length > 0 ? proj.techStack : [proj.lang || 'Generic'];
                const rawUrl = proj.repoUrl || '';
                const hrefUrl = rawUrl.startsWith('http') ? rawUrl : `https://github.com/${rawUrl}`;
                const shortUrl = rawUrl.replace(/^https?:\/\/(www\.)?github\.com\//, '');
                const hasScore = proj.score !== null && proj.score !== undefined;

                return `
                  <tr>
                    <td>
                      <div class="text-white" style="font-weight: 600;">${escapeHtml(proj.name)}</div>
                      <div class="text-slate-400 flex items-center gap-1.5" style="font-size: 0.75rem; margin-top: 0.25rem;">
                        ${iconSvg('git-branch', 'icon-xs')}
                        <a href="${escapeHtml(hrefUrl)}" target="_blank" rel="noreferrer" class="flex items-center gap-1" style="text-decoration: underline-offset: 2px;">
                          <span>${escapeHtml(shortUrl)}</span>
                          ${iconSvg('external-link', 'icon-xs')}
                        </a>
                      </div>
                    </td>
                    <td>
                      <div class="flex flex-wrap gap-1.5" style="max-width: 220px;">
                        ${techList.map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`).join('')}
                      </div>
                    </td>
                    <td>
                      <div class="space-y-1" style="font-size: 0.75rem;">
                        <div class="text-slate-300"><span class="text-cyan-400" style="font-weight: 700;">${proj.vivaCount}</span> Viva Questions</div>
                        <div class="text-slate-300"><span class="text-emerald-400" style="font-weight: 700;">${proj.scriptCount}</span> Slides Drafted</div>
                      </div>
                    </td>
                    <td>
                      ${hasScore ? `
                        <div class="flex items-center gap-2">
                          <div class="grade-box ${getGradeClass(proj.score)}">${proj.score}%</div>
                          <span class="text-slate-400" style="font-size: 0.75rem; font-weight: 500;">${escapeHtml(proj.gradeLabel)}</span>
                        </div>
                      ` : `<span class="text-slate-500 italic" style="font-size: 0.75rem;">Not Evaluated</span>`}
                    </td>
                    <td class="text-right">
                      <div class="flex items-center justify-end gap-2.5">
                        <button type="button" data-open-report="${escapeHtml(proj.id)}" class="btn btn-indigo-soft btn-sm">
                          <span>Open Reports</span>
                          ${iconSvg('arrow-right', 'icon-sm')}
                        </button>
                        <button type="button" data-delete-project="${escapeHtml(proj.id)}" class="btn btn-danger btn-icon" title="Delete Repository">
                          ${iconSvg('trash-2', 'icon-md')}
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    contentEl.querySelectorAll('[data-open-report]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pId = btn.getAttribute('data-open-report');
        localStorage.setItem('activeProjectId', pId);
        navigate(`/project/${pId}/report`);
      });
    });

    contentEl.querySelectorAll('[data-delete-project]').forEach((btn) => {
      btn.addEventListener('click', () => handleDelete(btn.getAttribute('data-delete-project')));
    });
  }

  async function handleDelete(projectId) {
    if (!window.confirm('Are you sure you want to delete this repository? All generated analysis, viva questions, and scripts will be permanently deleted.')) {
      return;
    }

    try {
      if (projectId === 'demo-project') {
        projects = projects.filter(p => p.id !== 'demo-project');
        localStorage.setItem('projects', JSON.stringify(projects));
        localStorage.removeItem('demoLoaded');
        if (localStorage.getItem('activeProjectId') === 'demo-project') {
          localStorage.removeItem('activeProjectId');
        }
        renderStats();
        renderContent();
        showToast('Demo project removed', 'info');
        return;
      }

      await ApiService.delete(`/repo/projects/${projectId}`);
      projects = projects.filter(p => p.id !== projectId);
      if (localStorage.getItem('activeProjectId') === projectId) {
        localStorage.removeItem('activeProjectId');
      }
      renderStats();
      renderContent();
      showToast('Repository deleted successfully', 'success');
    } catch (err) {
      console.error('Failed to delete project', err);
      showToast('Failed to delete repository: ' + (err.message || err), 'error');
    }
  }

  clearBtn?.addEventListener('click', () => {
    if (!window.confirm('Are you sure you want to clear all projects? This will remove all local data.')) {
      return;
    }
    localStorage.removeItem('projects');
    localStorage.removeItem('activeProjectId');
    localStorage.removeItem('demoLoaded');
    projects = [];
    renderStats();
    renderContent();
    showToast('All projects cleared successfully', 'info');
  });

  renderStats();
  renderContent();

  try {
    const data = await ApiService.get('/repo/projects');
    if (isStale()) return;

    projects = data.map((p) => ({
      id: p.id.toString(),
      name: p.project_name,
      repoUrl: p.repo_url,
      created: p.created_at.split('T')[0],
      vivaCount: p.viva_count || 0,
      scriptCount: p.script_count || 0,
      score: (p.score !== null && p.score !== undefined) ? Math.round((p.score / 50) * 100) : null,
      gradeLabel: p.grade_label || 'Not Scored',
      techStack: p.tech_stack ? p.tech_stack.split(',').filter(Boolean) : ['Generic']
    }));

    if (localStorage.getItem('demoLoaded') === 'true' && !projects.some(p => p.id === 'demo-project')) {
      projects.push(createDemoProjectItem());
    }
  } catch (err) {
    console.error('Failed to fetch backend projects, trying local storage', err);
    const saved = localStorage.getItem('projects');
    if (saved) {
      projects = JSON.parse(saved);
    } else if (localStorage.getItem('activeProjectId') === 'demo-project' || localStorage.getItem('demoLoaded') === 'true') {
      projects = [createDemoProjectItem()];
      localStorage.setItem('projects', JSON.stringify(projects));
    }
  } finally {
    if (!isStale()) {
      loading = false;
      renderStats();
      renderContent();
    }
  }
}
