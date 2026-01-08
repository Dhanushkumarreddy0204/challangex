
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { Contest, Problem, ChallengeType, QuizQuestion } from '../../types';
import { contestService } from '../../services/contestService';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Icons } from '../../components/ui/Icons';
import { Modal } from '../../components/ui/Modal';

// Wizard Steps
const STEPS = ['Type', 'Metadata', 'Content', 'Review'];

const ContestCreate: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  
  // State for Content Modals
  const [isProblemModalOpen, setIsProblemModalOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState<Partial<Problem> | null>(null);

  // Main Form State
  const [contestData, setContestData] = useState<Partial<Contest>>({
    type: ChallengeType.CODE,
    title: '',
    description: '',
    difficulty: 'Easy',
    startDate: '',
    endDate: '',
    status: 'Draft',
    problems: [],
    quizQuestions: [],
    projectRequirements: ''
  });

  useEffect(() => {
    if (location.state?.contest) {
      setContestData(location.state.contest);
      setIsEditMode(true);
    }
  }, [location.state]);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) setCurrentStep(c => c + 1);
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(c => c - 1);
  };

  const handleSave = async (publishedStatus: 'Draft' | 'Published' = 'Published') => {
    setIsSubmitting(true);
    try {
      await contestService.saveContest({ ...contestData, status: publishedStatus } as Contest);
      navigate('/admin/contests');
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Content Handlers
  const saveProblem = (problem: Problem) => {
    const problems = contestData.problems || [];
    const index = problems.findIndex(p => p.id === problem.id);
    
    if (index >= 0) {
      const updated = [...problems];
      updated[index] = problem;
      setContestData({ ...contestData, problems: updated });
    } else {
      setContestData({ ...contestData, problems: [...problems, problem] });
    }
    setIsProblemModalOpen(false);
    setEditingProblem(null);
  };

  const removeProblem = (id: string) => {
    const problems = contestData.problems?.filter(p => p.id !== id) || [];
    setContestData({ ...contestData, problems });
  };

  return (
    <div className="max-w-5xl mx-auto pb-20 min-h-screen p-6 sm:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
            <h2 className="text-2xl font-bold text-text-primary">
            {isEditMode ? 'Edit Contest' : 'Create New Contest'}
            </h2>
            <p className="text-text-secondary text-sm">Configure contest type, details, and challenges.</p>
        </div>
        {isEditMode && (
          <span className="text-xs bg-accent-blue/10 text-accent-blue border border-accent-blue/20 px-3 py-1 rounded-full font-medium">
            Editing Mode
          </span>
        )}
      </div>

      {/* Wizard Progress */}
      <div className="mb-10">
        <div className="flex items-center justify-between relative max-w-3xl mx-auto">
           <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-0.5 bg-primary-medium -z-10"></div>
           {STEPS.map((step, idx) => (
             <div key={idx} className={`flex flex-col items-center bg-bg-app px-2`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold mb-2 transition-all duration-300 border-2 ${
                  idx <= currentStep 
                    ? 'bg-accent-blue text-white border-accent-blue shadow-[0_0_15px_rgba(108,159,246,0.3)]' 
                    : 'bg-bg-card text-text-disabled border-primary-medium'
                }`}>
                  {idx + 1}
                </div>
                <span className={`text-xs font-bold uppercase tracking-wide ${idx <= currentStep ? 'text-accent-blue' : 'text-text-disabled'}`}>
                  {step}
                </span>
             </div>
           ))}
        </div>
      </div>

      <div className="bg-bg-card rounded-xl shadow-xl border border-primary-medium p-6 sm:p-10 min-h-[500px]">
        {currentStep === 0 && (
          <StepType 
             selectedType={contestData.type || ChallengeType.CODE} 
             onSelect={(t) => setContestData({...contestData, type: t})} 
          />
        )}
        
        {currentStep === 1 && (
          <StepMetadata 
            data={contestData} 
            onChange={setContestData} 
            onNext={handleNext} 
          />
        )}

        {currentStep === 2 && (
          <StepContent 
             data={contestData}
             onChange={setContestData}
             onAddProblem={() => {
                setEditingProblem({ id: 'temp_' + Date.now(), testCases: [] });
                setIsProblemModalOpen(true);
             }}
             onEditProblem={(p) => {
                setEditingProblem(p);
                setIsProblemModalOpen(true);
             }}
             onRemoveProblem={removeProblem}
          />
        )}

        {currentStep === 3 && (
          <StepReview 
            data={contestData} 
            onPublish={handleSave}
            isSubmitting={isSubmitting}
            isEditMode={isEditMode}
            onChangeStatus={(s: any) => setContestData({...contestData, status: s})}
          />
        )}
      </div>

      <div className="flex justify-between mt-8 max-w-5xl mx-auto">
          <Button variant="secondary" onClick={handleBack} disabled={currentStep === 0} className="w-auto px-8">
              Back
          </Button>
          {currentStep !== 1 && currentStep !== 3 && (
              <Button onClick={handleNext} className="w-auto px-10">
                  Next Step
              </Button>
          )}
      </div>

      {isProblemModalOpen && editingProblem && (
        <ProblemEditorModal 
          isOpen={isProblemModalOpen}
          initialData={editingProblem}
          onClose={() => setIsProblemModalOpen(false)}
          onSave={saveProblem}
        />
      )}
    </div>
  );
};

const StepType: React.FC<{ selectedType: ChallengeType, onSelect: (t: ChallengeType) => void }> = ({ selectedType, onSelect }) => {
    const types = [
        { id: ChallengeType.CODE, label: 'Coding Challenge', icon: Icons.Code, desc: 'Algorithmic problems with automated test cases and multi-language support.' },
        { id: ChallengeType.QUIZ, label: 'Quiz Challenge', icon: Icons.Trophy, desc: 'Timed multiple choice assessments with instant auto-scoring.' },
        { id: ChallengeType.PROJECT, label: 'Project / Case Study', icon: Icons.Layers, desc: 'Real-world problem statements requiring Git repository submissions.' },
        { id: ChallengeType.WRITING, label: 'Writing / Explanation', icon: Icons.Zap, desc: 'Theory-based responses or essays with text editor submission.' }
    ];

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h3 className="text-2xl font-bold text-text-primary mb-2 text-center">Select Contest Challenge Type</h3>
            <p className="text-text-secondary text-center mb-8 max-w-2xl mx-auto">Choose the primary format for this contest. This determines the submission and evaluation workflow.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
                {types.map(t => (
                    <div 
                        key={t.id}
                        onClick={() => onSelect(t.id)}
                        className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 group ${
                            selectedType === t.id 
                            ? 'bg-accent-blue/5 border-accent-blue shadow-[0_0_20px_rgba(108,159,246,0.15)]' 
                            : 'bg-bg-app border-primary-medium hover:border-accent-blue/40 hover:bg-bg-hover'
                        }`}
                    >
                        {selectedType === t.id && (
                            <div className="absolute top-4 right-4 text-accent-blue">
                                <div className="w-3 h-3 bg-accent-blue rounded-full shadow-[0_0_8px_rgba(108,159,246,0.8)]"></div>
                            </div>
                        )}
                        
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-colors ${
                            selectedType === t.id 
                            ? 'bg-accent-blue text-white shadow-lg shadow-blue-500/30' 
                            : 'bg-primary-medium text-text-secondary group-hover:bg-primary-accent group-hover:text-text-primary'
                        }`}>
                            <t.icon className="w-6 h-6" />
                        </div>
                        
                        <h4 className={`font-bold text-lg mb-2 ${selectedType === t.id ? 'text-accent-blue' : 'text-text-primary'}`}>
                            {t.label}
                        </h4>
                        <p className="text-sm text-text-secondary leading-relaxed">
                            {t.desc}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

const StepMetadata: React.FC<any> = ({ data, onChange, onNext }) => {
  const toLocalInputFormat = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return '';
      const offset = date.getTimezoneOffset() * 60000;
      return (new Date(date.getTime() - offset)).toISOString().slice(0, 16);
    } catch (e) { return ''; }
  };

  const { register, handleSubmit, formState: { errors } } = useForm({ 
    defaultValues: {
      ...data,
      startDate: toLocalInputFormat(data.startDate),
      endDate: toLocalInputFormat(data.endDate)
    } 
  });

  const onSubmit = (formData: any) => {
    const formattedData = {
        ...formData,
        startDate: formData.startDate ? new Date(formData.startDate).toISOString() : '',
        endDate: formData.endDate ? new Date(formData.endDate).toISOString() : ''
    };
    onChange({ ...data, ...formattedData });
    onNext();
  };

  const inputClass = "bg-bg-input border border-primary-medium text-text-primary placeholder-text-disabled rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-accent-blue transition-all duration-200";
  const labelClass = "text-text-secondary";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-text-primary">Contest Details</h2>
        <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 bg-accent-blue/10 rounded-full border border-accent-blue/20">
            <span className="text-xs font-bold text-accent-blue uppercase">{data.type} Contest</span>
        </div>
      </div>
      
      <div className="space-y-1.5">
          <label className={`block text-sm font-medium ${labelClass}`}>Contest Title</label>
          <input 
            {...register('title', { required: 'Title is required' })}
            className={`w-full ${inputClass}`}
            placeholder="e.g. Weekly Algorithm Bash"
          />
          {errors.title && <span className="text-status-danger text-xs">{String(errors.title.message)}</span>}
      </div>

      <div className="space-y-1.5">
        <label className={`block text-sm font-medium ${labelClass}`}>Description</label>
        <textarea 
          {...register('description', { required: 'Description is required' })} 
          className={`w-full ${inputClass}`}
          rows={4}
          placeholder="Brief description of the contest rules and topics..."
        />
         {errors.description && <span className="text-status-danger text-xs">{String(errors.description.message)}</span>}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-1.5">
           <label className={`block text-sm font-medium ${labelClass}`}>Difficulty</label>
           <select {...register('difficulty')} className={`w-full ${inputClass}`}>
             <option value="Easy">Easy</option>
             <option value="Medium">Medium</option>
             <option value="Hard">Hard</option>
           </select>
        </div>
        <div className="space-y-1.5">
          <label className={`block text-sm font-medium ${labelClass}`}>Status</label>
           <select {...register('status')} className={`w-full ${inputClass}`}>
             <option value="Draft">Draft</option>
             <option value="Published">Published (Active)</option>
           </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-1.5">
            <label className={`block text-sm font-medium ${labelClass}`}>Start Date & Time</label>
            <input 
                type="datetime-local" 
                {...register('startDate', { required: 'Start date is required' })} 
                className={`w-full ${inputClass}`}
                style={{ colorScheme: 'dark' }}
            />
             {errors.startDate && <span className="text-status-danger text-xs">{String(errors.startDate.message)}</span>}
        </div>
        <div className="space-y-1.5">
            <label className={`block text-sm font-medium ${labelClass}`}>End Date & Time</label>
            <input 
                type="datetime-local" 
                {...register('endDate', { required: 'End date is required' })} 
                className={`w-full ${inputClass}`}
                style={{ colorScheme: 'dark' }}
            />
            {errors.endDate && <span className="text-status-danger text-xs">{String(errors.endDate.message)}</span>}
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
           <Button type="submit" className="w-auto px-10">Continue to Content</Button>
      </div>
    </form>
  );
};

const StepContent: React.FC<any> = ({ data, onChange, onAddProblem, onEditProblem, onRemoveProblem }) => {
    if (data.type === ChallengeType.CODE) {
        return <ContentCode 
                  problems={data.problems || []} 
                  onAdd={onAddProblem} 
                  onEdit={onEditProblem} 
                  onRemove={onRemoveProblem} 
               />;
    } else if (data.type === ChallengeType.QUIZ) {
        return <ContentQuiz 
                  questions={data.quizQuestions || []}
                  onChange={(qs: any) => onChange({...data, quizQuestions: qs})}
               />;
    } else {
        return <ContentProject 
                  requirements={data.projectRequirements || ''}
                  onChange={(req: string) => onChange({...data, projectRequirements: req})}
                  type={data.type}
               />;
    }
};

const ContentCode: React.FC<any> = ({ problems, onAdd, onEdit, onRemove }) => {
  // ... (Code content component logic same as previous) ...
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
            <h3 className="text-xl font-bold text-text-primary">Manage Problems</h3>
            <p className="text-sm text-text-secondary">Add coding problems with test cases.</p>
        </div>
        <Button variant="secondary" onClick={onAdd} className="w-auto text-sm py-2">
          + Add Problem
        </Button>
      </div>

      {problems.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-primary-medium rounded-xl bg-bg-app/50">
          <div className="w-16 h-16 bg-bg-card rounded-full flex items-center justify-center mx-auto mb-4 border border-primary-medium text-text-disabled">
              <Icons.Code className="w-8 h-8" />
          </div>
          <p className="text-text-secondary mb-2">No problems added yet.</p>
          <p className="text-xs text-text-disabled">Click "Add Problem" to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {problems.map((p: Problem, idx: number) => {
             const hiddenCount = p.testCases?.filter(t => !t.isPublic).length || 0;
             const publicCount = p.testCases?.filter(t => t.isPublic).length || 0;
             return (
              <div key={p.id} className="flex items-center justify-between p-4 bg-bg-app rounded-lg border border-primary-medium hover:border-accent-blue/50 transition-colors">
                <div>
                  <span className="font-mono text-xs text-text-disabled mr-2">#{idx + 1}</span>
                  <span className="font-semibold text-text-primary">{p.title}</span>
                  <div className="ml-6 mt-1 flex gap-2">
                     <span className="text-xs bg-accent-blue/10 text-accent-blue px-2 py-0.5 rounded-full border border-accent-blue/20">{publicCount} Public Tests</span>
                     {hiddenCount > 0 && (
                       <span className="text-xs bg-status-danger/10 text-status-danger px-2 py-0.5 rounded-full border border-status-danger/20 flex items-center gap-1">
                          <Icons.Lock className="w-3 h-3" />
                          {hiddenCount} Hidden Tests
                       </span>
                     )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => onEdit(p)} className="text-sm text-accent-blue hover:text-white hover:underline">Edit</button>
                  <button onClick={() => onRemove(p.id)} className="text-sm text-status-danger hover:text-white hover:underline">Remove</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  );
};

const ContentQuiz: React.FC<{ questions: QuizQuestion[], onChange: (qs: QuizQuestion[]) => void }> = ({ questions, onChange }) => {
    // ... (Quiz content logic same as previous) ...
    const customInputClass = "w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-accent-blue transition-all";

    const addQuestion = () => {
        const newQ: QuizQuestion = {
            id: 'q_' + Date.now(),
            text: '',
            type: 'SINGLE',
            options: [{id: 'opt1', text: ''}, {id: 'opt2', text: ''}],
            correctOptionIds: ['opt1'],
            points: 10
        };
        onChange([...questions, newQ]);
    };

    const updateQuestion = (idx: number, updated: QuizQuestion) => {
        const newQs = [...questions];
        newQs[idx] = updated;
        onChange(newQs);
    };

    const removeQuestion = (idx: number) => {
        onChange(questions.filter((_: any, i: number) => i !== idx));
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-xl font-bold text-text-primary">Quiz Questions</h3>
                    <p className="text-sm text-text-secondary">Create multiple choice questions.</p>
                </div>
                <Button variant="secondary" className="w-auto" onClick={addQuestion}>+ Add Question</Button>
            </div>
            
            <div className="space-y-6">
                {questions.map((q, i) => (
                    <div key={q.id} className="bg-bg-app border border-primary-medium rounded-xl p-5 relative group">
                        <div className="flex justify-between mb-4">
                            <span className="text-text-disabled font-bold text-xs uppercase tracking-wider">Question {i+1}</span>
                            <button onClick={() => removeQuestion(i)} className="text-status-danger text-xs hover:underline opacity-50 group-hover:opacity-100">Remove</button>
                        </div>
                        <div className="space-y-3">
                             <input className={customInputClass} value={q.text} onChange={(e) => updateQuestion(i, {...q, text: e.target.value})} placeholder="Enter question text..." />
                             
                             <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-text-secondary mb-1 block">Type</label>
                                    <select className={customInputClass} value={q.type} onChange={e => updateQuestion(i, {...q, type: e.target.value as any})}>
                                        <option value="SINGLE">Single Choice</option>
                                        <option value="MULTI">Multi Select</option>
                                    </select>
                                </div>
                                <div>
                                     <label className="text-xs text-text-secondary mb-1 block">Points</label>
                                     <input type="number" className={customInputClass} value={q.points} onChange={e => updateQuestion(i, {...q, points: parseInt(e.target.value)})} />
                                </div>
                             </div>

                             <div className="space-y-2 mt-4 bg-bg-card p-3 rounded-lg border border-primary-medium">
                                 <label className="text-xs text-text-secondary font-bold uppercase block mb-2">Options (Check correct answers)</label>
                                 {q.options.map((opt, optIdx) => (
                                     <div key={opt.id} className="flex gap-2 items-center">
                                         <input 
                                            type="checkbox" 
                                            checked={q.correctOptionIds.includes(opt.id)}
                                            onChange={() => {
                                                const current = q.correctOptionIds;
                                                const isSelected = current.includes(opt.id);
                                                let newCorrect;
                                                if (q.type === 'SINGLE') {
                                                    newCorrect = [opt.id];
                                                } else {
                                                    newCorrect = isSelected ? current.filter(id => id !== opt.id) : [...current, opt.id];
                                                }
                                                updateQuestion(i, {...q, correctOptionIds: newCorrect});
                                            }}
                                            className="w-4 h-4 accent-status-success cursor-pointer"
                                         />
                                         <input 
                                            className="flex-1 bg-bg-input border border-primary-medium rounded px-2 py-1.5 text-sm text-text-primary outline-none focus:border-accent-blue"
                                            value={opt.text}
                                            placeholder={`Option ${optIdx + 1}`}
                                            onChange={(e) => {
                                                const newOpts = [...q.options];
                                                newOpts[optIdx] = {...opt, text: e.target.value};
                                                updateQuestion(i, {...q, options: newOpts});
                                            }}
                                         />
                                         <button onClick={() => {
                                             const newOpts = q.options.filter(o => o.id !== opt.id);
                                             updateQuestion(i, {...q, options: newOpts});
                                         }} className="text-text-disabled hover:text-white px-2">x</button>
                                     </div>
                                 ))}
                                 <button 
                                    onClick={() => updateQuestion(i, {...q, options: [...q.options, {id: 'opt'+Date.now(), text: ''}]})}
                                    className="text-xs text-accent-blue hover:underline mt-2 inline-block"
                                 >
                                     + Add Option
                                 </button>
                             </div>
                        </div>
                    </div>
                ))}
                {questions.length === 0 && (
                    <div className="text-center py-12 border-2 border-dashed border-primary-medium rounded-xl bg-bg-app/50">
                        <p className="text-text-secondary">No questions added.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const ContentProject: React.FC<{ requirements: string, onChange: (v: string) => void, type: ChallengeType }> = ({ requirements, onChange, type }) => {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div>
                <h3 className="text-xl font-bold text-text-primary">{type === ChallengeType.PROJECT ? 'Project' : 'Writing'} Requirements</h3>
                <p className="text-sm text-text-secondary">Define expectations for {type === ChallengeType.PROJECT ? 'the Git Repository' : 'the written response'}.</p>
            </div>
            
            <textarea 
                className="w-full bg-bg-input border border-primary-medium rounded-xl p-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-accent-blue transition-all leading-relaxed" 
                rows={12} 
                placeholder={`Detailed instructions...
Example:
1. Expected structure
2. Specific questions to answer`}
                value={requirements} 
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    );
};

const StepReview: React.FC<any> = ({ data, onPublish, isSubmitting, isEditMode, onChangeStatus }) => {
  // ... (Review logic largely same) ...
  const charCount = (data.projectRequirements || '').trim().length;
  const isDraft = data.status === 'Draft';

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-xl font-bold text-text-primary">Review & {isEditMode ? 'Update' : 'Publish'}</h2>
      
      <div className="bg-bg-app p-6 rounded-xl border border-primary-medium space-y-6">
        <div className="flex items-center gap-3 border-b border-primary-medium pb-4">
             <div className="w-10 h-10 bg-accent-blue/10 rounded-lg flex items-center justify-center text-accent-blue">
                 <Icons.Trophy className="w-5 h-5" />
             </div>
             <div>
                 <h3 className="font-bold text-text-primary text-lg">{data.title}</h3>
                 <span className="text-xs font-bold bg-primary-medium px-2 py-0.5 rounded text-text-secondary uppercase">{data.type} Contest</span>
             </div>
        </div>

        <div className="grid grid-cols-2 gap-y-6 gap-x-4 text-text-secondary">
            {/* Metadata Display */}
            <div>
                <p className="text-xs text-text-disabled uppercase mb-1">Difficulty</p>
                <p className="font-medium text-text-primary">{data.difficulty}</p>
            </div>
            <div>
                <p className="text-xs text-text-disabled uppercase mb-1">Status</p>
                <p className={`font-medium ${isDraft ? 'text-status-warning' : 'text-status-success'}`}>{data.status}</p>
            </div>
             <div>
                <p className="text-xs text-text-disabled uppercase mb-1">Start Date</p>
                <p className="font-medium text-text-primary">
                  {data.startDate ? new Date(data.startDate).toLocaleString() : 'Not Set'}
                </p>
            </div>
             <div>
                <p className="text-xs text-text-disabled uppercase mb-1">End Date</p>
                <p className="font-medium text-text-primary">
                  {data.endDate ? new Date(data.endDate).toLocaleString() : 'Not Set'}
                </p>
            </div>
        </div>
        
        <div>
             <p className="text-xs text-text-disabled uppercase mb-2">Content Summary</p>
             <div className="bg-bg-card p-4 rounded-lg border border-primary-medium">
                 {isDraft ? (
                    <div className="flex items-center gap-2 text-text-disabled">
                        <Icons.Lock className="w-4 h-4" />
                        <span className="text-sm italic">Problem count hidden until Published</span>
                    </div>
                 ) : (
                    <>
                        {data.type === ChallengeType.CODE ? (
                            <p className="text-text-primary font-medium">{data.problems?.length || 0} Coding Problems configured.</p>
                        ) : data.type === ChallengeType.QUIZ ? (
                            <p className="text-text-primary font-medium">{data.quizQuestions?.length || 0} Quiz Questions configured.</p>
                        ) : (
                            <p className="text-text-primary font-medium">
                                Manual Requirements: {charCount} characters defined.
                            </p>
                        )}
                    </>
                 )}
             </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        {isDraft && (
            <Button onClick={() => onPublish('Draft')} isLoading={isSubmitting} className="w-auto px-8" variant="secondary">
                Save as Draft
            </Button>
        )}
        <Button onClick={() => onPublish('Published')} isLoading={isSubmitting} className="w-auto px-10" variant="success">
          {isEditMode ? (isDraft ? 'Publish Changes' : 'Update Contest') : 'Publish Contest'}
        </Button>
      </div>
    </div>
  );
};

// ... (TestCaseItem and ProblemEditorModal remain largely the same for Code Challenges) ...
const TestCaseItem: React.FC<any> = ({ item, remove, register }) => {
    return (
        <div className={`p-3 bg-bg-app rounded border relative mb-2 ${item.field.isPublic === false ? 'border-status-danger/30 bg-status-danger/5' : 'border-primary-medium'}`}>
            <button type="button" onClick={() => remove(item.index)} className="absolute top-2 right-2 text-status-danger hover:text-red-400">
                <Icons.X className="w-4 h-4" />
            </button>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="text-xs font-semibold text-text-disabled">Input</label>
                    <textarea {...register(`testCases.${item.index}.input`)} className="w-full bg-bg-input border border-primary-medium rounded p-1 text-xs font-mono text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-blue" rows={2} />
                </div>
                <div>
                    <label className="text-xs font-semibold text-text-disabled">Output</label>
                    <textarea {...register(`testCases.${item.index}.expectedOutput`)} className="w-full bg-bg-input border border-primary-medium rounded p-1 text-xs font-mono text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-blue" rows={2} />
                </div>
            </div>
            <input type="hidden" {...register(`testCases.${item.index}.isPublic`)} value={item.field.isPublic ? "true" : "false"} />
        </div>
    );
};

const ProblemEditorModal: React.FC<any> = ({ isOpen, initialData, onClose, onSave }) => {
  const { register, control, handleSubmit } = useForm({ defaultValues: initialData });
  const { fields, append, remove } = useFieldArray({ control, name: "testCases" });
  const [activeTab, setActiveTab] = useState<'details' | 'testcases'>('details');

  const onSubmit = (data: any) => {
    onSave({ ...initialData, ...data });
  };
  
  const modalInputClass = "w-full bg-bg-input border border-primary-medium rounded-xl p-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-accent-blue transition-all";

  const publicTestCases = fields.map((field, index) => ({ field, index })).filter(item => item.field.isPublic !== false);
  const hiddenTestCases = fields.map((field, index) => ({ field, index })).filter(item => item.field.isPublic === false);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData.id.startsWith('temp') ? "Add Problem" : "Edit Problem"}>
       <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
         <div className="flex border-b border-primary-medium mb-4">
            <button
              type="button"
              className={`px-4 py-2 text-sm font-medium ${activeTab === 'details' ? 'border-b-2 border-accent-blue text-accent-blue' : 'text-text-disabled'}`}
              onClick={() => setActiveTab('details')}
            >
              Problem Details
            </button>
            <button
               type="button"
               className={`px-4 py-2 text-sm font-medium ${activeTab === 'testcases' ? 'border-b-2 border-accent-blue text-accent-blue' : 'text-text-disabled'}`}
               onClick={() => setActiveTab('testcases')}
            >
              Test Cases ({fields.length})
            </button>
         </div>

         {activeTab === 'details' ? (
           <div className="space-y-4">
             <div className="space-y-1">
                <label className="text-sm font-medium text-text-secondary">Title</label>
                <input {...register('title', { required: true })} className={modalInputClass} />
             </div>
             
             <div className="space-y-1">
                <label className="text-sm font-medium text-text-secondary">Problem Statement</label>
                <textarea {...register('statement', { required: true })} className={modalInputClass} rows={4} />
             </div>

             <div className="grid grid-cols-2 gap-3">
               <div className="space-y-1">
                  <label className="text-sm font-medium text-text-secondary">Input Format</label>
                  <textarea {...register('inputFormat')} className={modalInputClass} rows={2} />
               </div>
               <div className="space-y-1">
                  <label className="text-sm font-medium text-text-secondary">Output Format</label>
                  <textarea {...register('outputFormat')} className={modalInputClass} rows={2} />
               </div>
             </div>
             
             <div className="space-y-1">
                <label className="text-sm font-medium text-text-secondary">Constraints</label>
                <input {...register('constraints')} className={modalInputClass} />
             </div>
           </div>
         ) : (
           <div className="space-y-6">
             <div>
                 <div className="flex justify-between items-center mb-2 border-b border-primary-medium pb-2">
                    <h4 className="text-sm font-bold text-text-primary flex items-center gap-2">
                         <Icons.Zap className="w-4 h-4 text-accent-blue" />
                         Public Test Cases
                    </h4>
                    <button 
                      type="button" 
                      onClick={() => append({ id: Date.now().toString(), input: '', expectedOutput: '', isPublic: true })}
                      className="text-xs bg-accent-blue text-white px-3 py-1.5 rounded hover:bg-opacity-90"
                    >
                      + Add Public
                    </button>
                 </div>
                 {publicTestCases.length === 0 && <p className="text-xs text-text-disabled italic mb-2">No public test cases.</p>}
                 {publicTestCases.map(item => <TestCaseItem key={item.field.id} item={item} remove={remove} register={register} />)}
             </div>

             <div className="bg-status-danger/5 p-4 rounded-xl border border-status-danger/10">
                 <div className="flex justify-between items-center mb-2 border-b border-status-danger/20 pb-2">
                    <h4 className="text-sm font-bold text-status-danger flex items-center gap-2">
                         <Icons.Lock className="w-4 h-4" />
                         Hidden Test Cases (Admin Only)
                    </h4>
                    <button 
                      type="button" 
                      onClick={() => append({ id: Date.now().toString(), input: '', expectedOutput: '', isPublic: false })}
                      className="text-xs bg-status-danger text-white px-3 py-1.5 rounded hover:bg-opacity-90"
                    >
                      + Add Hidden
                    </button>
                 </div>
                 <p className="text-xs text-text-secondary mb-3">
                    These test cases will NEVER be shown to students. They are used for final score evaluation.
                 </p>
                 {hiddenTestCases.length === 0 && <p className="text-xs text-text-disabled italic mb-2">No hidden test cases.</p>}
                 {hiddenTestCases.map(item => <TestCaseItem key={item.field.id} item={item} remove={remove} register={register} />)}
             </div>
           </div>
         )}

         <div className="pt-4 border-t border-primary-medium flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose} className="w-auto px-4">Cancel</Button>
            <Button type="submit" className="w-auto px-4">Save Problem</Button>
         </div>
       </form>
    </Modal>
  );
};

export default ContestCreate;
