
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { challengeService } from '../../../services/challengeService';
import { Challenge, ChallengeType } from '../../../types';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { CountdownTimer } from '../../../components/ui/CountdownTimer';
import { Icons } from '../../../components/ui/Icons';
import { useAuth } from '../../../contexts/AuthContext';

const StudentChallengeList: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [statusFilter, setStatusFilter] = useState<'Live' | 'Scheduled' | 'Closed'>('Live');
  const [typeFilter, setTypeFilter] = useState<ChallengeType | 'ALL'>('ALL');

  useEffect(() => {
    if (user?.adminId) {
        challengeService.getChallenges(user.adminId, 'student').then(setChallenges);
    }
  }, [user]);

  const filtered = challenges.filter(c => {
      const matchStatus = c.status === statusFilter;
      const matchType = typeFilter === 'ALL' || c.type === typeFilter;
      return matchStatus && matchType;
  });

  const getTypeIcon = (type: ChallengeType) => {
      switch(type) {
          case ChallengeType.CODE: return <Icons.Code className="w-4 h-4" />;
          case ChallengeType.QUIZ: return <Icons.Trophy className="w-4 h-4" />;
          case ChallengeType.PROJECT: return <Icons.Layers className="w-4 h-4" />;
          case ChallengeType.WRITING: return <Icons.Zap className="w-4 h-4" />;
          default: return <Icons.TrendingUp className="w-4 h-4" />;
      }
  };

  return (
    <div className="space-y-6">
        <div className="mb-8">
            <h2 className="text-2xl font-bold text-text-primary">Weekly Challenges</h2>
            <p className="text-text-secondary">Push your skills with coding, quizzes, and projects.</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-primary-medium pb-4">
            {/* Status Tabs */}
            <div className="flex gap-2">
                {['Live', 'Scheduled', 'Closed'].map((f) => (
                    <button
                        key={f}
                        onClick={() => setStatusFilter(f as any)}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${statusFilter === f ? 'bg-accent-blue text-white' : 'bg-bg-card text-text-secondary hover:text-text-primary'}`}
                    >
                        {f}
                    </button>
                ))}
            </div>

            {/* Type Dropdown */}
            <select 
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="bg-bg-input border border-primary-medium rounded-lg px-3 py-2 text-sm text-text-primary outline-none focus:ring-2 focus:ring-accent-blue"
            >
                <option value="ALL">All Types</option>
                <option value={ChallengeType.CODE}>Coding</option>
                <option value={ChallengeType.QUIZ}>Quiz</option>
                <option value={ChallengeType.PROJECT}>Projects</option>
                <option value={ChallengeType.WRITING}>Writing</option>
            </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(c => (
                <div key={c.id} className="bg-bg-card rounded-xl shadow-lg border border-primary-medium p-6 flex flex-col hover:border-accent-blue/50 transition-colors group">
                    <div className="flex justify-between items-start mb-4">
                        <Badge variant={c.status === 'Live' ? 'success' : c.status === 'Scheduled' ? 'info' : 'neutral'}>{c.status}</Badge>
                        <div className="flex gap-2">
                            <span className="text-xs bg-primary-medium px-2 py-1 rounded text-text-secondary border border-primary-accent flex items-center gap-1">
                                {getTypeIcon(c.type || ChallengeType.CODE)} {c.type || 'CODE'}
                            </span>
                        </div>
                    </div>
                    <h3 className="text-lg font-bold text-text-primary mb-2 line-clamp-1 group-hover:text-accent-blue transition-colors">{c.title}</h3>
                    <p className="text-sm text-text-secondary mb-4 line-clamp-2">{c.shortDescription}</p>
                    
                    <div className="mt-auto space-y-4">
                        {c.status === 'Live' && (
                            <div className="flex items-center text-sm font-medium text-status-success bg-status-success/10 p-2 rounded border border-status-success/20">
                                <Icons.Zap className="w-4 h-4 mr-2" />
                                <CountdownTimer targetDate={c.endDate} />
                            </div>
                        )}
                        <div className="text-xs text-text-disabled flex gap-2">
                            <span>{c.difficulty}</span>
                            <span>•</span>
                            <span>{c.tags?.join(', ') || 'General'}</span>
                        </div>
                        <Button onClick={() => navigate(`/student/challenges/${c.id}`)} disabled={c.status === 'Scheduled'}>
                            {c.status === 'Scheduled' ? 'Coming Soon' : 'View Challenge'}
                        </Button>
                    </div>
                </div>
            ))}
            {filtered.length === 0 && (
                <div className="col-span-full py-12 text-center text-text-disabled border-2 border-dashed border-primary-medium rounded-xl">
                    No challenges found matching filters.
                </div>
            )}
        </div>
    </div>
  );
};

export default StudentChallengeList;
