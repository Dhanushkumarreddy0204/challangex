
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../src/lib/firebase';
import { User, AuthResponse, UserRole } from '../types';
import { authService, ADMIN_EMAILS } from '../services/authService';

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Real Firebase Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const token = await firebaseUser.getIdToken();
          setAccessToken(token);

          // Determine Role and Linkage
          let userRole = UserRole.STUDENT;
          let linkedAdminId: string | undefined = undefined;
          let adminCode: number | undefined = undefined;

          // 1. Check hardcoded admin emails
          if (firebaseUser.email && ADMIN_EMAILS.some(e => e.toLowerCase() === firebaseUser.email!.toLowerCase())) {
            userRole = UserRole.ADMIN;
          } else {
            // 2. Fetch profile from Firestore to get Role and Admin Linkage
            try {
              const userDocRef = doc(db, 'users', firebaseUser.uid);
              const userDoc = await getDoc(userDocRef);
              if (userDoc.exists()) {
                const data = userDoc.data() as any;
                if (data.role) userRole = data.role as UserRole;
                linkedAdminId = data.adminId; // CRITICAL: Load the linked admin ID
                adminCode = data.adminCode;   // Load code if available
              }
            } catch (err) {
              console.error("Error fetching user profile:", err);
            }
          }

          setUser({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            email: firebaseUser.email || '',
            role: userRole,
            adminId: linkedAdminId,
            adminCode: adminCode
          });

        } else {
          setUser(null);
          setAccessToken(null);
        }
      } catch (error) {
        console.error("Auth state change error:", error);
        setUser(null);
        setAccessToken(null);
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    // The authService.login performs the sign-in.
    // The onAuthStateChanged listener above will update the state automatically.
    await authService.login(email, password);
  };

  const logout = async () => {
    await authService.logout();
    // onAuthStateChanged will handle state cleanup
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        accessToken, 
        isAuthenticated: !!user, 
        isLoading, 
        login, 
        logout 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
