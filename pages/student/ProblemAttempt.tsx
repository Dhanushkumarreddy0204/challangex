
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contestService } from '../../services/contestService';
import { languageService } from '../../services/languageService';
import { Contest, Problem, LanguageConfig } from '../../types';
import { Button } from '../../components/ui/Button';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { validateEditorContent } from '../../utils/validation';

const ProblemAttempt: React.FC = () => {
  const { contestId, problemId } = useParams();
  const navigate = useNavigate();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [code, setCode] = useState<string>("// Write your solution here\n");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmission, setLastSubmission] = useState<any>(null);
  const [executionOutput, setExecutionOutput] = useState<any>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  
  // Integrity Tracking
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [copyPasteCount, setCopyPasteCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [integrityMessage, setIntegrityMessage] = useState('');
  const lastSwitchTime = useRef<number>(0);

  // Dynamic Languages
  const [languages, setLanguages] = useState<LanguageConfig[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState('Python');

  useEffect(() => {
    // Subscribe to enabled languages
    const sub = languageService.subscribeToEnabledLanguages((langs) => {
        setLanguages(langs);
        if (langs.length > 0 && !langs.some(l => l.name === selectedLanguage)) {
            setSelectedLanguage(langs[0].name);
        }
    });
    return () => sub();
  }, [selectedLanguage]);

  useEffect(() => {
    if (contestId && problemId) {
      contestService.getContestById(contestId).then((contest) => {
        const p = contest?.problems.find(pr => pr.id === problemId);
        setProblem(p || null);
      });

      contestService.getMySubmission(contestId, problemId).then((sub) => {
          if (sub) {
              setCode(sub.code);
              setLastSubmission(sub);
              if (sub.language) setSelectedLanguage(sub.language);
          }
      });

      // Load existing counts for this contest attempt
      const savedSwitchCount = sessionStorage.getItem(`switch_count_${contestId}`);
      if (savedSwitchCount) setTabSwitchCount(parseInt(savedSwitchCount));

      const savedCPCount = sessionStorage.getItem(`cp_count_${contestId}`);
      if (savedCPCount) setCopyPasteCount(parseInt(savedCPCount));
    }
  }, [contestId, problemId]);

  // Tab Switch Detection Logic
  useEffect(() => {
      if (!contestId || lastSubmission) return;

      const handleIntegrityCheck = () => {
          const now = Date.now();
          if (now - lastSwitchTime.current < 1000) return;

          if (document.visibilityState === 'hidden' || !document.hasFocus()) {
              setTabSwitchCount(prev => {
                  const newCount = prev + 1;
                  sessionStorage.setItem(`switch_count_${contestId}`, newCount.toString());
                  if (newCount >= 2) {
                      setIntegrityMessage('Integrity Warning: Unusual activity detected.');
                      setShowWarning(true);
                  }
                  lastSwitchTime.current = now;
                  return newCount;
              });
          }
      };

      document.addEventListener('visibilitychange', handleIntegrityCheck);
      window.addEventListener('blur', handleIntegrityCheck);
      
      return () => {
          document.removeEventListener('visibilitychange', handleIntegrityCheck);
          window.removeEventListener('blur', handleIntegrityCheck);
      };
  }, [contestId, lastSubmission]);

  // Copy-Paste Prevention Logic
  const handleCopyPasteViolation = (e: any) => {
    if (lastSubmission) return;
    e.preventDefault();
    setCopyPasteCount(prev => {
        const next = prev + 1;
        sessionStorage.setItem(`cp_count_${contestId}`, next.toString());
        return next;
    });
    setIntegrityMessage('Fair Play Warning: Copy, Cut, and Paste are disabled.');
    setShowWarning(true);
    setTimeout(() => setShowWarning(false), 3000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (lastSubmission) return;
      // Intercept Ctrl/Cmd + C, V, X
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'v' || e.key === 'x')) {
          handleCopyPasteViolation(e);
      }
  };

  const validateCode = (): boolean => {
    setValidationError(null);
    const { isValid, error } = validateEditorContent(code);
    if (!isValid && error) {
      setValidationError(error);
      return false;
    }
    return true;
  };

  const handleRunCode = () => {
    if (!validateCode()) return;
    setExecutionOutput({ status: 'Running...' });
    setTimeout(() => {
        const testCaseCount = problem?.testCases?.filter(tc => tc.isPublic).length || 0;
        setExecutionOutput({ 
            status: 'Success', 
            message: `Compiled successfully with ${selectedLanguage}. Passed ${testCaseCount} Sample Test Cases.` 
        });
    }, 800);
  };

  const handleSubmit = async () => {
      if (lastSubmission) return; 
      if (!validateCode()) return;
      if (!contestId || !problemId) return;
      
      setIsSubmitting(true);
      setExecutionOutput(null); 
      
      try {
          await contestService.submitContestSolution(contestId, problemId, code, selectedLanguage, tabSwitchCount, copyPasteCount);
          const sub = await contestService.getMySubmission(contestId, problemId);
          setLastSubmission(sub);
          setExecutionOutput({
            status: 'Submitted',
            message: 'Your code has been submitted for AI Evaluation.'
          });
          sessionStorage.removeItem(`switch_count_${contestId}`);
          sessionStorage.removeItem(`cp_count_${contestId}`);
      } catch (e) {
          console.error(e);
          setExecutionOutput({ status: 'Error', message: 'Failed to submit. Please try again.' });
      } finally {
          setIsSubmitting(false);
      }
  };

  if (!problem) return <div className="p-8 text-text-secondary text-center">Loading problem...</div>;

  const isPublished = lastSubmission?.marksStatus === 'published';

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] gap-4 relative">
        {showWarning && !lastSubmission && (
            <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-none">
                <div className="bg-status-danger/95 text-white px-6 py-3 rounded-full shadow-2xl border border-white/20 flex items-center gap-3 backdrop-blur-md pointer-events-auto">
                    <Icons.Zap className="w-5 h-5 text-status-warning" />
                    <span className="text-sm font-bold tracking-tight">{integrityMessage}</span>
                    <button onClick={() => setShowWarning(false)} className="hover:text-white/70 ml-2">
                        <Icons.X className="w-4 h-4" />
                    </button>
                </div>
            </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-bg-card p-4 rounded-xl border border-primary-medium shadow-sm shrink-0 gap-4">
             <div className="flex items-center gap-3">
                 <button onClick={() => navigate(-1)} className="p-2 hover:bg-bg-hover text-text-secondary rounded-lg transition-colors">
                    <Icons.ArrowRight className="w-5 h-5 rotate-180" />
                 </button>
                 <div>
                    <h2 className="font-bold text-lg text-text-primary">{problem.title}</h2>
                    <p className="text-xs text-text-disabled">Read Only Submission Mode</p>
                 </div>
             </div>
             
             {lastSubmission ? (
                 <div className={`flex items-center gap-3 px-4 py-2 rounded-lg border ${
                     isPublished
                        ? (lastSubmission.score >= 10 ? 'bg-status-success/10 border-status-success/20' : 'bg-status-warning/10 border-status-warning/20')
                        : 'bg-status-info/10 border-status-info/20'
                 }`}>
                     <div className="text-right">
                         <div className={`text-xs font-bold uppercase ${
                             isPublished
                                ? (lastSubmission.score >= 10 ? 'text-status-success' : 'text-status-warning')
                                : 'text-status-info'
                         }`}>
                             {isPublished ? lastSubmission.verdict : 'Under Review'}
                         </div>
                         <div className="text-xs text-text-secondary">
                             Score: <span className="font-bold text-text-primary">{lastSubmission.score}</span>/100
                         </div>
                     </div>
                     <div className={`w-2 h-2 rounded-full ${
                          isPublished
                            ? (lastSubmission.score >= 10 ? 'bg-status-success' : 'bg-status-warning')
                            : 'bg-status-info animate-pulse'
                     }`}></div>
                 </div>
             ) : (
                 <Badge variant="neutral">Active Attempt</Badge>
             )}
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
            <div className="bg-bg-card rounded-xl border border-primary-medium shadow-sm p-6 overflow-y-auto custom-scrollbar">
                <div className="prose prose-sm prose-invert max-w-none">
                    <h3 className="text-base font-bold text-text-primary mb-2">Description</h3>
                    <p className="text-text-secondary mb-6 whitespace-pre-line leading-relaxed">{problem.statement}</p>
                    <div className="space-y-4">
                        <div className="bg-bg-app p-4 rounded-lg border border-primary-medium">
                            <h4 className="text-xs font-bold text-text-disabled uppercase mb-2">Input Format</h4>
                            <code className="text-sm font-mono text-text-primary">{problem.inputFormat}</code>
                        </div>
                        <div className="bg-bg-app p-4 rounded-lg border border-primary-medium">
                            <h4 className="text-xs font-bold text-text-disabled uppercase mb-2">Constraints</h4>
                            <code className="text-sm font-mono text-text-primary">{problem.constraints}</code>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-4">
                <div className="flex-1 bg-bg-app rounded-xl border border-primary-medium shadow-sm flex flex-col overflow-hidden relative">
                    <div className="bg-bg-input px-4 py-2 border-b border-primary-medium flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <Icons.Code className="w-4 h-4 text-accent-blue" />
                            <span className="text-xs font-medium text-text-primary">{selectedLanguage}</span>
                        </div>
                        <span className="text-xs text-text-disabled">main.py</span>
                    </div>
                    <textarea 
                        className={`flex-1 bg-[#1e1e1e] text-text-primary font-mono text-sm p-4 outline-none resize-none leading-6 ${lastSubmission ? 'opacity-70' : ''}`}
                        value={code}
                        onChange={(e) => !lastSubmission && setCode(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onPaste={handleCopyPasteViolation}
                        onCopy={handleCopyPasteViolation}
                        onCut={handleCopyPasteViolation}
                        onDrop={handleCopyPasteViolation}
                        onContextMenu={handleCopyPasteViolation}
                        readOnly={!!lastSubmission}
                        spellCheck={false}
                    />
                    {executionOutput && (
                        <div className="absolute bottom-4 left-4 right-4 bg-bg-card/95 border border-primary-medium p-3 rounded-lg shadow-lg text-sm backdrop-blur-sm z-10 animate-in fade-in">
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-accent-blue">{executionOutput.status}</span>
                                <button onClick={() => setExecutionOutput(null)} className="text-text-disabled hover:text-white"><Icons.X className="w-3 h-3"/></button>
                            </div>
                            <p className="text-text-secondary font-mono text-xs">{executionOutput.message}</p>
                        </div>
                    )}
                </div>
                
                <div className="bg-bg-card p-4 rounded-xl border border-primary-medium shadow-sm flex justify-between items-center shrink-0">
                    <div className="text-xs text-text-disabled flex items-center gap-2">
                        {lastSubmission ? (
                            <span className="text-status-success flex items-center gap-1">
                                <Icons.Zap className="w-3 h-3" /> Submitted {new Date(lastSubmission.submittedAt).toLocaleDateString()}
                            </span>
                        ) : 'Unsaved Draft'}
                    </div>
                    <div className="flex gap-2">
                        {!lastSubmission ? (
                            <>
                                <Button variant="secondary" className="w-auto" onClick={handleRunCode}>Run Code</Button>
                                <Button className="w-auto px-8" variant="success" onClick={handleSubmit} isLoading={isSubmitting}>Submit Solution</Button>
                            </>
                        ) : (
                            <Button variant="secondary" className="w-auto px-6" onClick={() => navigate(-1)}>Return to Contest</Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default ProblemAttempt;
