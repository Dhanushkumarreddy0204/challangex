
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../src/lib/firebase'; // Import main auth to get current admin ID
import { CONFIG } from '../config';
import { UserRole } from '../types';
import { metricsService } from './metricsService';

const SEED_STUDENTS = [
  { name: "Aarav Sharma", email: "aarav.sharma01@gmail.com", password: "Aarav@123" },
  { name: "Ananya Reddy", email: "ananya.reddy02@gmail.com", password: "Ananya#234" },
  { name: "Rohit Verma", email: "rohit.verma03@gmail.com", password: "Rohit@345" },
  { name: "Sneha Patel", email: "sneha.patel04@gmail.com", password: "Sneha#456" },
  { name: "Karan Mehta", email: "karan.mehta05@gmail.com", password: "Karan@567" },
  { name: "Pooja Nair", email: "pooja.nair06@gmail.com", password: "Pooja#678" },
  { name: "Rahul Singh", email: "rahul.singh07@gmail.com", password: "Rahul@789" },
  { name: "Neha Gupta", email: "neha.gupta08@gmail.com", password: "Neha#890" },
  { name: "Arjun Iyer", email: "arjun.iyer09@gmail.com", password: "Arjun@901" },
  { name: "Kavya Rao", email: "kavya.rao10@gmail.com", password: "Kavya#012" },
  { name: "Suresh Kumar", email: "suresh.kumar11@gmail.com", password: "Suresh@112" },
  { name: "Divya Malhotra", email: "divya.malhotra12@gmail.com", password: "Divya#223" },
  { name: "Aman Jain", email: "aman.jain13@gmail.com", password: "Aman@334" },
  { name: "Ritu Chawla", email: "ritu.chawla14@gmail.com", password: "Ritu#445" },
  { name: "Nikhil Das", email: "nikhil.das15@gmail.com", password: "Nikhil@556" },
  { name: "Shalini Mishra", email: "shalini.mishra16@gmail.com", password: "Shalini#667" },
  { name: "Varun Khanna", email: "varun.khanna17@gmail.com", password: "Varun@778" },
  { name: "Meena Joshi", email: "meena.joshi18@gmail.com", password: "Meena#889" },
  { name: "Aditya Kulkarni", email: "aditya.kulkarni19@gmail.com", password: "Aditya@990" },
  { name: "Priya Banerjee", email: "priya.banerjee20@gmail.com", password: "Priya#101" }
];

export const seedingService = {
  /**
   * Batch registers the students from the user list.
   * Uses a secondary app instance to avoid logging out the current admin.
   */
  async seedStudents(): Promise<{ created: number; skipped: number }> {
    const currentAdmin = auth.currentUser;
    if (!currentAdmin) throw new Error("Must be logged in as admin to seed.");

    const secondaryApp = initializeApp({
      apiKey: CONFIG.FIREBASE.API_KEY,
      authDomain: CONFIG.FIREBASE.AUTH_DOMAIN,
      projectId: CONFIG.FIREBASE.PROJECT_ID,
      storageBucket: CONFIG.FIREBASE.STORAGE_BUCKET,
      messagingSenderId: CONFIG.FIREBASE.MESSAGING_SENDER_ID,
      appId: CONFIG.FIREBASE.APP_ID
    }, "SeedingApp");

    const secondaryAuth = getAuth(secondaryApp);
    let created = 0;
    let skipped = 0;

    for (const student of SEED_STUDENTS) {
      try {
        // 1. Create Auth User
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, student.email, student.password);
        const firebaseUser = userCredential.user;

        // 2. Set Display Name
        await updateProfile(firebaseUser, { displayName: student.name });

        // 3. Create Firestore Doc linked to current Admin
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          name: student.name,
          email: student.email,
          role: UserRole.STUDENT,
          adminId: currentAdmin.uid, // LINK TO ADMIN
          createdAt: new Date().toISOString(),
          isSeeded: true
        });

        // 4. Update Global Metrics
        await metricsService.incrementStudentCount();
        
        // 5. Sign out secondary app to clear for next student
        await signOut(secondaryAuth);
        
        created++;
      } catch (error: any) {
        if (error.code === 'auth/email-already-in-use') {
          skipped++;
        } else {
          console.error(`Failed to seed student ${student.email}:`, error);
        }
      }
    }

    return { created, skipped };
  }
};
