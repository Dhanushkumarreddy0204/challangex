
import React, { useEffect, useState } from 'react';
import { learningService } from '../../services/learningService';
import { evaluationService } from '../../services/evaluationService';
import { LearningModule, ModuleProgress, Course, AiEvaluation } from '../../types';
import { Button } from '../../components/ui/Button';
import { Icons } from '../../components/ui/Icons';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../contexts/AuthContext';

// --- SUB-COMPONENTS ---

const StreamCard: React.FC<{ course: Course, onClick: () => void }> = ({ course, onClick }) => {
    const IconComponent = (Icons as any)[course.icon] || Icons.Code;
    const isLocked = course.isActive === false;

    return (
        <div 
            onClick={!isLocked ? onClick : undefined}
            className={`bg-bg-card border rounded-2xl p-6 transition-all group shadow-lg flex flex-col items-center text-center relative overflow-hidden ${
                isLocked 
                ? 'border-primary-medium opacity-70 cursor-not-allowed grayscale' 
                : 'border-primary-medium cursor-pointer hover:border-accent-blue hover:-translate-y-1'
            }`}
        >
            {!isLocked && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-blue via-accent-purple to-accent-teal opacity-0 group-hover:opacity-100 transition-opacity"></div>}
            
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border transition-colors ${
                isLocked 
                ? 'bg-bg-app border-primary-medium text-text-disabled' 
                : 'bg-bg-app text-accent-blue border-primary-medium group-hover:bg-accent-blue group-hover:text-white'
            }`}>
                <IconComponent className="w-8 h-8" />
            </div>
            
            <h3 className="text-lg font-bold text-text-primary mb-2 flex items-center gap-2">
                {course.title}
                {isLocked && <Icons.Lock className="w-4 h-4 text-text-disabled" />}
            </h3>
            <p className="text-xs text-text-secondary line-clamp-2 mb-4">{course.description}</p>
            
            <div className="mt-auto pt-4 border-t border-primary-medium w-full flex justify-between items-center text-[10px] font-black uppercase text-text-disabled tracking-widest">
                <span>{course.totalModules || 0} Modules</span>
                {isLocked ? (
                    <span className="text-text-disabled flex items-center gap-1">Coming Soon</span>
                ) : (
                    <span className="group-hover:translate-x-1 transition-transform group-hover:text-accent-blue">Start Path &rarr;</span>
                )}
            </div>
        </div>
    );
};

const TopicBlock: React.FC<{ 
    module: LearningModule, 
    isLocked: boolean, 
    isCompleted: boolean,
    onComplete: (scores: { quiz: number, task: number, assignment?: number }) => void 
}> = ({ module, isLocked, isCompleted, onComplete }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeStep, setActiveStep] = useState<'learn' | 'quiz' | 'task' | 'assignment'>('learn');
    
    // Quiz State
    const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
    const [quizResult, setQuizResult] = useState<{passed: boolean, score: number, explanations: boolean[]} | null>(null);

    // Task State
    const [taskInput, setTaskInput] = useState(module.task?.starterCode || module.exampleCode || '');
    const [taskEvaluating, setTaskEvaluating] = useState(false);
    const [taskFeedback, setTaskFeedback] = useState<AiEvaluation | null>(null);

    // Assignment State
    const [assignmentInput, setAssignmentInput] = useState('');
    const [assignmentEvaluating, setAssignmentEvaluating] = useState(false);
    const [assignmentFeedback, setAssignmentFeedback] = useState<AiEvaluation | null>(null);

    const hasAssignment = !!module.assignment;

    const toggleOpen = () => {
        if (!isLocked) setIsOpen(!isOpen);
    };

    const handleQuizSubmit = () => {
        if (!module.quiz || module.quiz.length === 0) {
            setQuizResult({ passed: true, score: 100, explanations: [] });
            setTimeout(() => setActiveStep('task'), 500);
            return;
        }

        let correct = 0;
        const explanationsNeeded: boolean[] = [];
        module.quiz.forEach((q, i) => {
            const isRight = quizAnswers[i] === q.correctIndex;
            if (isRight) correct++;
            explanationsNeeded.push(!isRight);
        });
        const score = Math.round((correct / module.quiz.length) * 100);
        const passed = score >= 60; // Slightly lower threshold to be more encouraging
        setQuizResult({ passed, score, explanations: explanationsNeeded });
        
        if (passed) {
            // Optional: Delay to let user see results
        }
    };

    const handleTaskSubmit = async () => {
        setTaskEvaluating(true);
        const aiRes = await evaluationService.evaluateSubmission(
            taskInput, 
            module.courseId, 
            module.title, 
            module.task?.prompt + `\nCriteria: ${module.task.expectedCriteria || 'Standard'}`
        );
        setTaskEvaluating(false);
        setTaskFeedback(aiRes);

        if (aiRes.score >= 60) {
            if (!hasAssignment) {
                onComplete({ quiz: quizResult?.score || 100, task: aiRes.score });
            }
        }
    };

    const handleAssignmentSubmit = async () => {
        if (!module.assignment) return;
        setAssignmentEvaluating(true);
        const aiRes = await evaluationService.evaluateAssignment(
            assignmentInput,
            module.assignment.submissionType,
            module.assignment.scenario,
            module.assignment.requirements
        );
        setAssignmentEvaluating(false);
        setAssignmentFeedback(aiRes);

        if (aiRes.score >= 60) {
            onComplete({ 
                quiz: quizResult?.score || 100, 
                task: taskFeedback?.score || 100,
                assignment: aiRes.score 
            });
        }
    };

    return (
        <div className={`relative pl-8 pb-8 transition-all duration-500 ${isLocked ? 'opacity-50 grayscale pointer-events-none' : 'opacity-100'}`}>
            {/* Timeline Connector */}
            <div className={`absolute left-3 top-8 bottom-0 w-0.5 ${isCompleted ? 'bg-status-success' : 'bg-primary-medium'}`}></div>
            
            <div 
                onClick={toggleOpen}
                className={`absolute left-0 top-0 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-bg-app z-10 transition-colors ${
                    isCompleted ? 'border-status-success bg-status-success text-white' : 
                    isLocked ? 'border-primary-medium bg-bg-app text-text-disabled' : 
                    'border-accent-blue bg-accent-blue text-white shadow-[0_0_10px_rgba(108,159,246,0.5)]'
                }`}
            >
                {isCompleted ? <Icons.Zap className="w-3 h-3" /> : isLocked ? <Icons.Lock className="w-3 h-3" /> : <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>}
            </div>

            <div 
                onClick={toggleOpen}
                className={`bg-bg-card border ${isCompleted ? 'border-status-success/30' : isOpen ? 'border-accent-blue' : 'border-primary-medium'} p-5 rounded-2xl cursor-pointer hover:border-accent-blue/50 transition-all flex items-center justify-between shadow-md select-none ml-2`}
            >
                <div className="flex items-center gap-4">
                    <div>
                        <h4 className={`font-bold text-lg ${isCompleted ? 'text-status-success' : 'text-text-primary'}`}>{module.title}</h4>
                        <div className="flex items-center gap-3 text-xs text-text-secondary mt-1">
                            <span>{hasAssignment ? '4 Steps' : '3 Steps'}</span>
                            <span className="w-1 h-1 rounded-full bg-text-disabled"></span>
                            <span>{isCompleted ? 'Mastered' : isLocked ? 'Locked' : 'In Progress'}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {hasAssignment && <Badge variant="warning">Milestone</Badge>}
                    {isCompleted ? <Badge variant="success">Completed</Badge> : 
                     <Icons.ArrowRight className={`w-5 h-5 text-text-secondary transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                    }
                </div>
            </div>

            {isOpen && !isLocked && (
                <div className="mt-4 ml-2 bg-bg-app border border-primary-medium rounded-2xl p-6 animate-in fade-in slide-in-from-top-2 relative overflow-hidden">
                    
                    {/* Navigation Tabs */}
                    <div className="flex border-b border-primary-medium mb-6 overflow-x-auto">
                        {['learn', 'quiz', 'task', ...(hasAssignment ? ['assignment'] : [])].map((s, i) => (
                            <button 
                                key={s}
                                onClick={() => { 
                                    // Basic progression guard
                                    if (s === 'learn') setActiveStep('learn');
                                    if (s === 'quiz') setActiveStep('quiz');
                                    if (s === 'task' && (activeStep === 'task' || quizResult?.passed)) setActiveStep('task');
                                    if (s === 'assignment' && (activeStep === 'assignment' || (taskFeedback?.isCorrect))) setActiveStep('assignment' as any);
                                }}
                                disabled={
                                    (s === 'task' && !quizResult?.passed) ||
                                    (s === 'assignment' && !taskFeedback?.isCorrect)
                                }
                                className={`px-6 py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors whitespace-nowrap ${activeStep === s ? 'border-accent-blue text-accent-blue' : 'border-transparent text-text-disabled hover:text-text-secondary'} ${
                                    ((s === 'task' && !quizResult?.passed) || (s === 'assignment' && !taskFeedback?.isCorrect)) ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                            >
                                {i+1}. {s}
                            </button>
                        ))}
                    </div>

                    {/* 1. LEARN */}
                    {activeStep === 'learn' && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in">
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold text-text-primary">Explanation</h3>
                                <div className="prose prose-sm prose-invert text-text-secondary leading-loose whitespace-pre-line">
                                    {module.content}
                                </div>
                                {module.exampleDescription && (
                                    <div className="bg-accent-blue/5 p-4 rounded-xl border border-accent-blue/10">
                                        <h4 className="text-xs font-bold text-accent-blue uppercase mb-2">Key Concept</h4>
                                        <p className="text-sm text-text-primary">{module.exampleDescription}</p>
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col h-full bg-[#1e1e1e] rounded-xl border border-primary-medium overflow-hidden">
                                <div className="bg-bg-input px-4 py-2 border-b border-primary-medium flex items-center gap-2">
                                    <span className="text-xs font-mono text-text-disabled">example_code</span>
                                </div>
                                <pre className="p-4 text-xs font-mono text-text-primary overflow-auto flex-1">{module.exampleCode}</pre>
                                <div className="p-3 border-t border-primary-medium bg-bg-card flex justify-end">
                                    <Button onClick={() => setActiveStep('quiz')} className="w-auto text-xs px-4 h-8">Next: Quiz &rarr;</Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 2. QUIZ */}
                    {activeStep === 'quiz' && (
                        <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in">
                            {module.quiz && module.quiz.length > 0 ? module.quiz.map((q, idx) => (
                                <div key={idx} className="bg-bg-card p-5 rounded-xl border border-primary-medium">
                                    <p className="font-bold text-text-primary mb-3">{idx+1}. {q.question}</p>
                                    <div className="space-y-2">
                                        {q.options.map((opt, optIdx) => (
                                            <button 
                                                key={optIdx}
                                                onClick={() => {
                                                    const newAns = [...quizAnswers];
                                                    newAns[idx] = optIdx;
                                                    setQuizAnswers(newAns);
                                                }}
                                                disabled={!!quizResult}
                                                className={`w-full text-left p-3 rounded-lg text-sm border transition-all ${
                                                    quizResult 
                                                        ? (optIdx === q.correctIndex ? 'bg-status-success/20 border-status-success text-status-success' : quizAnswers[idx] === optIdx ? 'bg-status-danger/20 border-status-danger text-status-danger' : 'border-primary-medium opacity-50')
                                                        : (quizAnswers[idx] === optIdx ? 'bg-accent-blue/20 border-accent-blue text-accent-blue' : 'bg-bg-input border-primary-medium hover:border-text-secondary')
                                                }`}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                    {quizResult && quizAnswers[idx] !== q.correctIndex && (
                                        <div className="mt-3 p-3 bg-bg-app rounded-lg border border-status-danger/20 text-xs">
                                            <div className="font-bold text-status-danger mb-1 flex items-center gap-1">
                                                <Icons.X className="w-3 h-3" /> Incorrect
                                            </div>
                                            <p className="text-text-secondary">{q.explanation}</p>
                                        </div>
                                    )}
                                </div>
                            )) : (
                                <div className="text-center py-8 text-text-secondary italic">No quiz questions available. Proceed to task.</div>
                            )}
                            <div className="flex justify-end pt-4">
                                {quizResult ? (
                                    quizResult.passed ? (
                                        <Button onClick={() => setActiveStep('task')} variant="success" className="w-auto">Passed! Continue to Task &rarr;</Button>
                                    ) : (
                                        <Button onClick={() => { setQuizResult(null); setQuizAnswers([]); }} variant="danger" className="w-auto">Retry Quiz</Button>
                                    )
                                ) : (
                                    <Button onClick={handleQuizSubmit} className="w-auto">
                                        {module.quiz?.length === 0 ? "Skip to Task" : "Submit Quiz"}
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* 3. TASK */}
                    {activeStep === 'task' && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in">
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
                                    <Icons.Code className="w-5 h-5 text-status-warning" /> Mini Task
                                </h3>
                                <div className="p-4 bg-bg-card rounded-xl border border-primary-medium">
                                    <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">{module.task?.prompt || "Implement the solution based on the concepts learned."}</p>
                                </div>
                                
                                {taskFeedback && (
                                    <div className={`rounded-xl border animate-in slide-in-from-bottom-2 ${taskFeedback.isCorrect ? 'bg-status-success/5 border-status-success/30' : 'bg-status-danger/5 border-status-danger/30'}`}>
                                        <div className={`p-4 border-b ${taskFeedback.isCorrect ? 'border-status-success/20' : 'border-status-danger/20'} flex justify-between items-center`}>
                                            <span className={`font-black uppercase tracking-wider text-xs ${taskFeedback.isCorrect ? 'text-status-success' : 'text-status-danger'}`}>
                                                {taskFeedback.isCorrect ? 'Passed ✅' : 'Needs Improvement ❌'}
                                            </span>
                                            <span className="text-xs font-mono text-text-disabled">Score: {taskFeedback.score}/100</span>
                                        </div>
                                        
                                        <div className="p-4 space-y-4">
                                            <p className="text-sm text-text-primary font-medium">{taskFeedback.feedback}</p>
                                            
                                            {taskFeedback.details && (
                                                <div className="space-y-3 text-xs">
                                                    {!taskFeedback.isCorrect && (
                                                        <div className="bg-bg-app p-3 rounded-lg border border-status-danger/20">
                                                            <div className="font-bold text-status-danger mb-1">📌 Issue Detected:</div>
                                                            <p className="text-text-secondary">{taskFeedback.details.misconception}</p>
                                                        </div>
                                                    )}
                                                    <div className="bg-bg-app p-3 rounded-lg border border-accent-blue/20">
                                                        <div className="font-bold text-accent-blue mb-1">✅ Expected Approach:</div>
                                                        <p className="text-text-secondary">{taskFeedback.details.correctAnswer}</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {!taskFeedback.isCorrect && (
                                            <div className="p-3 border-t border-status-danger/20 flex justify-end">
                                                <Button onClick={() => setTaskFeedback(null)} variant="secondary" className="w-auto h-8 text-xs">Retry Task</Button>
                                            </div>
                                        )}
                                        {taskFeedback.isCorrect && hasAssignment && (
                                            <div className="p-3 border-t border-status-success/20 flex justify-end">
                                                <Button onClick={() => setActiveStep('assignment' as any)} variant="success" className="w-auto h-8 text-xs">Proceed to Milestone &rarr;</Button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            
                            <div className="flex flex-col h-full bg-bg-card rounded-xl border border-primary-medium overflow-hidden shadow-lg">
                                <textarea 
                                    className="flex-1 bg-[#1e1e1e] p-4 font-mono text-sm text-text-primary outline-none resize-none"
                                    value={taskInput}
                                    onChange={(e) => setTaskInput(e.target.value)}
                                    placeholder="// Write your solution here..."
                                    disabled={isCompleted}
                                />
                                <div className="p-3 border-t border-primary-medium bg-bg-app flex justify-between items-center">
                                    <span className="text-[10px] text-text-disabled uppercase font-bold">AI Evaluator Ready</span>
                                    {isCompleted ? (
                                        <Badge variant="success">Module Completed</Badge>
                                    ) : (
                                        <Button onClick={handleTaskSubmit} isLoading={taskEvaluating} className="w-auto text-xs px-6 h-9">
                                            Run & Submit
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 4. ASSIGNMENT */}
                    {activeStep === 'assignment' && module.assignment && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in">
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-2">
                                        <Icons.Layers className="w-5 h-5 text-accent-purple" /> {module.assignment.title}
                                    </h3>
                                    <Badge variant="warning">Milestone Assignment</Badge>
                                </div>
                                
                                <div className="bg-bg-card p-6 rounded-xl border border-primary-medium">
                                    <h4 className="text-sm font-bold text-text-secondary uppercase mb-2">Scenario</h4>
                                    <p className="text-sm text-text-primary mb-6 leading-relaxed">{module.assignment.scenario}</p>
                                    
                                    <h4 className="text-sm font-bold text-text-secondary uppercase mb-2">Requirements</h4>
                                    <ul className="list-disc pl-5 text-sm text-text-primary space-y-1">
                                        {module.assignment.requirements.map((r, i) => (
                                            <li key={i}>{r}</li>
                                        ))}
                                    </ul>
                                </div>

                                {assignmentFeedback && (
                                    <div className={`p-5 rounded-xl border ${assignmentFeedback.isCorrect ? 'bg-status-success/5 border-status-success/20' : 'bg-status-danger/5 border-status-danger/20'}`}>
                                        <div className="flex justify-between items-center mb-4">
                                            <span className={`font-black text-xl ${assignmentFeedback.isCorrect ? 'text-status-success' : 'text-status-danger'}`}>
                                                {assignmentFeedback.score}/100
                                            </span>
                                            <Badge variant={assignmentFeedback.isCorrect ? 'success' : 'danger'}>{assignmentFeedback.verdict}</Badge>
                                        </div>
                                        <p className="text-sm text-text-primary mb-4 font-medium">{assignmentFeedback.feedback}</p>
                                        
                                        {assignmentFeedback.details?.strengths && (
                                            <div className="mb-3">
                                                <span className="text-xs font-bold text-status-success uppercase">Strengths:</span>
                                                <div className="flex flex-wrap gap-2 mt-1">
                                                    {assignmentFeedback.details.strengths.map((s, i) => <span key={i} className="text-xs bg-status-success/10 px-2 py-1 rounded text-status-success">{s}</span>)}
                                                </div>
                                            </div>
                                        )}
                                        {assignmentFeedback.details?.areasForImprovement && (
                                            <div>
                                                <span className="text-xs font-bold text-status-warning uppercase">Improvements:</span>
                                                <ul className="list-disc pl-4 mt-1 text-xs text-text-secondary">
                                                    {assignmentFeedback.details.areasForImprovement.map((s, i) => <li key={i}>{s}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                        
                                        {!assignmentFeedback.isCorrect && (
                                            <Button onClick={() => setAssignmentFeedback(null)} variant="secondary" className="mt-4 w-full">Resubmit</Button>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col h-full bg-bg-card rounded-xl border border-primary-medium overflow-hidden shadow-lg p-6">
                                <h4 className="text-sm font-bold text-text-secondary mb-2">
                                    {module.assignment.submissionType === 'REPO' ? 'Paste GitHub Repository Link' : 'Type your answer below'}
                                </h4>
                                
                                {module.assignment.submissionType === 'REPO' ? (
                                    <input 
                                        className="bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary outline-none focus:border-accent-blue mb-4"
                                        placeholder="https://github.com/username/project"
                                        value={assignmentInput}
                                        onChange={(e) => setAssignmentInput(e.target.value)}
                                        disabled={isCompleted}
                                    />
                                ) : (
                                    <textarea 
                                        className="flex-1 bg-bg-input border border-primary-medium rounded-xl p-4 text-sm text-text-primary outline-none resize-none mb-4"
                                        placeholder="Write your response here..."
                                        value={assignmentInput}
                                        onChange={(e) => setAssignmentInput(e.target.value)}
                                        disabled={isCompleted}
                                        rows={10}
                                    />
                                )}

                                <div className="mt-auto">
                                    {isCompleted ? (
                                        <Button disabled className="w-full bg-status-success text-white opacity-50 cursor-not-allowed">Assignment Completed</Button>
                                    ) : (
                                        <Button onClick={handleAssignmentSubmit} isLoading={assignmentEvaluating} className="w-full">
                                            Submit Assignment
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// --- MAIN PAGE COMPONENT ---

const LearningPaths: React.FC = () => {
  const { user } = useAuth();
  
  const [selectedStream, setSelectedStream] = useState<Course | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [progress, setProgress] = useState<Record<string, ModuleProgress>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
        if (!user?.id) return; 

        try {
            const [courseData, progressData] = await Promise.all([
                learningService.getCourses(),
                learningService.getStudentProgress(user.id)
            ]);

            if (isMounted) {
                setCourses(courseData);
                setProgress(progressData);
                setLoading(false);
            }
        } catch (error) {
            if (isMounted) setLoading(false);
        }
    };

    loadData();
    return () => { isMounted = false; };
  }, [user?.id]);

  const handleSelectStream = async (course: Course) => {
      setSelectedStream(course);
      setLoading(true);
      try {
          // Fetch ONLY published modules for student view
          const modData = await learningService.getCurriculum(course.id, true);
          setModules(modData);
      } catch (e) {
          // Silent error
      } finally {
          setLoading(false);
      }
  };

  const handleModuleComplete = async (moduleId: string, scores: { quiz: number, task: number, assignment?: number }) => {
      if (user?.id) {
          await learningService.markModuleComplete(moduleId, scores);
          setProgress(prev => ({
              ...prev,
              [moduleId]: { moduleId, completed: true, quizScore: scores.quiz, taskScore: scores.task, assignmentScore: scores.assignment, completedAt: new Date().toISOString() }
          }));
      }
  };

  // --- RENDER VIEW 1: Course Selection ---
  if (!selectedStream) {
      return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-primary-medium pb-6">
                  <div>
                      <h2 className="text-3xl font-bold text-text-primary mb-2">Learning Paths</h2>
                      <p className="text-text-secondary">Select a technology to begin your mastery journey.</p>
                  </div>
              </div>

              {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[1,2,3].map(i => <div key={i} className="h-64 bg-bg-card rounded-2xl animate-pulse border border-primary-medium"></div>)}
                  </div>
              ) : courses.length === 0 ? (
                  <div className="text-center py-20 text-text-secondary border-2 border-dashed border-primary-medium rounded-xl bg-bg-card/50">
                      <Icons.Layers className="w-12 h-12 mx-auto mb-4 text-text-disabled opacity-30" />
                      <h3 className="text-lg font-bold text-text-primary">Courses will be available soon</h3>
                      <p className="text-sm mt-2">Check back later for new learning paths.</p>
                  </div>
              ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {courses.map(course => (
                          <StreamCard 
                            key={course.id} 
                            course={course} 
                            onClick={() => handleSelectStream(course)} 
                          />
                      ))}
                  </div>
              )}
          </div>
      );
  }

  // --- RENDER VIEW 2: Course Timeline ---
  const completedCount = modules.filter(m => progress[m.id]?.completed).length;
  const progressPercent = modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : 0;

  return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-primary-medium pb-6">
              <div className="flex items-center gap-4">
                  <button onClick={() => setSelectedStream(null)} className="p-2 hover:bg-bg-hover text-text-secondary rounded-xl transition-colors group">
                      <Icons.ArrowRight className="w-5 h-5 rotate-180 group-hover:-translate-x-1 transition-transform" />
                  </button>
                  <div>
                      <h2 className="text-2xl font-bold text-text-primary">{selectedStream.title}</h2>
                      <p className="text-sm text-text-secondary">Progress: {progressPercent}% Completed</p>
                  </div>
              </div>
              <div className="w-full md:w-64 bg-bg-card rounded-full h-2 overflow-hidden border border-primary-medium">
                  <div className="h-full bg-accent-blue transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
              </div>
          </div>

          <div className="max-w-4xl mx-auto pb-20 pt-4">
              {loading ? (
                  <div className="text-center py-20 text-text-disabled">Loading modules...</div>
              ) : modules.length === 0 ? (
                  <div className="text-center py-20 text-text-disabled border-2 border-dashed border-primary-medium rounded-xl">
                      No modules found for this path yet.
                  </div>
              ) : (
                  <div className="space-y-0 relative">
                      {modules.map((mod, idx) => {
                          const prevMod = idx > 0 ? modules[idx - 1] : null;
                          const isLocked = prevMod ? !progress[prevMod.id]?.completed : false;
                          const isDone = !!progress[mod.id]?.completed;

                          return (
                              <TopicBlock 
                                  key={mod.id} 
                                  module={mod} 
                                  isLocked={isLocked} 
                                  isCompleted={isDone}
                                  onComplete={(scores) => handleModuleComplete(mod.id, scores)}
                              />
                          );
                      })}
                  </div>
              )}
          </div>
      </div>
  );
};

export default LearningPaths;
