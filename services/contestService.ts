
import { 
  collection, 
  getDocs, 
  getDoc, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  where,
  addDoc,
  updateDoc,
  onSnapshot,
  Unsubscribe,
  writeBatch,
  QuerySnapshot,
  DocumentData
} from 'firebase/firestore';
import { db, auth } from '../src/lib/firebase';
import { Contest, Submission, ChallengeType, Verdict, AiEvaluation, EvaluationStatus } from '../types';
import { evaluationService } from './evaluationService';

const COLLECTION_NAME = 'contests';
const SUBMISSIONS_COL = 'submissions';
const USERS_COL = 'users';

const handleFirestoreError = (error: any, context: string) => {
  if (error.code === 'permission-denied') {
      console.warn(`Access denied in ${context}. This is expected if the user role does not match.`);
      return;
  }
  console.error(`Error in ${context}:`, error);
  throw error;
};

const sanitizeContestForStudent = (contest: Contest): Contest => {
  if (contest.type === ChallengeType.CODE || !contest.type) {
      return {
        ...contest,
        problems: contest.problems?.map(p => ({
          ...p,
          testCases: p.testCases?.filter(tc => tc.isPublic) || []
        })) || []
      };
  }
  return contest;
};

// --- HELPER: Sync Contest History to Profile ---
const syncContestHistory = async (userId: string, contestId: string, submission: Submission, contestTitle: string) => {
  try {
    const historyRef = doc(db, USERS_COL, userId, 'contestHistory', contestId);
    let status = 'submitted';
    if (submission.marksStatus === 'published') status = 'published';
    else if (submission.aiEvaluation || submission.score > 0) status = 'evaluated';

    await setDoc(historyRef, {
      contestId,
      contestTitle,
      submissionId: submission.id,
      score: submission.score,
      rank: submission.rank || null,
      status: status,
      participatedAt: submission.submittedAt,
      type: 'CONTEST'
    }, { merge: true });
  } catch (error) {
    console.error("Failed to sync contest history:", error);
  }
};

export const contestService = {
  
  // --- REAL-TIME LISTENERS ---
  
  /**
   * Subscribes to contests scoped to a specific Admin ID.
   * NOTE: The component MUST provide the correct adminId (User's UID for Admin, Linked AdminId for Student).
   */
  subscribeToContests(targetAdminId: string, role: 'admin' | 'student', callback: (contests: Contest[]) => void): Unsubscribe {
    if (!targetAdminId) {
        console.warn("Skipping contest subscription: No Target Admin ID provided.");
        callback([]);
        return () => {};
    }

    try {
        const q = query(collection(db, COLLECTION_NAME), where('adminId', '==', targetAdminId));

        return onSnapshot(q, (snapshot: QuerySnapshot<DocumentData>) => {
            let contests = snapshot.docs.map(doc => {
                const data = doc.data() as any;
                return { id: doc.id, ...data, type: data.type || ChallengeType.CODE } as Contest;
            });
            
            if (role === 'student') contests = contests.map(sanitizeContestForStudent);

            contests.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
            callback(contests);
        }, (error) => {
            // Suppress noise for permission denied (common during auth state changes)
            if (error.code !== 'permission-denied') {
                console.error("Contest subscription error:", error);
            } else {
                console.warn("Contest subscription: Permission denied.");
            }
            // Ensure callback is called to clear loading state
            callback([]);
        });
    } catch (e) {
        console.error("Setup error for contest subscription:", e);
        return () => {};
    }
  },

  subscribeToContestSubmissions(contestId: string, callback: (subs: Submission[]) => void, userId?: string): Unsubscribe {
    const colRef = collection(db, SUBMISSIONS_COL);
    let q;
    
    // Determine context to build the correct query for security rules
    const currentUser = auth.currentUser;
    
    if (userId) {
      // 1. Student viewing their own submissions OR Admin viewing specific student
      // If admin, we ideally add adminId, but student ID + contest ID is usually specific enough for the rule if the user owns it
      q = query(colRef, where("contestId", "==", contestId), where("userId", "==", userId));
    } else {
      // 2. Admin viewing ALL submissions for a contest
      // SECURITY REQUIREMENT: Must filter by adminId to satisfy "resource.data.adminId == request.auth.uid"
      if (currentUser) {
          q = query(colRef, where("contestId", "==", contestId), where("adminId", "==", currentUser.uid));
      } else {
          // Fallback (likely to fail permissions, but avoids query crash)
          q = query(colRef, where("contestId", "==", contestId));
      }
    }

    return onSnapshot(q, (snapshot) => {
      const subs = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as Submission));
      subs.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
      callback(subs);
    }, (error) => {
        // Suppress permission-denied noise during role switching
        if (error.code !== 'permission-denied') console.error("Submissions listener error:", error);
        callback([]);
    });
  },

  // --- CRUD OPERATIONS ---

  async getContests(targetAdminId: string, role: 'admin' | 'student'): Promise<Contest[]> {
    if (!targetAdminId) return [];

    try {
        const q = query(collection(db, COLLECTION_NAME), where('adminId', '==', targetAdminId));
        const snapshot = await getDocs(q);
        
        let contests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any } as Contest));
        if (role === 'student') contests = contests.map(sanitizeContestForStudent);
        
        return contests.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    } catch (e: any) {
        if (e.code === 'permission-denied') return [];
        console.error("Failed to get contests:", e);
        return [];
    }
  },

  async getContestById(id: string): Promise<Contest | undefined> {
    try {
        const docSnap = await getDoc(doc(db, COLLECTION_NAME, id));
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() as any } as Contest;
          const user = auth.currentUser;
          const isAdmin = user?.uid === data.adminId; // Check ownership
          return isAdmin ? data : sanitizeContestForStudent(data);
        }
    } catch (e: any) {
        console.warn("GetContestById access error:", e.message);
    }
    return undefined;
  },

  async saveContest(contest: Partial<Contest>): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Must be logged in");

      const docId = contest.id || doc(collection(db, COLLECTION_NAME)).id;
      const contestRef = doc(db, COLLECTION_NAME, docId);
      
      const dataToSave = {
        ...contest,
        id: docId,
        adminId: user.uid, // Force ownership
        type: contest.type || ChallengeType.CODE,
        status: contest.status || 'Published', 
        updatedAt: new Date().toISOString()
      };
      await setDoc(contestRef, dataToSave, { merge: true });
    } catch (error: any) {
      handleFirestoreError(error, 'saving contest');
    }
  },

  async deleteContest(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  },

  // --- SUBMISSIONS ---

  async submitContestSolution(contestId: string, problemId: string, code: string, language: string, tabSwitchCount?: number, copyPasteCount?: number): Promise<Submission> {
    const user = auth.currentUser;
    if (!user) throw new Error("User must be logged in.");

    const contest = await this.getContestById(contestId);
    if (!contest) throw new Error("Contest not found");

    const problem = contest.problems.find(p => p.id === problemId);
    const aiResult = problem 
      ? await evaluationService.evaluateSubmission(code, language, problem.title, problem.statement, problem.testCases || [])
      : { isCorrect: false, score: 0, suggestedVerdict: 'Pending' as Verdict, feedback: "Error", confidence: "Low", status: 'NEEDS_REVIEW' as EvaluationStatus, reason: 'Error' };

    const submissionData: Partial<Submission> = {
        contestId,
        problemId,
        userId: user.uid,
        userName: user.displayName || 'Student',
        adminId: contest.adminId, // Scope submission to Admin
        language,
        code,
        verdict: aiResult.suggestedVerdict, 
        score: aiResult.score,
        marksStatus: 'pending_admin_review', 
        aiEvaluation: aiResult,
        tabSwitchCount: tabSwitchCount || 0,
        copyPasteCount: copyPasteCount || 0,
        submittedAt: new Date().toISOString()
    };
    const docRef = await addDoc(collection(db, SUBMISSIONS_COL), submissionData);
    
    await syncContestHistory(user.uid, contestId, { id: docRef.id, ...submissionData } as Submission, contest.title);
    return { id: docRef.id, ...submissionData } as Submission;
  },

  async submitContestEntry(contestId: string, entryData: { type: 'PROJECT' | 'WRITING', content: string }, tabSwitchCount?: number): Promise<Submission> {
    const user = auth.currentUser;
    if (!user) throw new Error("Unauthorized");

    const contest = await this.getContestById(contestId);
    if (!contest) throw new Error("Contest missing");

    // AI Eval placeholder
    let aiResult: AiEvaluation = { isCorrect: false, score: 0, suggestedVerdict: 'Pending', status: 'NEEDS_REVIEW', feedback: "Pending review", reason: "Received", confidence: "Low" };
    try {
        const reqs = contest.projectRequirements || contest.description || "Review";
        if (entryData.type === 'WRITING') aiResult = await evaluationService.evaluateWritingSubmission(entryData.content, reqs);
        else aiResult = await evaluationService.evaluateRepositorySubmission(entryData.content, reqs);
    } catch (e) {}

    const baseData: any = {
        contestId,
        userId: user.uid,
        userName: user.displayName || 'Student',
        adminId: contest.adminId, // Scope
        verdict: aiResult.suggestedVerdict,
        score: aiResult.score,
        aiEvaluation: aiResult,
        marksStatus: 'pending_admin_review',
        tabSwitchCount: tabSwitchCount || 0,
        submittedAt: new Date().toISOString()
    };

    if (entryData.type === 'PROJECT') baseData.repositoryUrl = entryData.content;
    else baseData.submissionContent = entryData.content;

    const docRef = await addDoc(collection(db, SUBMISSIONS_COL), baseData);
    await syncContestHistory(user.uid, contestId, { id: docRef.id, ...baseData } as Submission, contest.title);
    return { id: docRef.id, ...baseData } as Submission;
  },

  async reEvaluateSubmission(submissionId: string, contestId: string, submission: Submission): Promise<void> {
      const contest = await this.getContestById(contestId);
      if (!contest) throw new Error("Contest not found");

      const reqs = contest.projectRequirements || contest.description || "Evaluate";
      let aiResult: AiEvaluation;

      if (submission.submissionContent) aiResult = await evaluationService.evaluateWritingSubmission(submission.submissionContent, reqs);
      else if (submission.repositoryUrl) aiResult = await evaluationService.evaluateRepositorySubmission(submission.repositoryUrl, reqs);
      else throw new Error("No content");

      await updateDoc(doc(db, SUBMISSIONS_COL, submissionId), {
          score: aiResult.score,
          verdict: aiResult.suggestedVerdict,
          aiEvaluation: aiResult,
      });
      await syncContestHistory(submission.userId, contestId, { ...submission, score: aiResult.score, verdict: aiResult.suggestedVerdict }, contest.title);
  },

  async submitContestQuiz(contestId: string, answers: Record<string, string[]>, tabSwitchCount?: number): Promise<Submission> {
    const user = auth.currentUser;
    if (!user) throw new Error("Unauthorized");

    const contest = await this.getContestById(contestId);
    if (!contest || !contest.quizQuestions) throw new Error("Invalid contest");

    let totalPoints = 0;
    let earnedPoints = 0;
    contest.quizQuestions.forEach(q => {
        totalPoints += q.points;
        const studentChoices = answers[q.id] || [];
        const isCorrect = studentChoices.length === q.correctOptionIds.length && studentChoices.every(v => q.correctOptionIds.includes(v));
        if (isCorrect) earnedPoints += q.points;
    });

    const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const verdict: Verdict = score >= 70 ? 'Accepted' : 'Wrong Answer';

    const data: Partial<Submission> = {
        contestId,
        userId: user.uid,
        userName: user.displayName || 'Student',
        adminId: contest.adminId, // Scope
        quizAnswers: answers,
        score,
        verdict,
        marksStatus: 'pending_admin_review', 
        tabSwitchCount: tabSwitchCount || 0,
        submittedAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, SUBMISSIONS_COL), data);
    await syncContestHistory(user.uid, contestId, { id: docRef.id, ...data } as Submission, contest.title);
    return { id: docRef.id, ...data } as Submission;
  },

  async getMySubmission(contestId: string, problemId?: string): Promise<Submission | null> {
    const user = auth.currentUser;
    if (!user) return null;
    try {
      const constraints = [where("contestId", "==", contestId), where("userId", "==", user.uid)];
      if (problemId) constraints.push(where("problemId", "==", problemId));
      const q = query(collection(db, SUBMISSIONS_COL), ...constraints);
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() as any } as Submission;
    } catch (e) { return null; }
  },

  async getAllUserSubmissions(userId: string, limitCount: number = 50): Promise<Submission[]> {
    try {
        // Query relies on userId index
        const q = query(collection(db, SUBMISSIONS_COL), where("userId", "==", userId));
        const snapshot = await getDocs(q);
        const subs = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as Submission));
        return subs.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()).slice(0, limitCount);
    } catch (e) { return []; }
  },

  async getStudentContestHistory(userId: string): Promise<any[]> {
    try {
      const q = query(collection(db, USERS_COL, userId, 'contestHistory')); 
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(d => d.data());
      return data.sort((a, b) => new Date(b.participatedAt).getTime() - new Date(a.participatedAt).getTime());
    } catch (e) { return []; }
  },

  async publishSubmissionMark(submissionId: string, score: number): Promise<void> {
    const ref = doc(db, SUBMISSIONS_COL, submissionId);
    await updateDoc(ref, { score, verdict: score >= 40 ? 'Accepted' : 'Wrong Answer' });
  },

  async publishContestResults(contestId: string, submissions: Submission[]): Promise<void> {
      const rankedSubmissions = evaluationService.calculateRankings(submissions);
      const contest = await this.getContestById(contestId);
      
      const winners = rankedSubmissions.slice(0, 3).map(s => ({
          userId: s.userId,
          userName: s.userName,
          totalScore: s.score,
          rank: s.rank || 0,
          executionTime: s.timeUsed || null,
          memoryUsed: s.memoryUsed || null
      }));

      const batch = writeBatch(db);
      
      rankedSubmissions.forEach(sub => {
          const ref = doc(db, SUBMISSIONS_COL, sub.id);
          batch.update(ref, { rank: sub.rank, marksStatus: 'published', verdict: sub.verdict || 'Accepted' });
          const historyRef = doc(db, USERS_COL, sub.userId, 'contestHistory', contestId);
          batch.set(historyRef, {
              contestId,
              contestTitle: contest?.title || "Contest",
              submissionId: sub.id,
              score: sub.score,
              rank: sub.rank,
              status: 'published',
              participatedAt: sub.submittedAt,
              type: 'CONTEST'
          }, { merge: true });
      });

      const contestRef = doc(db, COLLECTION_NAME, contestId);
      batch.update(contestRef, { winners, resultsPublished: true, publishedAt: new Date().toISOString(), status: 'Archived' });
      await batch.commit();
  }
};
