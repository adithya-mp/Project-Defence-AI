import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  FileBarChart2, 
  Shield, 
  Settings, 
  Server, 
  Code, 
  BookOpen, 
  Folder, 
  FileCode, 
  AlertTriangle,
  GitBranch,
  Terminal,
  Cpu,
  ArrowLeft,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  ListTodo,
  MessageSquare,
  FileText,
  Download
} from 'lucide-react';

const Github = (props) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={props.className}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

// Recursive Tree Node component
const TreeNode = ({ node, depth = 0 }) => {
  const [isOpen, setIsOpen] = useState(depth === 0 || depth === 1); // Open root directories by default
  const isDir = node.type === 'dir';

  if (!isDir) {
    return (
      <div 
        className="flex items-center space-x-2 py-1.5 hover:bg-white/5 px-2 rounded-lg text-xs" 
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <FileCode className="h-3.5 w-3.5 text-indigo-400 flex-shrink-0" />
        <span className="text-slate-300 truncate font-mono">{node.name}</span>
        {node.fileData?.importance_score > 0 && (
          <span className="text-[8px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.2 rounded border border-indigo-500/30 font-semibold scale-90 origin-left">
            Important
          </span>
        )}
      </div>
    );
  }

  const childKeys = Object.keys(node.children).sort((a, b) => {
    const aType = node.children[a].type;
    const bType = node.children[b].type;
    if (aType !== bType) {
      return aType === 'dir' ? -1 : 1;
    }
    return a.localeCompare(b);
  });

  return (
    <div className="w-full">
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 py-1.5 hover:bg-white/5 px-2 rounded-lg cursor-pointer text-xs font-semibold text-slate-200 select-none" 
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <Folder className={`h-3.5 w-3.5 text-indigo-500 flex-shrink-0 transition-all ${isOpen ? "text-indigo-400 fill-indigo-500/20" : ""}`} />
        <span className="truncate">{node.name}</span>
      </div>
      {isOpen && (
        <div className="space-y-0.5 border-l border-white/5 ml-3.5 my-0.5">
          {childKeys.map((key) => (
            <TreeNode key={key} node={node.children[key]} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

const ProjectReportPage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const showToast = useToast();
  
  // AI explanation states
  const [analysis, setAnalysis] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [copiedSection, setCopiedSection] = useState('');
  const [activeAiTab, setActiveAiTab] = useState('overview');
  const [currentTipIdx, setCurrentTipIdx] = useState(0);
  const [explanations, setExplanations] = useState([]);
  const [generatingFile, setGeneratingFile] = useState('');
  const [explainCount, setExplainCount] = useState(0);
  const [totalExplainCount, setTotalExplainCount] = useState(0);

  // Print bundle states
  const [vivaQuestions, setVivaQuestions] = useState([]);
  const [presentationScripts, setPresentationScripts] = useState([]);
  const [scoreCard, setScoreCard] = useState(null);

  // Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const loadingTips = [
    "Gemini is parsing your README.md context...",
    "Analyzing important files list and file trees...",
    "Identifying code design configurations and tech patterns...",
    "Drafting student-friendly explaining speech scripts...",
    "Formatting limitations and future improvements list...",
    "Writing custom project presentation card decks..."
  ];

  useEffect(() => {
    const fetchProjectDetails = async () => {
      try {
        setLoading(true);
        const data = await ApiService.get(`/repo/projects/${id}`);
        setProject(data);
        if (data.analysis) {
          setAnalysis(data.analysis);
        }

        // Fetch explanations
        try {
          const expData = await ApiService.get(`/repo/projects/${id}/important-files`);
          setExplanations(expData);
        } catch (_) {}

        // Fetch extra items for print bundling in background
        try {
          const vData = await ApiService.get(`/viva/${id}/questions`);
          setVivaQuestions(vData);
        } catch (_) {}
        
        try {
          const sData = await ApiService.get(`/presentation/${id}/scripts`);
          setPresentationScripts(sData);
        } catch (_) {}

        try {
          const scData = await ApiService.get(`/score/${id}`);
          setScoreCard(scData);
        } catch (_) {}

      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to fetch project details');
      } finally {
        setLoading(false);
      }
    };

    fetchProjectDetails();
  }, [id]);

  // Rotate loading tips every 1.5 seconds during generation
  useEffect(() => {
    let timer = null;
    if (generating) {
      timer = setInterval(() => {
        setCurrentTipIdx((prev) => (prev + 1) % loadingTips.length);
      }, 1500);
    } else {
      setCurrentTipIdx(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [generating]);

  const handleGenerateAnalysis = async (forceRegenerate = false) => {
    try {
      setGenerating(true);
      setError('');
      setExplainCount(0);
      setTotalExplainCount(0);
      setGeneratingFile('');

      // 1. Generate/Retrieve project overview
      const data = await ApiService.post(`/repo/projects/${id}/generate-overview${forceRegenerate ? '?regenerate=true' : ''}`);
      setAnalysis(data);
      if (project) {
        setProject({
          ...project,
          analysis: data
        });
      }

      // 2. Generate important files list in recommended order
      const filesOrder = await ApiService.post(`/repo/projects/${id}/important-files/generate${forceRegenerate ? '?regenerate=true' : ''}`);
      setExplanations(filesOrder);
      setTotalExplainCount(filesOrder.length);

      // 3. Sequentially explain each file that doesn't have an explanation yet
      for (let i = 0; i < filesOrder.length; i++) {
        const file = filesOrder[i];
        if (forceRegenerate || !file.explanation) {
          setGeneratingFile(file.file_path);
          const updated = await ApiService.post(`/repo/code/${id}/explain-file`, {
            file_path: file.file_path
          });
          setExplanations(prev => prev.map(f => f.file_path === file.file_path ? updated : f));
        }
        setExplainCount(i + 1);
      }

      showToast('AI analysis and code walkthroughs generated!', 'success');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to trigger Gemini API generation. Verify your GEMINI_API_KEY environment variable.');
      showToast('Failed to generate AI analysis.', 'error');
    } finally {
      setGenerating(false);
      setGeneratingFile('');
    }
  };

  const handleCopySection = (sectionName, text) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionName);
    showToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopiedSection(''), 2000);
  };

  const buildFileTree = (filesList) => {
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
  };

  const getTechBadges = (techStackStr) => {
    if (!techStackStr) return ["Generic Project"];
    return techStackStr.split(',').filter(Boolean);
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
              <div className="flex flex-wrap gap-3">
                <div className="h-10 w-28 bg-slate-850 rounded-xl"></div>
                <div className="h-10 w-28 bg-slate-850 rounded-xl"></div>
                <div className="h-10 w-28 bg-slate-850 rounded-xl"></div>
              </div>
            </div>
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-panel p-6 rounded-2xl border border-white/5 h-48 space-y-4">
                  <div className="h-4 w-28 bg-slate-800 rounded-full"></div>
                  <div className="h-3 w-full bg-slate-900 rounded-full"></div>
                  <div className="h-3 w-5/6 bg-slate-900 rounded-full"></div>
                  <div className="h-3 w-2/3 bg-slate-900 rounded-full"></div>
                </div>
                <div className="glass-panel p-6 rounded-2xl border border-white/5 h-64 space-y-4">
                  <div className="h-4 w-36 bg-slate-800 rounded-full"></div>
                  <div className="h-3 w-full bg-slate-900 rounded-full"></div>
                  <div className="h-3 w-4/5 bg-slate-900 rounded-full"></div>
                </div>
              </div>
              <div className="space-y-6">
                <div className="glass-panel p-6 rounded-2xl border border-white/5 h-72 space-y-4">
                  <div className="h-4 w-32 bg-slate-800 rounded-full"></div>
                  <div className="h-12 w-full bg-slate-850 rounded-xl"></div>
                  <div className="h-12 w-full bg-slate-850 rounded-xl"></div>
                  <div className="h-12 w-full bg-slate-850 rounded-xl"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
        <Navbar />
        <div className="flex-1 flex">
          <Sidebar />
          <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-md mx-auto text-center">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
              <AlertTriangle className="h-6 w-6 text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Failed to load Project</h3>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">{error}</p>
            <Link 
              to="/dashboard" 
              className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition-all"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const fileTree = project ? buildFileTree(project.files) : {};
  const importantFiles = project ? project.files.filter(f => f.importance_score > 0).sort((a, b) => b.importance_score - a.importance_score) : [];
  const techBadges = project ? getTechBadges(project.tech_stack) : [];

  const aiTabs = [
    { id: 'overview', name: 'Overview & Problem' },
    { id: 'tech', name: 'Tech Stack & Architecture' },
    { id: 'logic', name: 'Frontend & Backend code' },
    { id: 'db_flow', name: 'Database & API Flow' },
    { id: 'future', name: 'Future & Limitations' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {project && (
            <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
              
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 gap-4">
                <div>
                  <div className="flex items-center space-x-2 bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full text-xs font-semibold w-max mb-2 border border-indigo-500/20">
                    <FileBarChart2 className="h-3.5 w-3.5" />
                    <span>Project Report</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    {project.project_name}
                  </h1>
                  <div className="text-xs text-slate-400 mt-2 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Github className="h-3.5 w-3.5 text-slate-500" />
                      <a href={project.repo_url} target="_blank" rel="noreferrer" className="hover:underline hover:text-indigo-400">
                        {project.repo_owner}/{project.repo_name}
                      </a>
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                    <span className="flex items-center gap-1">
                      <GitBranch className="h-3.5 w-3.5 text-slate-500" />
                      <span>{project.main_branch}</span>
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                    <span>Created: {project.created_at.split('T')[0]}</span>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-3.5 self-start md:self-auto">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center space-x-2 bg-indigo-650 hover:bg-indigo-600 text-white font-semibold text-xs px-4 py-3 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.2)] transition-all hover:-translate-y-0.5"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export PDF</span>
                  </button>

                  <Link
                    to={`/project/${project.id}/explanation`}
                    className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 font-semibold text-xs px-4 py-3 rounded-xl transition-all hover:-translate-y-0.5"
                  >
                    <Code className="h-4 w-4" />
                    <span>Code Walkthrough</span>
                  </Link>

                  <Link
                    to={`/project/${project.id}/viva`}
                    className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 font-semibold text-xs px-4 py-3 rounded-xl transition-all hover:-translate-y-0.5"
                  >
                    <MessageSquare className="h-4 w-4 text-indigo-400" />
                    <span>Viva Practice</span>
                  </Link>

                  <Link
                    to={`/project/${project.id}/script`}
                    className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 font-semibold text-xs px-4 py-3 rounded-xl transition-all hover:-translate-y-0.5"
                  >
                    <FileText className="h-4 w-4 text-indigo-400" />
                    <span>Presentation Script</span>
                  </Link>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-4 rounded-xl text-xs leading-relaxed flex items-start space-x-2.5">
                  <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Generating Loading State */}
              {generating && (
                <div className="glass-panel p-8 rounded-2xl border border-indigo-500/20 shadow-xl text-center flex flex-col items-center py-16 animate-pulse">
                  <Loader2 className="w-12 h-12 border-4 border-indigo-500 border-t-transparent text-indigo-500 rounded-full animate-spin mb-6" />
                  <h3 className="text-xl font-bold text-white mb-2">Generating AI Code Explanation</h3>
                  <p className="text-slate-400 text-xs max-w-sm mb-6">
                    We are querying the Gemini Large Language Model to construct your viva scripts and architectural guides.
                  </p>
                  
                  {totalExplainCount > 0 && (
                    <div className="w-full max-w-sm mb-6 space-y-2 text-left">
                      <div className="flex justify-between text-xs font-semibold text-indigo-300">
                        <span>Explaining files...</span>
                        <span>{explainCount} of {totalExplainCount}</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-white/5">
                        <div 
                          className="bg-indigo-500 h-full transition-all duration-300" 
                          style={{ width: `${(explainCount / totalExplainCount) * 100}%` }}
                        ></div>
                      </div>
                      {generatingFile && (
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          File: <span className="text-indigo-300">{generatingFile.split('/').pop()}</span>
                        </p>
                      )}
                    </div>
                  )}

                  <div className="bg-slate-900/60 border border-white/5 p-4 rounded-xl text-left w-full max-w-sm">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Status</span>
                    <span className="text-xs text-indigo-300 font-semibold">{loadingTips[currentTipIdx]}</span>
                  </div>
                </div>
              )}

              {/* AI Explanation Content Block */}
              {!generating && analysis && (
                <div className="space-y-6">
                  {/* Title & Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-2.5">
                      <div className="bg-indigo-600/20 p-2 rounded-xl border border-indigo-500/20">
                        <Sparkles className="h-5 w-5 text-indigo-400 fill-indigo-500/15" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-white">AI Project Explanation</h2>
                        <p className="text-slate-400 text-xs">Generated by Gemini model with student viva speech guidance.</p>
                      </div>
                    </div>

                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                      <span>Regenerate Report</span>
                    </button>
                  </div>

                  {/* AI Tabs */}
                  <div className="flex overflow-x-auto space-x-1.5 border-b border-white/5 pb-2 scrollbar-none">
                    {aiTabs.map(t => (
                      <button
                        key={t.id}
                        onClick={() => setActiveAiTab(t.id)}
                        className={`flex-shrink-0 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                          activeAiTab === t.id
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10'
                            : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>

                  {/* Tab Contents */}
                  <div className="space-y-6">
                    {/* Render helper function to generate section card */}
                    {(() => {
                      const renderSectionCard = (title, text, key) => (
                        <div className="glass-panel p-6 rounded-2xl border border-white/5 relative group">
                          <div className="flex items-center justify-between border-b border-white/5 pb-3.5 mb-4">
                            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">{title}</h4>
                            <button
                              onClick={() => handleCopySection(key, text)}
                              className="text-[10px] text-slate-500 hover:text-white flex items-center space-x-1.5 bg-white/5 hover:bg-white/10 px-2 py-1.5 rounded-lg border border-white/5 transition-all"
                            >
                              {copiedSection === key ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  <span className="text-emerald-400 font-semibold">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>Copy text</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-line font-light">{text}</p>
                        </div>
                      );

                      switch (activeAiTab) {
                        case 'overview':
                          return (
                            <div className="space-y-6">
                              {renderSectionCard("Project Overview", analysis.overview, "overview")}
                              {renderSectionCard("Problem Statement", analysis.problem_statement, "problem")}
                              {renderSectionCard("Solution Overview", analysis.solution_overview, "solution")}
                              <div className="grid md:grid-cols-2 gap-6">
                                {renderSectionCard("Target Users", analysis.target_users, "users")}
                                {renderSectionCard("Core Features List", analysis.main_features, "features")}
                              </div>
                            </div>
                          );
                        case 'tech':
                          return (
                            <div className="space-y-6">
                              {renderSectionCard("Why this Tech Stack?", analysis.tech_stack_explanation, "tech_stack")}
                              {renderSectionCard("Architecture & Folder Design", analysis.architecture_explanation, "architecture")}
                            </div>
                          );
                        case 'logic':
                          return (
                            <div className="space-y-6">
                              {renderSectionCard("Frontend Logic & Components", analysis.frontend_explanation, "frontend")}
                              {renderSectionCard("Backend Routes & Controllers", analysis.backend_explanation, "backend")}
                              
                              {explanations && explanations.length > 0 && (
                                <div className="space-y-4 pt-4">
                                  <h3 className="text-sm font-bold text-white uppercase tracking-wider pl-1 border-t border-white/5 pt-4">
                                    Detailed File Walkthroughs
                                  </h3>
                                  <div className="space-y-4">
                                    {explanations.map((file, idx) => (
                                      <div key={file.id} className="glass-panel p-5 rounded-2xl border border-white/5 space-y-3">
                                        <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                          <span className="text-xs font-bold font-mono text-indigo-400 truncate max-w-xs md:max-w-md" title={file.file_path}>
                                            {idx + 1}. {file.file_path}
                                          </span>
                                          <span className="text-[9px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded font-semibold flex-shrink-0">
                                            walkthrough
                                          </span>
                                        </div>
                                        {file.file_purpose && (
                                          <div>
                                            <span className="text-[10px] text-slate-400 uppercase font-semibold">Purpose</span>
                                            <p className="text-slate-200 text-xs mt-1 font-light leading-relaxed">{file.file_purpose}</p>
                                          </div>
                                        )}
                                        {file.explanation && (
                                          <div>
                                            <span className="text-[10px] text-slate-400 uppercase font-semibold">Logic Breakdown & Flow</span>
                                            <p className="text-slate-300 text-xs mt-1 font-mono leading-relaxed whitespace-pre-wrap bg-slate-950 p-4 rounded-xl border border-white/5">{file.explanation}</p>
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        case 'db_flow':
                          return (
                            <div className="space-y-6">
                              {renderSectionCard("Database Entity Schema & Relations", analysis.database_explanation, "database")}
                              {renderSectionCard("Standard API Flow Walkthrough", analysis.api_flow_explanation, "api_flow")}
                            </div>
                          );
                        case 'future':
                          return (
                            <div className="grid md:grid-cols-2 gap-6">
                              {renderSectionCard("System Constraints & Limitations", analysis.limitations, "limitations")}
                              {renderSectionCard("Future Scope & Extensions", analysis.future_scope, "future_scope")}
                            </div>
                          );
                        default:
                          return null;
                      }
                    })()}
                  </div>
                </div>
              )}

              {/* Static Metadata Cards (Overview, Tree, README) */}
              {!generating && (
                <div className="grid lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    {/* Repository Description Card */}
                    <div className="glass-panel p-6 rounded-2xl border border-white/5 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-600/5 rounded-full blur-xl pointer-events-none"></div>
                      <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                        <BookOpen className="h-4.5 w-4.5 text-indigo-400" />
                        <span>Description</span>
                      </h3>
                      <p className="text-slate-300 text-sm leading-relaxed font-light">
                        {project.description || "No description provided for this repository. Our static code analyzer has indexed and filtered files successfully."}
                      </p>
                      
                      {/* Tech Badges */}
                      <div className="mt-5 pt-5 border-t border-white/5">
                        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Detected Technologies</h4>
                        <div className="flex flex-wrap gap-2">
                          {techBadges.map((tech, i) => (
                            <span 
                              key={i} 
                              className="bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs px-3 py-1.5 rounded-xl font-medium"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* README Section */}
                    <div className="glass-panel rounded-2xl border border-white/5 overflow-hidden shadow-lg">
                      <div className="bg-slate-900/40 p-4 border-b border-white/5 flex items-center justify-between">
                        <span className="text-xs text-white font-semibold flex items-center gap-2">
                          <Terminal className="h-4 w-4 text-indigo-400" />
                          <span>README.md Source Preview</span>
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">markdown</span>
                      </div>
                      <div className="p-6 bg-slate-950 font-mono text-xs text-slate-300 leading-relaxed max-h-[400px] overflow-y-auto whitespace-pre-wrap select-text">
                        {project.readme_content || "No README.md file detected in the root of the repository."}
                      </div>
                    </div>
                  </div>

                  {/* Sidebar: Action & Important Files */}
                  <div className="space-y-6">
                    {/* AI explanation trigger card */}
                    {!analysis && (
                      <div className="glass-panel p-6 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/15 to-transparent space-y-4">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <Sparkles className="h-4.5 w-4.5 text-indigo-400 fill-indigo-400/10 animate-pulse" />
                          <span>AI explanation builder</span>
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed font-light">
                          Ready to generate a comprehensive, student-friendly explanation of files, backend APIs, schemas, and viva speech guides?
                        </p>
                        <button
                          onClick={() => handleGenerateAnalysis(false)}
                          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-4 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.2)] transition-all hover:-translate-y-0.5 flex items-center justify-center space-x-2"
                        >
                          <Sparkles className="h-3.5 w-3.5 fill-white" />
                          <span>Generate AI Explanation</span>
                        </button>
                      </div>
                    )}

                    {/* Important Files */}
                    <div className="glass-panel p-5 rounded-2xl border border-white/5">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2.5 flex items-center gap-2">
                        <ListTodo className="h-4 w-4 text-indigo-400" />
                        <span>Important Files ({importantFiles.length})</span>
                      </h3>
                      
                      {importantFiles.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">No files flagged as important.</p>
                      ) : (
                        <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                          {importantFiles.map((file) => (
                            <div key={file.id} className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                              <div className="flex items-start justify-between gap-1.5">
                                <span className="text-xs font-mono text-white truncate max-w-[170px]" title={file.file_path}>
                                  {file.file_path.split('/').pop()}
                                </span>
                                <span className="text-[9px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.2 rounded border border-indigo-500/20 font-bold">
                                  Score: {file.importance_score}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 font-light leading-relaxed">
                                {file.reason}
                              </p>
                              <span className="text-[9px] text-slate-500 block truncate font-mono">
                                path: {file.file_path}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Full File Tree Section */}
              {!generating && (
                <div className="glass-panel p-6 rounded-2xl border border-white/5">
                  <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    <Folder className="h-4.5 w-4.5 text-indigo-400" />
                    <span>Full Directory Tree</span>
                  </h3>
                  
                  <div className="bg-slate-950/60 p-4 border border-white/5 rounded-xl max-h-[450px] overflow-y-auto pr-2">
                    {Object.keys(fileTree).length === 0 ? (
                      <p className="text-xs text-slate-500 italic">No files indexed.</p>
                    ) : (
                      <div className="space-y-0.5">
                        {Object.keys(fileTree).sort((a, b) => {
                          const aType = fileTree[a].type;
                          const bType = fileTree[b].type;
                          if (aType !== bType) {
                            return aType === 'dir' ? -1 : 1;
                          }
                          return a.localeCompare(b);
                        }).map((key) => (
                          <TreeNode key={key} node={fileTree[key]} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {/* Comprehensive Print Layout (Hidden on screen, visible during browser print) */}
              <div className="hidden print:block text-black bg-white p-8 space-y-8 max-w-4xl mx-auto">
                <div className="text-center pb-6 border-b-2 border-slate-300">
                  <h1 className="text-3xl font-black uppercase tracking-tight">{project.project_name}</h1>
                  <p className="text-md text-slate-600 mt-2 font-medium">Comprehensive Project Evaluation & Defense Report</p>
                  <div className="text-xs text-slate-500 mt-4 space-x-4">
                    <span>Repository: {project.repo_owner}/{project.repo_name}</span>
                    <span>•</span>
                    <span>Branch: {project.main_branch}</span>
                    <span>•</span>
                    <span>Date Generated: {new Date().toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Section 1: Overview */}
                <div className="space-y-4">
                  <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">1. Project Overview & Context</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Description</h3>
                      <p className="text-sm mt-1 text-slate-800">{project.description || "N/A"}</p>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Detected Stack</h3>
                      <p className="text-sm mt-1 text-slate-800">{project.tech_stack}</p>
                    </div>
                  </div>
                  {analysis && (
                    <div className="space-y-4 mt-4">
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">AI Overview</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.overview}</p>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">Problem Statement</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.problem_statement}</p>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">Proposed Solution</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.solution_overview}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <h3 className="text-xs font-bold text-slate-700 uppercase">Target Users</h3>
                          <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.target_users}</p>
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-slate-700 uppercase">Core Features</h3>
                          <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.main_features}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 2: Architecture & Details */}
                {analysis && (
                  <div className="space-y-4 page-break">
                    <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">2. Technology Architecture</h2>
                    <div>
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Tech Stack Justification</h3>
                      <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.tech_stack_explanation}</p>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Architecture Explanation</h3>
                      <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.architecture_explanation}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">Frontend Modules</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.frontend_explanation}</p>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">Backend Modules</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.backend_explanation}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">Database Schema</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.database_explanation}</p>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-700 uppercase">API Flows</h3>
                        <p className="text-sm mt-1 text-slate-800 leading-relaxed">{analysis.api_flow_explanation}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Section 3: Important Code Files */}
                {explanations && explanations.length > 0 ? (
                  <div className="space-y-4 page-break">
                    <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">3. Primary File Structures & Walkthroughs</h2>
                    <div className="space-y-4">
                      {explanations.map((file, idx) => (
                        <div key={file.id} className="p-4 border border-slate-200 rounded-lg text-sm print-card space-y-2">
                          <div className="flex justify-between font-bold text-indigo-800 font-mono">
                            <span>{idx + 1}. {file.file_path}</span>
                            <span>Order: {file.explanation_order}</span>
                          </div>
                          {file.importance_reason && <p className="text-slate-500 text-xs italic">Reason: {file.importance_reason}</p>}
                          {file.file_purpose && <p className="text-slate-800 text-xs"><span className="font-semibold text-slate-900">Purpose:</span> {file.file_purpose}</p>}
                          {file.explanation && (
                            <div className="mt-1">
                              <span className="font-semibold text-slate-900 text-xs block">Logic Breakdown:</span>
                              <p className="text-slate-700 text-xs whitespace-pre-wrap bg-slate-50 p-2.5 rounded font-mono border border-slate-200 mt-1">{file.explanation}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  importantFiles && importantFiles.length > 0 && (
                    <div className="space-y-4 page-break">
                      <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">3. Primary File Structures</h2>
                      <div className="space-y-3">
                        {importantFiles.map((file, idx) => (
                          <div key={file.id} className="p-3 border border-slate-200 rounded-lg text-sm print-card">
                            <div className="flex justify-between font-bold text-indigo-800 font-mono">
                              <span>{file.file_path}</span>
                              <span>Importance: {file.importance_score}/10</span>
                            </div>
                            <p className="text-slate-750 mt-1 text-xs">{file.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}

                {/* Section 4: Viva Prep Questions */}
                {vivaQuestions && vivaQuestions.length > 0 && (
                  <div className="space-y-4 page-break">
                    <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">4. Viva Examiner Q&A Pool</h2>
                    <div className="space-y-4">
                      {vivaQuestions.map((q, idx) => (
                        <div key={q.id} className="p-3 border border-slate-200 rounded-lg text-sm print-card">
                          <p className="font-bold text-slate-900">Q{idx + 1}: {q.question}</p>
                          <p className="text-slate-800 mt-1.5"><span className="font-semibold text-slate-900">Ideal Answer:</span> {q.ideal_answer}</p>
                          <p className="text-slate-500 mt-1 text-xs">Category: {q.category} | Difficulty: {q.difficulty}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 5: Speech Scripts */}
                {presentationScripts && presentationScripts.length > 0 && (
                  <div className="space-y-4 page-break">
                    <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">5. Spoken Presentation Scripts</h2>
                    <div className="space-y-6">
                      {presentationScripts.map((script) => (
                        <div key={script.id} className="print-card p-4 border border-slate-200 rounded-lg">
                          <h3 className="text-sm font-bold text-indigo-800 border-b pb-1 uppercase">{script.script_type} ({script.duration || "N/A"})</h3>
                          <p className="text-xs text-slate-800 mt-2 whitespace-pre-wrap leading-relaxed italic">"{script.script_content}"</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 6: Evaluation Scorecard */}
                {scoreCard && (
                  <div className="space-y-4 page-break">
                    <h2 className="text-xl font-bold border-b-2 border-slate-200 pb-1 text-indigo-700">6. Academic Grade Assessment</h2>
                    <div className="grid grid-cols-2 gap-4 border border-slate-200 p-4 rounded-xl print-card bg-slate-50">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Predicted Score</span>
                        <span className="text-2xl font-black text-slate-900">{scoreCard.predicted_score} / 50</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Evaluation Grade</span>
                        <span className="text-lg font-bold text-indigo-700 uppercase">{scoreCard.grade_label}</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Strengths</h3>
                      <ul className="list-disc list-inside text-xs text-slate-800 space-y-1">
                        {scoreCard.strengths.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Weaknesses</h3>
                      <ul className="list-disc list-inside text-xs text-slate-800 space-y-1">
                        {scoreCard.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-slate-700 uppercase">Actionable Roadmap</h3>
                      <ul className="list-decimal list-inside text-xs text-slate-800 space-y-1">
                        {scoreCard.improvement_plan.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirmation Modal */}
              {showConfirmModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                  <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/10 space-y-6 text-center shadow-2xl">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto">
                      <AlertTriangle className="h-6 w-6 text-amber-400" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-white">Regenerate Report?</h3>
                      <p className="text-slate-400 text-xs leading-relaxed">
                        Are you sure you want to regenerate the project overview and explanations? This will overwrite the existing AI analysis report.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 col-span-2">
                      <button
                        onClick={() => setShowConfirmModal(false)}
                        className="flex-1 bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-350 text-xs font-semibold py-2.5 rounded-xl transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => {
                          handleGenerateAnalysis(true);
                          setShowConfirmModal(false);
                        }}
                        className="flex-1 bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-semibold py-2.5 rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ProjectReportPage;
