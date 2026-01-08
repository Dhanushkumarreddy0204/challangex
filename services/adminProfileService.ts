
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../src/lib/firebase';
import { AdminProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

const ADMINS_COL = 'admins';

export const adminProfileService = {
  /**
   * Generates a unique 4-digit code (1000-9999).
   * Checks Firestore to ensure no collision.
   */
  async generateUnique4DigitCode(): Promise<number> {
    let unique = false;
    let code = 0;
    
    // Safety break to prevent infinite loops (though highly unlikely with 9000 combinations and few admins)
    let attempts = 0; 
    const MAX_ATTEMPTS = 50;

    while (!unique && attempts < MAX_ATTEMPTS) {
      attempts++;
      // Generate random between 1000 and 9999
      code = Math.floor(1000 + Math.random() * 9000);
      
      const q = query(collection(db, ADMINS_COL), where("adminCode", "==", code));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        unique = true;
      }
    }

    if (!unique) {
        throw new Error("Failed to generate unique admin code after multiple attempts.");
    }

    return code;
  },

  /**
   * Ensures an admin profile exists in the `admins` collection.
   * If not, generates a unique code and creates it.
   * If yes, updates the lastLoginAt timestamp.
   */
  async ensureAdminProfile(user: FirebaseUser): Promise<void> {
    if (!user) return;

    const adminRef = doc(db, ADMINS_COL, user.uid);
    try {
      const snapshot = await getDoc(adminRef);

      if (snapshot.exists()) {
        // Profile exists, just update login time
        // Also ensure email is synced if it changed
        await updateDoc(adminRef, {
          lastLoginAt: new Date().toISOString(),
          email: user.email || '' // Keep email fresh
        });
      } else {
        // First time admin setup
        const newCode = await this.generateUnique4DigitCode();
        
        // Use auth display name if available, otherwise empty string to trigger UI prompt
        const initialName = user.displayName || ""; 

        const newProfile: AdminProfile = {
          id: user.uid,
          fullName: initialName,
          email: user.email || '',
          adminCode: newCode,
          role: 'admin',
          status: 'active',
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString()
        };

        await setDoc(adminRef, newProfile);
        console.log(`[Admin Profile] Created new profile for ${user.email} with code ${newCode}`);
      }
    } catch (error) {
      console.error("[Admin Profile] Failed to ensure admin profile:", error);
    }
  },

  /**
   * Fetches the current admin's profile details.
   */
  async getMyProfile(userId: string): Promise<AdminProfile | null> {
    try {
      const ref = doc(db, ADMINS_COL, userId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
          const data = snap.data();
          return { id: snap.id, ...data } as AdminProfile;
      }
      return null;
    } catch (error) {
      console.error("Error fetching admin profile:", error);
      return null;
    }
  },

  /**
   * Update admin full name
   */
  async updateProfileName(userId: string, fullName: string): Promise<void> {
      const ref = doc(db, ADMINS_COL, userId);
      await updateDoc(ref, { fullName });
  }
};
