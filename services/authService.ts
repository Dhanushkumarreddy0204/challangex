
import { 
  signInWithEmailAndPassword, 
  signOut, 
  createUserWithEmailAndPassword,
  updateProfile,
  deleteUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, query, collection, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../src/lib/firebase';
import { AuthResponse, User, UserRole } from '../types';
import { adminProfileService } from './adminProfileService';

// Allowed Admins List
export const ADMIN_EMAILS = [
  'cdhanushkumarreddy@gmail.com',
  'jaanu@gmail.com'
];

export const authService = {
  /**
   * Login using Real Firebase Auth
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    // Basic Input Validation
    if (!email || !password) {
      throw { message: "Email and password are required." };
    }

    try {
      // 1. Authenticate with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // 2. Determine Role
      let userRole = UserRole.STUDENT;
      let userName = firebaseUser.displayName || email.split('@')[0];
      let linkedAdminId: string | undefined;

      const isAdminEmail = ADMIN_EMAILS.some(admin => admin.toLowerCase() === email.toLowerCase());

      // STRICT ADMIN CHECK
      if (isAdminEmail) {
        userRole = UserRole.ADMIN;
        
        // CRITICAL: Force sync the admin role to Firestore users collection
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid), {
            email: email,
            role: 'admin',
            name: userName,
            lastLogin: new Date().toISOString()
          }, { merge: true });
          
          // Ensure Admin Profile (admins collection) exists with unique code
          await adminProfileService.ensureAdminProfile(firebaseUser);

        } catch (e: any) {
          console.warn("Warning: Failed to sync admin metadata to Firestore.", e.code);
        }

      } else {
        // Fetch role and linked admin from Firestore
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data() as any;
            userRole = userData.role as UserRole;
            userName = userData.name || userName;
            linkedAdminId = userData.adminId;
            
            // Safety check: If Firestore says admin, treat as admin
            if (userRole === UserRole.ADMIN) {
                await adminProfileService.ensureAdminProfile(firebaseUser);
            }
          }
        } catch (error) {
          console.error("Firestore profile fetch/sync failed:", error);
        }
      }

      const user: User = {
        id: firebaseUser.uid,
        name: userName,
        email: firebaseUser.email || '',
        role: userRole,
        adminId: linkedAdminId
      };

      const accessToken = await firebaseUser.getIdToken();

      return { accessToken, user };

    } catch (error: any) {
      console.error("Auth Error:", error.code, error.message);
      
      let message = "An error occurred during sign in.";

      // Special handling for new Admin Setup
      if (ADMIN_EMAILS.includes(email.toLowerCase()) && 
          (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found')) {
         throw { message: "Admin account not recognized. Please contact system owner." };
      }
      
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          message = "Incorrect email or password. Please Register first if you haven't created an account yet.";
          break;
        case 'auth/too-many-requests':
          message = "Access temporarily disabled due to many failed login attempts. Please try again later.";
          break;
        case 'auth/user-disabled':
          message = "This account has been disabled.";
          break;
        default:
          message = error.message || "Invalid credentials";
      }

      throw { message };
    }
  },

  async logout(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  },

  async refresh(): Promise<AuthResponse> {
    const firebaseUser = auth.currentUser;
    
    if (!firebaseUser) {
      throw { message: "No active session" };
    }

    const accessToken = await firebaseUser.getIdToken(true);
    let userRole = UserRole.STUDENT;
    let adminId: string | undefined;

    if (ADMIN_EMAILS.some(e => e.toLowerCase() === firebaseUser.email?.toLowerCase())) {
      userRole = UserRole.ADMIN;
    } else {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const data = userDoc.data() as any;
        userRole = data.role as UserRole;
        adminId = data.adminId;
      }
    }

    return {
      accessToken,
      user: {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email || 'User',
        email: firebaseUser.email || '',
        role: userRole,
        adminId
      }
    };
  },

  /**
   * Register a new Student linked to a specific Admin
   */
  async register(name: string, email: string, password: string, adminCode?: string): Promise<void> {
    // 1. Pre-flight Validation to prevent 400 Bad Request
    if (!name || name.trim().length < 2) {
      throw { message: "Name must be at least 2 characters long." };
    }
    if (!email || !email.includes('@')) {
      throw { message: "Please enter a valid email address." };
    }
    if (!password || password.length < 6) {
      throw { message: "Password must be at least 6 characters long." };
    }

    try {
      const isSuperAdmin = ADMIN_EMAILS.includes(email.toLowerCase());
      let linkedAdminId: string | null = null;
      let codeNum: number | null = null;

      if (!isSuperAdmin) {
        if (!adminCode) {
            throw new Error("Invalid Admin Code. Please get the 4-digit code from your instructor.");
        }
        
        // Validate Admin Code in Firestore BEFORE Auth creation
        codeNum = parseInt(adminCode);
        if (isNaN(codeNum)) throw new Error("Invalid admin code format.");

        const adminsQuery = query(collection(db, 'admins'), where('adminCode', '==', codeNum));
        const adminSnapshot = await getDocs(adminsQuery);

        if (adminSnapshot.empty) {
          throw new Error("Invalid Admin Code. Please get the 4-digit code from your instructor.");
        }

        const adminDoc = adminSnapshot.docs[0];
        linkedAdminId = adminDoc.id; // This is the Admin's UID
      }

      // 2. Create Auth User
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      try {
        // 3. Update Display Name
        await updateProfile(user, { displayName: name });

        // 4. Create User Document in Firestore with Linkage
        // Atomic Flow: If this fails, we must rollback the auth user creation
        await setDoc(doc(db, 'users', user.uid), {
          name,
          email,
          role: isSuperAdmin ? UserRole.ADMIN : UserRole.STUDENT,
          adminId: isSuperAdmin ? null : linkedAdminId, // Link student to admin
          adminCode: isSuperAdmin ? null : codeNum,
          createdAt: new Date().toISOString()
        });
      } catch (firestoreError: any) {
        console.error("Firestore Registration Error. Rolling back Auth User.", firestoreError);
        // ROLLBACK: Delete the auth user so they can try registering again
        await deleteUser(user).catch(e => console.error("Rollback failed:", e));
        throw new Error("Failed to create user profile. Please try again.");
      }

      // 5. Sign out immediately so user can log in via Login Page
      await signOut(auth);

    } catch (error: any) {
      let message = error.message || "Registration failed.";
      const errorCode = error.code || '';
      
      // Handle Firebase errors robustly
      if (errorCode === 'auth/email-already-in-use' || message.includes('email-already-in-use')) {
        message = "This email is already registered. Please sign in instead.";
        console.warn("Registration validation:", "Email already in use"); 
      } else if (errorCode === 'auth/weak-password') {
        message = "Password should be at least 6 characters.";
        console.warn("Registration validation:", "Weak password");
      } else if (errorCode === 'auth/invalid-email') {
        message = "Invalid email format.";
      } else {
        // Log genuine unexpected errors
        console.error("Registration error:", error.message || error);
      }

      throw { message };
    }
  }
};
