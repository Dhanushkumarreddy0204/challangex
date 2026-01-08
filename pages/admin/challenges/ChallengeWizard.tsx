
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { Challenge, Problem, Difficulty, ChallengeType, QuizQuestion, QuizOption, LanguageConfig } from '../../../types';
import { challengeService } from '../../../services/challengeService';
import { languageService } from '../../../services/languageService'; // Import Service
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Icons } from '../../../components/ui/Icons';

const STEPS = ['Type', 'Metadata', 'Content', 'Review'];

const ChallengeWizard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState<Partial<Challenge>>({
    type: ChallengeType.CODE,
    title: '',
    shortDescription: '',
    longDescription: '',
    difficulty: 'Medium',
    status: 'Draft',
    assignedLanguages: [], // Empty initially
    problems: [],
    quizQuestions: [],
    tags: []
  });

  useEffect(() => {
    // Load data if editing
    if (location.state?.challenge) {
      setData(location.state.challenge);
    }
  }, [location.state]);

  const handleSave = async (status: 'Draft' | 'Scheduled' | 'Live') => {
    await challengeService.saveChallenge({ ...data, status } as Challenge);
    navigate('/admin/challenges');
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      {/* Wizard Stepper */}
      <div className="mb-8 flex justify-between items-center bg-bg-card p-4 rounded-xl shadow-sm border border-primary-medium overflow-x-auto">
        {STEPS.map((s, i) => (
            <div key={s} className={`flex items-center ${i < STEPS.length -1 ? 'flex-1 min-w-[100px]' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${i <= currentStep ? 'bg-accent-blue text-white' : 'bg-primary-medium text-text-disabled'}`}>
                    {i + 1}
                </div>
                <span className={`ml-2 text-sm font-medium ${i <= currentStep ? 'text-text-primary' : 'text-text-disabled'}`}>{s}</span>
                {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-4 ${i < currentStep ? 'bg-accent-blue' : 'bg-primary-medium'}`}></div>}
            </div>
        ))}
      </div>

      <div className="bg-bg-card p-8 rounded-xl shadow-lg border border-primary-medium min-h-[500px]">
        {currentStep === 0 && <StepType data={data} onChange={setData} />}
        {currentStep === 1 && <StepMetadata data={data} onChange={setData} />}
        {currentStep === 2 && <StepContent data={data} onChange={setData} />}
        {currentStep === 3 && <StepReview data={data} />}
      </div>

      <div className="flex justify-between mt-6">
        <Button variant="secondary" onClick={() => setCurrentStep(Math.max(0, currentStep - 1))} disabled={currentStep === 0} className="w-auto px-6">Back</Button>
        <div className="flex gap-2">
            {currentStep === 3 && (
                <>
                 <Button variant="secondary" onClick={() => handleSave('Draft')} className="w-auto px-6">Save Draft</Button>
                 <Button onClick={() => handleSave('Live')} variant="success" className="w-auto px-6">Publish Live</Button>
                </>
            )}
            {currentStep < 3 && (
                <Button onClick={() => setCurrentStep(Math.min(3, currentStep + 1))} className="w-auto px-6">Next</Button>
            )}
        </div>
      </div>
    </div>
  );
};

const customInputClass = "w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-accent-blue transition-all";

// --- Step 0: Type Selection ---
const StepType: React.FC<any> = ({ data, onChange }) => {
    const types = [
        { id: ChallengeType.CODE, label: 'Coding Challenge', icon: Icons.Code, desc: 'Algorithmic problems with automated test cases.' },
        { id: ChallengeType.QUIZ, label: 'Quiz', icon: Icons.Trophy, desc: 'Multiple choice questions with auto-scoring.' },
        { id: ChallengeType.PROJECT, label: 'Project / Case Study', icon: Icons.Layers, desc: 'Git Repository link submission required.' },
        { id: ChallengeType.WRITING, label: 'Writing / Explanation', icon: Icons.Zap, desc: 'Direct text input submission.' }
    ];

    return (
        <div>
            <h3 className="text-xl font-bold text-text-primary mb-6">Select Challenge Type</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {types.map(t => (
                    <div 
                        key={t.id}
                        onClick={() => onChange({ ...data, type: t.id })}
                        className={`p-6 rounded-xl border cursor-pointer transition-all hover:-translate-y-1 ${data.type === t.id ? 'bg-accent-blue/10 border-accent-blue shadow-[0_0_15px_rgba(108,159,246,0.2)]' : 'bg-bg-app border-primary-medium hover:border-accent-blue/50'}`}
                    >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${data.type === t.id ? 'bg-accent-blue text-white' : 'bg-primary-medium text-text-secondary'}`}>
                            <t.icon className="w-6 h-6" />
                        </div>
                        <h4 className={`font-bold text-lg mb-2 ${data.type === t.id ? 'text-accent-blue' : 'text-text-primary'}`}>{t.label}</h4>
                        <p className="text-sm text-text-secondary">{t.desc}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

// --- Step 1: Metadata (Unchanged) ---
const StepMetadata: React.FC<any> = ({ data, onChange }) => {
    const [availableLanguages, setAvailableLanguages] = useState<LanguageConfig[]>([]);

    useEffect(() => {
        const sub = languageService.subscribeToEnabledLanguages(setAvailableLanguages);
        return () => sub();
    }, []);

    const toggleLang = (langName: string) => {
        const current = data.assignedLanguages || [];
        if (current.includes(langName)) {
            onChange({ ...data, assignedLanguages: current.filter((l: string) => l !== langName) });
        } else {
            onChange({ ...data, assignedLanguages: [...current, langName] });
        }
    };

    return (
        <div className="space-y-4 max-w-2xl">
            <h3 className="text-lg font-bold text-text-primary mb-4">Challenge Basics</h3>
            <Input label="Title" value={data.title} onChange={e => onChange({...data, title: e.target.value})} />
            <Input label="Short Description" value={data.shortDescription} onChange={e => onChange({...data, shortDescription: e.target.value})} />
            
            <div className="space-y-1">
                <label className="text-sm font-medium text-text-secondary">Detailed Description (Markdown)</label>
                <textarea className={`${customInputClass} h-32`} value={data.longDescription} onChange={e => onChange({...data, longDescription: e.target.value})} />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-sm font-medium text-text-secondary">Difficulty</label>
                    <select className={customInputClass} value={data.difficulty} onChange={e => onChange({...data, difficulty: e.target.value})}>
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                    </select>
                </div>
            </div>

            {data.type === ChallengeType.CODE && (
                <div className="space-y-2 bg-bg-app p-4 rounded-xl border border-primary-medium">
                    <label className="text-sm font-medium text-text-secondary mb-1 block">Assigned Languages (Select allowed)</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                         {availableLanguages.length === 0 && <span className="text-xs text-text-disabled">No languages enabled in system.</span>}
                         {availableLanguages.map(lang => (
                             <div 
                                key={lang.id} 
                                onClick={() => toggleLang(lang.name)}
                                className={`text-xs px-3 py-2 rounded cursor-pointer border transition-colors flex items-center justify-between ${
                                    data.assignedLanguages?.includes(lang.name) 
                                    ? 'bg-accent-blue/10 border-accent-blue text-accent-blue font-bold' 
                                    : 'bg-bg-input border-primary-medium text-text-secondary hover:border-text-secondary'
                                }`}
                             >
                                 {lang.name}
                                 {data.assignedLanguages?.includes(lang.name) && <Icons.X className="w-3 h-3 rotate-45" />}
                             </div>
                         ))}
                    </div>
                </div>
            )}

             <div className="grid grid-cols-2 gap-4">
                <Input type="datetime-local" label="Start Date" value={data.startDate ? data.startDate.slice(0,16) : ''} onChange={e => onChange({...data, startDate: e.target.value})} style={{ colorScheme: 'dark' }} />
                <Input type="datetime-local" label="End Date" value={data.endDate ? data.endDate.slice(0,16) : ''} onChange={e => onChange({...data, endDate: e.target.value})} style={{ colorScheme: 'dark' }} />
            </div>
            
             <div className="space-y-1">
                 <label className="text-sm font-medium text-text-secondary">Tags (comma separated)</label>
                 <input className={customInputClass} placeholder="e.g. Algorithms, Data Structures, Design" value={data.tags?.join(', ')} onChange={e => onChange({...data, tags: e.target.value.split(',').map((s:string) => s.trim())})} />
            </div>
        </div>
    )
}

// --- Step 2: Content ---
const StepContent: React.FC<any> = ({ data, onChange }) => {
    if (data.type === ChallengeType.CODE) {
        return <CodingContent data={data} onChange={onChange} />;
    } else if (data.type === ChallengeType.QUIZ) {
        return <QuizContent data={data} onChange={onChange} />;
    } else {
        return <ProjectContent data={data} onChange={onChange} />;
    }
};

const CodingContent: React.FC<any> = ({ data, onChange }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProblem, setEditingProblem] = useState<Partial<Problem> | null>(null);

    const saveProblem = (p: Problem) => {
        const list = data.problems || [];
        const idx = list.findIndex((ex: Problem) => ex.id === p.id);
        const newList = idx >= 0 ? list.map((ex: Problem) => ex.id === p.id ? p : ex) : [...list, p];
        onChange({...data, problems: newList});
        setIsModalOpen(false);
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between">
                <h3 className="text-lg font-bold text-text-primary">Coding Problems</h3>
                <Button variant="secondary" className="w-auto" onClick={() => { setEditingProblem({ id: 'p_'+Date.now(), testCases: [] }); setIsModalOpen(true); }}>+ Add Problem</Button>
            </div>
            
            <div className="space-y-3">
                {data.problems?.map((p: Problem, i: number) => (
                    <div key={p.id} className="border border-primary-medium bg-bg-app p-4 rounded-lg flex justify-between items-center hover:bg-bg-hover">
                        <div><span className="font-bold text-text-disabled mr-4">#{i+1}</span> {p.title}</div>
                        <button className="text-sm text-accent-blue" onClick={() => { setEditingProblem(p); setIsModalOpen(true); }}>Edit</button>
                    </div>
                ))}
            </div>

            {isModalOpen && editingProblem && (
                <ProblemModal isOpen={isModalOpen} initialData={editingProblem} onClose={() => setIsModalOpen(false)} onSave={saveProblem} />
            )}
        </div>
    )
}

const QuizContent: React.FC<any> = ({ data, onChange }) => {
    const questions = data.quizQuestions || [];
    
    const addQuestion = () => {
        const newQ: QuizQuestion = {
            id: 'q_' + Date.now(),
            text: 'New Question',
            type: 'SINGLE',
            options: [{id: 'opt1', text: 'Option 1'}, {id: 'opt2', text: 'Option 2'}],
            correctOptionIds: ['opt1'],
            points: 10
        };
        onChange({...data, quizQuestions: [...questions, newQ]});
    };

    const updateQuestion = (idx: number, updated: QuizQuestion) => {
        const newQs = [...questions];
        newQs[idx] = updated;
        onChange({...data, quizQuestions: newQs});
    };

    const removeQuestion = (idx: number) => {
        onChange({...data, quizQuestions: questions.filter((_: any, i: number) => i !== idx)});
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-text-primary">Quiz Questions</h3>
                <Button variant="secondary" className="w-auto" onClick={addQuestion}>+ Add Question</Button>
            </div>
            
            <div className="space-y-6">
                {questions.map((q: QuizQuestion, i: number) => (
                    <div key={q.id} className="bg-bg-app border border-primary-medium rounded-xl p-4">
                        <div className="flex justify-between mb-4">
                            <span className="text-text-disabled font-bold">Question {i+1}</span>
                            <button onClick={() => removeQuestion(i)} className="text-status-danger text-xs hover:underline">Remove</button>
                        </div>
                        <div className="space-y-3">
                             <input className={customInputClass} value={q.text} onChange={(e) => updateQuestion(i, {...q, text: e.target.value})} placeholder="Question Text" />
                             
                             <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-text-secondary">Type</label>
                                    <select className={customInputClass} value={q.type} onChange={e => updateQuestion(i, {...q, type: e.target.value as any})}>
                                        <option value="SINGLE">Single Choice</option>
                                        <option value="MULTI">Multi Select</option>
                                    </select>
                                </div>
                                <div>
                                     <label className="text-xs text-text-secondary">Points</label>
                                     <input type="number" className={customInputClass} value={q.points} onChange={e => updateQuestion(i, {...q, points: parseInt(e.target.value)})} />
                                </div>
                             </div>

                             <div className="space-y-2 mt-2">
                                 <label className="text-xs text-text-secondary font-bold uppercase">Options</label>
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
                                            className="flex-1 bg-bg-input border border-primary-medium rounded px-2 py-1 text-sm text-text-primary"
                                            value={opt.text}
                                            onChange={(e) => {
                                                const newOpts = [...q.options];
                                                newOpts[optIdx] = {...opt, text: e.target.value};
                                                updateQuestion(i, {...q, options: newOpts});
                                            }}
                                         />
                                         <button onClick={() => {
                                             const newOpts = q.options.filter(o => o.id !== opt.id);
                                             updateQuestion(i, {...q, options: newOpts});
                                         }} className="text-text-disabled hover:text-white">x</button>
                                     </div>
                                 ))}
                                 <button 
                                    onClick={() => updateQuestion(i, {...q, options: [...q.options, {id: 'opt'+Date.now(), text: ''}]})}
                                    className="text-xs text-accent-blue hover:underline"
                                 >
                                     + Add Option
                                 </button>
                             </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const ProjectContent: React.FC<any> = ({ data, onChange }) => {
    return (
        <div className="space-y-6">
            <h3 className="text-lg font-bold text-text-primary">{data.type === ChallengeType.PROJECT ? 'Project' : 'Writing'} Guidelines</h3>
            <p className="text-text-secondary text-sm">Define what the student needs to submit (e.g., repository structure, specific essay questions).</p>
            
            <textarea 
                className={customInputClass} 
                rows={6} 
                placeholder={data.type === ChallengeType.PROJECT ? "Enter repo requirements..." : "Enter writing prompt..."}
                value={data.projectRequirements ? data.projectRequirements[0] : (data.longDescription || '')} 
                onChange={(e) => onChange({...data, projectRequirements: [e.target.value], longDescription: e.target.value})}
            />
        </div>
    );
};

// --- Step 3: Review ---
const StepReview: React.FC<any> = ({ data }) => {
    return (
        <div className="space-y-6">
            <h3 className="text-lg font-bold text-text-primary">Review Challenge</h3>
            <div className="grid grid-cols-2 gap-6 bg-bg-app p-6 rounded-lg border border-primary-medium">
                <div>
                    <label className="text-xs font-bold text-text-disabled uppercase">Type</label>
                    <p className="font-medium text-lg text-accent-blue">{data.type}</p>
                </div>
                <div>
                    <label className="text-xs font-bold text-text-disabled uppercase">Title</label>
                    <p className="font-medium text-lg text-text-primary">{data.title}</p>
                </div>
                <div>
                    <label className="text-xs font-bold text-text-disabled uppercase">Schedule</label>
                    <p className="text-sm text-text-primary">{new Date(data.startDate).toLocaleString()} - {new Date(data.endDate).toLocaleString()}</p>
                </div>
                 <div>
                    <label className="text-xs font-bold text-text-disabled uppercase">Content</label>
                    <p className="text-sm text-text-primary">
                        {data.type === ChallengeType.CODE ? `${data.problems?.length} Problems` : 
                         data.type === ChallengeType.QUIZ ? `${data.quizQuestions?.length} Questions` : 
                         'Manual Instructions'}
                    </p>
                </div>
            </div>
        </div>
    )
}

// --- Shared: Problem Modal ---
const ProblemModal: React.FC<any> = ({ isOpen, initialData, onClose, onSave }) => {
    const { register, control, handleSubmit } = useForm({ defaultValues: initialData });
    const { fields, append, remove } = useFieldArray({ control, name: "testCases" });

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Edit Problem">
            <form onSubmit={handleSubmit(onSave)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                <Input label="Title" {...register('title')} />
                <div className="grid grid-cols-2 gap-4">
                     <Input label="Points" type="number" {...register('points', {valueAsNumber: true})} />
                     <Input label="Constraints" {...register('constraints')} />
                </div>
                <div>
                    <label className="text-sm font-medium text-text-secondary">Statement</label>
                    <textarea className={customInputClass} rows={3} {...register('statement')} />
                </div>
                
                <div className="border-t border-primary-medium pt-4">
                    <div className="flex justify-between items-center mb-2">
                         <h4 className="font-medium text-sm text-text-primary">Test Cases</h4>
                         <button type="button" onClick={() => append({id: Date.now().toString(), input: '', expectedOutput: '', isPublic: false})} className="text-xs text-accent-blue">+ Add</button>
                    </div>
                    {fields.map((field, idx) => (
                        <div key={field.id} className="grid grid-cols-12 gap-2 mb-2 bg-bg-app p-2 rounded border border-primary-medium">
                            <div className="col-span-5"><input placeholder="Input" className="w-full text-xs p-1 bg-bg-input border border-primary-medium text-text-primary rounded focus:outline-none focus:ring-1 focus:ring-accent-blue" {...register(`testCases.${idx}.input`)} /></div>
                            <div className="col-span-5"><input placeholder="Output" className="w-full text-xs p-1 bg-bg-input border border-primary-medium text-text-primary rounded focus:outline-none focus:ring-1 focus:ring-accent-blue" {...register(`testCases.${idx}.expectedOutput`)} /></div>
                            <div className="col-span-2 flex items-center justify-end gap-2">
                                <input type="checkbox" {...register(`testCases.${idx}.isPublic`)} title="Is Public?" className="accent-accent-blue" />
                                <button type="button" onClick={() => remove(idx)} className="text-status-danger">x</button>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="flex justify-end gap-2 mt-4">
                    <Button type="button" variant="secondary" onClick={onClose} className="w-auto">Cancel</Button>
                    <Button type="submit" className="w-auto">Save</Button>
                </div>
            </form>
        </Modal>
    )
}

export default ChallengeWizard;
