
export enum UserRole {
  ADMIN = 'admin',
  STUDENT = 'student'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  // Multi-tenant fields
  adminId?: string; // The UID of the admin this student belongs to
  adminCode?: number; // The code they used to sign up
  joinedAt?: string;
}

export interface AdminProfile {
  id: string; // Same as Auth UID
  fullName: string; 
  email: string;
  adminCode: number; // Unique 4-digit number (1000-9999)
  role: 'admin';
  status: 'active' | 'disabled';
  createdAt: string;
  lastLoginAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ContestStatus = 'Draft' | 'Published' | 'Archived';
export type ChallengeStatus = 'Draft' | 'Scheduled' | 'Live' | 'Closed';
export type Verdict = 'Pending' | 'Accepted' | 'Wrong Answer' | 'Time Limit Exceeded' | 'Compilation Error' | 'AI Evaluated' | 'Needs Review';
export type EvaluationStatus = 'CORRECT' | 'WRONG' | 'PARTIAL' | 'NEEDS_REVIEW';

export enum ChallengeType {
  CODE = 'CODE',
  QUIZ = 'QUIZ',
  PROJECT = 'PROJECT', 
  WRITING = 'WRITING'
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isPublic: boolean;
  weight?: number; 
}

export interface Problem {
  id: string;
  title: string;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  explanation?: string;
  points: number; 
  testCases: TestCase[];
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizQuestion {
  id: string;
  text: string;
  type: 'SINGLE' | 'MULTI';
  options: QuizOption[];
  correctOptionIds: string[]; 
  points: number;
}

export interface ContestWinner {
  userId: string;
  userName: string;
  totalScore: number;
  rank: number;
  executionTime?: string; 
  memoryUsed?: string;    
}

export interface Contest {
  id: string;
  adminId: string; // Scoping field
  type: ChallengeType; 
  title: string;
  description: string;
  difficulty: Difficulty;
  startDate: string; 
  endDate: string;   
  status: ContestStatus;
  resultsPublished?: boolean; 
  publishedAt?: string;
  
  problems: Problem[]; 
  quizQuestions?: QuizQuestion[]; 
  projectRequirements?: string; 
  
  winners?: ContestWinner[]; 
}

export interface Challenge {
  id: string;
  adminId: string; // Scoping field
  type: ChallengeType; 
  title: string;
  shortDescription: string;
  longDescription: string;
  difficulty: Difficulty;
  status: ChallengeStatus;
  startDate: string;
  endDate: string;
  assignedLanguages: string[]; 
  
  problems: Problem[]; 
  quizQuestions?: QuizQuestion[]; 
  projectRequirements?: string[]; 
  
  tags: string[];
}

export type MarksStatus = 'pending_admin_review' | 'published';

export interface AiEvaluation {
  isCorrect: boolean; 
  score: number;
  feedback: string;
  confidence: string;
  suggestedVerdict: Verdict;
  status: EvaluationStatus;
  reason: string;
  evaluatedAt?: string;
  details?: {
    correctAnswer: string;
    misconception: string; 
    improvementTip: string;
    strengths?: string[]; 
    areasForImprovement?: string[]; 
  };
}

export interface Submission {
  id: string;
  adminId: string; // Scoping field for easier admin queries
  challengeId?: string; 
  contestId?: string;   
  problemId?: string;   
  userId: string;
  userName: string;
  
  language?: string; 
  code?: string;     
  quizAnswers?: Record<string, string[]>; 
  
  repositoryUrl?: string; 
  submissionContent?: string; 
  
  verdict: Verdict;
  score: number;
  timeUsed?: string; 
  memoryUsed?: string;
  submittedAt: string;
  
  tabSwitchCount?: number;
  copyPasteCount?: number;

  aiEvaluation?: AiEvaluation;
  marksStatus?: MarksStatus;
  rank?: number; 
}

export interface SystemMetrics {
  totalStudents: number;
  lastMonthStudents: number;
  supportedLanguages: number; 
  updatedAt: string;
}

export interface LanguageConfig {
  id: string;
  name: string;
  version?: string;
  isEnabled: boolean;
}

export type StreamId = string; 

export interface Course {
  id: StreamId;
  title: string;
  description: string;
  icon: string; 
  totalModules: number;
  isActive?: boolean;
  createdBy?: string;
  createdAt?: string;
}

export interface LearningQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningTask {
  type: 'CODE' | 'TEXT';
  prompt: string;
  starterCode?: string; 
  expectedCriteria: string; 
}

export interface LearningAssignment {
  title: string;
  scenario: string; 
  requirements: string[]; 
  submissionType: 'TEXT' | 'REPO';
}

export interface LearningModule {
  id: string;
  courseId: StreamId; 
  order: number; 
  title: string;
  isPublished: boolean; 
  content: string; 
  exampleCode: string; 
  exampleDescription?: string;
  quiz: LearningQuiz[]; 
  task: LearningTask;
  assignment?: LearningAssignment;
}

export interface ModuleProgress {
  moduleId: string;
  courseId?: string; 
  completed: boolean;
  quizScore?: number;
  taskScore?: number;
  assignmentScore?: number;
  completedAt?: string;
}

export interface Recommendation {
  id: string;
  title: string;
  type: 'COURSE' | 'CONTEST' | 'CHALLENGE';
  reason: string;
  progress: number;
  totalSteps: number;
  completedSteps: number;
  status: 'Not Started' | 'In Progress' | 'Completed';
  link: string;
  icon: string;
  difficulty?: string;
}
