
import { 
  collection, 
  getDocs, 
  getDoc, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  where,
  addDoc
} from 'firebase/firestore';
import { db, auth } from '../src/lib/firebase';
import { Challenge, Submission, Verdict, ChallengeType } from '../types';

const CHALLENGES_COL = 'challenges';
const SUBMISSIONS_COL = 'submissions';

export const challengeService = {
  // Admin & Student: Get List (Scoped)
  async getChallenges(targetAdminId: string, role: 'admin' | 'student'): Promise<Challenge[]> {
    if (!targetAdminId) return [];

    try {
      // Query challenges belonging to the specific admin
      const q = query(collection(db, CHALLENGES_COL), where('adminId', '==', targetAdminId));
      const snapshot = await getDocs(q);
      
      let list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any } as Challenge));
      
      if (role === 'student') {
          list = list.filter(c => c.status !== 'Draft');
      }
      return list;

    } catch (error: any) {
      if (error.code === 'permission-denied') {
          console.warn("Access denied reading challenges list.");
          return [];
      }
      console.error("Error getting challenges", error);
      return [];
    }
  },

  async getChallengeById(id: string): Promise<Challenge | undefined> {
    try {
      const docRef = doc(db, CHALLENGES_COL, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() as any } as Challenge;
      }
      return undefined;
    } catch (error: any) {
      if (error.code === 'permission-denied') {
          console.warn("Access denied reading challenge:", id);
          return undefined;
      }
      console.error("Error getting challenge", error);
      return undefined;
    }
  },

  // Admin: Create/Update (Auto-attach adminId)
  async saveChallenge(challenge: Partial<Challenge>): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Unauthorized");

      const docId = challenge.id || doc(collection(db, CHALLENGES_COL)).id;
      const docRef = doc(db, CHALLENGES_COL, docId);

      const dataToSave = {
        ...challenge,
        id: docId,
        adminId: user.uid, // Force ownership
        type: challenge.type || ChallengeType.CODE,
        status: challenge.status || 'Draft',
        problems: challenge.problems || [],
        quizQuestions: challenge.quizQuestions || [],
        projectRequirements: challenge.projectRequirements || []
      };

      await setDoc(docRef, dataToSave, { merge: true });
    } catch (error: any) {
      console.error("Error saving challenge", error);
      throw error;
    }
  },

  async deleteChallenge(id: string): Promise<void> {
    await deleteDoc(doc(db, CHALLENGES_COL, id));
  },

  // Student: Generic Submit Logic
  async submitSolution(
    challengeId: string, 
    payload: {
        problemId?: string;
        code?: string;
        language?: string;
        quizAnswers?: Record<string, string[]>;
        repositoryUrl?: string;
        submissionContent?: string;
    }
  ): Promise<Submission> {
    try {
      const user = auth.currentUser;
      const challenge = await this.getChallengeById(challengeId);
      if (!challenge) throw new Error("Challenge not found or access denied.");

      let verdict: Verdict = 'Pending';
      let score = 0;

      if (challenge.type === ChallengeType.QUIZ && payload.quizAnswers && challenge.quizQuestions) {
          let total = 0, earned = 0;
          challenge.quizQuestions.forEach(q => {
              total += q.points;
              const ans = payload.quizAnswers?.[q.id] || [];
              if (ans.length === q.correctOptionIds.length && ans.every(a => q.correctOptionIds.includes(a))) {
                  earned += q.points;
              }
          });
          score = Math.round((earned / (total || 1)) * 100);
          verdict = score >= 70 ? 'Accepted' : 'Wrong Answer';
      } else if (challenge.type === ChallengeType.CODE) {
          score = 100; // Mock score for wizard
          verdict = 'Accepted';
      }

      const newSubmission: any = {
        challengeId,
        userId: user?.uid,
        userName: user?.displayName || 'Anonymous',
        adminId: challenge.adminId, // Scope to challenge admin
        submittedAt: new Date().toISOString(),
        verdict,
        score,
        ...payload
      };

      const docRef = await addDoc(collection(db, SUBMISSIONS_COL), newSubmission);
      return { ...newSubmission, id: docRef.id } as Submission;
    } catch (error: any) {
      console.error("Error submitting solution", error);
      throw error;
    }
  },

  async getSubmissions(challengeId: string): Promise<Submission[]> {
    try {
      const currentUser = auth.currentUser;
      // Admin Check: If fetching submissions generally, must scope to Admin ID
      // If student fetching, handled elsewhere or rules limit them. This fn is primarily for Admin View.
      let q;
      if (currentUser) {
          q = query(collection(db, SUBMISSIONS_COL), where("challengeId", "==", challengeId), where("adminId", "==", currentUser.uid));
      } else {
          q = query(collection(db, SUBMISSIONS_COL), where("challengeId", "==", challengeId));
      }
      
      const snapshot = await getDocs(q);
      const subs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any } as Submission));
      return subs.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    } catch (error: any) { 
        console.error("Failed to get challenge submissions:", error);
        return []; 
    }
  }
};
