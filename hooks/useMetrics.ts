
import { useState, useEffect } from 'react';
import { contestService } from '../services/contestService';
import { challengeService } from '../services/challengeService';
import { adminService } from '../services/adminService';
import { useAuth } from '../contexts/AuthContext';

export interface DashboardMetrics {
  totalStudents: number;
  totalSubmissions: number;
  avgPlatformScore: number;
  integrityAlerts: number;
  totalContests: number;
  activeContests: number;
  totalChallenges: number;
  activeChallenges: number;
  languagesCount: number;
  loading: boolean;
}

export const useMetrics = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalStudents: 0,
    totalSubmissions: 0,
    avgPlatformScore: 0,
    integrityAlerts: 0,
    totalContests: 0,
    activeContests: 0,
    totalChallenges: 0,
    activeChallenges: 0,
    languagesCount: 8, 
    loading: true
  });

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      // 1. Get Admin Stats (Students count, Submissions, etc.)
      if (user.role === 'admin') {
          try {
              const stats = await adminService.getPlatformGlobalStats();
              setMetrics(prev => ({
                  ...prev,
                  totalStudents: stats.totalStudents,
                  totalSubmissions: stats.totalSubmissions,
                  avgPlatformScore: stats.avgPlatformScore,
                  integrityAlerts: stats.integrityAlerts,
                  loading: false
              }));
          } catch (e) {}
      }

      // 2. Contests (Admin Scoped)
      const role = user.role === 'admin' ? 'admin' : 'student';
      const targetId = user.role === 'admin' ? user.id : user.adminId;
      contestService.getContests(targetId || '', role).then(contests => {
          const now = new Date();
          const active = contests.filter(c => c.status === 'Published' && now >= new Date(c.startDate) && now <= new Date(c.endDate)).length;
          setMetrics(prev => ({ ...prev, totalContests: contests.length, activeContests: active }));
      });

      // 3. Challenges
      challengeService.getChallenges(targetId || '', role).then(challenges => {
          const live = challenges.filter(c => c.status === 'Live').length;
          setMetrics(prev => ({ ...prev, totalChallenges: challenges.length, activeChallenges: live, loading: false }));
      });
    };

    loadData();
    const interval = setInterval(loadData, 30000); 

    return () => clearInterval(interval);
  }, [user]);

  return metrics;
};
