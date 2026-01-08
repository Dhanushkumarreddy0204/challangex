
import React, { useEffect, useState } from 'react';
import { DashboardCard } from '../../components/ui/DashboardCard';
import { Icons } from '../../components/ui/Icons';
import { useNavigate } from 'react-router-dom';
import { useMetrics } from '../../hooks/useMetrics';
import { contestService } from '../../services/contestService';
import { recommendationService } from '../../services/recommendationService';
import { useAuth } from '../../contexts/AuthContext';
import { Submission, Recommendation } from '../../types';
import { Badge } from '../../components/ui/Badge';

const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    languagesCount, 
    activeContests, 
    loading 
  } = useMetrics();
  
  const [recentActivity, setRecentActivity] = useState<Submission[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    if (user?.id) {
        setActivityLoading(true);
        setRecLoading(true);

        // 1. Fetch Activity
        contestService.getAllUserSubmissions(user.id, 5)
            .then(subs => {
                if (isMounted) {
                    setRecentActivity(subs || []);
                    setActivityLoading(false);
                }
            })
            .catch((err) => {
                console.warn("Activity feed load failure:", err);
                if (isMounted) setActivityLoading(false);
            });

        // 2. Fetch Dynamic Recommendations
        recommendationService.getRecommendations(user)
            .then(recs => {
                if (isMounted) {
                    setRecommendations(recs);
                    setRecLoading(false);
                }
            })
            .catch(err => {
                console.warn("Recs load failure:", err);
                if (isMounted) setRecLoading(false);
            });
    }

    return () => { isMounted = false; };
  }, [user?.id]);

  // Safely calculate stats
  const quizCount = recentActivity.filter(s => !!s.quizAnswers).length;
  const avgAccuracy = recentActivity.length > 0 
    ? Math.round(recentActivity.reduce((acc, curr) => acc + (curr.score || 0), 0) / recentActivity.length) 
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div>
                <h2 className="text-3xl font-bold text-text-primary mb-2">My Journey</h2>
                <p className="text-text-secondary">Real-time status of your contests and learning.</p>
            </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard 
          title="Curriculum" 
          value={languagesCount} 
          icon={<Icons.Code />}
          loading={loading}
          description="Languages Tracked"
        />
        <DashboardCard 
          title="Quizzes Taken" 
          value={quizCount} 
          icon={<Icons.Zap />}
          description="Total attempts"
          loading={activityLoading}
        />
        <DashboardCard 
          title="Active Contests" 
          value={activeContests} 
          icon={<Icons.Trophy />}
          description="Ready to enter"
          loading={loading}
        />
         <DashboardCard 
          title="Avg. Accuracy" 
          value={`${avgAccuracy}%`} 
          icon={<Icons.TrendingUp />}
          className="bg-bg-card border-accent-blue/30"
          loading={activityLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
          {/* Main Feed: Recent Activity */}
          <div className="lg:col-span-2 space-y-6">
              <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
                <Icons.Zap className="w-5 h-5 text-accent-blue" /> Recent Activity
              </h2>
              
              <div className="bg-bg-card rounded-xl border border-primary-medium overflow-hidden shadow-lg">
                  {activityLoading ? (
                      <div className="p-12 text-center animate-pulse text-text-disabled">Loading feed...</div>
                  ) : recentActivity.length === 0 ? (
                      <div className="p-12 text-center text-text-secondary italic">
                          No recent activity. Start by entering a contest or challenge!
                      </div>
                  ) : (
                      <div className="divide-y divide-primary-medium">
                          {recentActivity.map(sub => (
                              <div key={sub.id} className="p-5 flex items-center justify-between hover:bg-bg-hover transition-colors group">
                                  <div className="flex items-center gap-4">
                                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${sub.quizAnswers ? 'bg-accent-purple/10 text-accent-purple border-accent-purple/20' : 'bg-accent-blue/10 text-accent-blue border-accent-blue/20'}`}>
                                          {sub.quizAnswers ? <Icons.Trophy className="w-5 h-5" /> : <Icons.Code className="w-5 h-5" />}
                                      </div>
                                      <div>
                                          <div className="text-sm font-bold text-text-primary group-hover:text-accent-blue transition-colors">
                                              {sub.quizAnswers ? 'Quiz Submission' : 'Coding Challenge'}
                                          </div>
                                          <div className="text-xs text-text-disabled flex items-center gap-2">
                                              <span>{new Date(sub.submittedAt).toLocaleDateString()}</span>
                                              <span>•</span>
                                              <span className={sub.verdict === 'Accepted' ? 'text-status-success' : 'text-status-danger'}>
                                                  {sub.verdict}
                                              </span>
                                          </div>
                                      </div>
                                  </div>
                                  <div className="text-right">
                                      <div className="text-lg font-bold text-text-primary">{sub.score}</div>
                                      <div className="text-[10px] uppercase font-black text-text-disabled tracking-widest">Score</div>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
                  <div className="p-3 bg-bg-app/50 text-center border-t border-primary-medium">
                      <button 
                        onClick={() => navigate('/student/profile')}
                        className="text-xs font-bold text-accent-blue hover:underline"
                      >
                          View Full History
                      </button>
                  </div>
              </div>
          </div>

          {/* Side Panel: Dynamic Recommendations */}
          <div className="space-y-6">
              <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
                <Icons.Layers className="w-5 h-5 text-accent-purple" /> Recommended For You
              </h2>
              
              {recLoading ? (
                  <div className="space-y-4">
                      {[1, 2].map(i => (
                          <div key={i} className="bg-bg-card rounded-xl p-6 h-32 animate-pulse border border-primary-medium"></div>
                      ))}
                  </div>
              ) : recommendations.length === 0 ? (
                  <div className="bg-bg-card rounded-xl border border-primary-medium p-8 text-center">
                      <Icons.Trophy className="w-12 h-12 text-text-disabled mx-auto mb-3 opacity-20" />
                      <p className="text-text-secondary text-sm">You're all caught up! Great job.</p>
                  </div>
              ) : (
                  <div className="space-y-4">
                      {recommendations.map(rec => (
                          <div 
                            key={rec.id}
                            onClick={() => navigate(rec.link)}
                            className="bg-gradient-to-br from-bg-card to-bg-app rounded-xl border border-primary-medium p-5 hover:border-accent-blue/50 transition-all cursor-pointer group shadow-lg hover:shadow-accent-blue/5"
                          >
                              <div className="flex justify-between items-start mb-3">
                                  <div className="flex items-center gap-3">
                                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                                          rec.type === 'CONTEST' ? 'bg-status-warning/10 text-status-warning' :
                                          rec.type === 'COURSE' ? 'bg-accent-purple/10 text-accent-purple' :
                                          'bg-accent-blue/10 text-accent-blue'
                                      }`}>
                                          {rec.type === 'CONTEST' ? <Icons.Trophy className="w-5 h-5" /> : 
                                           rec.type === 'COURSE' ? <Icons.Layers className="w-5 h-5" /> :
                                           <Icons.Zap className="w-5 h-5" />}
                                      </div>
                                      <div>
                                          <div className="text-xs font-black text-text-disabled uppercase tracking-widest mb-0.5">{rec.reason}</div>
                                          <h3 className="font-bold text-text-primary text-sm group-hover:text-accent-blue transition-colors line-clamp-1">{rec.title}</h3>
                                      </div>
                                  </div>
                              </div>

                              <div className="space-y-2">
                                  <div className="flex justify-between text-[10px] font-bold text-text-secondary">
                                      <span>{rec.completedSteps} / {rec.totalSteps} Steps</span>
                                      <span className={rec.progress === 100 ? 'text-status-success' : 'text-accent-blue'}>{rec.progress}%</span>
                                  </div>
                                  <div className="w-full bg-bg-app rounded-full h-1.5 overflow-hidden border border-primary-medium/50">
                                      <div 
                                          className={`h-full rounded-full transition-all duration-1000 ease-out ${
                                              rec.progress === 100 ? 'bg-status-success' : 
                                              rec.progress > 0 ? 'bg-status-warning' : 'bg-text-disabled'
                                          }`} 
                                          style={{ width: `${Math.max(5, rec.progress)}%` }}
                                      ></div>
                                  </div>
                              </div>
                              
                              <div className="mt-4 flex items-center justify-between">
                                  <Badge variant="neutral" className="text-[10px] px-2 py-0.5 bg-bg-app border-primary-medium">
                                      {rec.difficulty || 'General'}
                                  </Badge>
                                  <span className="text-[10px] font-bold text-accent-blue flex items-center group-hover:translate-x-1 transition-transform">
                                      {rec.status === 'Not Started' ? 'Start' : 'Continue'} <Icons.ArrowRight className="w-3 h-3 ml-1" />
                                  </span>
                              </div>
                          </div>
                      ))}
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
