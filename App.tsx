
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { UserRole } from './types';
import { DashboardLayout } from './components/layout/DashboardLayout';

// Admin Components
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageLanguages from './pages/admin/ManageLanguages';
// ManageStages removed
import ContestManagement from './pages/admin/ContestManagement';
import ContestCreate from './pages/admin/ContestCreate';
import ContestSubmissions from './pages/admin/ContestSubmissions'; 
import WeeklyChallenges from './pages/admin/WeeklyChallenges';
import StudentProgress from './pages/admin/StudentProgress';
import AdminProfile from './pages/admin/AdminProfile'; // New Import

// Challenge Module (Admin)
import AdminChallengeList from './pages/admin/challenges/ChallengeList';
import ChallengeWizard from './pages/admin/challenges/ChallengeWizard';
import ChallengeSubmissions from './pages/admin/challenges/ChallengeSubmissions';

// Student Components
import StudentDashboard from './pages/student/StudentDashboard';
import LearningPaths from './pages/student/LearningPaths';
import StudentContests from './pages/student/StudentContests';
import ContestDetail from './pages/student/ContestDetail';
import ProblemAttempt from './pages/student/ProblemAttempt';
import StudentChallenges from './pages/student/StudentChallenges';
import Profile from './pages/student/Profile';

// Challenge Module (Student)
import StudentChallengeList from './pages/student/challenges/StudentChallengeList';
import ChallengeDetail from './pages/student/challenges/ChallengeDetail';
import ChallengeAttempt from './pages/student/challenges/ChallengeAttempt';


// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: UserRole[] }> = ({ 
  children, 
  allowedRoles 
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-app">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/auth/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === UserRole.ADMIN ? '/admin/dashboard' : '/student/dashboard'} replace />;
  }

  return <>{children}</>;
};

// Handle root redirection based on auth state
const RootRedirect: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-app">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue"></div>
      </div>
    );
  }

  if (isAuthenticated && user) {
    // Redirect to role-based dashboard
    if (user.role === UserRole.ADMIN) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/student/dashboard" replace />;
  }

  return <Navigate to="/auth/login" replace />;
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          {/* Smart Root Redirect */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          
          {/* Admin Routes */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="languages" element={<ManageLanguages />} />
            {/* Stage route removed */}
            <Route path="contests" element={<ContestManagement />} />
            <Route path="contests/create" element={<ContestCreate />} />
            <Route path="contests/:id/submissions" element={<ContestSubmissions />} />
            <Route path="challenges" element={<AdminChallengeList />} />
            <Route path="challenges/create" element={<ChallengeWizard />} />
            <Route path="challenges/:id/submissions" element={<ChallengeSubmissions />} />
            <Route path="progress" element={<StudentProgress />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>
          
          {/* Student Routes */}
          <Route 
            path="/student" 
            element={
              <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="learning" element={<LearningPaths />} />
            <Route path="contests" element={<StudentContests />} />
            <Route path="contests/:contestId" element={<ContestDetail />} />
            <Route path="contests/:contestId/problem/:problemId" element={<ProblemAttempt />} />
            
            {/* New Challenge Routes */}
            <Route path="challenges" element={<StudentChallengeList />} />
            <Route path="challenges/:id" element={<ChallengeDetail />} />
            <Route path="challenges/:id/problem/:pid" element={<ChallengeAttempt />} />

            <Route path="profile" element={<Profile />} />
          </Route>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/auth/login" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
};

export default App;
