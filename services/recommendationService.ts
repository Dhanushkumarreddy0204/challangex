
import { learningService } from './learningService';
import { contestService } from './contestService';
import { challengeService } from './challengeService';
import { Recommendation, User, ModuleProgress } from '../types';

export const recommendationService = {
  /**
   * Generates a personalized list of recommendations based on:
   * 1. Learning Path Progress (Next uncompleted module)
   * 2. Active Contests (Not yet entered)
   * 3. Weekly Challenges (Live & not completed)
   */
  async getRecommendations(user: User): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];

    try {
      // 1. Fetch Learning Path Status
      // Currently hardcoded to 'python' as per learningService, but scalable
      const courseId = 'python';
      const [curriculum, progress] = await Promise.all([
        learningService.getCurriculum(courseId),
        learningService.getStudentProgress(user.id)
      ]);

      const totalModules = curriculum.length;
      const completedModules = Object.values(progress).filter((p: ModuleProgress) => p.completed).length;
      const percentComplete = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

      // Find the next uncompleted module
      const nextModule = curriculum.find(m => !progress[m.id]?.completed);

      if (nextModule) {
        recommendations.push({
          id: `course_${courseId}`,
          title: `Continue: ${nextModule.title}`,
          type: 'COURSE',
          reason: 'Next step in Python Path',
          progress: percentComplete,
          totalSteps: totalModules,
          completedSteps: completedModules,
          status: percentComplete > 0 ? 'In Progress' : 'Not Started',
          link: '/student/learning',
          icon: 'layers',
          // difficulty: nextModule.level // Property 'level' does not exist on LearningModule, omitting
        });
      } else if (totalModules > 0) {
        // Course Completed
        recommendations.push({
          id: `course_${courseId}_done`,
          title: 'Python Mastery',
          type: 'COURSE',
          reason: 'Course Completed! Review materials.',
          progress: 100,
          totalSteps: totalModules,
          completedSteps: totalModules,
          status: 'Completed',
          link: '/student/learning',
          icon: 'check',
          difficulty: 'Master'
        });
      }

      // 2. Fetch Active Contests
      const allContests = await contestService.getContests(user.adminId || '', 'student');
      const userSubmissions = await contestService.getAllUserSubmissions(user.id);
      
      const now = new Date();
      const activeContests = allContests.filter(c => {
        const start = new Date(c.startDate);
        const end = new Date(c.endDate);
        return c.status !== 'Draft' && now >= start && now <= end;
      });

      for (const contest of activeContests) {
        const hasSubmitted = userSubmissions.some(s => s.contestId === contest.id);
        if (!hasSubmitted) {
          recommendations.push({
            id: `contest_${contest.id}`,
            title: contest.title,
            type: 'CONTEST',
            reason: 'Live Contest - Ends Soon',
            progress: 0,
            totalSteps: 1,
            completedSteps: 0,
            status: 'Not Started',
            link: `/student/contests/${contest.id}`,
            icon: 'trophy',
            difficulty: contest.difficulty
          });
        }
      }

      // 3. Fetch Live Challenges
      const challenges = await challengeService.getChallenges(user.adminId || '', 'student');
      const liveChallenges = challenges.filter(c => c.status === 'Live');

      for (const chal of liveChallenges) {
        // Check if student has submitted any problem in this challenge group
        // Note: Challenges can have multiple problems.
        const relevantSubs = userSubmissions.filter(s => s.challengeId === chal.id);
        const totalProblems = chal.problems?.length || 1;
        const solvedCount = relevantSubs.filter(s => s.verdict === 'Accepted').length;
        
        // Only recommend if not fully solved
        if (solvedCount < totalProblems) {
            const progressPct = Math.round((solvedCount / totalProblems) * 100);
            recommendations.push({
                id: `challenge_${chal.id}`,
                title: chal.title,
                type: 'CHALLENGE',
                reason: progressPct > 0 ? 'Finish your streak' : 'New Weekly Challenge',
                progress: progressPct,
                totalSteps: totalProblems,
                completedSteps: solvedCount,
                status: progressPct > 0 ? 'In Progress' : 'Not Started',
                link: `/student/challenges/${chal.id}`,
                icon: 'zap',
                difficulty: chal.difficulty
            });
        }
      }

    } catch (e) {
      console.error("Failed to generate recommendations", e);
    }

    // Sort: In Progress first, then Contests, then Course
    return recommendations.sort((a, b) => {
        if (a.status === 'In Progress' && b.status !== 'In Progress') return -1;
        if (b.status === 'In Progress' && a.status !== 'In Progress') return 1;
        return 0;
    });
  }
};
