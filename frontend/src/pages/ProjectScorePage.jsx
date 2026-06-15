import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  Award, 
  AlertTriangle, 
  ShieldCheck, 
  CheckCircle2, 
  Trophy, 
  BarChart3, 
  Download, 
  Loader2, 
  RefreshCw, 
  Play, 
  Sparkles, 
  Clock, 
  Copy, 
  Check, 
  ChevronRight, 
  GitBranch, 
  Cpu,
  Printer,
  X
} from 'lucide-react';

const ProjectScorePage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [scoreData, setScoreData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const showToast = useToast();
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const fetchProjectAndScore = async () => {
    try {
      setLoading(true);
      setError('');
      
      const projData = await ApiService.get(`/repo/projects/${id}`);
      setProject(projData);
      localStorage.setItem('activeProjectId', id);

      try {
        const scoreRes = await ApiService.get(`/score/${id}`);
        setScoreData(scoreRes);
      } catch (err) {
        if (err.status === 404) {
          // Score not yet generated, this is fine
          setScoreData(null);
        } else {
          throw err;
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to load project evaluation score.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectAndScore();
  }, [id]);

  const handleGenerateScore = async () => {
    setShowConfirmModal(false);
    try {
      setGenerating(true);
      setError('');
      
      const result = await ApiService.post(`/score/${id}/generate`);
      setScoreData(result);
      showToast('Score calculated successfully!', 'success');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to generate project evaluation score. Make sure the project analysis is run first.');
      showToast('Failed to calculate score.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPDF = () => {
    window.print();
    showToast('Opening print dialog for PDF export...', 'info');
  };

  const handleCopyRecommendation = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Copied recommendation to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadReport = () => {
    if (!scoreData || !project) return;
    const reportText = `PROJECT DEFENSE AI - GRADE EVALUATION REPORT
==================================================
Project: ${project.project_name}
Owner: ${project.repo_owner}/${project.repo_name}
Generated: ${new Date(scoreData.created_at).toLocaleString()}
--------------------------------------------------
PREDICTED SCORE: ${scoreData.predicted_score}/50
GRADE LEVEL: ${scoreData.grade_label.toUpperCase()}

STRENGTHS:
${scoreData.strengths.map(s => `- ${s}`).join('\n')}

WEAKNESSES:
${scoreData.weaknesses.map(w => `- ${w}`).join('\n')}

MISSING FEATURES:
${scoreData.missing_features.map(m => `- ${m}`).join('\n')}

IMPROVEMENT ROADMAP:
${scoreData.improvement_plan.map((p, idx) => `${idx + 1}. ${p}`).join('\n')}

QUICK FIXES (Under 1 hour):
${scoreData.quick_fixes.map(q => `- ${q}`).join('\n')}

ADVANCED ARCHITECTURAL IMPROVEMENTS:
${scoreData.advanced_improvements.map(a => `- ${a}`).join('\n')}

FINAL EXAMINER RECOMMENDATION:
${scoreData.final_recommendation}
==================================================
`;
    
    const element = document.createElement("a");
    const file = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${project.project_name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_scorecard.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Scorecard TXT download started!', 'success');
  };

  const getGradeTheme = (label) => {
    const l = (label || '').toLowerCase();
    if (l === 'excellent') return {
      badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      ring: 'border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)]',
      track: 'border-emerald-500/10'
    };
    if (l === 'good') return {
      badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      ring: 'border-indigo-500 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.25)]',
      track: 'border-indigo-500/10'
    };
    if (l === 'average') return {
      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      ring: 'border-amber-500 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.25)]',
      track: 'border-amber-500/10'
    };
    return {
      badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      ring: 'border-rose-500 text-rose-400 shadow-[0_0_15px_rgba(239,68,68,0.25)]',
      track: 'border-rose-500/10'
    };
  };

  const hasAnalysis = project && project.analysis;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
        <Navbar />
        <div className="flex-1 flex">
          <Sidebar />
          <div className="flex-1 p-6 md:p-8 space-y-8 animate-pulse">
            <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 gap-4">
              <div className="space-y-3">
                <div className="h-4 w-28 bg-slate-800 rounded-full"></div>
                <div className="h-8 w-64 bg-slate-850 rounded-lg"></div>
                <div className="h-3 w-48 bg-slate-900 rounded-full"></div>
              </div>
              <div className="flex space-x-3">
                <div className="h-10 w-28 bg-slate-850 rounded-xl"></div>
                <div className="h-10 w-28 bg-slate-850 rounded-xl"></div>
              </div>
            </div>
            
            <div className="glass-panel p-6 rounded-2xl border border-white/5 h-36 flex items-center space-x-6">
              <div className="w-20 h-20 rounded-full bg-slate-850 flex-shrink-0"></div>
              <div className="space-y-2 w-full">
                <div className="h-4 w-48 bg-slate-850 rounded-full"></div>
                <div className="h-3 w-full bg-slate-900 rounded-full"></div>
                <div className="h-2 w-2/3 bg-slate-900 rounded-full"></div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass-panel p-6 rounded-2xl border border-white/5 h-48 space-y-4">
                <div className="h-3 w-32 bg-slate-800 rounded-full"></div>
                <div className="h-3 w-full bg-slate-850 rounded-full"></div>
                <div className="h-3 w-5/6 bg-slate-850 rounded-full"></div>
              </div>
              <div className="glass-panel p-6 rounded-2xl border border-white/5 h-48 space-y-4">
                <div className="h-3 w-32 bg-slate-800 rounded-full"></div>
                <div className="h-3 w-full bg-slate-850 rounded-full"></div>
                <div className="h-3 w-5/6 bg-slate-850 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const gradeTheme = scoreData ? getGradeTheme(scoreData.grade_label) : null;
  const scorePercent = scoreData ? Math.round((scoreData.predicted_score / 50) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
            
            {/* Header */}
            {project && (
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 gap-4">
                <div>
                  <div className="flex items-center space-x-2 bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full text-xs font-semibold w-max mb-2 border border-indigo-500/20">
                    <Award className="h-3.5 w-3.5" />
                    <span>Academic Rubrics & Grade Calculator</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    Project Defense Scorecard
                  </h1>
                  <p className="text-slate-400 text-xs mt-1.5 flex items-center gap-1.5">
                    <span>Project:</span>
                    <Link to={`/project/${project.id}/report`} className="text-indigo-400 hover:underline">
                      {project.project_name}
                    </Link>
                  </p>
                </div>

                {scoreData && !generating && (
                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                      <span>Re-evaluate Score</span>
                    </button>

                    <button
                      onClick={handleExportPDF}
                      className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all"
                    >
                      <Printer className="h-3.5 w-3.5 text-slate-400" />
                      <span>Export PDF</span>
                    </button>

                    <button
                      onClick={handleDownloadReport}
                      className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl font-semibold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Report Card</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-4 rounded-xl text-xs leading-relaxed flex items-start space-x-2.5">
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Missing Pre-requisites State */}
            {project && !hasAnalysis ? (
              <div className="glass-panel p-8 rounded-3xl border border-white/5 space-y-6 text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto border border-indigo-500/20">
                  <AlertTriangle className="h-8 w-8 text-indigo-400 fill-indigo-500/15" />
                </div>
                <h2 className="text-xl font-bold text-white">Project Analysis Required</h2>
                <p className="text-slate-400 text-xs max-w-sm mx-auto leading-relaxed">
                  Before calculating the predicted score, the system needs to evaluate your codebase features and build summaries first.
                </p>
                <div className="pt-2">
                  <Link
                    to={`/project/${project.id}/report`}
                    className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-6 rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.25)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 fill-white" />
                    <span>Run Project Analysis</span>
                  </Link>
                </div>
              </div>
            ) : (
              /* AI Generator Loading Panel */
              generating && (
                <div className="glass-panel p-8 rounded-2xl border border-indigo-500/20 shadow-xl text-center flex flex-col items-center py-16 animate-pulse">
                  <Loader2 className="w-12 h-12 border-4 border-indigo-500 border-t-transparent text-indigo-500 rounded-full animate-spin mb-6" />
                  <h3 className="text-xl font-bold text-white mb-2">Calculating Grade Matrix</h3>
                  <p className="text-slate-400 text-xs max-w-sm">
                    Connecting to Gemini to analyze your problem statement, solution modules, front/backend code quality, schemas, and test configs. Predicating academic score out of 50...
                  </p>
                </div>
              )
            )}

            {/* Empty State / CTA */}
            {project && hasAnalysis && !scoreData && !generating && (
              <div className="glass-panel py-16 px-4 rounded-3xl border border-white/5 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20">
                  <Award className="h-8 w-8 text-indigo-400 fill-indigo-500/15" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Predict Your Defense Score</h3>
                <p className="text-slate-400 text-xs max-w-sm mx-auto mb-8 leading-relaxed">
                  Evaluate your repository codebase against 14 key academic criteria (security, modularity, DB schemas, deployment readiness, tests) and receive suggestions.
                </p>
                <button
                  onClick={handleGenerateScore}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-6 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.25)] transition-all hover:-translate-y-0.5 flex items-center justify-center space-x-2"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  <span>Generate Project Score</span>
                </button>
              </div>
            )}

            {/* Core Scorecard Content */}
            {project && scoreData && !generating && (
              <div className="space-y-8">
                
                {/* Overall Score Circle Panel */}
                <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col md:flex-row items-center gap-8 bg-gradient-to-r from-indigo-950/20 via-transparent to-transparent">
                  <div className="flex-shrink-0 flex items-center justify-center relative">
                    {/* Ring gauge */}
                    <div className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center ${gradeTheme.ring}`}>
                      <span className="text-3xl font-black">{scoreData.predicted_score}</span>
                      <span className="text-[10px] text-slate-400 font-bold border-t border-white/10 mt-1 pt-0.5 w-14 text-center">out of 50</span>
                    </div>
                  </div>

                  <div className="space-y-3 flex-1 text-center md:text-left">
                    <div className="flex flex-col md:flex-row md:items-center gap-2 justify-center md:justify-start">
                      <h2 className="text-xl font-black text-white">Project Grade Status</h2>
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold tracking-wider border uppercase w-max mx-auto md:mx-0 ${gradeTheme.badge}`}>
                        {scoreData.grade_label}
                      </span>
                    </div>
                    
                    <p className="text-slate-300 text-xs leading-relaxed font-light max-w-xl">
                      Your codebase has been audited across 14 grading guidelines. We predicted this score based on standard academic rubrics. Review the fixes below to secure a perfect grade!
                    </p>

                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-white/5 max-w-md">
                      <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${scorePercent}%` }}></div>
                    </div>
                  </div>
                </div>

                {/* Final Recommendation Card */}
                <div className="glass-panel p-6 rounded-2xl border border-indigo-500/10 bg-indigo-500/5 space-y-4">
                  <div className="flex items-center justify-between border-b border-indigo-500/10 pb-3">
                    <h3 className="font-extrabold text-white text-sm flex items-center gap-2">
                      <Trophy className="h-4.5 w-4.5 text-indigo-400 fill-indigo-500/10" />
                      <span>Examiner's Final Recommendation</span>
                    </h3>

                    <button
                      onClick={() => handleCopyRecommendation(scoreData.final_recommendation)}
                      className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/5 transition-all"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed font-light whitespace-pre-line">
                    {scoreData.final_recommendation}
                  </p>
                </div>

                {/* Strengths & Weaknesses side-by-side */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Strengths */}
                  <div className="glass-panel p-6 rounded-2xl border border-emerald-500/5 bg-emerald-500/5/10">
                    <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest border-b border-white/5 pb-3 mb-4 flex items-center gap-1.5">
                      <ShieldCheck className="h-4.5 w-4.5" /> Strengths of Codebase
                    </h3>
                    <ul className="space-y-3">
                      {scoreData.strengths.map((str, idx) => (
                        <li key={idx} className="flex items-start space-x-2.5 text-xs text-slate-300">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                          <span className="font-light">{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Weaknesses */}
                  <div className="glass-panel p-6 rounded-2xl border border-rose-500/5 bg-rose-500/5/10">
                    <h3 className="text-xs font-bold text-rose-400 uppercase tracking-widest border-b border-white/5 pb-3 mb-4 flex items-center gap-1.5">
                      <AlertTriangle className="h-4.5 w-4.5" /> Examiner Concerns / Weaknesses
                    </h3>
                    <ul className="space-y-3">
                      {scoreData.weaknesses.map((weak, idx) => (
                        <li key={idx} className="flex items-start space-x-2.5 text-xs text-slate-300">
                          <AlertTriangle className="h-4 w-4 text-rose-500 flex-shrink-0 mt-0.5" />
                          <span className="font-light">{weak}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Improvement Roadmap Plan */}
                <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-3 mb-2 flex items-center gap-2">
                    <BarChart3 className="h-4.5 w-4.5 text-indigo-400" />
                    <span>Structured Improvement Plan</span>
                  </h3>
                  <div className="relative border-l border-white/10 pl-6 ml-3 space-y-6">
                    {scoreData.improvement_plan.map((step, idx) => (
                      <div key={idx} className="relative">
                        {/* Dot indicator */}
                        <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-slate-950 border-2 border-indigo-500 flex items-center justify-center text-[8px] font-bold text-indigo-300">
                          {idx + 1}
                        </div>
                        <p className="text-xs text-slate-300 font-light leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actionable Code Fixes (Quick fixes vs Advanced) */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Quick Fixes */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-3 mb-2 flex items-center gap-2">
                      <Clock className="h-4.5 w-4.5 text-indigo-400" />
                      <span>Quick Code Fixes (Under 1 hour)</span>
                    </h3>
                    <ul className="space-y-3">
                      {scoreData.quick_fixes.map((fix, idx) => (
                        <li key={idx} className="flex items-start space-x-2.5 text-xs text-slate-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 flex-shrink-0"></span>
                          <span className="font-light">{fix}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Advanced Improvements */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-3 mb-2 flex items-center gap-2">
                      <Cpu className="h-4.5 w-4.5 text-indigo-400" />
                      <span>Advanced Architectural Enhancements</span>
                    </h3>
                    <ul className="space-y-3">
                      {scoreData.advanced_improvements.map((adv, idx) => (
                        <li key={idx} className="flex items-start space-x-2.5 text-xs text-slate-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 flex-shrink-0"></span>
                          <span className="font-light">{adv}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Missing Features list */}
                {scoreData.missing_features.length > 0 && (
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-3 mb-2 flex items-center gap-2">
                      <GitBranch className="h-4.5 w-4.5 text-indigo-400" />
                      <span>Absent Features / Recommended Checklists</span>
                    </h3>
                    <div className="grid md:grid-cols-2 gap-3">
                      {scoreData.missing_features.map((feat, idx) => (
                        <div key={idx} className="flex items-center space-x-2.5 bg-slate-900/40 px-3.5 py-2.5 rounded-lg border border-white/5">
                          <span className="w-2 h-2 border border-slate-700 rounded-sm flex-shrink-0"></span>
                          <span className="text-xs text-slate-400 font-light truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>
        </main>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 flex-shrink-0">
                  <RefreshCw className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Re-evaluate Score?</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">This will overwrite the current score.</p>
                </div>
              </div>
              <button onClick={() => setShowConfirmModal(false)} className="text-slate-500 hover:text-white transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Running a new evaluation will replace the existing scorecard with fresh AI analysis. This may take up to 30 seconds.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 text-xs py-2.5 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerateScore}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-2.5 rounded-xl font-semibold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
              >
                Re-evaluate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectScorePage;
