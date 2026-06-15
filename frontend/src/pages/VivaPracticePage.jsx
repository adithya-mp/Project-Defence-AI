import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  MessageSquare, 
  HelpCircle, 
  CheckCircle2, 
  ChevronRight, 
  RefreshCw, 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Check, 
  BookOpen, 
  AlertTriangle,
  Play,
  FileText,
  Award,
  Sparkles,
  BookmarkCheck,
  Bookmark,
  Download
} from 'lucide-react';

const VivaPracticePage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const showToast = useToast();
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Report and session states
  const [reportData, setReportData] = useState(null);
  const [sessions, setSessions] = useState([]);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');

  // Input answers per question
  const [userAnswers, setUserAnswers] = useState({});
  const [submittingAnswer, setSubmittingAnswer] = useState({});
  const [evaluationErrors, setEvaluationErrors] = useState({});

  // UI state per question card
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [expandedIntents, setExpandedIntents] = useState({});
  const [copiedKey, setCopiedKey] = useState('');
  const [activeMode, setActiveMode] = useState({}); // questionId -> 'practice' | 'study'
  const [expandedAttemptsAccordion, setExpandedAttemptsAccordion] = useState({}); // questionId -> bool
  const [expandedAttempts, setExpandedAttempts] = useState({}); // sessionId -> bool
  const [showReport, setShowReport] = useState(true);

  const fetchReportAndSessions = async () => {
    try {
      const rep = await ApiService.get(`/viva/${id}/report`);
      setReportData(rep);
      const sess = await ApiService.get(`/viva/${id}/sessions`);
      setSessions(sess);
    } catch (err) {
      console.error("Failed to load report or sessions data", err);
    }
  };

  useEffect(() => {
    const fetchProjectAndQuestions = async () => {
      try {
        setLoading(true);
        const projData = await ApiService.get(`/repo/projects/${id}`);
        setProject(projData);
        localStorage.setItem('activeProjectId', id);

        const questionsData = await ApiService.get(`/viva/${id}/questions`);
        setQuestions(questionsData);

        await fetchReportAndSessions();
      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to load viva questions.');
      } finally {
        setLoading(false);
      }
    };

    fetchProjectAndQuestions();
  }, [id]);

  const handleGenerateQuestions = async (forceRegenerate = false) => {
    try {
      setGenerating(true);
      setError('');
      const data = await ApiService.post(`/viva/${id}/generate${forceRegenerate ? '?regenerate=true' : ''}`);
      setQuestions(data);
      // Reset states
      setRevealedAnswers({});
      setExpandedIntents({});
      setUserAnswers({});
      setEvaluationErrors({});
      setReportData(null);
      setSessions([]);
      
      await fetchReportAndSessions();
      showToast('Viva questions generated successfully!', 'success');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to generate viva questions. Check your GEMINI_API_KEY environment config.');
      showToast('Failed to generate questions.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleLearn = async (questionId, currentStatus) => {
    try {
      const updated = await ApiService.request(`/viva/${id}/questions/${questionId}/learn`, {
        method: 'PATCH',
        body: JSON.stringify({ is_learned: !currentStatus })
      });
      setQuestions(prev => prev.map(q => q.id === questionId ? updated : q));
      showToast(updated.is_learned ? 'Question marked as learned!' : 'Question marked as review pending.', 'info');
    } catch (err) {
      console.error(err);
      showToast('Failed to update learned status.', 'error');
    }
  };

  const handleSubmitAnswer = async (questionId) => {
    const answerText = userAnswers[questionId];
    if (!answerText || !answerText.trim()) return;

    try {
      setSubmittingAnswer(prev => ({ ...prev, [questionId]: true }));
      setEvaluationErrors(prev => ({ ...prev, [questionId]: '' }));

      const result = await ApiService.post(`/viva/${id}/evaluate-answer`, {
        question_id: questionId,
        user_answer: answerText
      });

      // Update sessions state by appending new evaluation
      setSessions(prev => [result, ...prev]);

      // If score >= 7, it updates the question learned status locally
      if (result.score >= 7) {
        setQuestions(prev => prev.map(q => q.id === questionId ? { ...q, is_learned: true } : q));
      }

      // Clear the text area input
      setUserAnswers(prev => ({ ...prev, [questionId]: '' }));

      // Refetch report data to update summaries in real-time
      const rep = await ApiService.get(`/viva/${id}/report`);
      setReportData(rep);
      showToast(`Answer evaluated! Score: ${result.score} out of 10`, result.score >= 7 ? 'success' : 'info');

    } catch (err) {
      console.error(err);
      setEvaluationErrors(prev => ({ ...prev, [questionId]: err.message || 'Failed to evaluate answer.' }));
      showToast('Failed to grade answer.', 'error');
    } finally {
      setSubmittingAnswer(prev => ({ ...prev, [questionId]: false }));
    }
  };

  const handleCopyText = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const toggleRevealAnswer = (qId) => {
    setRevealedAnswers(prev => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  const toggleExpandIntent = (qId) => {
    setExpandedIntents(prev => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  const getLatestAttemptForQuestion = (qId) => {
    return sessions.find(s => s.question_id === qId) || null;
  };

  const getAttemptsForQuestion = (qId) => {
    return sessions.filter(s => s.question_id === qId);
  };

  const toggleExpandAttempts = (qId) => {
    setExpandedAttemptsAccordion(prev => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  const isAttemptsExpanded = (qId) => {
    return !!expandedAttemptsAccordion[qId];
  };

  const toggleExpandSingleAttemptDetail = (sessId) => {
    setExpandedAttempts(prev => ({
      ...prev,
      [sessId]: !prev[sessId]
    }));
  };

  // Compute metrics
  const totalCount = questions.length;
  const easyCount = questions.filter(q => q.difficulty.toLowerCase() === 'easy').length;
  const mediumCount = questions.filter(q => q.difficulty.toLowerCase() === 'medium').length;
  const hardCount = questions.filter(q => q.difficulty.toLowerCase() === 'hard').length;
  const learnedCount = questions.filter(q => q.is_learned).length;

  const categories = ['All', ...new Set(questions.map(q => q.category))];
  
  // Filter questions
  const filteredQuestions = questions.filter(q => {
    const matchesCategory = selectedCategory === 'All' || q.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'All' || q.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    return matchesCategory && matchesDifficulty;
  });

  const getDifficultyBadgeColor = (diff) => {
    const d = diff.toLowerCase();
    if (d === 'easy') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (d === 'medium') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
  };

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
              <div className="h-10 w-40 bg-slate-850 rounded-xl"></div>
            </div>
            
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="glass-panel p-4 rounded-xl border border-white/5 h-16 space-y-2">
                  <div className="h-2 w-16 bg-slate-850 rounded-full"></div>
                  <div className="h-4 w-8 bg-slate-800 rounded"></div>
                </div>
              ))}
            </div>

            <div className="space-y-6">
              {[1, 2].map(n => (
                <div key={n} className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <div className="flex space-x-2">
                      <div className="h-4 w-16 bg-slate-850 rounded-full"></div>
                      <div className="h-4 w-12 bg-slate-850 rounded-full"></div>
                    </div>
                    <div className="h-6 w-28 bg-slate-850 rounded-lg"></div>
                  </div>
                  <div className="h-4 w-4/5 bg-slate-800 rounded-full"></div>
                  <div className="h-3 w-3/5 bg-slate-900 rounded-full"></div>
                  <div className="h-10 w-full bg-slate-850 rounded-xl"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-8">

            {/* Header */}
            {project && (
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 gap-4">
                <div>
                  <div className="flex items-center space-x-2 bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full text-xs font-semibold w-max mb-2 border border-indigo-500/20">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Viva Practice Simulator</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    Viva Examiner Prep
                  </h1>
                  <p className="text-slate-400 text-xs mt-1.5 flex items-center gap-1.5">
                    <span>Project:</span>
                    <Link to={`/project/${project.id}/report`} className="text-indigo-400 hover:underline">
                      {project.project_name}
                    </Link>
                  </p>
                </div>

                {questions.length > 0 && !generating && (
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                      <span>Regenerate Questions</span>
                    </button>

                    <button
                      onClick={() => window.print()}
                      className="flex items-center space-x-2 bg-indigo-650 hover:bg-indigo-600 text-white text-xs px-4 py-2.5 rounded-xl font-semibold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export PDF</span>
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

            {/* AI Generator Loading Panel */}
            {generating && (
              <div className="glass-panel p-8 rounded-2xl border border-indigo-500/20 shadow-xl text-center flex flex-col items-center py-16 animate-pulse">
                <Loader2 className="w-12 h-12 border-4 border-indigo-500 border-t-transparent text-indigo-500 rounded-full animate-spin mb-6" />
                <h3 className="text-xl font-bold text-white mb-2">Generating Examiner Questions</h3>
                <p className="text-slate-400 text-xs max-w-sm">
                  Connecting to Gemini to analyze your tech stack, database schemas, and walkthrough folders. Designing a set of Easy, Medium, and Hard viva challenges...
                </p>
              </div>
            )}

            {/* Empty State / CTA */}
            {questions.length === 0 && !generating && (
              <div className="glass-panel py-16 px-4 rounded-3xl border border-white/5 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20">
                  <MessageSquare className="h-8 w-8 text-indigo-400 fill-indigo-500/15" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Simulate Your External Viva Exam</h3>
                <p className="text-slate-400 text-xs max-w-sm mx-auto mb-8 leading-relaxed">
                  Generate a list of project-specific questions that external examiners might ask you, along with detailed, scoring answers.
                </p>
                <button
                  onClick={() => handleGenerateQuestions(false)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-6 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.25)] transition-all hover:-translate-y-0.5 flex items-center justify-center space-x-2"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  <span>Generate Viva Questions</span>
                </button>
              </div>
            )}

            {/* Full Dashboard (Summary and Filters) */}
            {questions.length > 0 && !generating && (
              <div className="space-y-6">
                
                {/* Performance Report Panel */}
                {reportData && (
                  <div className="glass-panel border border-white/5 rounded-2xl overflow-hidden mb-8 transition-all">
                    <button 
                      onClick={() => setShowReport(!showReport)}
                      className="w-full flex items-center justify-between p-5 bg-slate-900/50 hover:bg-slate-900 transition-all text-left"
                    >
                      <div className="flex items-center space-x-3">
                        <Award className="h-5 w-5 text-indigo-400" />
                        <div>
                          <h2 className="text-sm font-extrabold text-white">Viva Performance Report Card</h2>
                          <p className="text-xs text-slate-400 font-normal">Real-time statistics of your viva mock attempts</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        {showReport ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                      </div>
                    </button>
                    
                    {showReport && (
                      <div className="p-6 border-t border-white/5 bg-slate-950/40 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          {/* Avg Score Gauge */}
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">Average Score</span>
                            <div className="relative flex items-center justify-center">
                              <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                                {reportData.average_score} <span className="text-xs text-slate-500">/10</span>
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 mt-2 font-medium">Based on latest attempts</span>
                          </div>

                          {/* Attempted Questions Count */}
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">Questions Attempted</span>
                            <span className="text-3xl font-black text-white">{reportData.questions_attempted} <span className="text-xs text-slate-500 font-normal">/ {totalCount}</span></span>
                            <span className="text-[10px] text-slate-500 mt-2 font-medium">Unique questions practiced</span>
                          </div>

                          {/* Strengths Badge */}
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-2 flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Strength
                            </span>
                            <span className="text-sm font-extrabold text-slate-200 capitalize truncate max-w-full">
                              {reportData.best_category}
                            </span>
                            <span className="text-[10px] text-slate-500 mt-2 font-medium">Highest average category score</span>
                          </div>

                          {/* Weaknesses Badge */}
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider mb-2 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" /> Weakness
                            </span>
                            <span className="text-sm font-extrabold text-slate-200 capitalize truncate max-w-full">
                              {reportData.weak_category}
                            </span>
                            <span className="text-[10px] text-slate-500 mt-2 font-medium">Lowest average category score</span>
                          </div>
                        </div>

                        {/* Recommended Checklist */}
                        <div className="bg-indigo-500/5 p-4 rounded-xl border border-indigo-500/10">
                          <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4" /> AI Study Checklist & Recommendations
                          </h3>
                          <ul className="space-y-2.5">
                            {reportData.improvement_areas.map((rec, index) => (
                              <li key={index} className="flex items-start space-x-2.5 text-xs text-slate-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 flex-shrink-0" />
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Summary Metrics Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Questions</span>
                    <span className="text-xl font-black text-white mt-1.5">{totalCount}</span>
                  </div>
                  
                  <div className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col justify-between">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Easy Count</span>
                    <span className="text-xl font-black text-white mt-1.5">{easyCount}</span>
                  </div>

                  <div className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col justify-between">
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Medium Count</span>
                    <span className="text-xl font-black text-white mt-1.5">{mediumCount}</span>
                  </div>

                  <div className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col justify-between">
                    <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">Hard Count</span>
                    <span className="text-xl font-black text-white mt-1.5">{hardCount}</span>
                  </div>

                  <div className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col justify-between col-span-2 lg:col-span-1">
                    <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Learned Progress</span>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-sm font-extrabold text-indigo-300">{learnedCount} <span className="text-xs text-slate-500 font-normal">/ {totalCount}</span></span>
                      <span className="text-[10px] text-slate-500 font-mono">{totalCount > 0 ? Math.round((learnedCount/totalCount)*100) : 0}%</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden mt-1 border border-white/5">
                      <div className="bg-indigo-500 h-full" style={{ width: (totalCount > 0 ? (learnedCount/totalCount)*100 : 0) + '%' }}></div>
                    </div>
                  </div>
                </div>

                {/* Filter Toolbar */}
                <div className="glass-panel p-4 rounded-xl border border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
                  {/* Category dropdown */}
                  <div className="flex items-center space-x-2 w-full md:w-auto">
                    <span className="text-xs text-slate-400 font-semibold flex-shrink-0">Category:</span>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="bg-slate-900 border border-white/10 rounded-lg text-xs px-3 py-1.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full md:w-48 font-medium"
                    >
                      {categories.map((cat, i) => (
                        <option key={i} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  {/* Difficulty selector tabs */}
                  <div className="flex items-center space-x-1 border border-white/5 bg-slate-950 p-1 rounded-lg w-full md:w-auto overflow-x-auto">
                    {['All', 'Easy', 'Medium', 'Hard'].map((diff) => (
                      <button
                        key={diff}
                        onClick={() => setSelectedDifficulty(diff)}
                        className={`text-xs px-3 py-1.5 rounded-md font-semibold transition-all ${
                          selectedDifficulty.toLowerCase() === diff.toLowerCase()
                            ? 'bg-indigo-600 text-white shadow'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Filter Count Alert */}
                {filteredQuestions.length === 0 && (
                  <div className="text-center py-10 bg-slate-900/20 rounded-2xl border border-white/5">
                    <p className="text-xs text-slate-400 italic">No questions match the selected category/difficulty filters.</p>
                  </div>
                )}

                {/* Questions List */}
                {filteredQuestions.length > 0 && (
                  <div className="space-y-6">
                    {filteredQuestions.map((q, idx) => {
                      const isRevealed = !!revealedAnswers[q.id];
                      const isIntentExpanded = !!expandedIntents[q.id];
                      const mode = activeMode[q.id] || 'practice';
                      const latestAttempt = getLatestAttemptForQuestion(q.id);
                      const qAttempts = getAttemptsForQuestion(q.id);
                      
                      return (
                        <div 
                          key={q.id} 
                          className={`glass-panel p-6 rounded-2xl border transition-all duration-200 ${
                            q.is_learned ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-white/5 hover:border-white/10'
                          }`}
                        >
                          {/* Card Top Badges & Actions */}
                          <div className="flex items-center justify-between pb-3.5 border-b border-white/5 mb-4 gap-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[9px] bg-slate-900 border border-white/10 px-2 py-0.5 rounded text-slate-400 font-semibold">
                                {q.category}
                              </span>
                              <span className={`text-[9px] border px-2 py-0.5 rounded font-bold uppercase ${getDifficultyBadgeColor(q.difficulty)}`}>
                                {q.difficulty}
                              </span>
                            </div>

                            {/* Mark as Learned checkbox toggle */}
                            <button
                              onClick={() => handleToggleLearn(q.id, q.is_learned)}
                              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-semibold transition-all ${
                                q.is_learned
                                  ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                                  : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                              }`}
                            >
                              {q.is_learned ? (
                                <>
                                  <BookmarkCheck className="h-3.5 w-3.5" />
                                  <span>Learned</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="h-3.5 w-3.5" />
                                  <span>Mark as Learned</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* The Viva Question */}
                          <h3 className="text-base font-extrabold text-white leading-relaxed mb-4 flex items-start gap-2.5">
                            <span className="text-indigo-400 font-mono text-sm">Q:</span>
                            <span>{q.question}</span>
                          </h3>

                          {/* Collapsible Accordion: Why this is asked */}
                          {q.reason && (
                            <div className="mb-4">
                              <button
                                onClick={() => toggleExpandIntent(q.id)}
                                className="text-[10px] font-bold text-slate-400 hover:text-white flex items-center space-x-1"
                              >
                                {isIntentExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                <span>Examiner&#39;s secret intent (Why is this asked?)</span>
                              </button>
                              
                              {isIntentExpanded && (
                                <p className="mt-2 text-[11px] text-slate-400 leading-relaxed font-light pl-3.5 border-l border-white/10 italic">
                                  {q.reason}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Practice Mode vs Study Mode Tab Navigation */}
                          <div className="flex border-b border-white/5 mb-4">
                            <button 
                              onClick={() => setActiveMode(prev => ({ ...prev, [q.id]: 'practice' }))}
                              className={`pb-2 text-xs font-bold px-4 transition-all border-b-2 ${
                                mode === 'practice' 
                                  ? 'border-indigo-500 text-indigo-400' 
                                  : 'border-transparent text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Practice Mode (AI Grader)
                            </button>
                            <button 
                              onClick={() => setActiveMode(prev => ({ ...prev, [q.id]: 'study' }))}
                              className={`pb-2 text-xs font-bold px-4 transition-all border-b-2 ${
                                mode === 'study' 
                                  ? 'border-indigo-500 text-indigo-400' 
                                  : 'border-transparent text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Study Mode (Ideal Answer)
                            </button>
                          </div>

                          {mode === 'practice' ? (
                            <div className="space-y-4">
                              <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Your Viva Answer</label>
                                <textarea
                                  rows={3}
                                  value={userAnswers[q.id] || ''}
                                  onChange={(e) => setUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                                  placeholder="Explain your answer here as if you were responding to a college examiner in the presentation..."
                                  className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-slate-600 resize-y"
                                />
                              </div>
                              
                              {evaluationErrors[q.id] && (
                                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 p-3 rounded-lg text-xs leading-relaxed flex items-start space-x-2">
                                  <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
                                  <span>{evaluationErrors[q.id]}</span>
                                </div>
                              )}

                              <div className="flex justify-end">
                                <button
                                  disabled={submittingAnswer[q.id] || !(userAnswers[q.id] || '').trim()}
                                  onClick={() => handleSubmitAnswer(q.id)}
                                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white font-semibold text-xs py-2 px-4 rounded-lg shadow transition-all flex items-center space-x-2"
                                >
                                  {submittingAnswer[q.id] ? (
                                    <>
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                      <span>Evaluating...</span>
                                    </>
                                  ) : (
                                    <span>Submit to AI Examiner</span>
                                  )}
                                </button>
                              </div>
                              
                              {/* Latest AI grading evaluation details */}
                              {latestAttempt && (
                                <div className="border border-white/5 bg-slate-900/30 p-5 rounded-xl space-y-4 animate-fade-in">
                                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                                    <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Latest AI Grade</span>
                                    <span className={`text-xs px-2.5 py-1 rounded-full font-black ${
                                      latestAttempt.score >= 7 
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                        : latestAttempt.score >= 5
                                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                    }`}>
                                      Score: {latestAttempt.score}{" / 10"}
                                    </span>
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                        <CheckCircle2 className="h-3.5 w-3.5" /> What you got right
                                      </h4>
                                      <p className="text-slate-300 text-xs leading-relaxed whitespace-pre-line font-light">
                                        {latestAttempt.correct_points}
                                      </p>
                                    </div>
                                    <div>
                                      <h4 className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                        <AlertTriangle className="h-3.5 w-3.5" /> What you missed
                                      </h4>
                                      <p className="text-slate-300 text-xs leading-relaxed whitespace-pre-line font-light">
                                        {latestAttempt.missing_points}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="border-t border-white/5 pt-3.5">
                                    <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Confidence & Phrasing Feedback</h4>
                                    <p className="text-slate-300 text-xs leading-relaxed font-light">
                                      {latestAttempt.confidence_feedback}
                                    </p>
                                  </div>

                                  <div className="border-t border-white/5 pt-3.5 bg-indigo-500/5 -mx-5 -mb-5 p-5 rounded-b-xl border-t border-indigo-500/10 space-y-3.5">
                                    <div>
                                      <h4 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-1.5">AI Improved Response Suggestion</h4>
                                      <p className="text-slate-300 text-xs leading-relaxed font-light italic whitespace-pre-line">
                                        {`${latestAttempt.improved_answer}`}
                                      </p>
                                    </div>
                                    
                                    {latestAttempt.suggestion && (
                                      <div>
                                        <h4 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-1">Study Advice</h4>
                                        <p className="text-slate-300 text-xs leading-relaxed font-light">
                                          {latestAttempt.suggestion}
                                        </p>
                                      </div>
                                    )}

                                    {latestAttempt.follow_up_question && (
                                      <div className="bg-indigo-500/10 p-3.5 rounded-lg border border-indigo-500/20">
                                        <h4 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                                          <Sparkles className="h-3 w-3 text-indigo-400 fill-indigo-400/10" />
                                          <span>Recommended Follow-up to practice</span>
                                        </h4>
                                        <p className="text-slate-300 text-xs leading-relaxed italic">
                                          {`${latestAttempt.follow_up_question}`}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Study Mode (Reveal Ideal Answer) */
                            <div className="space-y-3">
                              <button
                                onClick={() => toggleRevealAnswer(q.id)}
                                className={`w-full text-xs font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center space-x-2 border ${
                                  isRevealed 
                                    ? 'bg-slate-900 border-white/10 text-slate-300' 
                                    : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-500 text-white shadow-md'
                                }`}
                              >
                                <span>{isRevealed ? 'Hide Ideal Answer' : 'Reveal Ideal Answer'}</span>
                              </button>

                              {isRevealed && (
                                <div className="bg-slate-950 p-5 rounded-xl border border-white/5 space-y-3.5 animate-fade-in relative">
                                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                    <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider">Ideal Viva Answer</span>
                                    <button
                                      onClick={() => handleCopyText(`ans-${q.id}`, q.ideal_answer)}
                                      className="text-[9px] text-slate-400 hover:text-white flex items-center space-x-1 bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/5 transition-all"
                                    >
                                      {copiedKey === `ans-${q.id}` ? (
                                        <>
                                          <Check className="h-2.5 w-2.5 text-emerald-400" />
                                          <span className="text-emerald-400">Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-2.5 w-2.5" />
                                          <span>Copy Answer</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                  <p className="text-slate-200 text-xs leading-relaxed font-light whitespace-pre-line">
                                    {q.ideal_answer}
                                  </p>

                                  {/* Follow-up Question Subcard */}
                                  {q.follow_up_question && (
                                    <div className="bg-indigo-500/5 p-3.5 rounded-lg border border-indigo-500/15 mt-4">
                                      <h4 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                                        <Sparkles className="h-3 w-3 text-indigo-400 fill-indigo-400/10" />
                                        <span>Likely Examiner Follow-up</span>
                                      </h4>
                                      <p className="text-slate-300 text-xs leading-relaxed italic">
                                        {`${q.follow_up_question}`}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Historical Attempts Accordion List */}
                          {qAttempts.length > 0 && (
                            <div className="mt-4 border-t border-white/5 pt-4">
                              <button
                                onClick={() => toggleExpandAttempts(q.id)}
                                className="text-xs font-bold text-slate-400 hover:text-slate-300 flex items-center space-x-1.5"
                              >
                                <span>Attempt History ({qAttempts.length})</span>
                                {isAttemptsExpanded(q.id) ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                              </button>
                              
                              {isAttemptsExpanded(q.id) && (
                                <div className="mt-3 space-y-3.5 pl-3 border-l border-white/10">
                                  {qAttempts.map((attempt, index) => (
                                    <div key={attempt.id} className="bg-slate-900/20 p-4 rounded-xl border border-white/5 space-y-2.5">
                                      <div className="flex items-center justify-between text-[10px]">
                                        <span className="font-extrabold text-indigo-400">Attempt {qAttempts.length - index}</span>
                                        <div className="flex items-center space-x-2 text-slate-500 font-medium">
                                          <span>{new Date(attempt.created_at).toLocaleString()}</span>
                                          <span className={`px-2 py-0.5 rounded font-black ${
                                            attempt.score >= 7 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
                                          }`}>
                                            {attempt.score}{" / 10"}
                                          </span>
                                        </div>
                                      </div>
                                      
                                      <p className="text-slate-300 text-xs bg-slate-950/40 p-2.5 rounded-lg border border-white/5 italic">
                                        {`${attempt.user_answer}`}
                                      </p>

                                      <button
                                        onClick={() => toggleExpandSingleAttemptDetail(attempt.id)}
                                        className="text-[10px] text-indigo-400 hover:underline flex items-center space-x-1"
                                      >
                                        <span>{expandedAttempts[attempt.id] ? 'Hide Details' : 'View Full Feedback'}</span>
                                      </button>

                                      {expandedAttempts[attempt.id] && (
                                        <div className="space-y-2.5 text-xs text-slate-300 border-t border-white/5 pt-2.5 mt-2">
                                          <div>
                                            <span className="font-bold text-slate-400 block mb-1">Correct Points:</span>
                                            <p className="whitespace-pre-line font-light pl-2">{attempt.correct_points}</p>
                                          </div>
                                          <div>
                                            <span className="font-bold text-slate-400 block mb-1">Missing Points:</span>
                                            <p className="whitespace-pre-line font-light pl-2">{attempt.missing_points}</p>
                                          </div>
                                          <div>
                                            <span className="font-bold text-slate-400 block mb-1">Confidence Feedback:</span>
                                            <p className="font-light pl-2">{attempt.confidence_feedback}</p>
                                          </div>
                                          <div>
                                            <span className="font-bold text-slate-400 block mb-1">Improved Answer suggestion:</span>
                                            <p className="whitespace-pre-line italic font-light pl-2">{`${attempt.improved_answer}`}</p>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            )}

            {/* Confirmation Modal - Regenerate Questions */}
            {showConfirmModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                      <AlertTriangle className="h-5 w-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Regenerate Viva Questions?</h3>
                      <p className="text-xs text-slate-400 mt-0.5">This will reset your current progress.</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Are you sure? This will delete all current questions and session history.
                  </p>
                  <div className="flex gap-3 pt-1">
                    <button
                      onClick={() => setShowConfirmModal(false)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 text-xs py-2.5 rounded-xl font-semibold transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => { handleGenerateQuestions(true); setShowConfirmModal(false); }}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-2.5 rounded-xl font-semibold transition-all"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </div>
            )}


          </div>
        </main>
      </div>
    </div>
  );
};

export default VivaPracticePage;
