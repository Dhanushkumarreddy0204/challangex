
import React, { useEffect, useState } from 'react';
import { learningService } from '../../services/learningService';
import { LearningModule, Course, LearningQuiz } from '../../types';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Icons } from '../../components/ui/Icons';
import { useForm, useFieldArray } from 'react-hook-form';
import { Badge } from '../../components/ui/Badge';

const ManageLanguages: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [editingModule, setEditingModule] = useState<LearningModule | null>(null);
  const [isCreateModuleOpen, setIsCreateModuleOpen] = useState(false);
  
  // Course CRUD Modals
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    setLoading(true);
    const data = await learningService.getCourses();
    setCourses(data);
    setLoading(false);
  };

  const loadCurriculum = async (courseId: string) => {
    setLoading(true);
    const data = await learningService.getCurriculum(courseId, false); // Admin sees all
    setModules(data);
    setLoading(false);
  };

  const handleCourseSelect = (course: Course) => {
      setSelectedCourse(course);
      loadCurriculum(course.id);
  };

  // --- COURSE CRUD ---
  const handleSaveCourse = async (data: any) => {
      await learningService.saveCourse(data);
      await loadCourses();
      setIsCourseModalOpen(false);
      setEditingCourse(null);
  };

  const handleDeleteCourse = async () => {
      if (courseToDelete) {
          await learningService.deleteCourse(courseToDelete);
          await loadCourses();
          setCourseToDelete(null);
          setIsDeleteConfirmOpen(false);
      }
  };

  // --- MODULE CRUD ---
  const handleSaveModule = async (data: Partial<LearningModule>) => {
    if (editingModule && selectedCourse) {
      // Must ensure courseId is present for the service to find the subcollection
      await learningService.updateModule(editingModule.id, { ...data, courseId: selectedCourse.id });
      await loadCurriculum(selectedCourse.id);
      setEditingModule(null);
    }
  };

  const handleCreateModule = async (data: any) => {
    if (selectedCourse) {
        const maxOrder = modules.length > 0 ? Math.max(...modules.map(m => m.order)) : 0;
        
        // Ensure data from form is respected
        const newModule = {
            ...data,
            order: maxOrder + 1,
            courseId: selectedCourse.id,
            isPublished: data.isPublished !== false, // Default true if undefined
            // Only defaults if not provided
            quiz: data.quiz || [],
            task: data.task || { 
                type: 'CODE', 
                prompt: 'Write a program to...', 
                starterCode: '# Starter code',
                expectedCriteria: 'Correct syntax and logic.'
            }
        } as LearningModule;
        
        await learningService.createModule(newModule);
        await loadCurriculum(selectedCourse.id);
        setIsCreateModuleOpen(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
      if (selectedCourse) {
          await learningService.deleteModule(moduleId, selectedCourse.id);
          await loadCurriculum(selectedCourse.id);
      }
  };

  if (!selectedCourse) {
      return (
          <div className="space-y-6 animate-in fade-in">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-primary-medium pb-6">
                   <div>
                       <h2 className="text-2xl font-bold text-text-primary">Course Management</h2>
                       <p className="text-text-secondary">Create and manage linear learning paths.</p>
                   </div>
                   <Button onClick={() => { setEditingCourse({}); setIsCourseModalOpen(true); }} className="w-auto">
                       + Add New Course
                   </Button>
              </div>

              {loading ? (
                  <div className="p-12 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue inline-block"></div></div>
              ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {courses.map(course => (
                          <div 
                            key={course.id} 
                            className={`bg-bg-card border rounded-xl p-6 transition-all hover:shadow-lg group flex flex-col justify-between ${course.isActive ? 'border-primary-medium hover:border-accent-blue/50' : 'border-primary-medium opacity-75 bg-bg-app/50'}`}
                          >
                              <div onClick={() => handleCourseSelect(course)} className="cursor-pointer">
                                  <div className="flex justify-between items-start mb-4">
                                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${course.isActive ? 'bg-accent-blue/10 text-accent-blue group-hover:bg-accent-blue group-hover:text-white' : 'bg-primary-medium text-text-disabled'}`}>
                                         <Icons.Code className="w-6 h-6" />
                                      </div>
                                      <Badge variant={course.isActive ? 'success' : 'neutral'}>{course.isActive ? 'Active' : 'Disabled'}</Badge>
                                  </div>
                                  <h3 className="text-lg font-bold text-text-primary mb-2">{course.title}</h3>
                                  <p className="text-sm text-text-secondary mb-4 line-clamp-2 h-10">{course.description}</p>
                                  <div className="text-xs text-text-disabled font-medium mb-4">
                                      {course.totalModules || 0} Modules Configured
                                  </div>
                              </div>
                              
                              <div className="flex gap-2 pt-4 border-t border-primary-medium mt-auto">
                                  <button 
                                    onClick={() => { setEditingCourse(course); setIsCourseModalOpen(true); }}
                                    className="flex-1 py-2 text-xs font-bold uppercase tracking-wide bg-bg-app border border-primary-medium rounded hover:bg-bg-hover hover:text-accent-blue transition-colors"
                                  >
                                      Edit
                                  </button>
                                  <button 
                                    onClick={() => { setCourseToDelete(course.id); setIsDeleteConfirmOpen(true); }}
                                    className="px-3 py-2 text-status-danger hover:bg-status-danger/10 rounded transition-colors"
                                  >
                                      <Icons.X className="w-4 h-4" />
                                  </button>
                              </div>
                          </div>
                      ))}
                  </div>
              )}

              {/* Course Editor Modal */}
              <CourseEditorModal 
                  isOpen={isCourseModalOpen}
                  initialData={editingCourse}
                  onClose={() => { setIsCourseModalOpen(false); setEditingCourse(null); }}
                  onSave={handleSaveCourse}
              />

              {/* Delete Confirm */}
              <Modal isOpen={isDeleteConfirmOpen} onClose={() => setIsDeleteConfirmOpen(false)} title="Delete Course">
                  <div className="space-y-4">
                      <p className="text-text-secondary">
                          Are you sure you want to delete this course? All associated modules will be orphaned.
                      </p>
                      <div className="flex justify-end gap-3 pt-4">
                          <Button variant="secondary" onClick={() => setIsDeleteConfirmOpen(false)} className="w-auto">Cancel</Button>
                          <Button variant="danger" onClick={handleDeleteCourse} className="w-auto">Delete Permanently</Button>
                      </div>
                  </div>
              </Modal>
          </div>
      );
  }

  // MODULE EDITOR VIEW
  return (
    <div className="space-y-6 animate-in fade-in">
        <div className="flex justify-between items-end border-b border-primary-medium pb-6">
           <div>
               <button onClick={() => setSelectedCourse(null)} className="flex items-center text-text-secondary hover:text-text-primary mb-2 text-sm font-medium">
                   <Icons.ArrowRight className="w-4 h-4 mr-1 rotate-180" /> Back to Courses
               </button>
               <h2 className="text-2xl font-bold text-text-primary">{selectedCourse.title} Modules</h2>
               <p className="text-text-secondary">Define the sequential learning path.</p>
           </div>
           <Button onClick={() => setIsCreateModuleOpen(true)} className="w-auto">
               + Add New Module
           </Button>
        </div>

        {loading ? (
            <div className="p-12 text-center text-text-secondary">Loading Curriculum...</div>
        ) : (
            <div className="space-y-4">
                {modules.map((mod, idx) => (
                    <div key={mod.id} className={`bg-bg-card rounded-xl border p-4 flex items-center gap-4 transition-colors group ${mod.isPublished !== false ? 'border-primary-medium hover:border-accent-blue/30' : 'border-dashed border-text-disabled opacity-75'}`}>
                        <div className="w-10 h-10 rounded-full bg-bg-app border border-primary-medium flex items-center justify-center font-bold text-text-secondary shrink-0">
                            {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-text-primary flex items-center gap-2">
                                {mod.title}
                                {mod.assignment && <Badge variant="warning" className="text-[10px]">Milestone</Badge>}
                                {mod.isPublished === false && <Badge variant="neutral" className="text-[10px]">Draft</Badge>}
                            </h4>
                            <p className="text-xs text-text-secondary truncate">{mod.content?.substring(0, 100)}...</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-bg-app px-2 py-1 rounded text-text-disabled border border-primary-medium uppercase tracking-wider">
                                Quiz: {mod.quiz?.length || 0} Qs
                            </span>
                            <span className="text-[10px] bg-bg-app px-2 py-1 rounded text-text-disabled border border-primary-medium uppercase tracking-wider">
                                Task: {mod.task ? 'Yes' : 'No'}
                            </span>
                        </div>
                        <div className="flex gap-2">
                            <Button 
                                variant="secondary" 
                                className="w-auto px-4 py-2 text-xs h-auto"
                                onClick={() => setEditingModule(mod)}
                            >
                                Edit
                            </Button>
                            <button 
                                onClick={() => handleDeleteModule(mod.id)}
                                className="p-2 text-status-danger hover:bg-status-danger/10 rounded transition-colors"
                            >
                                <Icons.X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
                
                {modules.length === 0 && (
                    <div className="text-center py-16 border-2 border-dashed border-primary-medium rounded-xl bg-bg-app/30">
                        <Icons.Layers className="w-12 h-12 text-text-disabled mx-auto mb-3 opacity-30" />
                        <p className="text-text-secondary font-medium">No curriculum modules found.</p>
                        <p className="text-xs text-text-disabled mt-1">Add the first module to start building this path.</p>
                    </div>
                )}
            </div>
        )}

        {/* Module Modals */}
        {editingModule && (
            <ModuleEditorModal 
                isOpen={!!editingModule} 
                onClose={() => setEditingModule(null)} 
                initialData={editingModule}
                onSave={handleSaveModule}
                title={`Edit Module: ${editingModule.title}`}
            />
        )}

        {isCreateModuleOpen && (
             <ModuleEditorModal 
                isOpen={isCreateModuleOpen} 
                onClose={() => setIsCreateModuleOpen(false)} 
                // Default empty structure to allow user to add quizzes/tasks
                initialData={{ 
                    title: '', 
                    content: '', 
                    exampleCode: '',
                    isPublished: true,
                    quiz: [],
                    task: { type: 'CODE', prompt: '', starterCode: '', expectedCriteria: '' }
                } as any}
                onSave={handleCreateModule}
                title="Create New Module"
            />
        )}
    </div>
  );
};

// --- Sub-components ---

const CourseEditorModal: React.FC<{ isOpen: boolean, onClose: () => void, initialData: any, onSave: (d: any) => void }> = ({ isOpen, onClose, initialData, onSave }) => {
    const { register, handleSubmit, reset } = useForm({ defaultValues: initialData || {} });
    
    useEffect(() => {
        if (isOpen && initialData) reset(initialData);
    }, [isOpen, initialData, reset]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={initialData?.id ? "Edit Course" : "Create Course"}>
            <form onSubmit={handleSubmit(onSave)} className="space-y-4">
                <Input label="Title" placeholder="e.g. Rust Programming" {...register('title', { required: true })} />
                <div className="space-y-1">
                    <label className="text-sm font-bold text-text-secondary">Description</label>
                    <textarea className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none" rows={3} {...register('description')} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Icon Name" placeholder="Code, Cpu, etc." {...register('icon')} />
                    <div className="space-y-1">
                        <label className="text-sm font-bold text-text-secondary">Status</label>
                        <select className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none" {...register('isActive')}>
                            <option value="true">Active</option>
                            <option value="false">Disabled (Hidden)</option>
                        </select>
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose} className="w-auto">Cancel</Button>
                    <Button type="submit" className="w-auto">Save Course</Button>
                </div>
            </form>
        </Modal>
    );
};

const ModuleEditorModal: React.FC<{ isOpen: boolean, onClose: () => void, initialData: LearningModule, onSave: (data: Partial<LearningModule>) => Promise<void>, title: string }> = ({ isOpen, onClose, initialData, onSave, title }) => {
    const { register, control, handleSubmit, watch, setValue } = useForm({
        defaultValues: {
            ...initialData,
            // Explicitly set isPublished if missing in initialData, default to true
            isPublished: initialData.isPublished !== false,
            task: initialData.task || { type: 'CODE', prompt: '', starterCode: '', expectedCriteria: '' },
            assignment: initialData.assignment // May be undefined
        }
    });
    const { fields: quizFields, append: appendQuiz, remove: removeQuiz } = useFieldArray({ control, name: "quiz" });
    const [activeTab, setActiveTab] = useState<'content' | 'quiz' | 'task' | 'assignment'>('content');
    const [hasAssignment, setHasAssignment] = useState(!!initialData.assignment);

    const onSubmit = async (data: any) => {
        // Clear assignment data if unchecked
        if (!hasAssignment) {
            data.assignment = null;
        }
        await onSave(data);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                
                {/* Tabs */}
                <div className="flex border-b border-primary-medium mb-4 overflow-x-auto">
                    <button type="button" onClick={() => setActiveTab('content')} className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'content' ? 'border-accent-blue text-accent-blue' : 'border-transparent text-text-disabled'}`}>Content</button>
                    <button type="button" onClick={() => setActiveTab('quiz')} className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'quiz' ? 'border-accent-blue text-accent-blue' : 'border-transparent text-text-disabled'}`}>Quiz ({quizFields.length})</button>
                    <button type="button" onClick={() => setActiveTab('task')} className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'task' ? 'border-accent-blue text-accent-blue' : 'border-transparent text-text-disabled'}`}>Mini Task</button>
                    <button type="button" onClick={() => setActiveTab('assignment')} className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'assignment' ? 'border-accent-blue text-accent-blue' : 'border-transparent text-text-disabled'}`}>Assignment</button>
                </div>

                {activeTab === 'content' && (
                    <div className="space-y-4 animate-in fade-in">
                        <div className="flex justify-between items-center bg-bg-app p-3 rounded-lg border border-primary-medium mb-2">
                            <span className="text-sm font-bold text-text-secondary">Visibility</span>
                            <div className="flex items-center gap-2">
                                <label className="text-xs font-bold text-text-primary mr-2">
                                    <input type="checkbox" {...register('isPublished')} className="mr-1 accent-accent-blue" />
                                    Publish to Students
                                </label>
                            </div>
                        </div>

                        <Input label="Module Title" {...register('title', { required: true })} />
                        <div className="space-y-1">
                            <label className="text-sm font-bold text-text-secondary">Explanation (Markdown)</label>
                            <textarea 
                                className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none" 
                                rows={6}
                                {...register('content', { required: true })}
                                placeholder="Explain the concept clearly..."
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-bold text-text-secondary">Example Code Block</label>
                            <textarea 
                                className="w-full bg-[#1e1e1e] border border-primary-medium rounded-xl p-3 text-sm font-mono text-text-primary focus:border-accent-blue outline-none" 
                                rows={4}
                                {...register('exampleCode')}
                                placeholder="print('Hello World')"
                            />
                        </div>
                        <Input label="Example Description" {...register('exampleDescription')} placeholder="Briefly explain the code..." />
                    </div>
                )}

                {activeTab === 'quiz' && (
                    <div className="space-y-4 animate-in fade-in">
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-text-secondary">Questions</span>
                            <button type="button" onClick={() => appendQuiz({ question: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' })} className="text-xs text-accent-blue hover:underline">+ Add Question</button>
                        </div>
                        {quizFields.map((field, idx) => (
                            <div key={field.id} className="bg-bg-app border border-primary-medium rounded-xl p-4 relative">
                                <button type="button" onClick={() => removeQuiz(idx)} className="absolute top-2 right-2 text-status-danger text-xs hover:underline">Remove</button>
                                <div className="space-y-3">
                                    <Input label={`Question ${idx + 1}`} {...register(`quiz.${idx}.question` as const, { required: true })} />
                                    
                                    <div className="grid grid-cols-2 gap-2">
                                        {[0, 1, 2, 3].map((optIdx) => (
                                            <div key={optIdx} className="flex gap-2 items-center">
                                                <input 
                                                    type="radio" 
                                                    value={optIdx} 
                                                    {...register(`quiz.${idx}.correctIndex` as const)}
                                                    className="accent-accent-blue"
                                                />
                                                <input 
                                                    className="w-full bg-bg-input border border-primary-medium rounded px-2 py-1 text-xs text-text-primary"
                                                    placeholder={`Option ${optIdx + 1}`}
                                                    {...register(`quiz.${idx}.options.${optIdx}` as const, { required: true })}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <Input label="Explanation (Why is the answer correct?)" {...register(`quiz.${idx}.explanation` as const)} placeholder="Explained after wrong attempt" />
                                </div>
                            </div>
                        ))}
                        {quizFields.length === 0 && <p className="text-center text-text-disabled text-xs py-4">No quiz questions added.</p>}
                    </div>
                )}

                {activeTab === 'task' && (
                    <div className="space-y-4 animate-in fade-in">
                        <div className="space-y-1">
                            <label className="text-sm font-bold text-text-secondary">Task Prompt</label>
                            <textarea 
                                className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none"
                                rows={3}
                                {...register('task.prompt')} 
                                placeholder="Describe what the student needs to do..."
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-bold text-text-secondary">Starter Code</label>
                            <textarea 
                                className="w-full bg-[#1e1e1e] border border-primary-medium rounded-xl p-3 text-sm font-mono text-text-primary focus:border-accent-blue outline-none"
                                rows={3}
                                {...register('task.starterCode')} 
                                placeholder="# Function definition..."
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-bold text-text-secondary">Evaluation Rules (Hidden from Student)</label>
                            <textarea 
                                className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none"
                                rows={3}
                                {...register('task.expectedCriteria')} 
                                placeholder="Instructions for the AI evaluator (e.g., Check for recursion use)"
                            />
                        </div>
                    </div>
                )}

                {activeTab === 'assignment' && (
                    <div className="space-y-4 animate-in fade-in">
                        <div className="flex items-center gap-2 bg-bg-app p-3 rounded-lg border border-primary-medium">
                            <input 
                                type="checkbox" 
                                checked={hasAssignment} 
                                onChange={(e) => setHasAssignment(e.target.checked)} 
                                className="w-5 h-5 accent-accent-blue"
                            />
                            <span className="font-bold text-text-primary text-sm">Enable Assignment for this Module?</span>
                        </div>

                        {hasAssignment && (
                            <>
                                <Input label="Assignment Title" {...register('assignment.title')} placeholder="e.g. Data Analysis Project" />
                                <div className="space-y-1">
                                    <label className="text-sm font-bold text-text-secondary">Scenario (Real World Problem)</label>
                                    <textarea 
                                        className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none" 
                                        rows={4}
                                        {...register('assignment.scenario')}
                                        placeholder="Describe the context..."
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-sm font-bold text-text-secondary">Submission Type</label>
                                        <select className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none" {...register('assignment.submissionType')}>
                                            <option value="TEXT">Written Answer</option>
                                            <option value="REPO">Git Repository Link</option>
                                        </select>
                                    </div>
                                </div>
                                
                                <div className="space-y-1">
                                    <label className="text-sm font-bold text-text-secondary">Requirements (One per line)</label>
                                    <textarea 
                                        className="w-full bg-bg-input border border-primary-medium rounded-xl p-3 text-sm text-text-primary focus:border-accent-blue outline-none" 
                                        rows={4}
                                        placeholder="- Use OOP principles&#10;- Handle exceptions&#10;- Include tests"
                                        onChange={(e) => {
                                            // Split by new line for array storage
                                            const lines = e.target.value.split('\n').filter(l => l.trim().length > 0);
                                            setValue('assignment.requirements', lines);
                                        }}
                                        defaultValue={initialData.assignment?.requirements?.join('\n')}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-4 border-t border-primary-medium mt-2">
                    <Button type="button" variant="secondary" onClick={onClose} className="w-auto">Cancel</Button>
                    <Button type="submit" className="w-auto">Save Module</Button>
                </div>
            </form>
        </Modal>
    );
}

export default ManageLanguages;
