
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { contestService } from '../../services/contestService';
import { Contest, Submission, ChallengeType } from '../../types';
import { Button } from '../../components/ui/Button';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../contexts/AuthContext';

const ContestDetail: React.FC = () => {
  const { contestId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [contest, setContest] = useState<Contest | null>(null);
  const [mySubmission, setMySubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (contestId && user && user.adminId) {
      const unsubscribe = contestService.subscribeToContests(user.adminId, 'student', (all) => {
          const c = all.find(x => x.id === contestId);
          if (c) {
              setContest(c);
              contestService.getMySubmission(contestId).then(setMySubmission);
          }
          setLoading(false);
      });
      return () => unsubscribe();
    }
  }, [contestId, user]);

  const getMyRank = () => {
      if (!contest?.winners || !user) return null;
      const winner = contest.winners.find(w => w.userId === user.id);
      return winner ? winner.rank : null;
  };

  const getContestState = (start: string, end: string) => {
    const now = new Date();
    const s = new Date(start);
    const e = new Date(end);
    if (now < s) return 'Upcoming';
    if (now > e) return 'Ended';
    return 'Active';
  };

  if (loading) return <div className="p-8 text-center text-text-secondary">Loading...</div>;
  if (!contest) return <div className="p-8 text-center text-text-secondary">Contest not found.</div>;

  const myRank = getMyRank();
  const isQuiz = contest.type === ChallengeType.QUIZ;
  const isProject = contest.type === ChallengeType.PROJECT;
  const isWriting = contest.type === ChallengeType.WRITING;
  
  const contestState = getContestState(contest.startDate, contest.endDate);
  const hasEnded = !!contest.winners || contestState === 'Ended';
  const hasSubmitted = !!mySubmission;
  const isResultsPublished = !!contest.resultsPublished;
  const showContentMetadata = contestState !== 'Upcoming' && contest.status !== 'Draft';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-bg-card rounded-xl border border-primary-medium p-8 shadow-lg relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-accent-blue/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

         <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
               <div className="flex items-center gap-3 mb-2">
                   <h1 className="text-2xl font-bold text-text-primary">{contest.title}</h1>
                   <Badge variant="info">{contest.difficulty}</Badge>
                   {hasSubmitted && <Badge variant="success">Completed</Badge>}
               </div>
               <p className="text-text-secondary max-w-xl">{contest.description}</p>
            </div>
            <div className="text-right bg-bg-app/50 p-4 rounded-xl border border-primary-medium backdrop-blur-sm">
                <div className="text-xs text-text-disabled uppercase font-bold tracking-wider mb-1">Status</div>
                <div className={`text-xl font-mono font-bold uppercase ${hasEnded ? 'text-text-disabled' : 'text-status-success'}`}>
                    {hasEnded ? 'Ended' : 'Active'}
                </div> 
            </div>
         </div>
         
         {showContentMetadata && (
            <div className="relative z-10 flex gap-6 text-sm text-text-secondary border-t border-primary-medium pt-4">
                <div className="flex items-center gap-2">
                    <Icons.Code className="w-4 h-4 text-accent-blue" />
                    {isQuiz ? `${contest.quizQuestions?.length || 0} Questions` : 
                     isProject ? 'Project Requirements' : 
                     isWriting ? 'Writing Prompt' : 
                     `${contest.problems?.length || 0} Problems`}
                </div>
                <div className="flex items-center gap-2">
                    <Icons.Zap className="w-4 h-4 text-status-warning" />
                    {isQuiz ? 'Auto-Graded' : 'AI Evaluated'}
                </div>
            </div>
         )}

         {!showContentMetadata && (
            <div className="relative z-10 text-sm text-text-disabled italic border-t border-primary-medium pt-4 flex items-center gap-2">
                <Icons.Lock className="w-4 h-4" /> Curriculum locked until contest start time.
            </div>
         )}
      </div>

      {/* MY PERFORMANCE */}
      {hasSubmitted && (
          <div className={`rounded-xl border p-6 shadow-lg border-l-4 ${isResultsPublished ? 'bg-gradient-to-r from-bg-card to-bg-app border-status-success/30 border-l-status-success' : 'bg-bg-card border-primary-medium border-l-status-info'}`}>
              <h3 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
                  <Icons.Trophy className={`w-5 h-5 ${isResultsPublished ? 'text-status-success' : 'text-status-info'}`} /> 
                  Your Submission Result
              </h3>
              
              {isResultsPublished ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-bg-app p-4 rounded-lg border border-primary-medium text-center">
                          <div className="text-xs text-text-disabled uppercase mb-1">Rank</div>
                          <div className="text-2xl font-bold text-text-primary">{myRank ? `#${myRank}` : '-'}</div>
                      </div>
                      <div className="bg-bg-app p-4 rounded-lg border border-primary-medium text-center">
                          <div className="text-xs text-text-disabled uppercase mb-1">Final Score</div>
                          <div className="text-2xl font-bold text-status-success">{mySubmission.score}</div>
                      </div>
                      <div className="bg-bg-app p-4 rounded-lg border border-primary-medium text-center">
                          <div className="text-xs text-text-disabled uppercase mb-1">Verdict</div>
                          <div className={`text-lg font-bold ${mySubmission.verdict === 'Accepted' ? 'text-status-success' : 'text-status-danger'}`}>
                              {mySubmission.verdict}
                          </div>
                      </div>
                  </div>
              ) : (
                  <div className="flex items-center gap-4 bg-bg-app p-6 rounded-lg border border-primary-medium">
                      <div className="w-12 h-12 rounded-full bg-status-info/10 flex items-center justify-center animate-pulse">
                          <Icons.Zap className="w-6 h-6 text-status-info" />
                      </div>
                      <div>
                          <h4 className="font-bold text-text-primary mb-1">Under Evaluation</h4>
                          <p className="text-sm text-text-secondary">
                              Your submission has been received. Scores and ranks will be revealed once the admin publishes the results.
                          </p>
                      </div>
                  </div>
              )}
          </div>
      )}

      {/* CONTEST CONTENT */}
      {showContentMetadata ? (
        <>
            {contest.type === ChallengeType.CODE ? (
                <div className="space-y-4">
                <h3 className="text-lg font-bold text-text-primary px-1">Problems</h3>
                <div className="grid gap-4">
                    {contest.problems?.map((problem, index) => (
                        <div key={problem.id} className="bg-bg-card rounded-xl border border-primary-medium p-6 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-bg-hover transition-colors group">
                            <div className="flex items-center gap-5">
                                <span className="w-12 h-12 rounded-xl bg-bg-app flex items-center justify-center font-bold text-xl text-text-secondary border border-primary-medium group-hover:text-accent-blue transition-colors">
                                    {String.fromCharCode(65 + index)}
                                </span>
                                <div>
                                    <h4 className="text-lg font-bold text-text-primary mb-1">{problem.title}</h4>
                                    <span className="text-xs text-text-disabled">{problem.points || 100} Points • Constraints: {problem.constraints}</span>
                                </div>
                            </div>
                            <Button 
                                variant={hasSubmitted ? "secondary" : "primary"}
                                className="w-full sm:w-auto px-6 mt-4 sm:mt-0"
                                onClick={() => navigate(`/student/contests/${contest.id}/problem/${problem.id}`)}
                            >
                                {hasSubmitted ? 'View Submission' : hasEnded ? 'View Problem' : 'Solve'}
                            </Button>
                        </div>
                    ))}
                </div>
                </div>
            ) : (
                <div className="bg-bg-card rounded-xl border border-primary-medium p-8 text-center space-y-6">
                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto border ${hasSubmitted ? 'bg-status-success/10 text-status-success border-status-success/20' : 'bg-accent-blue/10 text-accent-blue border-accent-blue/20'}`}>
                        <Icons.Trophy className="w-10 h-10" />
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold text-text-primary">
                            {isQuiz ? 'Quiz Contest' : isProject ? 'Project Submission' : 'Writing Challenge'}
                        </h3>
                        <p className="text-text-secondary mt-2">
                            {hasSubmitted 
                                ? 'You have successfully completed this contest.' 
                                : isQuiz 
                                ? 'This contest is a multiple-choice assessment.'
                                : 'Submit your response as per the requirements below.'}
                        </p>
                    </div>
                    {!hasSubmitted && (
                        <div className="flex justify-center pt-4">
                            <Button 
                                className="w-auto px-12"
                                disabled={hasEnded}
                                onClick={() => navigate(`/student/challenges/${contest.id}/problem/${isQuiz ? 'quiz' : 'submission'}`)}
                            >
                                {hasEnded ? 'Contest Ended' : 'Start Now'}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </>
      ) : (
        <div className="bg-bg-card rounded-xl border border-primary-medium p-12 text-center">
            <Icons.Lock className="w-12 h-12 text-text-disabled mx-auto mb-4 opacity-20" />
            <h3 className="text-xl font-bold text-text-primary">Content Locked</h3>
            <p className="text-text-secondary mt-2">The contest has not started yet. Please check the countdown on the main contests page.</p>
        </div>
      )}
    </div>
  );
};

export default ContestDetail;
