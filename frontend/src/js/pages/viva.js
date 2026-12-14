/* ============================================================
   Viva Practice Simulator Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { showToast } from '../state/toast.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';

function getDifficultyBadgeClass(diff) {
  const d = (diff || '').toLowerCase();
  if (d === 'easy') return 'tag-easy';
  if (d === 'medium') return 'tag-medium';
  return 'tag-hard';
}

function getScoreBadgeStyle(score) {
  if (score >= 7) return 'background: rgba(16,185,129,0.1); color: #34d399; border: 1px solid rgba(16,185,129,0.2);';
  if (score >= 5) return 'background: rgba(245,158,11,0.1); color: #fbbf24; border: 1px solid rgba(245,158,11,0.2);';
  return 'background: rgba(244,63,94,0.1); color: #fb7185; border: 1px solid rgba(244,63,94,0.2);';
}

export async function renderVivaPage(appEl, params, isStale) {
  const { id } = params;
  await mountTemplate(appEl, '/pages/viva.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot', id)
  ]);
  if (isStale()) return;

  localStorage.setItem('activeProjectId', id);
  const rootEl = $('#viva-root', appEl);

  let project = null;
  let questions = [];
  let reportData = null;
  let sessions = [];

  let loading = true;
  let generating = false;
  let error = '';
  let showConfirmModal = false;
  let selectedCategory = 'All';
  let selectedDifficulty = 'All';
  let showReport = true;

  const userAnswers = {};
  const submittingAnswer = {};
  const evaluationErrors = {};
  const revealedAnswers = {};
  const expandedIntents = {};
  const activeMode = {};
  const expandedAttemptsAccordion = {};
  const expandedAttempts = {};
  let copiedKey = '';

  async function fetchReportAndSessions() {
    try {
      const [rep, sess] = await Promise.all([
        ApiService.get(`/viva/${id}/report`),
        ApiService.get(`/viva/${id}/sessions`)
      ]);
      if (!isStale()) {
        reportData = rep;
        sessions = sess;
      }
    } catch (err) {
      console.error('Failed to load report or sessions data', err);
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
            </div>
          </div>
          <div class="viva-metrics-grid">
            ${[1, 2, 3, 4, 5].map(() => '<div class="glass-panel" style="height: 4rem; border-radius: 0.75rem;"></div>').join('')}
          </div>
          <div class="space-y-6">
            ${[1, 2].map(() => '<div class="glass-panel" style="height: 12rem; border-radius: 1rem;"></div>').join('')}
          </div>
        </div>
      `;
      return;
    }

    const totalCount = questions.length;
    const easyCount = questions.filter(q => q.difficulty.toLowerCase() === 'easy').length;
    const mediumCount = questions.filter(q => q.difficulty.toLowerCase() === 'medium').length;
    const hardCount = questions.filter(q => q.difficulty.toLowerCase() === 'hard').length;
    const learnedCount = questions.filter(q => q.is_learned).length;
    const learnedPct = totalCount > 0 ? Math.round((learnedCount / totalCount) * 100) : 0;

    const categories = ['All', ...new Set(questions.map(q => q.category))];
    const filteredQuestions = questions.filter(q => {
      const matchesCat = selectedCategory === 'All' || q.category === selectedCategory;
      const matchesDiff = selectedDifficulty === 'All' || q.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
      return matchesCat && matchesDiff;
    });

    rootEl.innerHTML = `
      ${project ? `
        <div class="page-header page-header-bordered">
          <div>
            <div class="pill-badge" style="margin-bottom: 0.5rem;">
              ${iconSvg('message-square', 'icon-sm')}
              <span>Viva Practice Simulator</span>
            </div>
            <h1 class="page-title">Viva Examiner Prep</h1>
            <p class="text-slate-400 flex items-center gap-1.5" style="font-size: 0.75rem; margin-top: 0.375rem;">
              <span>Project:</span>
              <a href="/project/${escapeHtml(project.id)}/report" data-link class="text-indigo-400">${escapeHtml(project.project_name)}</a>
            </p>
          </div>

          ${questions.length > 0 && !generating ? `
            <div class="flex flex-wrap items-center gap-3 action-buttons-row">
              <button type="button" id="viva-regenerate-btn" class="btn btn-secondary btn-sm">
                ${iconSvg('refresh-cw', 'icon-sm')}
                <span>Regenerate Questions</span>
              </button>
              <button type="button" id="viva-print-btn" class="btn btn-primary btn-sm">
                ${iconSvg('download', 'icon-sm')}
                <span>Export PDF</span>
              </button>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${error ? `
        <div class="alert-error">
          ${iconSvg('alert-triangle', 'icon-lg text-red-400')}
          <span>${escapeHtml(error)}</span>
        </div>
      ` : ''}

      ${generating ? `
        <div class="glass-panel text-center flex flex-col items-center animate-pulse" style="padding: 4rem 2rem; border-radius: 1rem; border-color: rgba(99,102,241,0.2);">
          <div class="spinner spinner-lg" style="margin-bottom: 1.5rem;"></div>
          <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">Generating Examiner Questions</h3>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem;">
            Connecting to Gemini to analyze your tech stack, database schemas, and walkthrough folders. Designing a set of Easy, Medium, and Hard viva challenges...
          </p>
        </div>
      ` : ''}

      ${questions.length === 0 && !generating ? `
        <div class="glass-panel text-center flex flex-col items-center" style="padding: 4rem 1rem; border-radius: 1.5rem;">
          <div class="icon-box icon-box-indigo" style="width: 4rem; height: 4rem; border: 1px solid rgba(99,102,241,0.2); margin-bottom: 1.5rem;">
            ${iconSvg('message-square', 'icon-2xl')}
          </div>
          <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">Simulate Your External Viva Exam</h3>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem; margin-bottom: 2rem; line-height: 1.6;">
            Generate a list of project-specific questions that external examiners might ask you, along with detailed, scoring answers.
          </p>
          <button type="button" id="viva-generate-btn" class="btn btn-primary btn-sm" style="padding: 0.75rem 1.5rem;">
            ${iconSvg('play', 'icon-sm')}
            <span>Generate Viva Questions</span>
          </button>
        </div>
      ` : ''}

      ${questions.length > 0 && !generating ? `
        <div class="space-y-6">
          ${reportData ? `
            <div class="glass-panel" style="border-radius: 1rem; overflow: hidden; margin-bottom: 2rem;">
              <button type="button" id="viva-toggle-report" class="viva-report-header flex items-center justify-between text-left">
                <div class="flex items-center gap-3">
                  <span class="text-indigo-400">${iconSvg('award', 'icon-lg')}</span>
                  <div>
                    <h2 class="text-white" style="font-size: 0.875rem; font-weight: 800;">Viva Performance Report Card</h2>
                    <p class="text-slate-400" style="font-size: 0.75rem;">Real-time statistics of your viva mock attempts</p>
                  </div>
                </div>
                <span class="text-slate-400">${iconSvg(showReport ? 'chevron-up' : 'chevron-down', 'icon-md')}</span>
              </button>

              ${showReport ? `
                <div class="surface-card space-y-6" style="padding: 1.5rem; border-radius: 0; border-left: none; border-right: none; border-bottom: none;">
                  <div class="viva-perf-grid">
                    <div class="glass-panel text-center flex flex-col items-center justify-center" style="padding: 1rem; border-radius: 0.75rem;">
                      <span class="text-slate-400 uppercase" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">Average Score</span>
                      <span class="text-gradient" style="font-size: 1.875rem; font-weight: 900;">${reportData.average_score} <span class="text-slate-500" style="font-size: 0.75rem;">/10</span></span>
                      <span class="text-slate-500" style="font-size: 10px; margin-top: 0.5rem;">Based on latest attempts</span>
                    </div>
                    <div class="glass-panel text-center flex flex-col items-center justify-center" style="padding: 1rem; border-radius: 0.75rem;">
                      <span class="text-slate-400 uppercase" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">Questions Attempted</span>
                      <span class="text-white" style="font-size: 1.875rem; font-weight: 900;">${reportData.questions_attempted} <span class="text-slate-500" style="font-size: 0.75rem; font-weight: 400;">/ ${totalCount}</span></span>
                      <span class="text-slate-500" style="font-size: 10px; margin-top: 0.5rem;">Unique questions practiced</span>
                    </div>
                    <div class="glass-panel text-center flex flex-col items-center justify-center" style="padding: 1rem; border-radius: 0.75rem;">
                      <span class="text-emerald-400 uppercase flex items-center gap-1" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">
                        ${iconSvg('check-circle-2', 'icon-xs')} Strength
                      </span>
                      <span class="text-slate-200 capitalize truncate" style="font-size: 0.875rem; font-weight: 800; max-width: 100%;">${escapeHtml(reportData.best_category)}</span>
                      <span class="text-slate-500" style="font-size: 10px; margin-top: 0.5rem;">Highest average category score</span>
                    </div>
                    <div class="glass-panel text-center flex flex-col items-center justify-center" style="padding: 1rem; border-radius: 0.75rem;">
                      <span class="text-rose-400 uppercase flex items-center gap-1" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">
                        ${iconSvg('alert-triangle', 'icon-xs')} Weakness
                      </span>
                      <span class="text-slate-200 capitalize truncate" style="font-size: 0.875rem; font-weight: 800; max-width: 100%;">${escapeHtml(reportData.weak_category)}</span>
                      <span class="text-slate-500" style="font-size: 10px; margin-top: 0.5rem;">Lowest average category score</span>
                    </div>
                  </div>

                  <div class="surface-highlight" style="padding: 1rem;">
                    <h3 class="text-indigo-400 uppercase flex items-center gap-1.5" style="font-size: 0.75rem; font-weight: 700; margin-bottom: 0.75rem;">
                      ${iconSvg('book-open', 'icon-md')} AI Study Checklist &amp; Recommendations
                    </h3>
                    <ul class="space-y-2.5">
                      ${(reportData.improvement_areas || []).map(rec => `
                        <li class="flex items-start gap-2.5 text-slate-300" style="font-size: 0.75rem;">
                          <span style="width: 6px; height: 6px; border-radius: 9999px; background: #818cf8; margin-top: 6px; flex-shrink: 0;"></span>
                          <span>${escapeHtml(rec)}</span>
                        </li>
                      `).join('')}
                    </ul>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <!-- Summary Metrics Cards -->
          <div class="viva-metrics-grid">
            <div class="glass-panel" style="padding: 1rem; border-radius: 0.75rem;">
              <span class="text-slate-400 uppercase" style="font-size: 10px; font-weight: 700; display: block;">Total Questions</span>
              <span class="text-white" style="font-size: 1.25rem; font-weight: 900; display: block; margin-top: 0.375rem;">${totalCount}</span>
            </div>
            <div class="glass-panel" style="padding: 1rem; border-radius: 0.75rem;">
              <span class="text-emerald-400 uppercase" style="font-size: 10px; font-weight: 700; display: block;">Easy Count</span>
              <span class="text-white" style="font-size: 1.25rem; font-weight: 900; display: block; margin-top: 0.375rem;">${easyCount}</span>
            </div>
            <div class="glass-panel" style="padding: 1rem; border-radius: 0.75rem;">
              <span class="text-amber-400 uppercase" style="font-size: 10px; font-weight: 700; display: block;">Medium Count</span>
              <span class="text-white" style="font-size: 1.25rem; font-weight: 900; display: block; margin-top: 0.375rem;">${mediumCount}</span>
            </div>
            <div class="glass-panel" style="padding: 1rem; border-radius: 0.75rem;">
              <span class="text-rose-400 uppercase" style="font-size: 10px; font-weight: 700; display: block;">Hard Count</span>
              <span class="text-white" style="font-size: 1.25rem; font-weight: 900; display: block; margin-top: 0.375rem;">${hardCount}</span>
            </div>
            <div class="glass-panel" style="padding: 1rem; border-radius: 0.75rem;">
              <span class="text-indigo-400 uppercase" style="font-size: 10px; font-weight: 700; display: block;">Learned Progress</span>
              <div class="flex items-center justify-between" style="margin-top: 0.375rem;">
                <span class="text-indigo-300" style="font-size: 0.875rem; font-weight: 800;">${learnedCount} <span class="text-slate-500" style="font-size: 0.75rem; font-weight: 400;">/ ${totalCount}</span></span>
                <span class="text-slate-500 font-mono" style="font-size: 10px;">${learnedPct}%</span>
              </div>
              <div class="progress-track" style="height: 0.375rem; margin-top: 0.25rem;">
                <div class="progress-fill" style="width: ${learnedPct}%;"></div>
              </div>
            </div>
          </div>

          <!-- Filter Toolbar -->
          <div class="glass-panel flex flex-wrap items-center justify-between gap-4 no-print" style="padding: 1rem; border-radius: 0.75rem;">
            <div class="flex items-center gap-2">
              <span class="text-slate-400" style="font-size: 0.75rem; font-weight: 600;">Category:</span>
              <select id="viva-category-select" class="form-select" style="width: 12rem; padding: 0.4rem 0.75rem; font-size: 0.75rem;">
                ${categories.map(cat => `<option value="${escapeHtml(cat)}" ${cat === selectedCategory ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
              </select>
            </div>

            <div class="filter-pill-group">
              ${['All', 'Easy', 'Medium', 'Hard'].map(diff => {
                const isSel = selectedDifficulty.toLowerCase() === diff.toLowerCase();
                return `
                  <button type="button" data-diff-filter="${diff}" class="filter-pill ${isSel ? 'active' : ''}">
                    ${diff}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          ${filteredQuestions.length === 0 ? `
            <div class="text-center glass-panel" style="padding: 2.5rem; border-radius: 1rem;">
              <p class="text-slate-400 italic" style="font-size: 0.75rem;">No questions match the selected category/difficulty filters.</p>
            </div>
          ` : `
            <div class="space-y-6">
              ${filteredQuestions.map(q => {
                const isRevealed = !!revealedAnswers[q.id];
                const isIntentExpanded = !!expandedIntents[q.id];
                const mode = activeMode[q.id] || 'practice';
                const qAttempts = sessions.filter(s => s.question_id === q.id);
                const latestAttempt = qAttempts[0] || null;
                const isSubmitting = !!submittingAnswer[q.id];
                const currentAnswer = userAnswers[q.id] || '';
                const evalErr = evaluationErrors[q.id] || '';
                const isAttemptsOpen = !!expandedAttemptsAccordion[q.id];

                return `
                  <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem; ${q.is_learned ? 'border-color: rgba(16,185,129,0.25); background: rgba(16,185,129,0.05);' : ''}">
                    <div class="flex flex-wrap items-center justify-between gap-4" style="padding-bottom: 0.875rem; border-bottom: 1px solid rgba(255,255,255,0.05); margin-bottom: 1rem;">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="tag">${escapeHtml(q.category)}</span>
                        <span class="tag uppercase ${getDifficultyBadgeClass(q.difficulty)}">${escapeHtml(q.difficulty)}</span>
                      </div>

                      <button type="button" data-toggle-learn="${q.id}" class="btn btn-sm" style="font-size: 10px; padding: 0.375rem 0.75rem; ${q.is_learned ? 'background: rgba(16,185,129,0.2); border-color: rgba(16,185,129,0.3); color: #34d399;' : 'background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.08); color: #94a3b8;'}">
                        ${iconSvg(q.is_learned ? 'bookmark-check' : 'bookmark', 'icon-sm')}
                        <span>${q.is_learned ? 'Learned' : 'Mark as Learned'}</span>
                      </button>
                    </div>

                    <h3 class="text-white flex items-start gap-2.5" style="font-size: 1rem; font-weight: 800; line-height: 1.55; margin-bottom: 1rem;">
                      <span class="text-indigo-400 font-mono" style="font-size: 0.875rem;">Q:</span>
                      <span>${escapeHtml(q.question)}</span>
                    </h3>

                    ${q.reason ? `
                      <div style="margin-bottom: 1rem;">
                        <button type="button" data-toggle-intent="${q.id}" class="flex items-center gap-1 text-slate-400" style="font-size: 10px; font-weight: 700; background: transparent; border: none;">
                          ${iconSvg(isIntentExpanded ? 'chevron-up' : 'chevron-down', 'icon-xs')}
                          <span>Examiner's secret intent (Why is this asked?)</span>
                        </button>
                        ${isIntentExpanded ? `<p class="text-slate-400 italic" style="margin-top: 0.5rem; font-size: 11px; line-height: 1.6; padding-left: 0.875rem; border-left: 1px solid rgba(255,255,255,0.1);">${escapeHtml(q.reason)}</p>` : ''}
                      </div>
                    ` : ''}

                    <div class="flex" style="border-bottom: 1px solid rgba(255,255,255,0.05); margin-bottom: 1rem;">
                      <button type="button" data-set-mode="${q.id}:practice" class="mode-tab ${mode === 'practice' ? 'active' : ''}">Practice Mode (AI Grader)</button>
                      <button type="button" data-set-mode="${q.id}:study" class="mode-tab ${mode === 'study' ? 'active' : ''}">Study Mode (Ideal Answer)</button>
                    </div>

                    ${mode === 'practice' ? `
                      <div class="space-y-4">
                        <div>
                          <label class="text-slate-400 uppercase" style="font-size: 10px; font-weight: 700; display: block; margin-bottom: 0.375rem;">Your Viva Answer</label>
                          <textarea
                            rows="3"
                            data-answer-input="${q.id}"
                            placeholder="Explain your answer here as if you were responding to a college examiner in the presentation..."
                            class="form-textarea"
                            style="font-size: 0.75rem; resize: vertical;"
                          >${escapeHtml(currentAnswer)}</textarea>
                        </div>

                        ${evalErr ? `
                          <div class="alert-error">
                            ${iconSvg('alert-triangle', 'icon-md text-rose-400')}
                            <span>${escapeHtml(evalErr)}</span>
                          </div>
                        ` : ''}

                        <div class="flex justify-end">
                          <button
                            type="button"
                            data-submit-answer="${q.id}"
                            class="btn btn-primary btn-sm"
                            ${isSubmitting || !currentAnswer.trim() ? 'disabled' : ''}
                          >
                            ${isSubmitting ? `<div class="spinner spinner-sm" style="border-color:#fff; border-top-color:transparent;"></div><span>Evaluating...</span>` : '<span>Submit to AI Examiner</span>'}
                          </button>
                        </div>

                        ${latestAttempt ? `
                          <div class="surface-card space-y-4 animate-fade-in" style="padding: 1.25rem;">
                            <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem;">
                              <span class="text-indigo-400 uppercase" style="font-size: 10px; font-weight: 700;">Latest AI Grade</span>
                              <span class="tag" style="${getScoreBadgeStyle(latestAttempt.score)} border-radius: 9999px; font-size: 0.75rem; font-weight: 900; padding: 0.25rem 0.625rem;">
                                Score: ${latestAttempt.score} / 10
                              </span>
                            </div>
                            <div class="grid-2" style="gap: 1rem;">
                              <div>
                                <h4 class="text-emerald-400 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">
                                  ${iconSvg('check-circle-2', 'icon-sm')} What you got right
                                </h4>
                                <p class="text-slate-300 whitespace-pre-line" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">${escapeHtml(latestAttempt.correct_points || '')}</p>
                              </div>
                              <div>
                                <h4 class="text-rose-400 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">
                                  ${iconSvg('alert-triangle', 'icon-sm')} What you missed
                                </h4>
                                <p class="text-slate-300 whitespace-pre-line" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">${escapeHtml(latestAttempt.missing_points || '')}</p>
                              </div>
                            </div>
                            <div style="border-top: 1px solid rgba(255,255,255,0.05); padding-top: 0.875rem;">
                              <h4 class="text-indigo-400 uppercase" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">Confidence &amp; Phrasing Feedback</h4>
                              <p class="text-slate-300" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">${escapeHtml(latestAttempt.confidence_feedback || '')}</p>
                            </div>
                            <div class="space-y-3" style="background: rgba(99,102,241,0.05); border: 1px solid rgba(99,102,241,0.12); padding: 1rem; border-radius: 0.75rem;">
                              <div>
                                <h4 class="text-indigo-300 uppercase" style="font-size: 10px; font-weight: 700; margin-bottom: 0.375rem;">AI Improved Response Suggestion</h4>
                                <p class="text-slate-300 italic whitespace-pre-line" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">${escapeHtml(latestAttempt.improved_answer || '')}</p>
                              </div>
                              ${latestAttempt.suggestion ? `
                                <div>
                                  <h4 class="text-indigo-300 uppercase" style="font-size: 10px; font-weight: 700; margin-bottom: 0.25rem;">Study Advice</h4>
                                  <p class="text-slate-300" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">${escapeHtml(latestAttempt.suggestion)}</p>
                                </div>
                              ` : ''}
                              ${latestAttempt.follow_up_question ? `
                                <div style="background: rgba(99,102,241,0.1); padding: 0.875rem; border-radius: 0.5rem; border: 1px solid rgba(99,102,241,0.2);">
                                  <h4 class="text-indigo-300 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700; margin-bottom: 0.25rem;">
                                    ${iconSvg('sparkles', 'icon-xs text-indigo-400')}
                                    <span>Recommended Follow-up to practice</span>
                                  </h4>
                                  <p class="text-slate-300 italic" style="font-size: 0.75rem;">${escapeHtml(latestAttempt.follow_up_question)}</p>
                                </div>
                              ` : ''}
                            </div>
                          </div>
                        ` : ''}
                      </div>
                    ` : `
                      <div class="space-y-3">
                        <button type="button" data-toggle-reveal="${q.id}" class="btn ${isRevealed ? 'btn-secondary' : 'btn-primary'} btn-sm" style="width: 100%; padding: 0.65rem 1rem;">
                          <span>${isRevealed ? 'Hide Ideal Answer' : 'Reveal Ideal Answer'}</span>
                        </button>
                        ${isRevealed ? `
                          <div class="surface-inset space-y-3 animate-fade-in" style="padding: 1.25rem;">
                            <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.5rem;">
                              <span class="text-indigo-400 uppercase" style="font-size: 9px; font-weight: 700;">Ideal Viva Answer</span>
                              <button type="button" data-copy-ideal="${q.id}" class="btn btn-ghost btn-sm" style="font-size: 9px; padding: 0.25rem 0.5rem;">
                                ${copiedKey === `ans-${q.id}` ? `${iconSvg('check', 'icon-xs text-emerald-400')}<span class="text-emerald-400">Copied</span>` : `${iconSvg('copy', 'icon-xs')}<span>Copy Answer</span>`}
                              </button>
                            </div>
                            <p class="text-slate-200 whitespace-pre-line" style="font-size: 0.75rem; line-height: 1.65; font-weight: 300;">${escapeHtml(q.ideal_answer)}</p>
                            ${q.follow_up_question ? `
                              <div style="background: rgba(99,102,241,0.05); padding: 0.875rem; border-radius: 0.5rem; border: 1px solid rgba(99,102,241,0.15);">
                                <h4 class="text-indigo-300 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700; margin-bottom: 0.375rem;">
                                  ${iconSvg('sparkles', 'icon-xs text-indigo-400')}
                                  <span>Likely Examiner Follow-up</span>
                                </h4>
                                <p class="text-slate-300 italic" style="font-size: 0.75rem;">${escapeHtml(q.follow_up_question)}</p>
                              </div>
                            ` : ''}
                          </div>
                        ` : ''}
                      </div>
                    `}

                    ${qAttempts.length > 0 ? `
                      <div style="margin-top: 1rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
                        <button type="button" data-toggle-attempts="${q.id}" class="flex items-center gap-1.5 text-slate-400" style="font-size: 0.75rem; font-weight: 700; background: transparent; border: none;">
                          <span>Attempt History (${qAttempts.length})</span>
                          ${iconSvg(isAttemptsOpen ? 'chevron-up' : 'chevron-down', 'icon-sm')}
                        </button>
                        ${isAttemptsOpen ? `
                          <div class="space-y-3" style="margin-top: 0.75rem; padding-left: 0.75rem; border-left: 1px solid rgba(255,255,255,0.1);">
                            ${qAttempts.map((attempt, index) => {
                              const isDetailOpen = !!expandedAttempts[attempt.id];
                              return `
                                <div class="surface-card space-y-2" style="padding: 1rem;">
                                  <div class="flex items-center justify-between" style="font-size: 10px;">
                                    <span class="text-indigo-400" style="font-weight: 800;">Attempt ${qAttempts.length - index}</span>
                                    <div class="flex items-center gap-2 text-slate-500">
                                      <span>${escapeHtml(new Date(attempt.created_at).toLocaleString())}</span>
                                      <span class="tag" style="${attempt.score >= 7 ? 'background: rgba(16,185,129,0.1); color: #34d399;' : ''}">${attempt.score} / 10</span>
                                    </div>
                                  </div>
                                  <p class="surface-inset text-slate-300 italic" style="font-size: 0.75rem; padding: 0.625rem; border-radius: 0.5rem;">${escapeHtml(attempt.user_answer)}</p>
                                  <button type="button" data-toggle-attempt-detail="${attempt.id}" class="text-indigo-400" style="font-size: 10px; background: transparent; border: none;">
                                    ${isDetailOpen ? 'Hide Details' : 'View Full Feedback'}
                                  </button>
                                  ${isDetailOpen ? `
                                    <div class="space-y-2 text-slate-300" style="font-size: 0.75rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 0.625rem;">
                                      <div><strong class="text-slate-400">Correct Points:</strong><p class="whitespace-pre-line">${escapeHtml(attempt.correct_points || '')}</p></div>
                                      <div><strong class="text-slate-400">Missing Points:</strong><p class="whitespace-pre-line">${escapeHtml(attempt.missing_points || '')}</p></div>
                                      <div><strong class="text-slate-400">Confidence Feedback:</strong><p>${escapeHtml(attempt.confidence_feedback || '')}</p></div>
                                      <div><strong class="text-slate-400">Improved Answer suggestion:</strong><p class="whitespace-pre-line italic">${escapeHtml(attempt.improved_answer || '')}</p></div>
                                    </div>
                                  ` : ''}
                                </div>
                              `;
                            }).join('')}
                          </div>
                        ` : ''}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      ` : ''}

      ${showConfirmModal ? `
        <div class="modal-backdrop">
          <div class="modal-box space-y-4">
            <div class="flex items-center gap-3">
              <div class="icon-box-sm" style="margin-bottom: 0; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); color: #fbbf24;">
                ${iconSvg('alert-triangle', 'icon-lg')}
              </div>
              <div>
                <h3 class="text-white" style="font-size: 0.875rem; font-weight: 700;">Regenerate Viva Questions?</h3>
                <p class="text-slate-400" style="font-size: 0.75rem;">This will reset your current progress.</p>
              </div>
            </div>
            <p class="text-slate-400" style="font-size: 0.75rem; line-height: 1.6;">
              Are you sure? This will delete all current questions and session history.
            </p>
            <div class="flex gap-3">
              <button type="button" id="viva-modal-cancel" class="btn btn-secondary btn-sm flex-1">Cancel</button>
              <button type="button" id="viva-modal-confirm" class="btn btn-primary btn-sm flex-1">Confirm</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    // Bind events
    $('#viva-generate-btn', rootEl)?.addEventListener('click', () => handleGenerateQuestions(false));
    $('#viva-regenerate-btn', rootEl)?.addEventListener('click', () => { showConfirmModal = true; render(); });
    $('#viva-print-btn', rootEl)?.addEventListener('click', () => window.print());
    $('#viva-toggle-report', rootEl)?.addEventListener('click', () => { showReport = !showReport; render(); });
    $('#viva-modal-cancel', rootEl)?.addEventListener('click', () => { showConfirmModal = false; render(); });
    $('#viva-modal-confirm', rootEl)?.addEventListener('click', () => { showConfirmModal = false; handleGenerateQuestions(true); });

    $('#viva-category-select', rootEl)?.addEventListener('change', (e) => {
      selectedCategory = e.target.value;
      render();
    });

    rootEl.querySelectorAll('[data-diff-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDifficulty = btn.getAttribute('data-diff-filter');
        render();
      });
    });

    rootEl.querySelectorAll('[data-toggle-learn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = Number(btn.getAttribute('data-toggle-learn'));
        const q = questions.find(item => item.id === qId);
        if (q) handleToggleLearn(qId, q.is_learned);
      });
    });

    rootEl.querySelectorAll('[data-toggle-intent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = Number(btn.getAttribute('data-toggle-intent'));
        expandedIntents[qId] = !expandedIntents[qId];
        render();
      });
    });

    rootEl.querySelectorAll('[data-set-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [qIdStr, modeVal] = btn.getAttribute('data-set-mode').split(':');
        activeMode[Number(qIdStr)] = modeVal;
        render();
      });
    });

    rootEl.querySelectorAll('[data-answer-input]').forEach((ta) => {
      ta.addEventListener('input', () => {
        const qId = Number(ta.getAttribute('data-answer-input'));
        userAnswers[qId] = ta.value;
        const submitBtn = rootEl.querySelector(`[data-submit-answer="${qId}"]`);
        if (submitBtn) {
          submitBtn.disabled = !!submittingAnswer[qId] || !ta.value.trim();
        }
      });
    });

    rootEl.querySelectorAll('[data-submit-answer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = Number(btn.getAttribute('data-submit-answer'));
        handleSubmitAnswer(qId);
      });
    });

    rootEl.querySelectorAll('[data-toggle-reveal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = Number(btn.getAttribute('data-toggle-reveal'));
        revealedAnswers[qId] = !revealedAnswers[qId];
        render();
      });
    });

    rootEl.querySelectorAll('[data-copy-ideal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = Number(btn.getAttribute('data-copy-ideal'));
        const q = questions.find(item => item.id === qId);
        if (!q) return;
        navigator.clipboard.writeText(q.ideal_answer);
        copiedKey = `ans-${qId}`;
        showToast('Copied to clipboard!', 'success');
        render();
        setTimeout(() => {
          if (!isStale()) {
            copiedKey = '';
            render();
          }
        }, 2000);
      });
    });

    rootEl.querySelectorAll('[data-toggle-attempts]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = Number(btn.getAttribute('data-toggle-attempts'));
        expandedAttemptsAccordion[qId] = !expandedAttemptsAccordion[qId];
        render();
      });
    });

    rootEl.querySelectorAll('[data-toggle-attempt-detail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sId = Number(btn.getAttribute('data-toggle-attempt-detail'));
        expandedAttempts[sId] = !expandedAttempts[sId];
        render();
      });
    });

    if (savedScroll) window.scrollTo(0, savedScroll);
  }

  async function handleGenerateQuestions(forceRegenerate = false) {
    try {
      generating = true;
      error = '';
      render();

      const data = await ApiService.post(`/viva/${id}/generate${forceRegenerate ? '?regenerate=true' : ''}`);
      if (isStale()) return;

      questions = data;
      Object.keys(revealedAnswers).forEach(k => delete revealedAnswers[k]);
      Object.keys(expandedIntents).forEach(k => delete expandedIntents[k]);
      Object.keys(userAnswers).forEach(k => delete userAnswers[k]);
      Object.keys(evaluationErrors).forEach(k => delete evaluationErrors[k]);
      reportData = null;
      sessions = [];

      await fetchReportAndSessions();
      showToast('Viva questions generated successfully!', 'success');
    } catch (err) {
      console.error(err);
      error = err.message || 'Failed to generate viva questions. Check your GEMINI_API_KEY environment config.';
      showToast('Failed to generate questions.', 'error');
    } finally {
      generating = false;
      render();
    }
  }

  async function handleToggleLearn(questionId, currentStatus) {
    try {
      const updated = await ApiService.patch(`/viva/${id}/questions/${questionId}/learn`, {
        is_learned: !currentStatus
      });
      if (isStale()) return;
      questions = questions.map(q => q.id === questionId ? updated : q);
      showToast(updated.is_learned ? 'Question marked as learned!' : 'Question marked as review pending.', 'info');
      render();
    } catch (err) {
      console.error(err);
      showToast('Failed to update learned status.', 'error');
    }
  }

  async function handleSubmitAnswer(questionId) {
    const answerText = userAnswers[questionId];
    if (!answerText || !answerText.trim()) return;

    try {
      submittingAnswer[questionId] = true;
      evaluationErrors[questionId] = '';
      render();

      const result = await ApiService.post(`/viva/${id}/evaluate-answer`, {
        question_id: questionId,
        user_answer: answerText
      });
      if (isStale()) return;

      sessions = [result, ...sessions];
      if (result.score >= 7) {
        questions = questions.map(q => q.id === questionId ? { ...q, is_learned: true } : q);
      }
      userAnswers[questionId] = '';

      reportData = await ApiService.get(`/viva/${id}/report`);
      showToast(`Answer evaluated! Score: ${result.score} out of 10`, result.score >= 7 ? 'success' : 'info');
    } catch (err) {
      console.error(err);
      evaluationErrors[questionId] = err.message || 'Failed to evaluate answer.';
      showToast('Failed to grade answer.', 'error');
    } finally {
      submittingAnswer[questionId] = false;
      render();
    }
  }

  render();

  try {
    const [projData, questionsData] = await Promise.all([
      ApiService.get(`/repo/projects/${id}`),
      ApiService.get(`/viva/${id}/questions`)
    ]);
    if (isStale()) return;
    project = projData;
    questions = questionsData;
    await fetchReportAndSessions();
  } catch (err) {
    console.error(err);
    error = err.message || 'Failed to load viva questions.';
  } finally {
    loading = false;
    render();
  }
}
