
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { contestService } from '../../services/contestService';
import { Contest, Submission, ChallengeType } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Icons } from '../../components/ui/Icons';
import { useAuth } from '../../contexts/AuthContext';

const StudentContests: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [contests, setContests] = useState<Contest[]>([]);
  const [userSubmissions, setUserSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. If user not fully loaded yet, do nothing (AuthContext handles main loading)
    if (!user) return;

    // 2. If user exists but has no adminId (orphan account), stop loading.
    if (!user.adminId) {
        setLoading(false);
        return;
    }
    
    setLoading(true);
    
    // 3. Subscribe to contests linked to this student's admin
    const unsubscribe = contestService.subscribeToContests(user.adminId, 'student', (data) => {
        // Students should only see non-draft contests
        setContests(data.filter(c => c.status !== 'Draft'));
        setLoading(false);
    });

    // 4. Fetch user submissions to check completion
    contestService.getAllUserSubmissions(user.id).then(setUserSubmissions);

    return () => unsubscribe();
  }, [user]);

  const getContestState = (start: string, end: string) => {
    if (!start || !end) return { label: 'Unknown', color: 'neutral' };
    
    const now = new Date();
    const s = new Date(start);
    const e = new Date(end);

    if (isNaN(s.getTime()) || isNaN(e.getTime())) return { label: 'Invalid Date', color: 'danger' };

    if (now < s) return { label: 'Upcoming', color: 'info' };
    if (now > e) return { label: 'Ended', color: 'neutral' };
    return { label: 'Active', color: 'success' };
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'TBD';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  const formatTimeRemaining = (targetDate: string) => {
      const diff = new Date(targetDate).getTime() - new Date().getTime();
      if (diff <= 0) return "Ended";
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      if (days === 0 && hours === 0) {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        return `${minutes}m remaining`;
      }
      return `${days}d ${hours}h remaining`;
  };

  const isCompleted = (contestId: string) => {
      return userSubmissions.some(s => s.contestId === contestId);
  };

  const getContestItemCountText = (contest: Contest) => {
    const pCount = contest.problems?.length || 0;
    const qCount = contest.quizQuestions?.length || 0;
    
    if (contest.type === ChallengeType.CODE) return `${pCount} Problems`;
    if (contest.type === ChallengeType.QUIZ) return `${qCount} Questions`;
    return "Assessment";
  };

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-text-primary">Contests</h2>
        <p className="text-text-secondary">Compete with others and test your skills.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {contests.length === 0 ? (
              <div className="col-span-full py-12 text-center border-2 border-dashed border-primary-medium rounded-xl">
                  <p className="text-text-secondary">
                    {user?.adminId ? "No active contests at the moment." : "No instructor linked to your account."}
                  </p>
                  {!user?.adminId && <p className="text-xs text-text-disabled mt-2">Please contact your administrator.</p>}
              </div>
           ) : contests.map(contest => {
               const state = getContestState(contest.startDate, contest.endDate) as any;
               const completed = isCompleted(contest.id);
               // Show count only if active or ended, and contest is not a draft
               const showCount = state.label === 'Active' || state.label === 'Ended';
               
               return (
                <div key={contest.id} className={`bg-bg-card rounded-xl border p-6 flex flex-col h-full transition-all duration-300 ${completed ? 'border-status-success/30 shadow-[0_0_15px_rgba(76,175,80,0.05)]' : 'border-primary-medium hover:border-accent-blue/50'}`}>
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex gap-2">
                            <Badge variant={state.color}>{state.label}</Badge>
                            {completed && (
                                <Badge variant="success" className="bg-status-success/20">
                                    <Icons.Zap className="w-3 h-3 mr-1" />
                                    Completed
                                </Badge>
                            )}
                        </div>
                        <span className={`text-xs font-semibold px-2 py-1 rounded border ${
                            contest.difficulty === 'Easy' ? 'bg-status-success/10 text-status-success border-status-success/20' :
                            contest.difficulty === 'Medium' ? 'bg-status-warning/10 text-status-warning border-status-warning/20' :
                            'bg-status-danger/10 text-status-danger border-status-danger/20'
                        }`}>
                            {contest.difficulty}
                        </span>
                    </div>
                    
                    <h3 className="text-lg font-bold text-text-primary mb-2 line-clamp-1" title={contest.title}>{contest.title}</h3>
                    <p className="text-sm text-text-secondary mb-4 line-clamp-2 flex-grow">{contest.description}</p>
                    
                    <div className="bg-primary-medium/50 rounded-lg p-3 mb-4 text-xs space-y-1.5 border border-primary-medium">
                        <div className="flex justify-between items-center">
                            <span className="text-text-disabled font-medium">Starts:</span>
                            <span className="text-text-secondary">{formatDate(contest.startDate)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-text-disabled font-medium">Ends:</span>
                            <span className="text-text-secondary">{formatDate(contest.endDate)}</span>
                        </div>
                        {showCount && (
                             <div className="pt-1 mt-1 border-t border-primary-medium flex justify-between items-center">
                                <span className="text-text-disabled">Curriculum:</span>
                                <span className="text-text-primary font-bold">{getContestItemCountText(contest)}</span>
                             </div>
                        )}
                         {state.label === 'Active' && !completed && (
                           <div className="pt-1 mt-1 border-t border-primary-medium flex justify-end text-status-success font-bold">
                               <Icons.Zap className="w-3 h-3 mr-1 mt-0.5" />
                               {formatTimeRemaining(contest.endDate)}
                           </div>
                        )}
                    </div>

                    <div className="mt-auto">
                         <Button 
                            onClick={() => navigate(`/student/contests/${contest.id}`)}
                            disabled={state.label === 'Upcoming'}
                            variant={completed ? 'secondary' : 'primary'}
                            className={`w-full ${completed ? 'border-status-success/30 text-status-success hover:bg-status-success/5' : ''}`}
                         >
                             {state.label === 'Upcoming' ? 'Not Started' : completed ? 'View Results' : state.label === 'Ended' ? 'View Final Rank' : 'Enter Contest'}
                         </Button>
                    </div>
                </div>
               );
           })}
        </div>
      )}
    </div>
  );
};

export default StudentContests;
