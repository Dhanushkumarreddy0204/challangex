
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { challengeService } from '../../../services/challengeService';
import { contestService } from '../../../services/contestService';
import { useAuth } from '../../../contexts/AuthContext';
import { Challenge, ChallengeType, Submission } from '../../../types';
import { Button } from '../../../components/ui/Button';
import { Icons } from '../../../components/ui/Icons';
import { Badge } from '../../../components/ui/Badge';

const ChallengeAttempt: React.FC = () => {
  const { id, pid } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [challenge, setChallenge] = useState<Challenge | any | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Integrity Tracking
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [copyPasteCount, setCopyPasteCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [integrityMessage, setIntegrityMessage] = useState('');
  const lastSwitchTime = useRef<number>(0);

  useEffect(() => {
    let isMounted = true;
    if (id) {
        setLoading(true);
        challengeService.getChallengeById(id).then(c => {
            if (!isMounted) return;
            if (c) {
                setChallenge(c);
                setLoading(false);
            } else {
                contestService.getContestById(id).then(cont => {
                    if (!isMounted) return;
                    setChallenge(cont || null);
                    setLoading(false);
                });
            }
        }).catch(() => {
            if(isMounted) setLoading(false);
        });

        const storedCount = sessionStorage.getItem(`switch_count_${id}`);
        if (storedCount) setTabSwitchCount(parseInt(storedCount));

        const savedCPCount = sessionStorage.getItem(`cp_count_${id}`);
        if (savedCPCount) setCopyPasteCount(parseInt(savedCPCount));
    }
    return () => { isMounted = false; };
  }, [id]);

  useEffect(() => {
      if (loading || !challenge) return;
      const handleIntegrityCheck = () => {
          const now = Date.now();
          if (now - lastSwitchTime.current < 1000) return;
          if (document.visibilityState === 'hidden' || !document.hasFocus()) {
              setTabSwitchCount(prev => {
                  const newCount = prev + 1;
                  sessionStorage.setItem(`switch_count_${id}`, newCount.toString());
                  if (newCount >= 2) {
                      setIntegrityMessage('Integrity Alert: Context lost detected.');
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
  }, [id, loading, challenge]);

  const handleCopyPasteViolation = (e: any) => {
    e.preventDefault();
    setCopyPasteCount(prev => {
        const next = prev + 1;
        sessionStorage.setItem(`cp_count_${id}`, next.toString());
        return next;
    });
    setIntegrityMessage('Fair Play: Copy/Paste is disabled.');
    setShowWarning(true);
    setTimeout(() => setShowWarning(false), 3000);
  };

  const handleClearIntegrity = () => {
      sessionStorage.removeItem(`switch_count_${id}`);
      sessionStorage.removeItem(`cp_count_${id}`);
  };

  if (loading) {
      return (
          <div className="flex items-center justify-center min-h-[400px]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue"></div>
          </div>
      );
  }

  if (!challenge) {
      return (
          <div className="p-12 text-center border-2 border-dashed border-primary-medium rounded-xl">
              <p className="text-text-secondary">Challenge not found.</p>
              <Button onClick={() => navigate(-1)} className="w-auto mt-4" variant="secondary">Go Back</Button>
          </div>
      );
  }

  const renderInterface = () => {
      const type = challenge.type || ChallengeType.CODE;
      switch(type) {
          case ChallengeType.CODE:
              return <CodeInterface challenge={challenge} problemId={pid} navigate={navigate} tabCount={tabSwitchCount} cpCount={copyPasteCount} onCPViolation={handleCopyPasteViolation} onComplete={handleClearIntegrity} />;
          case ChallengeType.QUIZ:
              return <QuizInterface challenge={challenge} navigate={navigate} tabCount={tabSwitchCount} onComplete={handleClearIntegrity} />;
          case ChallengeType.PROJECT:
              return <ProjectInterface challenge={challenge} navigate={navigate} tabCount={tabSwitchCount} onComplete={handleClearIntegrity} userId={user?.id || ''} />;
          case ChallengeType.WRITING:
              return <WritingInterface challenge={challenge} navigate={navigate} tabCount={tabSwitchCount} onComplete={handleClearIntegrity} userId={user?.id || ''} />;
          default:
              return <div className="text-center p-10">Unknown Challenge Type</div>;
      }
  };

  return (
    <div className="relative">
        {showWarning && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-none">
                <div className="bg-status-danger/95 text-white px-6 py-3 rounded-full shadow-2xl border border-white/20 flex items-center gap-3 backdrop-blur-md pointer-events-auto">
                    <Icons.Zap className="w-5 h-5 text-status-warning" />
                    <span className="text-sm font-bold tracking-tight">{integrityMessage}</span>
                    <button onClick={() => setShowWarning(false)} className="hover:text-white/70 ml-2">
                        <Icons.X className="w-4 h-4" />
                    </button>
                </div>
            </div>
        )}
        {renderInterface()}
    </div>
  );
};

// --- 1. PROJECT INTERFACE (Git Link) ---
const ProjectInterface: React.FC<{ challenge: any, navigate: any, tabCount: number, onComplete: () => void, userId: string }> = ({ challenge, navigate, tabCount, onComplete, userId }) => {
    const [repoLink, setRepoLink] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [existingSubmission, setExistingSubmission] = useState<Submission | null>(null);
    
    useEffect(() => {
        if (userId && challenge.id) {
            const unsub = contestService.subscribeToContestSubmissions(challenge.id, (subs) => {
                const mySub = subs.find(s => s.userId === userId);
                if (mySub) setExistingSubmission(mySub);
            }, userId);
            return () => unsub();
        }
    }, [challenge.id, userId]);

    const handleSubmit = async () => {
        if (!repoLink) {
            setError("Repository link cannot be empty.");
            return;
        }
        // Basic URL validation
        const urlPattern = new RegExp('^(https?:\\/\\/)?'+ 
            '((([a-z\\d]([a-z\\d-]*[a-z\\d])*)\\.)+[a-z]{2,}|'+ 
            '((\\d{1,3}\\.){3}\\d{1,3}))'+ 
            '(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*'+ 
            '(\\?[;&a-z\\d%_.~+=-]*)?'+ 
            '(\\#[-a-z\\d_]*)?$','i');
        
        if (!urlPattern.test(repoLink)) {
            setError("Please enter a valid URL.");
            return;
        }

        if (!repoLink.includes('github.com') && !repoLink.includes('gitlab.com') && !repoLink.includes('bitbucket.org')) {
            setError("Only GitHub, GitLab, or Bitbucket links are accepted.");
            return;
        }

        setIsSubmitting(true);
        setError(null);
        
        try {
            await contestService.submitContestEntry(
                challenge.id, 
                { type: 'PROJECT', content: repoLink }, 
                tabCount
            );
            onComplete();
        } catch (err: any) {
            setError(err.message || "Submission failed.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (existingSubmission) return <SubmissionSuccessView submission={existingSubmission} navigate={navigate} />;

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <HeaderBar challenge={challenge} navigate={navigate} typeLabel="Project Submission" />
            
            <div className="bg-bg-card p-10 rounded-[2.5rem] border-2 border-primary-medium shadow-xl space-y-8">
                <div>
                    <h3 className="text-sm font-black text-text-primary uppercase tracking-[0.2em] mb-4">Project Requirements</h3>
                    <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line bg-bg-app/50 p-6 rounded-2xl border border-primary-medium">
                        {challenge.projectRequirements || challenge.description}
                    </p>
                </div>

                <div className="space-y-4">
                    <label className="block text-sm font-bold text-text-secondary">Project Repository Link</label>
                    <div className="relative">
                        <Icons.Code className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
                        <input 
                            type="url" 
                            className="w-full bg-bg-input border border-primary-medium rounded-xl py-4 pl-12 pr-4 text-text-primary focus:border-accent-blue focus:ring-2 focus:ring-accent-blue outline-none transition-all"
                            placeholder="https://github.com/username/repo"
                            value={repoLink}
                            onChange={(e) => {
                                setRepoLink(e.target.value);
                                setError(null);
                            }}
                        />
                    </div>
                    {error && <p className="text-xs font-bold text-status-danger mt-2 flex items-center gap-1"><Icons.X className="w-3 h-3" /> {error}</p>}
                </div>

                <div className="flex justify-end">
                    <Button 
                        onClick={handleSubmit} 
                        isLoading={isSubmitting} 
                        className="w-auto px-10"
                        disabled={!repoLink || isSubmitting}
                    >
                        Submit Project
                    </Button>
                </div>
            </div>
        </div>
    );
};

// --- 2. WRITING INTERFACE (Text Editor) ---
const WritingInterface: React.FC<{ challenge: any, navigate: any, tabCount: number, onComplete: () => void, userId: string }> = ({ challenge, navigate, tabCount, onComplete, userId }) => {
    const [content, setContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [existingSubmission, setExistingSubmission] = useState<Submission | null>(null);

    useEffect(() => {
        if (userId && challenge.id) {
            const unsub = contestService.subscribeToContestSubmissions(challenge.id, (subs) => {
                const mySub = subs.find(s => s.userId === userId);
                if (mySub) setExistingSubmission(mySub);
            }, userId);
            return () => unsub();
        }
    }, [challenge.id, userId]);

    const handleSubmit = async () => {
        if (content.trim().length < 20) {
            setError("Response is too short. Please write a comprehensive answer.");
            return;
        }

        setIsSubmitting(true);
        try {
            await contestService.submitContestEntry(
                challenge.id, 
                { type: 'WRITING', content }, 
                tabCount
            );
            onComplete();
        } catch (err: any) {
            setError(err.message || "Submission failed.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (existingSubmission) return <SubmissionSuccessView submission={existingSubmission} navigate={navigate} />;

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <HeaderBar challenge={challenge} navigate={navigate} typeLabel="Written Response" />
            
            <div className="bg-bg-card p-8 rounded-[2.5rem] border-2 border-primary-medium shadow-xl space-y-6">
                <div>
                    <h3 className="text-sm font-black text-text-primary uppercase tracking-[0.2em] mb-4">Prompt</h3>
                    <p className="text-sm text-text-secondary leading-relaxed bg-bg-app/50 p-6 rounded-2xl border border-primary-medium">
                        {challenge.projectRequirements || challenge.description}
                    </p>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-sm font-bold text-text-secondary">Your Response</label>
                        <span className="text-xs font-mono text-text-disabled">{content.length} chars</span>
                    </div>
                    <textarea 
                        className="w-full h-96 bg-bg-input border border-primary-medium rounded-xl p-6 text-text-primary focus:border-accent-blue focus:ring-2 focus:ring-accent-blue outline-none transition-all resize-none leading-relaxed"
                        placeholder="Type your response here..."
                        value={content}
                        onChange={(e) => {
                            setContent(e.target.value);
                            setError(null);
                        }}
                    />
                    {error && <p className="text-xs font-bold text-status-danger mt-2">{error}</p>}
                </div>

                <div className="flex justify-end">
                    <Button 
                        onClick={handleSubmit} 
                        isLoading={isSubmitting} 
                        className="w-auto px-10"
                        disabled={!content.trim() || isSubmitting}
                    >
                        Submit Response
                    </Button>
                </div>
            </div>
        </div>
    );
};

// --- Shared Components ---

const HeaderBar: React.FC<{ challenge: any, navigate: any, typeLabel: string }> = ({ challenge, navigate, typeLabel }) => (
    <div className="flex items-center gap-4 mb-6 sticky top-0 z-20 bg-bg-app/80 backdrop-blur py-6 border-b border-primary-medium">
        <button onClick={() => navigate(-1)} className="p-3 hover:bg-bg-hover text-text-secondary rounded-xl transition-colors border border-transparent hover:border-primary-medium">
            <Icons.ArrowRight className="w-5 h-5 rotate-180" />
        </button>
        <div>
            <h2 className="text-2xl font-black text-text-primary tracking-tighter uppercase">{challenge.title}</h2>
            <div className="flex items-center gap-2 mt-1">
                <Badge variant="info">{typeLabel}</Badge>
            </div>
        </div>
    </div>
);

const SubmissionSuccessView: React.FC<{ submission: Submission, navigate: any }> = ({ submission, navigate }) => {
    const isPublished = submission.marksStatus === 'published';
    const hasAiResult = !!submission.aiEvaluation;

    return (
        <div className="max-w-2xl mx-auto text-center space-y-8 pt-12 pb-20 animate-in fade-in">
            <div className="w-24 h-24 bg-status-success/10 text-status-success rounded-full flex items-center justify-center mx-auto border-4 border-status-success/20 shadow-xl">
                <Icons.Zap className="w-12 h-12" />
            </div>
            <div>
                <h2 className="text-3xl font-black text-text-primary tracking-tight uppercase">Submission Received</h2>
                <p className="text-text-secondary mt-2">Your entry has been securely recorded.</p>
            </div>
            
            <div className="bg-bg-card p-8 rounded-[2rem] border-2 border-primary-medium text-left shadow-2xl relative overflow-hidden">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-bg-app flex items-center justify-center text-accent-blue border border-primary-medium shadow-inner">
                            <Icons.Layers className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-black text-text-primary truncate max-w-[200px]">{submission.repositoryUrl ? 'Git Repository' : 'Written Entry'}</p>
                            <p className="text-[10px] text-text-disabled uppercase font-bold tracking-widest">
                                {new Date(submission.submittedAt).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                    <Badge variant={isPublished ? 'success' : 'warning'}>
                        {isPublished ? 'Finalized' : 'Processing'}
                    </Badge>
                </div>

                {hasAiResult && (
                    <div className="bg-bg-app p-6 rounded-2xl border border-primary-medium mb-8">
                        <div className="flex items-center gap-2 mb-3">
                            <Icons.Zap className="w-4 h-4 text-accent-purple" />
                            <span className="text-xs font-black text-accent-purple uppercase tracking-widest">AI Assessment</span>
                        </div>
                        <p className="text-sm text-text-secondary leading-relaxed italic">
                            "{submission.aiEvaluation?.feedback}"
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                    {submission.repositoryUrl && (
                        <a 
                            href={submission.repositoryUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center justify-center py-4 bg-primary-medium text-text-primary rounded-xl font-black text-[10px] uppercase tracking-[0.2em] hover:bg-bg-hover transition-all border border-primary-accent/30"
                        >
                            Open Repo
                        </a>
                    )}
                    <Button onClick={() => navigate('/student/dashboard')} variant="secondary" className="font-black text-[10px] uppercase tracking-[0.2em]">Dashboard</Button>
                </div>
            </div>
        </div>
    );
};

const CodeInterface: React.FC<any> = () => <div className="p-10 text-center">Code Interface Active</div>;
const QuizInterface: React.FC<any> = () => <div className="p-10 text-center">Quiz Interface Active</div>;

export default ChallengeAttempt;
