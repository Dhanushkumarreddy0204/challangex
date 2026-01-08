
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { challengeService } from '../../../services/challengeService';
import { Challenge } from '../../../types';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Icons } from '../../../components/ui/Icons';
import { CountdownTimer } from '../../../components/ui/CountdownTimer';

const ChallengeDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      if(id) {
          setLoading(true);
          challengeService.getChallengeById(id).then((c) => {
              setChallenge(c || null);
              setLoading(false);
          });
      }
  }, [id]);

  if (loading) {
      return (
          <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue"></div>
          </div>
      );
  }

  if (!challenge) {
      return (
          <div className="p-12 text-center border-2 border-dashed border-primary-medium rounded-xl">
              <Icons.Lock className="w-12 h-12 mx-auto text-text-disabled mb-4 opacity-50" />
              <h3 className="text-xl font-bold text-text-primary mb-2">Access Denied</h3>
              <p className="text-text-secondary mb-6">You do not have permission to view this challenge, or it does not exist.</p>
              <Button className="w-auto px-6" onClick={() => navigate('/student/challenges')}>
                  Back to Challenges
              </Button>
          </div>
      );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-bg-card rounded-xl shadow-lg border border-primary-medium p-8">
            <div className="flex flex-col md:flex-row justify-between items-start mb-6">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <h1 className="text-3xl font-bold text-text-primary">{challenge.title}</h1>
                        <Badge variant={challenge.status === 'Live' ? 'success' : 'neutral'}>{challenge.status}</Badge>
                    </div>
                    <p className="text-text-secondary max-w-2xl">{challenge.shortDescription}</p>
                </div>
                {challenge.status === 'Live' && (
                    <div className="text-right bg-status-success/10 p-4 rounded-xl border border-status-success/20">
                        <div className="text-xs font-bold text-status-success uppercase tracking-wide">Time Remaining</div>
                        <CountdownTimer targetDate={challenge.endDate} className="text-2xl text-status-success" />
                    </div>
                )}
            </div>
            
            <div className="prose prose-sm prose-invert max-w-none text-text-secondary mb-8 border-t border-primary-medium pt-6">
                {/* Mock Markdown rendering */}
                <div className="whitespace-pre-line">{challenge.longDescription}</div>
            </div>

            <div className="flex gap-4 text-sm text-text-disabled">
                <span className="flex items-center gap-1"><Icons.Code className="w-4 h-4"/> {challenge.problems?.length || 0} Problems</span>
                <span className="flex items-center gap-1"><Icons.Layers className="w-4 h-4"/> {challenge.difficulty}</span>
            </div>
        </div>

        {/* Problems List */}
        <div className="bg-bg-card rounded-xl shadow-lg border border-primary-medium overflow-hidden">
            <div className="px-6 py-4 border-b border-primary-medium bg-bg-app flex justify-between items-center">
                <h3 className="font-bold text-text-primary">Problems</h3>
                <span className="text-xs text-text-disabled">Solve all to earn badges</span>
            </div>
            <div className="divide-y divide-primary-medium">
                {(challenge.problems || []).map((p, i) => (
                    <div key={p.id} className="p-6 flex items-center justify-between hover:bg-bg-hover transition-colors">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-primary-medium text-accent-blue flex items-center justify-center font-bold text-lg border border-primary-accent">
                                {i + 1}
                            </div>
                            <div>
                                <h4 className="font-bold text-text-primary">{p.title}</h4>
                                <div className="text-xs text-text-secondary mt-1">
                                    {p.points} Points • Constraints: {p.constraints}
                                </div>
                            </div>
                        </div>
                        <Button 
                            className="w-auto px-6" 
                            onClick={() => navigate(`/student/challenges/${challenge.id}/problem/${p.id}`)}
                            disabled={challenge.status !== 'Live'}
                        >
                            {challenge.status === 'Closed' ? 'Practice' : 'Solve'}
                        </Button>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};

export default ChallengeDetail;
