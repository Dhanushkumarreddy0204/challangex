
import { collection, doc, getDocs, setDoc, updateDoc, deleteDoc, query, getDoc, writeBatch, addDoc } from 'firebase/firestore';
import { db, auth } from '../src/lib/firebase';
import { LearningModule, ModuleProgress, Course, LearningQuiz, LearningTask } from '../types';

const COURSES_COL = 'courses';
const MODULES_SUBCOL = 'modules';
const PROGRESS_COL = 'student_progress';

// --- SEED DATA DEFINITION ---
const SEED_COURSES: Course[] = [
  { id: 'python', title: 'Python', description: 'Beginner to Advanced Learning Path', icon: 'Code', totalModules: 15, isActive: true },
  { id: 'java', title: 'Java', description: 'Enterprise, Android, OOP', icon: 'Coffee', totalModules: 10, isActive: true },
  { id: 'cpp', title: 'C / C++', description: 'System Programming, Gaming, Performance', icon: 'Cpu', totalModules: 8, isActive: true },
  { id: 'js', title: 'JavaScript', description: 'Web Development, Frontend, Backend', icon: 'Globe', totalModules: 10, isActive: true },
  { id: 'git', title: 'Git & GitHub', description: 'Version Control, Collaboration', icon: 'GitBranch', totalModules: 6, isActive: true },
  { id: 'cloud', title: 'Cloud Computing', description: 'AWS, Azure, GCP Concepts', icon: 'Cloud', totalModules: 6, isActive: true },
  { id: 'firebase', title: 'Firebase & GCP', description: 'Serverless, Database, Auth', icon: 'Database', totalModules: 6, isActive: true },
  { id: 'datascience', title: 'Data Science', description: 'Analysis, Visualization, Statistics', icon: 'BarChart', totalModules: 8, isActive: true },
  { id: 'ml', title: 'Machine Learning', description: 'AI, Models, Training', icon: 'Brain', totalModules: 8, isActive: true },
  { id: 'cybersecurity', title: 'Cybersecurity', description: 'Network Security, Ethical Hacking', icon: 'Shield', totalModules: 6, isActive: true },
];

const CURRICULUM_DEFINITIONS: Record<string, { titles: string[], assignAt: number[] }> = {
  python: {
    titles: [
        "Introduction to Python",          // 1
        "Variables and Data Types",        // 2
        "Input and Output",                // 3
        "Conditional Statements",          // 4
        "Loops",                           // 5 (Assignment 1)
        "Functions",                       // 6
        "Lists & Tuples",                  // 7
        "Dictionaries & Sets",             // 8
        "Strings",                         // 9
        "File Handling",                   // 10 (Assignment 2)
        "Object-Oriented Programming",     // 11
        "Exception Handling",              // 12
        "Modules & Packages",              // 13
        "Working with APIs",               // 14
        "Mini Project (Advanced)"          // 15
    ],
    assignAt: [5, 10] // Assignments after Module 5 and 10
  },
  // Other courses definitions...
  java: { titles: ["Java Overview", "Variables", "Control Flow", "Methods", "OOP", "Collections", "Exceptions", "IO", "Threads", "Spring"], assignAt: [5, 10] },
  cpp: { titles: ["Basics", "Data Types", "Flow", "Functions", "Arrays", "Pointers", "Structs", "STL"], assignAt: [8] },
  js: { titles: ["Syntax", "Scope", "Functions", "DOM", "ES6", "Async", "Fetch", "React Intro", "Hooks", "Deploy"], assignAt: [5, 10] },
  git: { titles: ["Basics", "Commands", "Branching", "PRs", "Conflicts", "Actions"], assignAt: [6] },
  cloud: { titles: ["Concepts", "Models", "VMs", "Storage", "Network", "Security"], assignAt: [6] },
  firebase: { titles: ["Overview", "Auth", "Firestore", "Storage", "Functions", "Deploy"], assignAt: [6] },
  datascience: { titles: ["NumPy", "Pandas", "Cleaning", "Viz", "Stats", "EDA", "Modeling", "Project"], assignAt: [8] },
  ml: { titles: ["Intro", "Supervised", "Unsupervised", "Features", "Training", "Eval", "Deploy", "Project"], assignAt: [8] },
  cybersecurity: { titles: ["Threats", "Crypto", "Auth", "Web Sec", "Network Sec", "Ops"], assignAt: [6] }
};

// --- RICH PYTHON CONTENT MAP ---
const SPECIFIC_PYTHON_CONTENT: Record<string, Partial<LearningModule>> = {
    "Introduction to Python": {
        content: `# Introduction to Python\n\n**What is Python?**\nPython is a high-level, interpreted programming language known for its simplicity and readability. It is widely used in web development, data science, AI, and automation.\n\n**Why Python?**\n- **Beginner Friendly:** Syntax mimics plain English.\n- **Versatile:** Use it for scripts, web apps, or ML models.\n- **Huge Ecosystem:** Thousands of libraries available.`,
        exampleCode: `print("Hello, Python!")`,
        exampleDescription: "The simplest Python program. It prints text to the console.",
        quiz: [
            { question: "What type of language is Python?", options: ["Compiled", "Interpreted", "Assembly", "Machine Code"], correctIndex: 1, explanation: "Python is an interpreted language, meaning code is executed line by line." },
            { question: "Which function is used to output text?", options: ["echo()", "write()", "print()", "log()"], correctIndex: 2, explanation: "print() is the standard function for output." },
            { question: "Python is primarily used for?", options: ["Web Dev", "Data Science", "AI", "All of the above"], correctIndex: 3, explanation: "Python is a general-purpose language." }
        ],
        task: {
            type: 'CODE',
            prompt: "Write a program that prints your name to the console.",
            starterCode: `# Write your code here\n`,
            expectedCriteria: "The code must use the print() function and output a string."
        }
    },
};

// Helper for generating seed module
const generateSeedModule = (courseId: string, title: string, index: number, hasAssignment: boolean): Partial<LearningModule> => {
  const modNum = index + 1;
  const lang = courseId.toUpperCase();
  
  // 1. Python Specific Logic
  if (courseId === 'python' && SPECIFIC_PYTHON_CONTENT[title]) {
      const specific = SPECIFIC_PYTHON_CONTENT[title];
      return {
          ...specific,
          isPublished: true,
          // CRITICAL FIX: Ensure 'assignment' is null if undefined, NEVER undefined
          assignment: specific.assignment || (hasAssignment ? {
              title: `${lang} Milestone ${modNum}`,
              scenario: `Apply your skills from the last 5 modules.`,
              requirements: ["Demonstrate all key concepts", "Clean code", "Comments"],
              submissionType: 'REPO' as const
          } : null) 
      } as any;
  }

  // 2. Generic Logic
  const quiz: LearningQuiz[] = [
    { question: `What is the primary focus of ${title}?`, options: ["Concept A", "Concept B", "Concept C", "All of the above"], correctIndex: 3, explanation: `This module covers all aspects of ${title}.` },
    { question: `Which keyword is essential in ${title}?`, options: ["def", "class", "import", "Context-dependent"], correctIndex: 3, explanation: "Keywords vary based on specific syntax usage." },
    { question: "True or False: This is a compiled concept.", options: ["True", "False"], correctIndex: 1, explanation: "It depends on the specific language runtime." }
  ];

  const task: LearningTask = {
    type: 'CODE',
    prompt: `Write a code snippet demonstrating **${title}**.`,
    starterCode: `// Implementation for ${title}\n\nfunction demo() {\n  // your code\n}`,
    expectedCriteria: `Must correctly implement logic related to ${title} without syntax errors.`
  };

  return {
    title,
    content: `# ${title}\n\n## Overview\nThis module covers the essential concepts of **${title}**. You will learn how to apply these principles in real-world scenarios.\n\n### Key Learning Objectives\n- Understand the core syntax\n- Analyze performance implications\n- Implement best practices\n\n\`\`\`${courseId}\n// Example Code\nprint("Welcome to ${title}");\n\`\`\``,
    exampleCode: `// Example for ${title}\n\n// 1. Initialize\nconst x = 10;\n\n// 2. Process\nif (x > 5) {\n    console.log("Valid");\n}`,
    exampleDescription: `A basic demonstration of ${title} syntax and logic flow.`,
    quiz,
    task,
    // CRITICAL FIX: Explicit null
    assignment: hasAssignment ? {
        title: `${lang} Milestone`,
        scenario: `Build a real-world application using ${lang}.`,
        requirements: ["Implement core logic", "Ensure clean code", "Handle errors"],
        submissionType: 'REPO' as const
    } : null, 
    isPublished: true 
  } as any;
};

export const learningService = {
  
  async getCourses(): Promise<Course[]> {
    try {
      const colRef = collection(db, COURSES_COL);
      const snapshot = await getDocs(colRef);
      
      if (snapshot.empty) {
        await this.seedCurriculum();
        const seededSnapshot = await getDocs(colRef);
        return seededSnapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as Course));
      }

      const courses = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as Course));
      return courses.sort((a, b) => a.title.localeCompare(b.title));
    } catch (error) {
      console.warn("Error fetching courses:", error);
      return []; 
    }
  },

  async saveCourse(course: Partial<Course>): Promise<void> {
      const docId = course.id || course.title?.toLowerCase().replace(/\s+/g, '_') || 'new_course';
      const ref = doc(db, COURSES_COL, docId);
      await setDoc(ref, {
          ...course,
          id: docId,
          totalModules: course.totalModules || 0,
          isActive: course.isActive ?? true,
          updatedAt: new Date().toISOString()
      }, { merge: true });
  },

  async deleteCourse(courseId: string): Promise<void> {
      await deleteDoc(doc(db, COURSES_COL, courseId));
  },

  async seedCurriculum(): Promise<{ updated: number, errors: number }> {
      let updatedCount = 0;
      let errorCount = 0;
      const batch = writeBatch(db);
      
      SEED_COURSES.forEach(course => {
          const ref = doc(db, COURSES_COL, course.id);
          batch.set(ref, { ...course }, { merge: true });
      });

      await batch.commit();

      for (const [courseId, def] of Object.entries(CURRICULUM_DEFINITIONS)) {
          const courseRef = doc(db, COURSES_COL, courseId);
          
          for (let idx = 0; idx < def.titles.length; idx++) {
              const title = def.titles[idx];
              const modId = `${courseId}_module_${String(idx + 1).padStart(2, '0')}`;
              const modRef = doc(collection(courseRef, MODULES_SUBCOL), modId);
              
              try {
                  const modSnap = await getDoc(modRef);
                  // Generate Data with FIXED null assignment
                  const hasAssignment = def.assignAt.includes(idx + 1);
                  const seedData = generateSeedModule(courseId, title, idx, hasAssignment);

                  if (!modSnap.exists()) {
                      await setDoc(modRef, {
                          id: modId,
                          courseId: courseId,
                          order: idx + 1,
                          ...seedData
                      });
                      updatedCount++;
                  } else {
                      // Always update content to fix bad data
                      await updateDoc(modRef, { ...seedData });
                      updatedCount++;
                  }
              } catch (e) {
                  console.error(`Error seeding module ${modId}`, e);
                  errorCount++;
              }
          }
      }

      await this.syncAllCourseCounts();
      return { updated: updatedCount, errors: errorCount };
  },

  async syncAllCourseCounts() {
      const coursesSnap = await getDocs(collection(db, COURSES_COL));
      const batch = writeBatch(db);
      
      for (const courseDoc of coursesSnap.docs) {
          const modulesSnap = await getDocs(collection(courseDoc.ref, MODULES_SUBCOL));
          const actualCount = modulesSnap.size;
          
          if (courseDoc.data().totalModules !== actualCount) {
              batch.update(courseDoc.ref, { totalModules: actualCount });
          }
      }
      await batch.commit();
  },

  async getCurriculum(courseId: string, onlyPublished: boolean = false): Promise<LearningModule[]> {
      try {
          const modulesRef = collection(db, COURSES_COL, courseId, MODULES_SUBCOL);
          let q = query(modulesRef);

          const snap = await getDocs(q);
          let modules = snap.docs.map(d => ({ id: d.id, courseId, ...d.data() as any } as LearningModule));
          
          if (onlyPublished) {
              modules = modules.filter(m => m.isPublished !== false);
          }

          return modules.sort((a, b) => a.order - b.order);
      } catch (e) {
          console.error("Error loading curriculum:", e);
          return [];
      }
  },

  async createModule(moduleData: LearningModule): Promise<void> {
      const courseRef = doc(db, COURSES_COL, moduleData.courseId);
      const modulesRef = collection(courseRef, MODULES_SUBCOL);
      const newModule = { ...moduleData, createdAt: new Date().toISOString() };
      await addDoc(modulesRef, newModule);
      await this.syncAllCourseCounts();
  },

  async updateModule(moduleId: string, data: Partial<LearningModule>): Promise<void> {
      if (!data.courseId) throw new Error("Course ID required for update");
      const modRef = doc(db, COURSES_COL, data.courseId, MODULES_SUBCOL, moduleId);
      await updateDoc(modRef, data);
  },

  async deleteModule(moduleId: string, courseId: string): Promise<void> {
      const modRef = doc(db, COURSES_COL, courseId, MODULES_SUBCOL, moduleId);
      await deleteDoc(modRef);
      await this.syncAllCourseCounts();
  },

  async getStudentProgress(userId: string): Promise<Record<string, ModuleProgress>> {
    try {
      const docRef = doc(db, PROGRESS_COL, userId);
      const snap = await getDoc(docRef);
      if (snap.exists()) return snap.data() as Record<string, ModuleProgress>;
    } catch (error) {}
    return {};
  },

  async markModuleComplete(moduleId: string, scores: { quiz: number, task: number, assignment?: number }) {
    const user = auth.currentUser;
    if (!user) return;
    const courseId = moduleId.split('_module_')[0];

    try {
      const docRef = doc(db, PROGRESS_COL, user.uid);
      const docSnap = await getDoc(docRef);
      const currentData = docSnap.exists() ? docSnap.data() : {};

      const moduleUpdate = {
          moduleId,
          completed: true,
          quizScore: scores.quiz,
          taskScore: scores.task,
          assignmentScore: scores.assignment || 0,
          completedAt: new Date().toISOString()
      };

      const updates: any = { [moduleId]: moduleUpdate };

      if (courseId && courseId !== moduleId) {
          const courseRef = doc(db, COURSES_COL, courseId);
          const courseSnap = await getDoc(courseRef);
          const totalModules = courseSnap.exists() ? (courseSnap.data().totalModules || 0) : 0;

          let completedCount = 1;
          Object.keys(currentData).forEach(key => {
              if (key !== moduleId && key.startsWith(courseId + '_') && currentData[key].completed) {
                  completedCount++;
              }
          });

          const safeTotal = Math.max(totalModules, completedCount); 
          const mastery = safeTotal > 0 ? Math.round((completedCount / safeTotal) * 100) : 0;

          updates[`languages.${courseId}`] = {
              totalModules: safeTotal,
              completedModules: completedCount,
              masteryPercentage: mastery,
              lastUpdated: new Date().toISOString()
          };
      }

      await setDoc(docRef, updates, { merge: true });
    } catch (error) {
        console.error("Failed to update progress:", error);
    }
  }
};
