
import React, { useEffect, useState, useMemo } from 'react';
import { adminService } from '../../services/adminService';
import { contestService } from '../../services/contestService';
import { learningService } from '../../services/learningService';
import { challengeService } from '../../services/challengeService';
import { seedingService } from '../../services/seedingService';
import { User, Submission, ModuleProgress, LearningModule, Contest, Challenge } from '../../types';
import { DashboardCard } from '../../components/ui/DashboardCard';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';

interface GlobalStats {
    totalStudents: number;
    totalSubmissions: number;
    avgPlatformScore: number;
    integrityAlerts: number;
}

const ALERT_THRESHOLD = 3;

const StudentProgress: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<User[]>([]);
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Drill-down State
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [studentDetails, setStudentDetails] = useState<{
      submissions: Submission[];
      learningProgress: Record<string, ModuleProgress>;
      curriculum: LearningModule[];
      contests: Contest[];
      challenges: Challenge[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'submissions' | 'integrity'>('overview');
  
  // Seeding from here
  const [isSeeding, setIsSeeding] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
        const [users, stats] = await Promise.all([
            adminService.getAllStudents(),
            adminService.getPlatformGlobalStats()
        ]);
        setStudents(users);
        setGlobalStats(stats);
    } catch (e) {
        console.error("Failed to load admin data", e);
    } finally {
        setLoading(false);
    }
  };

  const handleSeed = async () => {
      setIsSeeding(true);
      try {
          await seedingService.seedStudents();
          await loadDashboardData();
      } catch (e) {
          console.error(e);
      } finally {
          setIsSeeding(false);
      }
  };

  const handleViewDetails = async (student: User) => {
      setSelectedStudent(student);
      setDetailLoading(true);
      setDetailTab('overview');
      document.body.style.overflow = 'hidden';
      
      try {
          const [subs, progress, curriculum, contests, challenges] = await Promise.all([
              adminService.getStudentSubmissions(student.id),
              adminService.getStudentLearningProgress(student.id),
              learningService.getCurriculum('python'), 
              contestService.getContests(user?.id || '', 'admin'),
              challengeService.getChallenges(user?.id || '', 'admin')
          ]);
          setStudentDetails({ 
            submissions: subs || [], 
            learningProgress: progress || {}, 
            curriculum: curriculum || [], 
            contests: contests || [], 
            challenges: challenges || [] 
          });
      } catch (e) {
          console.error("Failed to load student details", e);
      } finally {
          setDetailLoading(false);
      }
  };

  const closeAudit = () => {
    setSelectedStudent(null);
    setStudentDetails(null);
    document.body.style.overflow = 'auto';
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const auditMetrics = useMemo(() => {
    if (!studentDetails) return null;
    
    const contestSubmissions = studentDetails.submissions.filter(s => !!s.contestId);
    const uniqueContestAttempts = new Set(contestSubmissions.map(s => s.contestId)).size;
    
    const aggregateScore = studentDetails.submissions
        .filter(s => s.verdict === 'Accepted' || s.verdict === 'AI Evaluated')
        .reduce((acc, s) => acc + (s.score || 0), 0);
    
    const activeAlerts = studentDetails.submissions.filter(s => (s.tabSwitchCount || 0) > ALERT_THRESHOLD || (s.copyPasteCount || 0) > 0).length;

    return {
        attempts: uniqueContestAttempts,
        aggregateScore,
        activeAlerts
    };
  }, [studentDetails]);

  const getSessionName = (sub: Submission) => {
    if (!studentDetails) return "Loading...";
    const contest = studentDetails.contests.find(c => c.id === sub.contestId);
    const challenge = studentDetails.challenges.find(c => c.id === sub.challengeId);
    return contest?.title || challenge?.title || "Independent Entry";
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
        {/* 1. TOP STATS ROW */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <DashboardCard 
                title="Total Students" 
                value={globalStats?.totalStudents || 0} 
                icon={<Icons.User />} 
                loading={loading}
            />
            <DashboardCard 
                title="Total Submissions" 
                value={globalStats?.totalSubmissions || 0} 
                icon={<Icons.Layers />} 
                loading={loading}
            />
            <DashboardCard 
                title="Avg Platform Score" 
                value={(globalStats?.avgPlatformScore || 0) + '%'} 
                icon={<Icons.TrendingUp />} 
                loading={loading}
            />
            <DashboardCard 
                title="Risk Alerts" 
                value={globalStats?.integrityAlerts || 0} 
                icon={<Icons.Lock />} 
                className={globalStats?.integrityAlerts ? 'border-status-danger/50' : ''}
                loading={loading}
            />
        </div>

        {/* 2. STUDENT LIST TABLE */}
        <div className="bg-bg-card rounded-xl border border-primary-medium shadow-lg flex flex-col min-h-[500px]">
            <div className="p-6 border-b border-primary-medium flex flex-col md:flex-row justify-between gap-4 items-center">
                <h3 className="text-xl font-bold text-text-primary flex items-center gap-2 self-start md:self-center">
                    <Icons.User className="w-5 h-5 text-accent-blue" /> Student Directory
                </h3>
                <div className="w-full md:w-72">
                    <Input 
                        label="" 
                        placeholder="Search by name or email..." 
                        value={searchQuery} 
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon={<Icons.User className="w-4 h-4" />}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-x-auto">
                <table className="min-w-full divide-y divide-primary-medium">
                    <thead className="bg-bg-app">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-black text-text-disabled uppercase tracking-wider">Student</th>
                            <th className="px-6 py-4 text-left text-xs font-black text-text-disabled uppercase tracking-wider">Role</th>
                            <th className="px-6 py-4 text-right text-xs font-black text-text-disabled uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-medium bg-bg-card">
                        {loading ? (
                            <tr><td colSpan={3} className="p-12 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue inline-block"></div></td></tr>
                        ) : filteredStudents.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="p-12 text-center text-text-disabled">
                                    <div className="flex flex-col items-center gap-4">
                                        <p>No students found.</p>
                                        <Button onClick={handleSeed} isLoading={isSeeding} className="w-auto">Seed Dummy Data</Button>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filteredStudents.map((student) => (
                                <tr key={student.id} className="hover:bg-bg-hover transition-colors group">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-blue/20 to-accent-purple/20 flex items-center justify-center text-accent-blue font-bold border border-white/5">
                                                {student.name.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-text-primary group-hover:text-accent-blue transition-colors">{student.name}</div>
                                                <div className="text-xs text-text-secondary">{student.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <Badge variant="neutral">Student</Badge>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <Button 
                                            variant="secondary" 
                                            onClick={() => handleViewDetails(student)}
                                            className="w-auto px-4 py-2 h-auto text-xs"
                                        >
                                            Audit Progress
                                        </Button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
        
        {/* --- FULL SCREEN AUDIT CONSOLE --- */}
        {selectedStudent && (
            <div className="fixed inset-0 z-[100] bg-[#0F0F1A] flex flex-col animate-in fade-in zoom-in-95 duration-300">
                <div className="h-24 bg-bg-card/40 border-b border-primary-medium backdrop-blur-xl flex items-center justify-between px-10 shrink-0">
                    <div className="flex items-center gap-6">
                        <div className="w-14 h-14 rounded-2xl bg-accent-blue text-white flex items-center justify-center font-black text-xl shadow-[0_0_30px_rgba(108,159,246,0.3)] border-2 border-white/10">
                            {selectedStudent.name.charAt(0)}
                        </div>
                        <div>
                            <h2 className="text-2xl font-black text-text-primary tracking-tighter uppercase">{selectedStudent.name}</h2>
                            <div className="flex items-center gap-3 text-xs text-text-disabled font-bold tracking-widest">
                                <span className="text-accent-blue font-black tracking-normal">AUDIT_SESSION_ID: {selectedStudent.id.substring(0, 14)}</span>
                            </div>
                        </div>
                    </div>
                    <button onClick={closeAudit} className="p-4 bg-primary-medium/50 hover:bg-status-danger text-text-secondary hover:text-white rounded-2xl transition-all duration-300">
                        <Icons.X className="w-7 h-7" />
                    </button>
                </div>

                <div className="flex-1 overflow-hidden flex flex-col max-w-[1400px] mx-auto w-full p-8 space-y-8">
                    {detailLoading ? (
                        <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                            <div className="w-16 h-16 border-4 border-accent-blue border-t-transparent rounded-full animate-spin shadow-2xl"></div>
                            <p className="text-text-primary font-black uppercase tracking-[0.3em] text-sm">Processing Audit Data</p>
                        </div>
                    ) : studentDetails && auditMetrics && (
                        <>
                            <div className="grid grid-cols-3 gap-6 shrink-0">
                                <div className="bg-bg-card p-8 rounded-[2rem] border-2 border-primary-medium flex flex-col items-center justify-center text-center">
                                    <div className="text-[11px] font-black text-text-disabled uppercase tracking-[0.2em] mb-4">Confirmed Entry</div>
                                    <div className="text-6xl font-black text-text-primary tracking-tighter">{auditMetrics.attempts}</div>
                                    <div className="text-[10px] text-text-disabled font-bold mt-4 tracking-widest uppercase">Contest Participations</div>
                                </div>
                                <div className="bg-bg-card p-8 rounded-[2rem] border-2 border-primary-medium flex flex-col items-center justify-center text-center">
                                    <div className="text-[11px] font-black text-text-disabled uppercase tracking-[0.2em] mb-4">Aggregate Score</div>
                                    <div className="text-6xl font-black text-status-success tracking-tighter">{auditMetrics.aggregateScore}</div>
                                    <div className="text-[10px] text-text-disabled font-bold mt-4 tracking-widest uppercase">Validated Points</div>
                                </div>
                                <div className="bg-bg-card p-8 rounded-[2rem] border-2 border-primary-medium flex flex-col items-center justify-center text-center">
                                    <div className="text-[11px] font-black text-text-disabled uppercase tracking-[0.2em] mb-4">Audit Threat Level</div>
                                    <div className={`text-5xl font-black tracking-tighter ${auditMetrics.activeAlerts > 0 ? 'text-status-danger' : 'text-status-success'}`}>
                                        {auditMetrics.activeAlerts === 0 ? 'NOMINAL' : auditMetrics.activeAlerts > 5 ? 'CRITICAL' : 'ELEVATED'}
                                    </div>
                                    <div className="text-[10px] text-text-disabled font-bold mt-4 tracking-widest uppercase">
                                        {auditMetrics.activeAlerts} Logged Breaches
                                    </div>
                                </div>
                            </div>

                            <div className="flex bg-bg-card p-2 rounded-2xl border border-primary-medium shrink-0">
                                {(['overview', 'submissions', 'integrity'] as const).map(tab => (
                                    <button 
                                        key={tab}
                                        onClick={() => setDetailTab(tab)}
                                        className={`flex-1 py-4 text-xs font-black uppercase tracking-[0.2em] transition-all rounded-xl ${detailTab === tab ? 'bg-accent-blue text-white shadow-xl' : 'text-text-disabled hover:text-text-primary'}`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>

                            <div className="flex-1 overflow-y-auto custom-scrollbar pr-4 space-y-10 min-h-0 pb-12">
                                {detailTab === 'overview' && (
                                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-500">
                                        <div className="bg-bg-card rounded-[2.5rem] border-2 border-primary-medium overflow-hidden">
                                            <div className="px-10 py-8 border-b border-primary-medium bg-bg-app/40 flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <Icons.Layers className="w-6 h-6 text-accent-purple" />
                                                    <h4 className="text-sm font-black text-text-primary uppercase tracking-[0.2em]">Linear Learning Audit</h4>
                                                </div>
                                                <span className="text-[10px] font-black text-text-disabled">PROGRESS: {Math.round((Object.keys(studentDetails.learningProgress).length / Math.max(1, studentDetails.curriculum.length)) * 100)}%</span>
                                            </div>
                                            <div className="divide-y divide-primary-medium max-h-[600px] overflow-y-auto custom-scrollbar">
                                                {studentDetails.curriculum.map((mod, idx) => {
                                                    const isDone = studentDetails.learningProgress[mod.id]?.completed;
                                                    return (
                                                        <div key={mod.id} className={`flex items-center justify-between px-10 py-6 transition-all ${isDone ? 'bg-status-success/[0.02]' : 'grayscale opacity-50'}`}>
                                                            <div className="flex items-center gap-6">
                                                                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-mono text-[11px] font-black border-2 ${isDone ? 'bg-status-success border-status-success text-white shadow-xl' : 'bg-bg-card border-primary-medium text-text-disabled'}`}>
                                                                    {isDone ? 'PASS' : idx + 1}
                                                                </div>
                                                                <div>
                                                                    <div className={`text-base font-black ${isDone ? 'text-text-primary' : 'text-text-disabled'}`}>{mod.title}</div>
                                                                </div>
                                                            </div>
                                                            <Badge variant={isDone ? 'success' : 'neutral'} className="px-5">
                                                                {isDone ? 'Verified' : 'Locked'}
                                                            </Badge>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                
                                {detailTab === 'submissions' && (
                                    <div className="space-y-6">
                                        {studentDetails.submissions.length === 0 ? <p className="text-center text-text-disabled">No submissions yet.</p> : studentDetails.submissions.map(sub => (
                                            <div key={sub.id} className="bg-bg-card border border-primary-medium rounded-xl p-6 flex justify-between items-center">
                                                <div>
                                                    <div className="font-bold text-text-primary">{getSessionName(sub)}</div>
                                                    <div className="text-xs text-text-disabled uppercase mt-1">{new Date(sub.submittedAt).toLocaleDateString()}</div>
                                                </div>
                                                <Badge variant={sub.verdict === 'Accepted' ? 'success' : 'danger'}>{sub.verdict}</Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        )}
    </div>
  );
};

export default StudentProgress;
