import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  FileText, 
  Clock, 
  Play, 
  Copy, 
  Check, 
  Loader2, 
  AlertTriangle, 
  Download, 
  RefreshCw, 
  Sparkles, 
  BookOpen, 
  Award,
  ChevronRight
} from 'lucide-react';

const PresentationScriptPage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [importantFiles, setImportantFiles] = useState([]);
  const [scripts, setScripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const showToast = useToast();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  
  // Selection
  const [selectedType, setSelectedType] = useState('1-minute project introduction');
  const [copied, setCopied] = useState(false);

  const scriptTypes = [
    '1-minute project introduction',
    '3-minute project explanation',
    '5-minute full presentation',
    '10-minute detailed presentation',
    'Slide-wise explanation',
    'Code walkthrough script',
    'Conclusion and future scope script'
  ];

  const fetchProjectAndScripts = async () => {
    try {
      setLoading(true);
      setError('');
      
      const projData = await ApiService.get(`/repo/projects/${id}`);
      setProject(projData);
      localStorage.setItem('activeProjectId', id);

      const filesData = await ApiService.get(`/repo/projects/${id}/important-files`);
      setImportantFiles(filesData);

      const scriptsData = await ApiService.get(`/presentation/${id}/scripts`);
      setScripts(scriptsData);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to load presentation scripts data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectAndScripts();
  }, [id]);

  const handleGenerateScript = async () => {
    try {
      setGenerating(true);
      setError('');
      
      const result = await ApiService.post(`/presentation/${id}/generate`, {
        script_type: selectedType
      });

      // Update scripts local list
      setScripts(prev => {
        const index = prev.findIndex(s => s.script_type === selectedType);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = result;
          return updated;
        } else {
          return [...prev, result];
        }
      });
      showToast('AI script generated successfully!', 'success');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to generate presentation script.');
      showToast('Failed to generate script.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadTxt = (script) => {
    if (!script) return;
    const element = document.createElement("a");
    const file = new Blob([script.script_content], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${script.script_type.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Script TXT download started!', 'success');
  };

  const handleCopyScript = (content) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    showToast('Copied script to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const getActiveScript = () => {
    return scripts.find(s => s.script_type === selectedType) || null;
  };

  const activeScript = getActiveScript();
  const hasAnalysis = project && project.analysis;
  const hasWalkthrough = importantFiles && importantFiles.length > 0;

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
            </div>
            
            <div className="glass-panel p-6 rounded-2xl border border-white/5 h-16 bg-slate-950/20"></div>

            <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <div className="h-4 w-24 bg-slate-850 rounded-full"></div>
                <div className="flex space-x-2">
                  <div className="h-8 w-20 bg-slate-850 rounded-lg"></div>
                  <div className="h-8 w-20 bg-slate-850 rounded-lg"></div>
                </div>
              </div>
              <div className="h-4 w-full bg-slate-800 rounded-full"></div>
              <div className="h-4 w-5/6 bg-slate-800 rounded-full"></div>
              <div className="h-4 w-4/5 bg-slate-800 rounded-full"></div>
              <div className="h-4 w-2/3 bg-slate-800 rounded-full"></div>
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
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            
            {/* Header */}
            {project && (
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 gap-4">
                <div>
                  <div className="flex items-center space-x-2 bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full text-xs font-semibold w-max mb-2 border border-indigo-500/20">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Presentation Prep</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    Presentation Script Generator
                  </h1>
                  <p className="text-slate-400 text-xs mt-1.5 flex items-center gap-1.5">
                    <span>Project:</span>
                    <Link to={`/project/${project.id}/report`} className="text-indigo-400 hover:underline">
                      {project.project_name}
                    </Link>
                  </p>
                </div>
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
            {project && (!hasAnalysis || !hasWalkthrough) ? (
              <div className="glass-panel p-8 rounded-3xl border border-white/5 space-y-6 text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto border border-indigo-500/20">
                  <AlertTriangle className="h-8 w-8 text-indigo-400 fill-indigo-500/15" />
                </div>
                <h2 className="text-xl font-bold text-white">Analysis & Walkthrough Needed First</h2>
                <p className="text-slate-400 text-xs max-w-md mx-auto leading-relaxed">
                  To generate high-quality, project-specific speech scripts, the system needs to analyze your repository contents and code structures first.
                </p>
                
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                  {!hasAnalysis && (
                    <Link
                      to={`/project/${project.id}/report`}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-6 rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.25)] flex items-center gap-2"
                    >
                      <Sparkles className="h-3.5 w-3.5 fill-white" />
                      <span>Run Project Analysis</span>
                    </Link>
                  )}
                  {!hasWalkthrough && (
                    <Link
                      to={`/project/${project.id}/explanation`}
                      className="bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 font-semibold text-xs py-3 px-6 rounded-xl transition-all flex items-center gap-2"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                      <span>Generate Code Walkthrough</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              /* Core Script Generator Workspace */
              project && (
                <div className="space-y-6">
                  
                  {/* Select Script Type Panel */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-white">Choose Speech / Presentation Script Type</label>
                        <p className="text-[10px] text-slate-500">Select the length or section of script you want to prepare</p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                        <select
                          value={selectedType}
                          onChange={(e) => {
                            setSelectedType(e.target.value);
                            setCopied(false);
                          }}
                          disabled={generating}
                          className="bg-slate-900 border border-white/10 rounded-xl text-xs px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium md:w-72"
                        >
                          {scriptTypes.map((t, idx) => (
                            <option key={idx} value={t}>{t}</option>
                          ))}
                        </select>

                        <button
                          onClick={() => {
                            if (activeScript) {
                              setShowConfirmModal(true);
                            } else {
                              handleGenerateScript();
                            }
                          }}
                          disabled={generating}
                          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs py-3 px-5 rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] flex items-center justify-center gap-2"
                        >
                          {generating ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Generating...</span>
                            </>
                          ) : (
                            <>
                              {activeScript ? <RefreshCw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-white" />}
                              <span>{activeScript ? 'Regenerate Script' : 'Generate Script'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Script Display Content */}
                  {generating ? (
                    <div className="glass-panel p-8 rounded-2xl border border-indigo-500/20 text-center py-20 space-y-4 animate-pulse">
                      <Loader2 className="w-12 h-12 border-4 border-indigo-500 border-t-transparent text-indigo-500 rounded-full animate-spin mx-auto" />
                      <h3 className="text-base font-bold text-white">Formulating Presentation Script</h3>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                        Structuring spoken speech notes matching your technology stack, folders architecture, and codebase details. Activating pacing guides...
                      </p>
                    </div>
                  ) : activeScript ? (
                    <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-6 shadow-xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
                      
                      {/* Top Action Ribbon */}
                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-indigo-400" />
                          <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded font-semibold">
                            Est. Pacing: {activeScript.duration}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleCopyScript(activeScript.script_content)}
                            className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg border border-white/5 transition-all"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy Text</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => window.print()}
                            className="text-xs text-indigo-355 hover:text-white flex items-center gap-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-2 rounded-lg border border-indigo-500/20 transition-all"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Export PDF</span>
                          </button>

                          <button
                            onClick={() => handleDownloadTxt(activeScript)}
                            className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg border border-white/5 transition-all"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Download TXT</span>
                          </button>
                        </div>
                      </div>

                      {/* Script Display Container */}
                      <div className="bg-slate-950/60 p-6 rounded-xl border border-white/5 select-text overflow-y-auto max-h-[550px] leading-relaxed text-slate-200 text-sm font-light whitespace-pre-line">
                        {activeScript.script_content}
                      </div>

                      {/* Speaking Coaching Box */}
                      <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 flex items-start gap-3">
                        <Sparkles className="h-5 w-5 text-indigo-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-white">Presentation Coaching Advice</h4>
                          <p className="text-[11px] text-slate-400 leading-normal">
                            This script is drafted using conversational English to make it simple to memorize and speak. Practice reciting it aloud, maintain eye contact with examiners, and slide-transition at natural check-points.
                          </p>
                        </div>
                      </div>

                    </div>
                  ) : (
                    /* Script Not Generated Yet */
                    <div className="glass-panel p-12 rounded-3xl border border-white/5 text-center space-y-4">
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mx-auto border border-indigo-500/20">
                        <FileText className="h-6 w-6 text-indigo-400" />
                      </div>
                      <h3 className="text-base font-bold text-white">Ready to Generate Script</h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        No script has been generated yet for **"{selectedType}"**. Click the "Generate Script" button above to formulate it with AI.
                      </p>
                    </div>
                  )}

                </div>
              )
            )}

            {/* Confirmation Modal */}
            {showConfirmModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
                <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/10 space-y-6 text-center shadow-2xl">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto">
                    <AlertTriangle className="h-6 w-6 text-amber-400" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-white">Regenerate Script?</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Are you sure you want to regenerate this presentation script? This will overwrite your existing script.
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
                        handleGenerateScript();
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
        </main>
      </div>
    </div>
  );
};

export default PresentationScriptPage;
