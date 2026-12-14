/* ============================================================
   Project Report Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { showToast } from '../state/toast.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';

const LOADING_TIPS = [
  "Gemini is parsing your README.md context...",
  "Analyzing important files list and file trees...",
  "Identifying code design configurations and tech patterns...",
  "Drafting student-friendly explaining speech scripts...",
  "Formatting limitations and future improvements list...",
  "Writing custom project presentation card decks..."
];

const AI_TABS = [
  { id: 'overview', name: 'Overview & Problem' },
  { id: 'tech', name: 'Tech Stack & Architecture' },
  { id: 'logic', name: 'Frontend & Backend code' },
  { id: 'db_flow', name: 'Database & API Flow' },
  { id: 'future', name: 'Future & Limitations' }
];

function buildFileTree(filesList = []) {
  const root = {};
  filesList.forEach((file) => {
    const parts = file.file_path.split('/');
    let current = root;
    parts.forEach((part, idx) => {
      if (!current[part]) {
        current[part] = {
          name: part,
          type: idx === parts.length - 1 ? 'file' : 'dir',
          children: {},
          fileData: idx === parts.length - 1 ? file : null
        };
      }
      current = current[part].children;
    });
  });
  return root;
}

function renderTreeNodeHtml(node, depth = 0, pathKey = '') {
  const padLeft = depth * 14 + 8;
  if (node.type !== 'dir') {
    const isImp = node.fileData?.importance_score > 0;
    return `
      <div class="tree-row" style="padding-left: ${padLeft}px;">
        <span class="text-indigo-400">${iconSvg('file-code', 'icon-sm')}</span>
        <span class="text-slate-300 truncate font-mono">${escapeHtml(node.name)}</span>
        ${isImp ? '<span class="tag" style="font-size: 8px; color: #a5b4fc; border-color: rgba(99,102,241,0.3); background: rgba(99,102,241,0.2);">Important</span>' : ''}
      </div>
    `;
  }

  const isOpenDefault = depth === 0 || depth === 1;
  const childKeys = Object.keys(node.children).sort((a, b) => {
    const aType = node.children[a].type;
    const bType = node.children[b].type;
    if (aType !== bType) return aType === 'dir' ? -1 : 1;
    return a.localeCompare(b);
  });

  return `
    <div class="tree-dir-group">
      <div class="tree-row tree-dir-row select-none" data-tree-toggle="${escapeHtml(pathKey)}" style="padding-left: ${padLeft}px;">
        <span class="text-indigo-400">${iconSvg('folder', 'icon-sm')}</span>
        <span class="truncate">${escapeHtml(node.name)}</span>
      </div>
      <div class="tree-children space-y-1 ${isOpenDefault ? '' : 'hidden'}">
        ${childKeys.map((k) => renderTreeNodeHtml(node.children[k], depth + 1, `${pathKey}/${k}`)).join('')}
      </div>
    </div>
  `;
}

export async function renderReportPage(appEl, params, isStale) {
  const { id } = params;
  await mountTemplate(appEl, '/pages/report.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot', id)
  ]);
  if (isStale()) return;

  localStorage.setItem('activeProjectId', id);
  const rootEl = $('#report-root', appEl);

  let project = null;
  let analysis = null;
  let explanations = [];
  let vivaQuestions = [];
  let presentationScripts = [];
  let scoreCard = null;

  let loading = true;
  let generating = false;
  let error = '';
  let copiedSection = '';
  let activeAiTab = 'overview';
  let currentTipIdx = 0;
  let generatingFile = '';
  let explainCount = 0;
  let totalExplainCount = 0;
  let showConfirmModal = false;
  let tipTimer = null;

  function renderSectionCard(title, text, key) {
    const isCopied = copiedSection === key;
    return `
      <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem;">
        <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.875rem; margin-bottom: 1rem;">
          <h4 class="text-indigo-400 uppercase" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em;">${escapeHtml(title)}</h4>
          <button type="button" data-copy-key="${escapeHtml(key)}" class="btn btn-ghost btn-sm" style="font-size: 10px; padding: 0.35rem 0.6rem;">
            ${isCopied ? `${iconSvg('check', 'icon-xs text-emerald-400')}<span class="text-emerald-400">Copied</span>` : `${iconSvg('copy', 'icon-xs')}<span>Copy text</span>`}
          </button>
        </div>
        <p class="text-slate-200 whitespace-pre-line" style="font-size: 0.875rem; line-height: 1.65; font-weight: 300;">${escapeHtml(text || '')}</p>
      </div>
    `;
  }

  function getTabContentHtml() {
    if (!analysis) return '';
    switch (activeAiTab) {
      case 'overview':
        return `
          <div class="space-y-6">
            ${renderSectionCard('Project Overview', analysis.overview, 'overview')}
            ${renderSectionCard('Problem Statement', analysis.problem_statement, 'problem')}
            ${renderSectionCard('Solution Overview', analysis.solution_overview, 'solution')}
            <div class="grid-2">
              ${renderSectionCard('Target Users', analysis.target_users, 'users')}
              ${renderSectionCard('Core Features List', analysis.main_features, 'features')}
            </div>
          </div>
        `;
      case 'tech':
        return `
          <div class="space-y-6">
            ${renderSectionCard('Why this Tech Stack?', analysis.tech_stack_explanation, 'tech_stack')}
            ${renderSectionCard('Architecture & Folder Design', analysis.architecture_explanation, 'architecture')}
          </div>
        `;
      case 'logic':
        return `
          <div class="space-y-6">
            ${renderSectionCard('Frontend Logic & Components', analysis.frontend_explanation, 'frontend')}
            ${renderSectionCard('Backend Routes & Controllers', analysis.backend_explanation, 'backend')}
            ${explanations.length > 0 ? `
              <div class="space-y-4" style="padding-top: 1rem;">
                <h3 class="text-white uppercase" style="font-size: 0.875rem; font-weight: 700; letter-spacing: 0.05em; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
                  Detailed File Walkthroughs
                </h3>
                <div class="space-y-4">
                  ${explanations.map((file, idx) => `
                    <div class="glass-panel space-y-3" style="padding: 1.25rem; border-radius: 1rem;">
                      <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.5rem;">
                        <span class="text-indigo-400 font-mono truncate" style="font-size: 0.75rem; font-weight: 700; max-width: 28rem;" title="${escapeHtml(file.file_path)}">
                          ${idx + 1}. ${escapeHtml(file.file_path)}
                        </span>
                        <span class="tag" style="font-size: 9px; color: #a5b4fc; border-color: rgba(99,102,241,0.2); background: rgba(99,102,241,0.1);">walkthrough</span>
                      </div>
                      ${file.file_purpose ? `
                        <div>
                          <span class="text-slate-400 uppercase" style="font-size: 10px; font-weight: 600;">Purpose</span>
                          <p class="text-slate-200" style="font-size: 0.75rem; margin-top: 0.25rem; font-weight: 300; line-height: 1.6;">${escapeHtml(file.file_purpose)}</p>
                        </div>
                      ` : ''}
                      ${file.explanation ? `
                        <div>
                          <span class="text-slate-400 uppercase" style="font-size: 10px; font-weight: 600;">Logic Breakdown &amp; Flow</span>
                          <p class="code-preview-box" style="margin-top: 0.25rem; border-radius: 0.75rem; border: 1px solid rgba(255,255,255,0.05);">${escapeHtml(file.explanation)}</p>
                        </div>
                      ` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        `;
      case 'db_flow':
        return `
          <div class="space-y-6">
            ${renderSectionCard('Database Entity Schema & Relations', analysis.database_explanation, 'database')}
            ${renderSectionCard('Standard API Flow Walkthrough', analysis.api_flow_explanation, 'api_flow')}
          </div>
        `;
      case 'future':
        return `
          <div class="grid-2">
            ${renderSectionCard('System Constraints & Limitations', analysis.limitations, 'limitations')}
            ${renderSectionCard('Future Scope & Extensions', analysis.future_scope, 'future_scope')}
          </div>
        `;
      default:
        return '';
    }
  }

  function render() {
    if (!rootEl || isStale()) return;
    const savedScroll = window.scrollY;

    if (loading) {
      rootEl.innerHTML = `
        <div class="space-y-8 animate-pulse">
          <div class="page-header page-header-bordered">
            <div class="space-y-3">
              <div class="skeleton-line" style="height: 1rem; width: 7rem;"></div>
              <div class="skeleton-block" style="height: 2rem; width: 16rem;"></div>
              <div class="skeleton-line" style="height: 0.75rem; width: 12rem;"></div>
            </div>
            <div class="flex gap-3">
              <div class="skeleton-block" style="height: 2.5rem; width: 7rem;"></div>
              <div class="skeleton-block" style="height: 2.5rem; width: 7rem;"></div>
              <div class="skeleton-block" style="height: 2.5rem; width: 7rem;"></div>
            </div>
          </div>
          <div class="report-grid">
            <div class="space-y-6">
              <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem; height: 12rem;"></div>
              <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem; height: 16rem;"></div>
            </div>
            <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem; height: 18rem;"></div>
          </div>
        </div>
      `;
      return;
    }

    if (error && !project) {
      rootEl.innerHTML = `
        <div class="flex flex-col items-center justify-center text-center" style="padding: 3rem 1rem; max-width: 28rem; margin: 0 auto;">
          <div class="icon-box icon-box-red" style="border: 1px solid rgba(239,68,68,0.2);">
            ${iconSvg('alert-triangle', 'icon-xl')}
          </div>
          <h3 class="text-white" style="font-size: 1.125rem; font-weight: 700; margin-bottom: 0.5rem;">Failed to load Project</h3>
          <p class="text-slate-400" style="font-size: 0.875rem; margin-bottom: 1.5rem; line-height: 1.6;">${escapeHtml(error)}</p>
          <a href="/dashboard" data-link class="btn btn-primary btn-sm">
            ${iconSvg('arrow-left', 'icon-sm')}
            <span>Back to Dashboard</span>
          </a>
        </div>
      `;
      return;
    }

    if (!project) return;

    const rawRepoUrl = project.repo_url || '';
    const hrefRepoUrl = rawRepoUrl.startsWith('http') ? rawRepoUrl : `https://github.com/${rawRepoUrl}`;
    const fileTree = buildFileTree(project.files || []);
    const importantFiles = (project.files || []).filter(f => f.importance_score > 0).sort((a, b) => b.importance_score - a.importance_score);
    const techBadges = project.tech_stack ? project.tech_stack.split(',').filter(Boolean) : ['Generic Project'];
    const sortedRootKeys = Object.keys(fileTree).sort((a, b) => {
      if (fileTree[a].type !== fileTree[b].type) return fileTree[a].type === 'dir' ? -1 : 1;
      return a.localeCompare(b);
    });

    rootEl.innerHTML = `
      <div class="screen-only space-y-8">
        <!-- Header -->
        <div class="page-header page-header-bordered">
          <div>
            <div class="pill-badge" style="margin-bottom: 0.5rem;">
              ${iconSvg('file-bar-chart-2', 'icon-sm')}
              <span>Project Report</span>
            </div>
            <h1 class="page-title">${escapeHtml(project.project_name)}</h1>
            <div class="text-slate-400 flex flex-wrap items-center gap-3" style="font-size: 0.75rem; margin-top: 0.5rem;">
              <span class="flex items-center gap-1">
                ${iconSvg('github', 'icon-sm text-slate-500')}
                <a href="${escapeHtml(hrefRepoUrl)}" target="_blank" rel="noreferrer" class="text-indigo-400">${escapeHtml(project.repo_owner)}/${escapeHtml(project.repo_name)}</a>
              </span>
              <span>•</span>
              <span class="flex items-center gap-1">
                ${iconSvg('git-branch', 'icon-sm text-slate-500')}
                <span>${escapeHtml(project.main_branch)}</span>
              </span>
              <span>•</span>
              <span>Created: ${escapeHtml((project.created_at || '').split('T')[0])}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 action-buttons-row">
            <button type="button" id="report-print-btn" class="btn btn-primary btn-sm">
              ${iconSvg('download', 'icon-md')}
              <span>Export PDF</span>
            </button>
            <a href="/project/${escapeHtml(project.id)}/explanation" data-link class="btn btn-secondary btn-sm">
              ${iconSvg('code', 'icon-md')}
              <span>Code Walkthrough</span>
            </a>
            <a href="/project/${escapeHtml(project.id)}/viva" data-link class="btn btn-secondary btn-sm">
              ${iconSvg('message-square', 'icon-md text-indigo-400')}
              <span>Viva Practice</span>
            </a>
            <a href="/project/${escapeHtml(project.id)}/script" data-link class="btn btn-secondary btn-sm">
              ${iconSvg('file-text', 'icon-md text-indigo-400')}
              <span>Presentation Script</span>
            </a>
          </div>
        </div>

        ${error ? `
          <div class="alert-error">
            ${iconSvg('alert-triangle', 'icon-lg text-red-400')}
            <span>${escapeHtml(error)}</span>
          </div>
        ` : ''}

        ${generating ? `
          <div class="glass-panel text-center flex flex-col items-center animate-pulse" style="padding: 4rem 2rem; border-radius: 1rem; border-color: rgba(99,102,241,0.2);">
            <div class="spinner spinner-lg" style="margin-bottom: 1.5rem;"></div>
            <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">Generating AI Code Explanation</h3>
            <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem; margin-bottom: 1.5rem;">
              We are querying the Gemini Large Language Model to construct your viva scripts and architectural guides.
            </p>
            ${totalExplainCount > 0 ? `
              <div class="space-y-2" style="width: 100%; max-width: 24rem; margin-bottom: 1.5rem;">
                <div class="flex justify-between text-indigo-300" style="font-size: 0.75rem; font-weight: 600;">
                  <span>Explaining files...</span>
                  <span>${explainCount} of ${totalExplainCount}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: ${(explainCount / totalExplainCount) * 100}%;"></div>
                </div>
                ${generatingFile ? `<p class="text-slate-400 font-mono truncate" style="font-size: 10px;">File: <span class="text-indigo-300">${escapeHtml(generatingFile.split('/').pop())}</span></p>` : ''}
              </div>
            ` : ''}
            <div class="surface-inset" style="padding: 1rem; width: 100%; max-width: 24rem; text-align: left;">
              <span class="text-slate-500 uppercase" style="font-size: 10px; font-weight: 700; display: block; margin-bottom: 0.25rem;">Status</span>
              <span id="report-loading-tip" class="text-indigo-300" style="font-size: 0.75rem; font-weight: 600;">${escapeHtml(LOADING_TIPS[currentTipIdx])}</span>
            </div>
          </div>
        ` : ''}

        ${!generating && analysis ? `
          <div class="space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-2.5">
                <div style="background: rgba(79,70,229,0.2); padding: 0.5rem; border-radius: 0.75rem; border: 1px solid rgba(99,102,241,0.2);">
                  ${iconSvg('sparkles', 'icon-lg text-indigo-400')}
                </div>
                <div>
                  <h2 class="text-white" style="font-size: 1.125rem; font-weight: 700;">AI Project Explanation</h2>
                  <p class="text-slate-400" style="font-size: 0.75rem;">Generated by Gemini model with student viva speech guidance.</p>
                </div>
              </div>
              <button type="button" id="report-regenerate-btn" class="btn btn-secondary btn-sm">
                ${iconSvg('refresh-cw', 'icon-sm')}
                <span>Regenerate Report</span>
              </button>
            </div>

            <div class="tab-strip" role="tablist">
              ${AI_TABS.map(t => `
                <button type="button" data-ai-tab="${t.id}" class="tab-pill ${activeAiTab === t.id ? 'active' : ''}">${escapeHtml(t.name)}</button>
              `).join('')}
            </div>

            <div class="space-y-6">${getTabContentHtml()}</div>
          </div>
        ` : ''}

        ${!generating ? `
          <div class="report-grid">
            <div class="space-y-6">
              <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem;">
                <h3 class="text-white flex items-center gap-2" style="font-size: 0.875rem; font-weight: 700; margin-bottom: 0.75rem;">
                  ${iconSvg('book-open', 'icon-md text-indigo-400')}
                  <span>Description</span>
                </h3>
                <p class="text-slate-300" style="font-size: 0.875rem; line-height: 1.65; font-weight: 300;">
                  ${escapeHtml(project.description || 'No description provided for this repository. Our static code analyzer has indexed and filtered files successfully.')}
                </p>
                <div style="margin-top: 1.25rem; padding-top: 1.25rem; border-top: 1px solid rgba(255,255,255,0.05);">
                  <h4 class="text-slate-400 uppercase" style="font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em; margin-bottom: 0.75rem;">Detected Technologies</h4>
                  <div class="flex flex-wrap gap-2">
                    ${techBadges.map(tech => `<span class="tag" style="color: #a5b4fc; border-color: rgba(99,102,241,0.25); background: rgba(99,102,241,0.1); padding: 0.375rem 0.75rem; border-radius: 0.75rem; font-size: 0.75rem;">${escapeHtml(tech)}</span>`).join('')}
                  </div>
                </div>
              </div>

              <div class="glass-panel" style="border-radius: 1rem; overflow: hidden;">
                <div class="table-header-bar">
                  <span class="text-white flex items-center gap-2" style="font-size: 0.75rem; font-weight: 600;">
                    ${iconSvg('terminal', 'icon-md text-indigo-400')}
                    <span>README.md Source Preview</span>
                  </span>
                  <span class="text-slate-500 font-mono" style="font-size: 10px;">markdown</span>
                </div>
                <div class="code-preview-box">${escapeHtml(project.readme_content || 'No README.md file detected in the root of the repository.')}</div>
              </div>
            </div>

            <div class="space-y-6">
              ${!analysis ? `
                <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem; border-color: rgba(99,102,241,0.2); background: linear-gradient(135deg, rgba(99,102,241,0.15), transparent);">
                  <h4 class="text-white flex items-center gap-2" style="font-size: 0.875rem; font-weight: 700;">
                    ${iconSvg('sparkles', 'icon-md text-indigo-400 animate-pulse')}
                    <span>AI explanation builder</span>
                  </h4>
                  <p class="text-slate-300" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">
                    Ready to generate a comprehensive, student-friendly explanation of files, backend APIs, schemas, and viva speech guides?
                  </p>
                  <button type="button" id="report-generate-btn" class="btn btn-primary btn-sm" style="width: 100%; padding: 0.75rem 1rem;">
                    ${iconSvg('sparkles', 'icon-sm')}
                    <span>Generate AI Explanation</span>
                  </button>
                </div>
              ` : ''}

              <div class="glass-panel" style="padding: 1.25rem; border-radius: 1rem;">
                <h3 class="text-white uppercase flex items-center gap-2" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.625rem;">
                  ${iconSvg('list-todo', 'icon-md text-indigo-400')}
                  <span>Important Files (${importantFiles.length})</span>
                </h3>
                ${importantFiles.length === 0 ? '<p class="text-slate-500 italic" style="font-size: 0.75rem;">No files flagged as important.</p>' : `
                  <div class="space-y-4" style="max-height: 350px; overflow-y: auto; padding-right: 0.25rem;">
                    ${importantFiles.map(file => `
                      <div class="surface-subtle" style="padding: 0.75rem;">
                        <div class="flex items-start justify-between gap-2">
                          <span class="text-white font-mono truncate" style="font-size: 0.75rem; max-width: 170px;" title="${escapeHtml(file.file_path)}">${escapeHtml(file.file_path.split('/').pop())}</span>
                          <span class="tag" style="font-size: 9px; color: #a5b4fc; background: rgba(99,102,241,0.2);">Score: ${file.importance_score}</span>
                        </div>
                        <p class="text-slate-400" style="font-size: 10px; line-height: 1.5; margin-top: 0.25rem;">${escapeHtml(file.reason || '')}</p>
                        <span class="text-slate-500 font-mono truncate" style="font-size: 9px; display: block; margin-top: 0.25rem;">path: ${escapeHtml(file.file_path)}</span>
                      </div>
                    `).join('')}
                  </div>
                `}
              </div>
            </div>
          </div>

          <!-- Full Directory Tree -->
          <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem;">
            <h3 class="text-white flex items-center gap-2" style="font-size: 0.875rem; font-weight: 700; margin-bottom: 1rem;">
              ${iconSvg('folder', 'icon-md text-indigo-400')}
              <span>Full Directory Tree</span>
            </h3>
            <div class="surface-inset" style="padding: 1rem; max-height: 450px; overflow-y: auto;">
              ${sortedRootKeys.length === 0 ? '<p class="text-slate-500 italic" style="font-size: 0.75rem;">No files indexed.</p>' : `
                <div class="space-y-1">
                  ${sortedRootKeys.map(k => renderTreeNodeHtml(fileTree[k], 0, k)).join('')}
                </div>
              `}
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Comprehensive Print Layout -->
      <div class="print-only space-y-8">
        <div class="text-center" style="padding-bottom: 1.5rem; border-bottom: 2px solid #cbd5e1;">
          <h1 style="font-size: 1.875rem; font-weight: 900; text-transform: uppercase;">${escapeHtml(project.project_name)}</h1>
          <p style="font-size: 1rem; margin-top: 0.5rem; font-weight: 500;">Comprehensive Project Evaluation &amp; Defense Report</p>
          <div style="font-size: 0.75rem; margin-top: 1rem;">
            Repository: ${escapeHtml(project.repo_owner)}/${escapeHtml(project.repo_name)} • Branch: ${escapeHtml(project.main_branch)} • Date Generated: ${escapeHtml(new Date().toLocaleDateString())}
          </div>
        </div>

        <div class="space-y-4">
          <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">1. Project Overview &amp; Context</h2>
          <p><strong>Description:</strong> ${escapeHtml(project.description || 'N/A')}</p>
          <p><strong>Detected Stack:</strong> ${escapeHtml(project.tech_stack || 'N/A')}</p>
          ${analysis ? `
            <p><strong>AI Overview:</strong> ${escapeHtml(analysis.overview)}</p>
            <p><strong>Problem Statement:</strong> ${escapeHtml(analysis.problem_statement)}</p>
            <p><strong>Proposed Solution:</strong> ${escapeHtml(analysis.solution_overview)}</p>
            <p><strong>Target Users:</strong> ${escapeHtml(analysis.target_users)}</p>
            <p><strong>Core Features:</strong> ${escapeHtml(analysis.main_features)}</p>
          ` : ''}
        </div>

        ${analysis ? `
          <div class="space-y-4 page-break">
            <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">2. Technology Architecture</h2>
            <p><strong>Tech Stack Justification:</strong> ${escapeHtml(analysis.tech_stack_explanation)}</p>
            <p><strong>Architecture Explanation:</strong> ${escapeHtml(analysis.architecture_explanation)}</p>
            <p><strong>Frontend Modules:</strong> ${escapeHtml(analysis.frontend_explanation)}</p>
            <p><strong>Backend Modules:</strong> ${escapeHtml(analysis.backend_explanation)}</p>
            <p><strong>Database Schema:</strong> ${escapeHtml(analysis.database_explanation)}</p>
            <p><strong>API Flows:</strong> ${escapeHtml(analysis.api_flow_explanation)}</p>
          </div>
        ` : ''}

        ${explanations.length > 0 ? `
          <div class="space-y-4 page-break">
            <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">3. Primary File Structures &amp; Walkthroughs</h2>
            ${explanations.map((file, idx) => `
              <div class="print-card space-y-2">
                <div style="font-weight: 700;">${idx + 1}. ${escapeHtml(file.file_path)} (Order: ${file.explanation_order})</div>
                ${file.importance_reason ? `<p style="font-size: 0.75rem; font-style: italic;">Reason: ${escapeHtml(file.importance_reason)}</p>` : ''}
                ${file.file_purpose ? `<p style="font-size: 0.75rem;"><strong>Purpose:</strong> ${escapeHtml(file.file_purpose)}</p>` : ''}
                ${file.explanation ? `<pre style="font-size: 0.75rem; white-space: pre-wrap;">${escapeHtml(file.explanation)}</pre>` : ''}
              </div>
            `).join('')}
          </div>
        ` : importantFiles.length > 0 ? `
          <div class="space-y-4 page-break">
            <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">3. Primary File Structures</h2>
            ${importantFiles.map((file) => `
              <div class="print-card">
                <div style="font-weight: 700;">${escapeHtml(file.file_path)} (Importance: ${file.importance_score}/10)</div>
                <p style="font-size: 0.75rem; margin-top: 0.25rem;">${escapeHtml(file.reason || '')}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${vivaQuestions.length > 0 ? `
          <div class="space-y-4 page-break">
            <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">4. Viva Examiner Q&amp;A Pool</h2>
            ${vivaQuestions.map((q, idx) => `
              <div class="print-card">
                <p style="font-weight: 700;">Q${idx + 1}: ${escapeHtml(q.question)}</p>
                <p><strong>Ideal Answer:</strong> ${escapeHtml(q.ideal_answer)}</p>
                <p style="font-size: 0.75rem;">Category: ${escapeHtml(q.category)} | Difficulty: ${escapeHtml(q.difficulty)}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${presentationScripts.length > 0 ? `
          <div class="space-y-4 page-break">
            <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">5. Spoken Presentation Scripts</h2>
            ${presentationScripts.map(script => `
              <div class="print-card">
                <h3 style="font-size: 0.875rem; font-weight: 700; text-transform: uppercase;">${escapeHtml(script.script_type)} (${escapeHtml(script.duration || 'N/A')})</h3>
                <p style="font-size: 0.75rem; white-space: pre-wrap; margin-top: 0.5rem;">"${escapeHtml(script.script_content)}"</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${scoreCard ? `
          <div class="space-y-4 page-break">
            <h2 style="font-size: 1.25rem; font-weight: 700; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem;">6. Academic Grade Assessment</h2>
            <div class="print-card">
              <p><strong>Predicted Score:</strong> ${scoreCard.predicted_score} / 50</p>
              <p><strong>Evaluation Grade:</strong> ${escapeHtml(scoreCard.grade_label)}</p>
            </div>
            <p><strong>Strengths:</strong> ${(scoreCard.strengths || []).map(escapeHtml).join('; ')}</p>
            <p><strong>Weaknesses:</strong> ${(scoreCard.weaknesses || []).map(escapeHtml).join('; ')}</p>
            <p><strong>Actionable Roadmap:</strong> ${(scoreCard.improvement_plan || []).map(escapeHtml).join('; ')}</p>
          </div>
        ` : ''}
      </div>

      ${showConfirmModal ? `
        <div class="modal-backdrop">
          <div class="modal-box text-center space-y-6">
            <div class="icon-box" style="margin: 0 auto; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); color: #fbbf24;">
              ${iconSvg('alert-triangle', 'icon-xl')}
            </div>
            <div class="space-y-2">
              <h3 class="text-white" style="font-size: 1.125rem; font-weight: 700;">Regenerate Report?</h3>
              <p class="text-slate-400" style="font-size: 0.75rem; line-height: 1.6;">
                Are you sure you want to regenerate the project overview and explanations? This will overwrite the existing AI analysis report.
              </p>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" id="report-modal-cancel" class="btn btn-secondary btn-sm flex-1">Cancel</button>
              <button type="button" id="report-modal-confirm" class="btn btn-primary btn-sm flex-1">Confirm</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    // Attach event listeners
    $('#report-print-btn', rootEl)?.addEventListener('click', () => window.print());
    $('#report-generate-btn', rootEl)?.addEventListener('click', () => handleGenerateAnalysis(false));
    $('#report-regenerate-btn', rootEl)?.addEventListener('click', () => {
      showConfirmModal = true;
      render();
    });

    $('#report-modal-cancel', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      render();
    });

    $('#report-modal-confirm', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      handleGenerateAnalysis(true);
    });

    rootEl.querySelectorAll('[data-ai-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeAiTab = btn.getAttribute('data-ai-tab');
        render();
      });
    });

    rootEl.querySelectorAll('[data-copy-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-copy-key');
        const map = {
          overview: analysis?.overview,
          problem: analysis?.problem_statement,
          solution: analysis?.solution_overview,
          users: analysis?.target_users,
          features: analysis?.main_features,
          tech_stack: analysis?.tech_stack_explanation,
          architecture: analysis?.architecture_explanation,
          frontend: analysis?.frontend_explanation,
          backend: analysis?.backend_explanation,
          database: analysis?.database_explanation,
          api_flow: analysis?.api_flow_explanation,
          limitations: analysis?.limitations,
          future_scope: analysis?.future_scope
        };
        navigator.clipboard.writeText(map[key] || '');
        copiedSection = key;
        showToast('Copied to clipboard!', 'success');
        render();
        setTimeout(() => {
          if (!isStale()) {
            copiedSection = '';
            render();
          }
        }, 2000);
      });
    });

    rootEl.querySelectorAll('[data-tree-toggle]').forEach((row) => {
      row.addEventListener('click', () => {
        row.nextElementSibling?.classList.toggle('hidden');
      });
    });

    if (savedScroll) window.scrollTo(0, savedScroll);
  }

  async function handleGenerateAnalysis(forceRegenerate = false) {
    try {
      generating = true;
      error = '';
      explainCount = 0;
      totalExplainCount = 0;
      generatingFile = '';
      currentTipIdx = 0;
      render();

      if (tipTimer) clearInterval(tipTimer);
      tipTimer = setInterval(() => {
        if (isStale()) {
          clearInterval(tipTimer);
          return;
        }
        currentTipIdx = (currentTipIdx + 1) % LOADING_TIPS.length;
        const tipEl = $('#report-loading-tip', rootEl);
        if (tipEl) tipEl.textContent = LOADING_TIPS[currentTipIdx];
      }, 1500);

      const data = await ApiService.post(`/repo/projects/${id}/generate-overview${forceRegenerate ? '?regenerate=true' : ''}`);
      if (isStale()) return;

      analysis = data;
      if (project) project = { ...project, analysis: data };

      const filesOrder = await ApiService.post(`/repo/projects/${id}/important-files/generate${forceRegenerate ? '?regenerate=true' : ''}`);
      if (isStale()) return;

      explanations = filesOrder;
      totalExplainCount = filesOrder.length;
      render();

      for (let i = 0; i < filesOrder.length; i++) {
        if (isStale()) return;
        const file = filesOrder[i];
        if (forceRegenerate || !file.explanation) {
          generatingFile = file.file_path;
          render();
          const updated = await ApiService.post(`/repo/code/${id}/explain-file`, {
            file_path: file.file_path
          });
          explanations = explanations.map(f => f.file_path === file.file_path ? updated : f);
        }
        explainCount = i + 1;
        render();
      }

      showToast('AI analysis and code walkthroughs generated!', 'success');
    } catch (err) {
      console.error(err);
      error = err.message || 'Failed to trigger Gemini API generation. Verify your GEMINI_API_KEY environment variable.';
      showToast('Failed to generate AI analysis.', 'error');
    } finally {
      if (tipTimer) clearInterval(tipTimer);
      generating = false;
      generatingFile = '';
      render();
    }
  }

  render();

  try {
    const data = await ApiService.get(`/repo/projects/${id}`);
    if (isStale()) return;
    project = data;
    if (data.analysis) analysis = data.analysis;

    await Promise.all([
      ApiService.get(`/repo/projects/${id}/important-files`).then(d => { explanations = d; }).catch(() => {}),
      ApiService.get(`/viva/${id}/questions`).then(d => { vivaQuestions = d; }).catch(() => {}),
      ApiService.get(`/presentation/${id}/scripts`).then(d => { presentationScripts = d; }).catch(() => {}),
      ApiService.get(`/score/${id}`).then(d => { scoreCard = d; }).catch(() => {})
    ]);
  } catch (err) {
    console.error(err);
    error = err.message || 'Failed to fetch project details';
  } finally {
    loading = false;
    render();
  }
}
