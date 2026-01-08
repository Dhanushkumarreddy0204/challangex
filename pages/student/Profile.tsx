
import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { contestService } from '../../services/contestService';
import { learningService } from '../../services/learningService';
import { updateProfile } from 'firebase/auth';
import { auth } from '../../src/lib/firebase';
import { Contest, Submission, Course, ModuleProgress } from '../../types';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

// --- TYPES ---

interface ActivityItem {
    id: string;
    type: 'SUBMISSION' | 'MODULE_COMPLETE';
    title: string;
    subtitle?: string;
    date: Date;
    status?: 'success' | 'warning' | 'danger' | 'neutral';
    score?: number;
}

interface ContestHistoryItem {
    contestId: string;
    contestTitle: string;
    score: number;
    rank?: number;
    status: 'submitted' | 'evaluated' | 'published';
    participatedAt: string;
}

interface UserBadge {
    id: string;
    icon: keyof typeof Icons;
    name: string;
    description: string;
    earnedDate?: string;
    isLocked: boolean;
}

// --- SUB-COMPONENTS ---

const StatCard: React.FC<{ label: string; value: string | number; icon: React.ReactNode; trend?: string }> = ({ label, value, icon, trend }) => (
    <div className="bg-bg-card border border-primary-medium rounded-2xl p-5 flex items-center gap-4 hover:border-accent-blue/30 transition-all group">
        <div className="w-12 h-12 rounded-xl bg-bg-app border border-primary-medium flex items-center justify-center text-text-secondary group-hover:text-accent-blue group-hover:bg-accent-blue/10 transition-colors">
            {icon}
        </div>
        <div>
            <div className="text-text-secondary text-xs font-bold uppercase tracking-wider mb-1">{label}</div>
            <div className="text-2xl font-bold text-text-primary flex items-baseline gap-2">
                {value}
                {trend && <span className="text-xs text-status-success font-medium bg-status-success/10 px-1.5 py-0.5 rounded">{trend}</span>}
            </div>
        </div>
    </div>
);

const LanguageProgressCard: React.FC<{ course: Course; progress: number; completedModules: number; totalModules: number }> = ({ course, progress, completedModules, totalModules }) => {
    const Icon = (Icons as any)[course.icon] || Icons.Code;
    const level = progress >= 90 ? 'Master' : progress >= 60 ? 'Advanced' : progress >= 30 ? 'Intermediate' : 'Beginner';
    
    const displayProgress = Math.min(100, Math.max(0, progress));
    
    return (
        <div className="bg-bg-card border border-primary-medium rounded-xl p-5 flex flex-col gap-4 hover:-translate-y-1 transition-transform duration-300 relative overflow-hidden group">
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-accent-blue/5 rounded-full blur-2xl group-hover:bg-accent-blue/10 transition-colors"></div>
            
            <div className="flex justify-between items-start z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-bg-app flex items-center justify-center border border-primary-medium text-accent-blue">
                        <Icon className="w-5 h-5" />
                    </div>
                    <div>
                        <h4 className="font-bold text-text-primary">{course.title}</h4>
                        <span className="text-xs text-text-secondary">{completedModules} / {totalModules} Modules</span>
                    </div>
                </div>
                <Badge variant={level === 'Master' ? 'success' : 'info'} className="text-[10px]">{level}</Badge>
            </div>

            <div className="space-y-2 z-10">
                <div className="flex justify-between text-xs font-bold text-text-disabled">
                    <span>Mastery</span>
                    <span>{displayProgress}%</span>
                </div>
                <div className="w-full bg-bg-app rounded-full h-2 overflow-hidden border border-primary-medium/50">
                    <div 
                        className="h-full bg-gradient-to-r from-accent-blue to-accent-purple transition-all duration-1000 ease-out"
                        style={{ width: `${displayProgress}%` }}
                    />
                </div>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Data State
  const [courses, setCourses] = useState<Course[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [moduleProgress, setModuleProgress] = useState<Record<string, any>>({});
  const [contestHistory, setContestHistory] = useState<ContestHistoryItem[]>([]);
  
  // UI State
  const [activeTab, setActiveTab] = useState<'activity' | 'contests' | 'badges'>('activity');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');

  // Derived Data
  const activityFeed = useMemo<ActivityItem[]>(() => {
      const items: ActivityItem[] = [];
      
      submissions.forEach(s => {
          items.push({
              id: s.id,
              type: 'SUBMISSION',
              title: s.contestId ? 'Contest Submission' : 'Challenge Attempt',
              subtitle: `${s.language || 'Code'} • ${s.verdict}`,
              date: new Date(s.submittedAt),
              status: s.verdict === 'Accepted' ? 'success' : s.verdict === 'Wrong Answer' ? 'danger' : 'neutral',
              score: s.score
          });
      });

      Object.entries(moduleProgress).forEach(([key, val]) => {
          if (key !== 'languages') {
              const mp = val as ModuleProgress;
              if (mp.completed && mp.completedAt) {
                  items.push({
                      id: mp.moduleId,
                      type: 'MODULE_COMPLETE',
                      title: 'Module Completed',
                      subtitle: `Mastery achieved in learning path`,
                      date: new Date(mp.completedAt),
                      status: 'success',
                      score: mp.quizScore
                  });
              }
          }
      });

      return items.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 20);
  }, [submissions, moduleProgress]);

  const badges = useMemo<UserBadge[]>(() => {
      const acceptedCount = submissions.filter(s => s.verdict === 'Accepted').length;
      const modulesCount = Object.keys(moduleProgress).filter(k => k !== 'languages' && moduleProgress[k].completed).length;
      const perfectScores = submissions.filter(s => s.score === 100).length;

      return [
          { id: 'b1', icon: 'Code', name: 'Hello World', description: 'Submitted your first code', isLocked: submissions.length === 0, earnedDate: submissions.length > 0 ? 'Unlocked' : undefined },
          { id: 'b2', icon: 'Zap', name: 'Code Warrior', description: '5 Accepted Solutions', isLocked: acceptedCount < 5 },
          { id: 'b3', icon: 'Layers', name: 'Scholar', description: 'Completed 10 Learning Modules', isLocked: modulesCount < 10 },
          { id: 'b4', icon: 'Trophy', name: 'Perfectionist', description: 'Achieved 100% Score', isLocked: perfectScores === 0 },
          { id: 'b5', icon: 'TrendingUp', name: 'Consistency', description: 'Active for 7 days (Mock)', isLocked: true },
          { id: 'b6', icon: 'Lock', name: 'Hacker', description: 'Found a vulnerability', isLocked: true },
      ];
  }, [submissions, moduleProgress]);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const [cData, sData, pData, hData] = await Promise.all([
                learningService.getCourses(),
                contestService.getAllUserSubmissions(user.id),
                learningService.getStudentProgress(user.id),
                contestService.getStudentContestHistory(user.id)
            ]);
            
            if (isMounted) {
                setCourses(cData);
                setSubmissions(sData);
                setModuleProgress(pData);
                setContestHistory(hData);
                setEditName(user.name);
                setLoading(false);
            }
        } catch (e) {
            console.error(e);
            if(isMounted) setLoading(false);
        }
    };
    fetchData();
    return () => { isMounted = false; };
  }, [user?.id]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!auth.currentUser) return;
      try {
          await updateProfile(auth.currentUser, { displayName: editName });
          setIsEditOpen(false);
          window.location.reload(); 
      } catch (error) {
          console.error("Failed to update profile", error);
      }
  };

  if (loading) {
      return (
          <div className="min-h-screen flex items-center justify-center flex-col gap-4">
              <div className="w-16 h-16 border-4 border-accent-blue border-t-transparent rounded-full animate-spin"></div>
              <p className="text-text-secondary animate-pulse font-medium">Synchronizing Profile Data...</p>
          </div>
      );
  }

  // --- METRICS CALCULATION ---
  
  const totalScore = submissions.reduce((acc, curr) => acc + (curr.score || 0), 0);
  
  const avgScore = submissions.length > 0 
    ? Math.round(totalScore / submissions.length) 
    : 0;
  
  const contestsAttended = contestHistory.length;

  let skillLevel = "Novice";
  if (totalScore >= 10000) skillLevel = "Grandmaster";
  else if (totalScore >= 5000) skillLevel = "Architect";
  else if (totalScore >= 2000) skillLevel = "Developer";
  else if (totalScore >= 500) skillLevel = "Apprentice";

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
        
        {/* 1. HERO HEADER */}
        <div className="relative rounded-3xl overflow-hidden border border-primary-medium shadow-2xl bg-bg-card">
            <div className="absolute inset-0 bg-gradient-to-r from-accent-blue/10 via-bg-app to-accent-purple/10"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-accent-blue/10 rounded-full blur-[100px] pointer-events-none -mr-32 -mt-32"></div>

            <div className="relative z-10 px-8 py-10 flex flex-col md:flex-row items-center gap-8">
                <div className="relative group cursor-pointer" onClick={() => setIsEditOpen(true)}>
                    <div className="w-32 h-32 rounded-full bg-bg-app border-4 border-bg-card shadow-xl flex items-center justify-center text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-accent-blue to-accent-purple select-none transition-transform group-hover:scale-105">
                        {user?.name.charAt(0)}
                    </div>
                    <div className="absolute bottom-1 right-1 w-8 h-8 bg-primary-medium rounded-full border-2 border-bg-card flex items-center justify-center text-text-primary shadow-sm group-hover:bg-accent-blue transition-colors">
                        <Icons.Settings className="w-4 h-4" />
                    </div>
                </div>

                <div className="text-center md:text-left flex-1">
                    <h1 className="text-3xl md:text-4xl font-black text-text-primary tracking-tight mb-2">{user?.name}</h1>
                    <div className="flex flex-wrap justify-center md:justify-start gap-3 mb-6">
                        <Badge variant="neutral" className="font-mono text-xs">{user?.email}</Badge>
                        <Badge variant="success" className="font-mono text-xs">Student ID: {user?.id.substring(0, 8)}</Badge>
                    </div>
                    
                    <div className="flex justify-center md:justify-start gap-8 border-t border-primary-medium/30 pt-6">
                        <div>
                            <div className="text-xs font-bold text-text-disabled uppercase tracking-wider mb-1">Skill Level</div>
                            <div className="text-xl font-bold text-text-primary">{skillLevel}</div>
                        </div>
                        <div>
                            <div className="text-xs font-bold text-text-disabled uppercase tracking-wider mb-1">XP</div>
                            <div className="text-xl font-bold text-accent-blue">{totalScore} pts</div>
                        </div>
                        <div>
                            <div className="text-xs font-bold text-text-disabled uppercase tracking-wider mb-1">Joined</div>
                            <div className="text-xl font-bold text-text-primary">2024</div>
                        </div>
                    </div>
                </div>

                <div className="hidden lg:block w-72 bg-bg-app/60 backdrop-blur-md border border-primary-medium rounded-2xl p-5 self-stretch flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-2 text-accent-purple">
                        <Icons.Zap className="w-4 h-4" />
                        <span className="text-xs font-black uppercase tracking-widest">AI Insight</span>
                    </div>
                    <p className="text-sm text-text-secondary leading-relaxed">
                        "Your consistency is key! You have attended <span className="text-text-primary font-bold">{contestsAttended}</span> contests with an average score of <span className="text-text-primary font-bold">{avgScore}%</span>. Keep exploring new languages."
                    </p>
                </div>
            </div>
        </div>

        {/* 2. STATS OVERVIEW */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Contests Attended" value={contestsAttended} icon={<Icons.Trophy />} />
            <StatCard label="Submissions" value={submissions.length} icon={<Icons.Code />} />
            <StatCard label="Avg Score" value={`${avgScore}%`} icon={<Icons.TrendingUp />} trend={avgScore > 80 ? 'High' : 'Normal'} />
            <StatCard label="Badges Earned" value={badges.filter(b => !b.isLocked).length} icon={<Icons.Zap />} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* 3. MAIN CONTENT TABS */}
            <div className="lg:col-span-2 space-y-6">
                <div className="flex gap-2 border-b border-primary-medium pb-2 overflow-x-auto">
                    {[
                        { id: 'activity', label: 'Recent Activity', icon: Icons.TrendingUp },
                        { id: 'contests', label: 'Contest History', icon: Icons.Trophy },
                        { id: 'badges', label: 'Achievements', icon: Icons.Zap }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                                activeTab === tab.id 
                                ? 'bg-accent-blue/10 text-accent-blue border border-accent-blue/20' 
                                : 'text-text-secondary hover:text-text-primary hover:bg-bg-card'
                            }`}
                        >
                            <tab.icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="min-h-[400px]">
                    {activeTab === 'activity' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                            {activityFeed.length === 0 ? (
                                <div className="text-center py-12 border-2 border-dashed border-primary-medium rounded-xl bg-bg-card/30">
                                    <p className="text-text-secondary">No activity recorded yet.</p>
                                </div>
                            ) : (
                                <div className="relative border-l-2 border-primary-medium ml-4 space-y-8 py-2">
                                    {activityFeed.map((item) => (
                                        <div key={item.id + item.date} className="relative pl-8 group">
                                            <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-bg-app transition-colors ${
                                                item.status === 'success' ? 'bg-status-success' :
                                                item.status === 'danger' ? 'bg-status-danger' : 'bg-text-disabled'
                                            }`}></div>
                                            <div className="bg-bg-card border border-primary-medium rounded-xl p-4 hover:border-primary-accent transition-colors shadow-sm">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="text-xs font-bold text-text-disabled uppercase tracking-wide">
                                                        {item.type.replace('_', ' ')}
                                                    </span>
                                                    <span className="text-xs text-text-disabled">{item.date.toLocaleDateString()}</span>
                                                </div>
                                                <h4 className="font-bold text-text-primary text-base">{item.title}</h4>
                                                <p className="text-sm text-text-secondary mt-1">{item.subtitle}</p>
                                                {item.score !== undefined && (
                                                    <div className="mt-3 inline-flex items-center text-xs font-mono font-bold bg-bg-app px-2 py-1 rounded border border-primary-medium">
                                                        Score: {item.score}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'contests' && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                            {contestHistory.length === 0 ? (
                                <div className="text-center py-12 text-text-disabled bg-bg-card/30 rounded-xl border border-dashed border-primary-medium">
                                    No contest history found. Participate in a contest to see data here.
                                </div>
                            ) : (
                                contestHistory.map((history, idx) => (
                                    <div key={idx} className="bg-bg-card border border-primary-medium rounded-xl p-5 flex items-center justify-between hover:border-accent-blue/30 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-lg bg-bg-app flex items-center justify-center border border-primary-medium ${history.status === 'published' ? 'text-accent-purple' : 'text-text-disabled'}`}>
                                                <Icons.Trophy className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-text-primary">{history.contestTitle}</h4>
                                                <p className="text-xs text-text-secondary">{new Date(history.participatedAt).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <div className="text-right flex flex-col items-end gap-1">
                                            {history.status === 'published' ? (
                                                <>
                                                    <div className="text-2xl font-bold text-status-success">{history.score} pts</div>
                                                    <Badge variant="neutral">Rank #{history.rank || '-'}</Badge>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="text-xl font-bold text-text-disabled">{history.score || 0} pts</div>
                                                    <Badge variant={history.status === 'evaluated' ? 'info' : 'warning'}>
                                                        {history.status === 'evaluated' ? 'Evaluated' : 'Awaiting'}
                                                    </Badge>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {activeTab === 'badges' && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-2">
                            {badges.map(badge => {
                                const BadgeIcon = (Icons as any)[badge.icon] || Icons.Zap;
                                return (
                                    <div key={badge.id} className={`p-6 rounded-xl border flex flex-col items-center text-center transition-all ${
                                        badge.isLocked 
                                        ? 'bg-bg-app/50 border-primary-medium opacity-50 grayscale' 
                                        : 'bg-gradient-to-br from-bg-card to-bg-app border-accent-blue/30 shadow-[0_0_15px_rgba(108,159,246,0.1)]'
                                    }`}>
                                        <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${
                                            badge.isLocked ? 'bg-primary-medium text-text-disabled' : 'bg-accent-blue text-white shadow-lg'
                                        }`}>
                                            <BadgeIcon className="w-7 h-7" />
                                        </div>
                                        <h4 className="font-bold text-sm text-text-primary mb-1">{badge.name}</h4>
                                        <p className="text-xs text-text-secondary">{badge.description}</p>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* 4. LANGUAGE MASTERY SIDEBAR */}
            <div className="space-y-6">
                <div>
                    <h3 className="font-bold text-text-primary text-lg flex items-center gap-2 mb-4">
                        <Icons.Code className="w-5 h-5 text-accent-teal" /> Language Mastery
                    </h3>
                    <div className="space-y-4">
                        {courses.map(course => {
                            // Check if we have pre-calculated stats stored by learningService
                            const stats = moduleProgress.languages?.[course.id];
                            
                            let completedCount = 0;
                            let total = course.totalModules || 0;
                            let progress = 0;

                            if (stats) {
                                // Use source of truth if available
                                completedCount = stats.completedModules;
                                total = stats.totalModules; // Use the snapshot total stored at completion time, or course total
                                progress = stats.masteryPercentage;
                            } else {
                                // Fallback: On-the-fly calculation with strict prefix matching
                                completedCount = Object.keys(moduleProgress).filter(k => k.startsWith(course.id + '_') && moduleProgress[k].completed).length;
                                // Recalculate progress against current course total
                                if (total > 0) {
                                    progress = Math.min(100, Math.round((completedCount / total) * 100));
                                }
                            }
                            
                            // Hide if no modules defined (Admin hasn't built it yet) or inactive
                            if (total === 0) return null;

                            return (
                                <LanguageProgressCard 
                                    key={course.id} 
                                    course={course} 
                                    progress={progress} 
                                    completedModules={completedCount}
                                    totalModules={total}
                                />
                            );
                        })}
                        {courses.length === 0 && <p className="text-text-disabled text-sm">No courses active.</p>}
                    </div>
                </div>
            </div>
        </div>

        <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Profile">
            <form onSubmit={handleUpdateProfile} className="space-y-4">
                <Input label="Display Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                <div className="p-4 bg-bg-app rounded-lg border border-primary-medium">
                    <p className="text-xs text-text-secondary">
                        To change your password or email, please contact student support or use the password reset flow on the login page.
                    </p>
                </div>
                <div className="flex justify-end pt-2">
                    <Button type="submit" className="w-auto px-6">Save Changes</Button>
                </div>
            </form>
        </Modal>
    </div>
  );
};

export default Profile;
