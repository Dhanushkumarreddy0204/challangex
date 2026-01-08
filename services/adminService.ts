
import { collection, getDocs, query, where, orderBy, doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../src/lib/firebase';
import { User, UserRole, Submission, ModuleProgress } from '../types';

let isSubmissionsIndexMissing = false;

export const adminService = {
  /**
   * Fetch students linked to the current admin
   */
  async getAllStudents(): Promise<User[]> {
    const user = auth.currentUser;
    if (!user) return [];

    const q = query(
        collection(db, 'users'), 
        where('role', '==', UserRole.STUDENT),
        where('adminId', '==', user.uid) // Scoped to admin
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as User));
  },

  /**
   * Fetch submissions scoped to admin
   */
  async getStudentSubmissions(userId: string): Promise<Submission[]> {
    const submissionsRef = collection(db, 'submissions');
    const user = auth.currentUser;
    
    // Only return subs if the user belongs to this admin (security rules enforce this too)
    
    if (isSubmissionsIndexMissing) {
      return this.fetchSubmissionsFallback(userId);
    }

    try {
      let q;
      // To satisfy rules "adminId == auth.uid", we must filter by it if we are the admin
      if (user) {
          q = query(
            submissionsRef,
            where('userId', '==', userId),
            where('adminId', '==', user.uid),
            orderBy('submittedAt', 'desc')
          );
      } else {
          q = query(
            submissionsRef,
            where('userId', '==', userId),
            orderBy('submittedAt', 'desc')
          );
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as Submission));
    } catch (error: any) {
      if (error.code === 'failed-precondition' || (error.message && error.message.includes('index'))) {
          isSubmissionsIndexMissing = true;
          return this.fetchSubmissionsFallback(userId);
      }
      return [];
    }
  },

  async fetchSubmissionsFallback(userId: string): Promise<Submission[]> {
    try {
        // Fallback also needs adminId to work with security rules
        const user = auth.currentUser;
        let fallbackQ;
        
        if (user) {
            fallbackQ = query(collection(db, 'submissions'), where('userId', '==', userId), where('adminId', '==', user.uid));
        } else {
            fallbackQ = query(collection(db, 'submissions'), where('userId', '==', userId));
        }
        
        const snapshot = await getDocs(fallbackQ);
        const allSubs = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as Submission));
        return allSubs.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    } catch (error) { return []; }
  },

  async getStudentLearningProgress(userId: string): Promise<Record<string, ModuleProgress>> {
    const docRef = doc(db, 'student_progress', userId);
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as Record<string, ModuleProgress>) : {};
  },

  /**
   * Aggregate platform stats SCOPED to this admin
   */
  async getPlatformGlobalStats() {
    const user = auth.currentUser;
    if (!user) return { totalStudents: 0, totalSubmissions: 0, avgPlatformScore: 0, integrityAlerts: 0 };

    try {
        // 1. Get My Students
        const students = await this.getAllStudents();
        
        // 2. Get My Submissions (Query submissions where adminId == me)
        const qSubs = query(collection(db, 'submissions'), where('adminId', '==', user.uid));
        const subsSnap = await getDocs(qSubs);
        const allSubs = subsSnap.docs.map(d => d.data() as Submission);

        const totalScore = allSubs.reduce((acc, curr) => acc + (curr.score || 0), 0);
        const avgScore = allSubs.length > 0 ? Math.round(totalScore / allSubs.length) : 0;

        return {
          totalStudents: students.length,
          totalSubmissions: allSubs.length,
          avgPlatformScore: avgScore,
          integrityAlerts: allSubs.filter(s => (s.tabSwitchCount || 0) > 5).length
        };
    } catch (e) {
        console.warn("Stats error", e);
        return { totalStudents: 0, totalSubmissions: 0, avgPlatformScore: 0, integrityAlerts: 0 };
    }
  }
};
