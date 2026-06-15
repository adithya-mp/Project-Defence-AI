import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  Code, 
  Folder, 
  FileCode, 
  CheckCircle, 
  Terminal, 
  Sparkles, 
  Copy, 
  Check, 
  RefreshCw, 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  AlertTriangle,
  ArrowLeft,
  ListTodo,
  HelpCircle,
  Play,
  Download
} from 'lucide-react';

const CodeExplanationPage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [explanations, setExplanations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const showToast = useToast();
  
  // Generation states
  const [generating, setGenerating] = useState(false);
  const [generatingFile, setGeneratingFile] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [expandedFile, setExpandedFile] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    const fetchProjectAndExplanations = async () => {
      try {
        setLoading(true);
        // Fetch project metadata
        const projData = await ApiService.get(`/repo/projects/${id}`);
        setProject(projData);
        localStorage.setItem('activeProjectId', id);

        // Fetch explanations
        const expData = await ApiService.get(`/repo/projects/${id}/important-files`);
        setExplanations(expData);
        
        if (expData.length > 0) {
          // Open the first file by default
          setExpandedFile(expData[0].file_path);
        }
      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to fetch code explanations');
      } finally {
        setLoading(false);
      }
    };

    fetchProjectAndExplanations();
  }, [id]);

  const handleGenerateWalkthrough = async (forceRegenerate = false) => {
    try {
      setGenerating(true);
      setError('');
      
      // 1. Generate/retrieve the file list in presentation order
      const data = await ApiService.post(`/repo/projects/${id}/important-files/generate${forceRegenerate ? '?regenerate=true' : ''}`);
      setExplanations(data);
      if (data.length > 0) {
        setExpandedFile(data[0].file_path);
      }

      // 2. Sequentially explain each file that doesn't have an explanation yet
      for (let i = 0; i < data.length; i++) {
        const file = data[i];
        if (forceRegenerate || !file.explanation) {
          setGeneratingFile(file.file_path);
          const updated = await ApiService.post(`/repo/code/${id}/explain-file`, {
            file_path: file.file_path
          });
          setExplanations(prev => prev.map(f => f.file_path === file.file_path ? updated : f));
        }
      }
      showToast('AI walkthrough generated successfully!', 'success');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to generate code walkthrough. Check your GEMINI_API_KEY environment config.');
      showToast('Failed to generate walkthrough.', 'error');
    } finally {
      setGenerating(false);
      setGeneratingFile('');
    }
  };

  const handleRegenerateFile = async (filePath) => {
    try {
      setGeneratingFile(filePath);
      const updated = await ApiService.post(`/repo/code/${id}/explain-file`, {
        file_path: filePath
      });
      setExplanations(prev => prev.map(f => f.file_path === filePath ? updated : f));
      setExpandedFile(filePath);
      showToast(`Analysis for ${filePath.split('/').pop()} completed!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to explain file.', 'error');
    } finally {
      setGeneratingFile('');
    }
  };

  const handleCopyText = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleDownloadTxt = () => {
    if (explanations.length === 0) return;
    let textContent = `CODE WALKTHROUGH REPORT - ${project?.project_name || 'Project'}\n`;
    textContent += `==================================================\n\n`;
    explanations.forEach((file, idx) => {
      textContent += `${idx + 1}. FILE: ${file.file_path}\n`;
      textContent += `--------------------------------------------------\n`;
      textContent += `Purpose:\n${file.file_purpose || 'N/A'}\n\n`;
      textContent += `Explanation:\n${file.explanation || 'N/A'}\n\n`;
      textContent += `Presentation Script:\n"${file.presentation_script || 'N/A'}"\n\n`;
      textContent += `Viva Questions:\n${file.viva_questions || 'N/A'}\n\n`;
      textContent += `==================================================\n\n`;
    });

    const element = document.createElement("a");
    const file = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${project?.project_name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_walkthrough.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Walkthrough TXT download started!', 'success');
  };

  const getCategoryBadgeColor = (filePath) => {
    const ext = filePath.split('.').pop().toLowerCase();
    if (ext === 'py') return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    if (ext === 'js' || ext === 'jsx') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    if (ext === 'ts' || ext === 'tsx') return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
    if (ext === 'json') return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
    if (ext === 'db' || ext === 'sqlite') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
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
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="glass-panel p-5 rounded-2xl border border-white/5 h-20 flex justify-between items-center">
                  <div className="flex items-center space-x-3 w-2/3">
                    <div className="w-6 h-6 rounded-full bg-slate-900 flex-shrink-0"></div>
                    <div className="space-y-2 w-full">
                      <div className="h-3 w-1/3 bg-slate-800 rounded-full"></div>
                      <div className="h-3.5 w-2/3 bg-slate-850 rounded-full"></div>
                    </div>
                  </div>
                  <div className="h-6 w-16 bg-slate-850 rounded"></div>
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
          <div className="max-w-4xl mx-auto space-y-8">
            
            {/* Header */}
            {project && (
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 gap-4">
                <div>
                  <div className="flex items-center space-x-2 bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full text-xs font-semibold w-max mb-2 border border-indigo-500/20">
                    <Code className="h-3.5 w-3.5" />
                    <span>Important Files & Walkthrough</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    Code Walkthrough
                  </h1>
                  <p className="text-slate-400 text-xs mt-1.5 flex items-center gap-1.5">
                    <span>Project:</span>
                    <Link to={`/project/${project.id}/report`} className="text-indigo-400 hover:underline">
                      {project.project_name}
                    </Link>
                  </p>
                </div>
                
                {explanations.length > 0 && !generating && (
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                      <span>Regenerate Walkthrough</span>
                    </button>

                    <button
                      onClick={() => window.print()}
                      className="flex items-center space-x-2 bg-indigo-650 hover:bg-indigo-600 text-white text-xs px-4 py-2.5 rounded-xl font-semibold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export PDF</span>
                    </button>

                    <button
                      onClick={handleDownloadTxt}
                      className="flex items-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-400" />
                      <span>Download TXT</span>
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

            {/* Sequential Generation Status Overlay */}
            {generating && (
              <div className="glass-panel p-6 rounded-2xl border border-indigo-500/20 bg-indigo-950/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                    <span className="text-sm font-bold text-white">Analyzing Repository Code Walkthrough</span>
                  </div>
                  <span className="text-xs text-indigo-300">
                    {explanations.filter(f => f.explanation).length} of {explanations.length} files completed
                  </span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-white/5">
                  <div 
                    className="bg-indigo-500 h-full transition-all duration-500" 
                    style={{ width: `${(explanations.filter(f => f.explanation).length / explanations.length) * 100}%` }}
                  ></div>
                </div>
                {generatingFile && (
                  <p className="text-xs text-slate-400 font-mono truncate">
                    Analyzing file: <span className="text-indigo-300 font-semibold">{generatingFile}</span>
                  </p>
                )}
              </div>
            )}

            {/* Empty State / Trigger Walkthrough */}
            {explanations.length === 0 && !generating && (
              <div className="glass-panel py-16 px-4 rounded-3xl border border-white/5 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20">
                  <Sparkles className="h-8 w-8 text-indigo-400 fill-indigo-500/15" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Build Your Code Walkthrough Presentation</h3>
                <p className="text-slate-400 text-xs max-w-sm mx-auto mb-8 leading-relaxed">
                  Generate a presentation-ready walkthrough. We will find the most important code files in your codebase and construct viva-ready explanations.
                </p>
                <button
                  onClick={() => handleGenerateWalkthrough(false)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-6 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.25)] transition-all hover:-translate-y-0.5 flex items-center justify-center space-x-2"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  <span>Generate Code Walkthrough</span>
                </button>
              </div>
            )}

            {/* Explanations Accordion list */}
            {explanations.length > 0 && (
              <div className="space-y-4">
                {explanations.map((file, index) => {
                  const isExpanded = expandedFile === file.file_path;
                  const isExplaining = generatingFile === file.file_path;
                  
                  return (
                    <div 
                      key={file.id} 
                      className={`glass-panel rounded-2xl border transition-all duration-200 ${
                        isExpanded ? 'border-indigo-500/30 shadow-lg' : 'border-white/5 hover:border-white/10'
                      }`}
                    >
                      {/* Accordion Trigger Header */}
                      <div 
                        onClick={() => !generating && setExpandedFile(isExpanded ? '' : file.file_path)}
                        className="p-5 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center space-x-4 min-w-0 pr-4">
                          <span className="w-6 h-6 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center text-[10px] font-bold text-slate-400 flex-shrink-0">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <span className="text-sm font-semibold text-white font-mono truncate block max-w-md" title={file.file_path}>
                              {file.file_path}
                            </span>
                            <span className="text-[10px] text-slate-400 mt-1 block leading-relaxed font-light">
                              {file.importance_reason || "Selected for code explanation walkthrough."}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3.5 flex-shrink-0">
                          {/* File extension category badge */}
                          <span className={`border text-[9px] font-semibold px-2 py-0.5 rounded ${getCategoryBadgeColor(file.file_path)}`}>
                            {file.file_path.split('.').pop().toUpperCase()}
                          </span>

                          {/* Loading Status */}
                          {isExplaining && (
                            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                          )}

                          {file.explanation && !isExplaining && (
                            <CheckCircle className="w-4 h-4 text-emerald-400" />
                          )}

                          {!file.explanation && !isExplaining && !generating && (
                            <span className="text-[9px] bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded font-semibold">
                              Pending
                            </span>
                          )}

                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-slate-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-500" />
                          )}
                        </div>
                      </div>

                      {/* Accordion Content Body */}
                      {isExpanded && (
                        <div className="px-5 pb-6 pt-1 border-t border-white/5 space-y-6">
                          
                          {/* If not generated yet */}
                          {!file.explanation && !isExplaining && (
                            <div className="py-8 text-center bg-slate-900/40 rounded-xl border border-dashed border-white/5">
                              <Loader2 className="w-8 h-8 text-slate-500 mx-auto animate-pulse mb-3" />
                              <p className="text-xs text-slate-400 mb-4">No detailed walkthrough generated for this file yet.</p>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRegenerateFile(file.file_path);
                                }}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] px-4 py-2 rounded-lg transition-all"
                              >
                                Generate File Explanation
                              </button>
                            </div>
                          )}

                          {/* If currently explaining */}
                          {isExplaining && (
                            <div className="py-12 text-center flex flex-col items-center">
                              <Loader2 className="w-8 h-8 border-4 border-indigo-500 border-t-transparent text-indigo-500 rounded-full animate-spin mb-4" />
                              <h4 className="text-xs font-bold text-white mb-1">AI Generating Walkthrough Details...</h4>
                              <p className="text-[10px] text-slate-505 font-mono">Reading source code token streams and preparing scripts.</p>
                            </div>
                          )}

                          {/* Render Full Explanations */}
                          {file.explanation && !isExplaining && (
                            <div className="space-y-6 animate-fade-in">
                              
                              {/* 1. File Purpose */}
                              <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 space-y-2">
                                <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                                  <BookOpen className="h-3.5 w-3.5" />
                                  <span>General File Purpose</span>
                                </h4>
                                <p className="text-slate-200 text-xs font-light leading-relaxed">
                                  {file.file_purpose}
                                </p>
                              </div>

                              {/* 2. Detailed Structure / Walkthrough */}
                              <div className="space-y-2.5">
                                <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5 pl-0.5">
                                  <Terminal className="h-3.5 w-3.5" />
                                  <span>Logic Breakdown & Flow</span>
                                </h4>
                                <div className="text-slate-300 text-xs leading-relaxed font-light whitespace-pre-line bg-slate-950 p-5 rounded-xl border border-white/5 font-mono">
                                  {file.explanation}
                                </div>
                              </div>

                              {/* 3. Slide Presentation Script */}
                              <div className="glass-panel p-5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 relative group">
                                <div className="flex items-center justify-between border-b border-indigo-500/20 pb-3 mb-3">
                                  <h4 className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                                    <Sparkles className="h-3.5 w-3.5 fill-indigo-400/10 text-indigo-400" />
                                    <span>What to Say in Slide Presentation</span>
                                  </h4>
                                  <button
                                    onClick={() => handleCopyText(`script-${file.id}`, file.presentation_script)}
                                    className="text-[9px] text-indigo-300 hover:text-white flex items-center space-x-1 bg-white/5 hover:bg-white/10 px-2 py-1.5 rounded-lg border border-indigo-500/20 transition-all"
                                  >
                                    {copiedKey === `script-${file.id}` ? (
                                      <>
                                        <Check className="h-2.5 w-2.5 text-emerald-400" />
                                        <span className="text-emerald-400">Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-2.5 w-2.5" />
                                        <span>Copy Script</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <p className="text-slate-200 text-xs leading-relaxed italic bg-black/20 p-3.5 rounded-lg border border-white/5">
                                  "{file.presentation_script}"
                                </p>
                              </div>

                              {/* 4. Possible Examiner Viva Questions */}
                              <div className="bg-slate-900/60 p-5 rounded-xl border border-white/5 space-y-3">
                                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                                  <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <HelpCircle className="h-3.5 w-3.5" />
                                    <span>Possible Viva Examiner Questions</span>
                                  </h4>
                                  <button
                                    onClick={() => handleCopyText(`viva-${file.id}`, file.viva_questions)}
                                    className="text-[9px] text-slate-400 hover:text-white flex items-center space-x-1 bg-white/5 hover:bg-white/10 px-2 py-1.5 rounded-lg border border-white/5 transition-all"
                                  >
                                    {copiedKey === `viva-${file.id}` ? (
                                      <>
                                        <Check className="h-2.5 w-2.5 text-emerald-400" />
                                        <span className="text-emerald-400">Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-2.5 w-2.5" />
                                        <span>Copy Questions</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <div className="text-slate-300 text-xs leading-relaxed font-light whitespace-pre-line font-mono bg-slate-950/40 p-3.5 rounded-lg border border-white/5">
                                  {file.viva_questions}
                                </div>
                              </div>

                              {/* File-level Action Footer */}
                              <div className="flex justify-end pt-2">
                                <button
                                  onClick={() => handleRegenerateFile(file.file_path)}
                                  className="text-[10px] text-slate-400 hover:text-white flex items-center space-x-1 bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/5 transition-all"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  <span>Regenerate File Analysis</span>
                                </button>
                              </div>

                            </div>
                          )}

                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Confirmation Modal */}
            {showConfirmModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
                <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/10 space-y-6 text-center shadow-2xl">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto">
                    <AlertTriangle className="h-6 w-6 text-amber-400" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-white">Regenerate Walkthrough?</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Are you sure you want to regenerate all file walkthroughs? This will overwrite the existing AI summaries.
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
                        handleGenerateWalkthrough(true);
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

export default CodeExplanationPage;
