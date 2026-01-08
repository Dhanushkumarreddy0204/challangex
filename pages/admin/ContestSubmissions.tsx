
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contestService } from '../../services/contestService';
import { evaluationService } from '../../services/evaluationService';
import { Contest, Submission } from '../../types';
import { Button } from '../../components/ui/Button';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

const ContestSubmissions: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contest, setContest] = useState<Contest | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'audit' | 'leaderboard'>('audit');
  
  // Modal & Actions
  const [viewingSubmission, setViewingSubmission] = useState<Submission | null>(null);
  const [scoreInput, setScoreInput] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [isConfirmPublishOpen, setIsConfirmPublishOpen] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);
  const [isReEvaluating, setIsReEvaluating] = useState(false);

  useEffect(() => {
    if (id) {
        setLoading(true);
        contestService.getContestById(id).then(contestData => {
            setContest(contestData || null);
        });

        const unsubscribe = contestService.subscribeToContestSubmissions(id, (subsData) => {
            setSubmissions(subsData);
            setLoading(false);
        });

        return () => unsubscribe();
    }
  }, [id]);

  const rankedSubmissions = useMemo(() => {
      return evaluationService.calculateRankings(submissions);
  }, [submissions]);

  const handleOpenSubmission = (sub: Submission) => {
      setViewingSubmission(sub);
      setScoreInput(sub.score.toString());
  };

  const handleOverrideScore = async () => {
      if (!viewingSubmission) return;
      const newScore = parseInt(scoreInput);
      if (isNaN(newScore)) {
          setErrorModal("Please enter a valid numeric score.");
          return;
      }
      await contestService.publishSubmissionMark(viewingSubmission.id, newScore);
      setViewingSubmission(null);
  };

  const handleReEvaluate = async () => {
      if (!viewingSubmission || !id) return;
      
      // Determine content availability
      if (!viewingSubmission.submissionContent && !viewingSubmission.repositoryUrl) {
          setErrorModal("Cannot re-evaluate: No valid content found.");
          return;
      }

      setIsReEvaluating(true);
      try {
          await contestService.reEvaluateSubmission(viewingSubmission.id, id, viewingSubmission);
          setTimeout(() => {
             setViewingSubmission(null);
          }, 1000);
      } catch (e: any) {
          console.error(e);
          setErrorModal("Re-evaluation failed.");
      } finally {
          setIsReEvaluating(false);
      }
  };

  const handlePublishResults = async () => {
      if (!id) return;
      setIsConfirmPublishOpen(false);
      setIsPublishing(true);
      try {
          await contestService.publishContestResults(id, submissions);
          const updated = await contestService.getContestById(id);
          setContest(updated || null);
      } catch (e) {
          console.error(e);
          setErrorModal("Failed to publish results.");
      } finally {
          setIsPublishing(false);
      }
  };

  const getStatusBadge = (sub: Submission) => {
      if (sub.verdict === 'Pending') return <Badge variant="info">Pending</Badge>;
      if (sub.aiEvaluation?.status === 'NEEDS_REVIEW') return <Badge variant="warning">Needs Review</Badge>;
      if (sub.verdict === 'Accepted') return <Badge variant="success">Correct</Badge>;
      if (sub.verdict === 'Wrong Answer') return <Badge variant="danger">Wrong</Badge>;
      return <Badge variant="neutral">{sub.verdict}</Badge>;
  };

  if (loading) return <div className="p-12 text-center text-text-secondary">Loading contest data...</div>;
  if (!contest) return <div className="p-12 text-center text-text-secondary">Contest not found.</div>;

  const isResultsPublished = contest.resultsPublished;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-primary-medium pb-6">
            <div>
                <button onClick={() => navigate('/admin/contests')} className="flex items-center text-text-secondary hover:text-text-primary mb-2 text-xs font-black uppercase tracking-widest transition-colors group">
                    <Icons.ArrowRight className="w-4 h-4 mr-1 rotate-180 group-hover:-translate-x-1 transition-transform" /> Back to Terminal
                </button>
                <div className="flex items-center gap-4">
                  <h1 className="text-3xl font-black text-text-primary tracking-tight uppercase">{contest.title}</h1>
                  <Badge variant={isResultsPublished ? 'success' : 'warning'}>
                      {isResultsPublished ? 'RESULTS PUBLISHED' : 'EVALUATION IN PROGRESS'}
                  </Badge>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <div className="bg-bg-card p-1 rounded-xl border border-primary-medium flex">
                    <button onClick={() => setActiveTab('audit')} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'audit' ? 'bg-primary-medium text-text-primary shadow-sm' : 'text-text-disabled hover:text-text-secondary'}`}>Submission Audit</button>
                    <button onClick={() => setActiveTab('leaderboard')} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'leaderboard' ? 'bg-primary-medium text-text-primary shadow-sm' : 'text-text-disabled hover:text-text-secondary'}`}>Top Ranked</button>
                </div>
                <Button onClick={() => setIsConfirmPublishOpen(true)} isLoading={isPublishing} disabled={isResultsPublished} className={`w-auto px-6 h-12 shadow-xl ${isResultsPublished ? 'opacity-50 cursor-not-allowed' : ''}`} variant="success">
                    <Icons.Zap className="w-4 h-4 mr-2" /> {isResultsPublished ? 'Results Locked' : 'Publish Results'}
                </Button>
            </div>
        </div>

        {activeTab === 'audit' && (
            <div className="bg-bg-card rounded-3xl border-2 border-primary-medium overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-primary-medium">
                        <thead className="bg-bg-app">
                            <tr>
                                <th className="px-8 py-5 text-left text-[11px] font-black text-text-disabled uppercase tracking-[0.2em]">Student</th>
                                <th className="px-8 py-5 text-left text-[11px] font-black text-text-disabled uppercase tracking-[0.2em]">Type</th>
                                <th className="px-8 py-5 text-left text-[11px] font-black text-text-disabled uppercase tracking-[0.2em]">Score & Status</th>
                                <th className="px-8 py-5 text-left text-[11px] font-black text-text-disabled uppercase tracking-[0.2em]">AI Assessment</th>
                                <th className="px-8 py-5 text-right text-[11px] font-black text-text-disabled uppercase tracking-[0.2em]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-primary-medium">
                            {submissions.map((sub) => (
                                <tr key={sub.id} className="hover:bg-bg-hover transition-colors group">
                                    <td className="px-8 py-5 whitespace-nowrap">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-bg-app border border-primary-accent flex items-center justify-center font-black text-accent-blue shadow-inner">
                                                {sub.userName.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="text-sm font-black text-text-primary tracking-tight">{sub.userName}</div>
                                                <div className="text-[9px] text-text-disabled font-mono uppercase tracking-tighter">{new Date(sub.submittedAt).toLocaleDateString()}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5 whitespace-nowrap">
                                        {sub.repositoryUrl ? (
                                            <span className="flex items-center gap-2 text-xs font-bold text-accent-purple bg-accent-purple/10 px-3 py-1 rounded-full border border-accent-purple/20 w-fit">
                                                <Icons.Layers className="w-3 h-3" /> Project
                                            </span>
                                        ) : sub.submissionContent ? (
                                            <span className="flex items-center gap-2 text-xs font-bold text-accent-teal bg-accent-teal/10 px-3 py-1 rounded-full border border-accent-teal/20 w-fit">
                                                <Icons.Zap className="w-3 h-3" /> Writing
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-2 text-xs font-bold text-accent-blue bg-accent-blue/10 px-3 py-1 rounded-full border border-accent-blue/20 w-fit">
                                                <Icons.Code className="w-3 h-3" /> Code
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-8 py-5 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl font-bold text-text-primary">{sub.score}</span>
                                            {getStatusBadge(sub)}
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <div className="max-w-xs text-xs text-text-secondary truncate">
                                            {sub.aiEvaluation?.feedback || "Pending AI..."}
                                        </div>
                                    </td>
                                    <td className="px-8 py-5 whitespace-nowrap text-right">
                                        <button onClick={() => handleOpenSubmission(sub)} className="text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg border border-primary-medium hover:border-accent-blue hover:text-accent-blue transition-all">
                                            Inspect
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )}

        {activeTab === 'leaderboard' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Top 3 Winners Podium */}
                    {rankedSubmissions.slice(0, 3).map((sub, index) => {
                        const isFirst = index === 0;
                        const isSecond = index === 1;
                        return (
                            <div key={sub.id} className={`relative flex flex-col items-center justify-center p-8 rounded-3xl border-2 ${isFirst ? 'bg-gradient-to-b from-accent-blue/20 to-bg-card border-accent-blue scale-105 z-10' : 'bg-bg-card border-primary-medium'}`}>
                                <div className={`w-20 h-20 rounded-full flex items-center justify-center text-4xl font-black mb-4 border-4 ${
                                    isFirst ? 'bg-accent-blue text-white border-white shadow-[0_0_30px_rgba(108,159,246,0.5)]' :
                                    isSecond ? 'bg-primary-medium text-text-secondary border-primary-accent' :
                                    'bg-[#CD7F32]/20 text-[#CD7F32] border-[#CD7F32]'
                                }`}>
                                    {index + 1}
                                </div>
                                <h3 className="text-xl font-black text-text-primary text-center mb-1">{sub.userName}</h3>
                                <div className="text-3xl font-bold text-status-success mb-2">{sub.score} Pts</div>
                                {isResultsPublished && <Badge variant="success">Published</Badge>}
                            </div>
                        );
                    })}
                </div>

                <div className="bg-bg-card rounded-2xl border border-primary-medium overflow-hidden">
                    <table className="min-w-full divide-y divide-primary-medium">
                        <thead className="bg-bg-app">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-text-disabled uppercase">Rank</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-text-disabled uppercase">Student</th>
                                <th className="px-6 py-4 text-right text-xs font-bold text-text-disabled uppercase">Total Score</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-primary-medium">
                            {rankedSubmissions.map((sub, idx) => (
                                <tr key={sub.id} className="hover:bg-bg-hover">
                                    <td className="px-6 py-4 text-sm font-bold text-text-secondary">#{idx + 1}</td>
                                    <td className="px-6 py-4 text-sm text-text-primary">{sub.userName}</td>
                                    <td className="px-6 py-4 text-sm font-bold text-right text-text-primary">{sub.score}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )}

        {viewingSubmission && (
            <Modal isOpen={!!viewingSubmission} onClose={() => setViewingSubmission(null)} title="Submission Audit">
                <div className="space-y-6 max-h-[80vh] overflow-y-auto pr-2">
                    <div className="bg-bg-app p-4 rounded-xl border border-primary-medium">
                        <div className="flex justify-between items-start mb-2">
                            <h4 className="text-xs font-black text-text-disabled uppercase">AI Feedback</h4>
                            <button 
                                onClick={handleReEvaluate} 
                                disabled={isReEvaluating}
                                className="text-[10px] font-bold uppercase tracking-widest text-accent-blue hover:underline disabled:opacity-50"
                            >
                                {isReEvaluating ? 'Processing...' : 'Re-run AI Analysis'}
                            </button>
                        </div>
                        <div className="flex items-center gap-3 mb-3">
                            {getStatusBadge(viewingSubmission)}
                            <span className="text-sm font-bold text-text-primary">{viewingSubmission.score} Points</span>
                        </div>
                        <p className="text-sm text-text-secondary italic">"{viewingSubmission.aiEvaluation?.feedback || "No feedback generated."}"</p>
                    </div>

                    <div>
                        <h4 className="text-xs font-black text-text-disabled uppercase mb-2">Submitted Content</h4>
                        {viewingSubmission.repositoryUrl ? (
                            <a href={viewingSubmission.repositoryUrl} target="_blank" className="text-accent-blue hover:underline text-sm">{viewingSubmission.repositoryUrl}</a>
                        ) : viewingSubmission.submissionContent ? (
                            <div className="p-4 bg-bg-input rounded-lg text-sm whitespace-pre-line">{viewingSubmission.submissionContent}</div>
                        ) : (
                            <pre className="p-4 bg-bg-input rounded-lg text-xs font-mono">{viewingSubmission.code}</pre>
                        )}
                    </div>

                    <div className="border-t border-primary-medium pt-4">
                        <label className="text-xs font-bold text-text-primary block mb-2">Override Score</label>
                        <div className="flex gap-3">
                            <input type="number" className="bg-bg-input border border-primary-medium rounded-lg px-4 py-2 text-text-primary outline-none focus:border-accent-blue w-24" value={scoreInput} onChange={e => setScoreInput(e.target.value)} />
                            <Button onClick={handleOverrideScore} className="flex-1" variant="secondary">Update & Save</Button>
                        </div>
                    </div>
                </div>
            </Modal>
        )}

        <Modal isOpen={isConfirmPublishOpen} onClose={() => setIsConfirmPublishOpen(false)} title="Publish Results?">
            <div className="space-y-4">
                <p className="text-text-secondary">
                    This action will:
                    <ul className="list-disc pl-5 mt-2 space-y-1">
                        <li>Finalize all rankings.</li>
                        <li>Make scores and ranks visible to students.</li>
                        <li>Mark the contest as "Archived".</li>
                    </ul>
                </p>
                <div className="flex justify-end gap-3 pt-4">
                    <Button variant="secondary" onClick={() => setIsConfirmPublishOpen(false)} className="w-auto">Cancel</Button>
                    <Button onClick={handlePublishResults} className="w-auto">Confirm Publish</Button>
                </div>
            </div>
        </Modal>
        
        <Modal isOpen={!!errorModal} onClose={() => setErrorModal(null)} title="Notice">
            <p className="text-text-secondary mb-4">{errorModal}</p>
            <div className="flex justify-end"><Button onClick={() => setErrorModal(null)} className="w-auto">OK</Button></div>
        </Modal>
    </div>
  );
};

export default ContestSubmissions;
