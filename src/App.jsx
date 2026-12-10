import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { LanguageProvider } from '@/context/LanguageContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ChatProvider } from '@/context/ChatContext';

import { base44 } from '@/api/base44Client';
import AppLayout from '@/components/layout/AppLayout';
import AdminRoute from '@/components/layout/AdminRoute';
import Onboarding from '@/pages/Onboarding';
import Dashboard from '@/pages/Dashboard';
import Lessons from '@/pages/Lessons';
import Courses from '@/pages/Courses';
import CourseDetail from '@/pages/CourseDetail';
import LessonPage from '@/pages/LessonPage';
import LessonDetail from '@/pages/LessonDetail';
import Compiler from '@/pages/Compiler';
import NotebookPage from '@/pages/NotebookPage';
import Forum from '@/pages/Forum';
import Profile from '@/pages/Profile';
import SettingsPage from '@/pages/SettingsPage';
import Contact from '@/pages/Contact';
import AdminPanel from '@/pages/AdminPanel';
import AIPage from '@/pages/AIPage';
import QuizPage from '@/pages/QuizPage';
import CertificatePage from '@/pages/CertificatePage';
import VerifyCertificate from '@/pages/VerifyCertificate';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  const onboarded = localStorage.getItem('codeegy_onboarded');

  // Show onboarding FIRST before any auth checks
  if (!onboarded) {
    return (
      <Routes>
        <Route path="*" element={<Onboarding />} />
      </Routes>
    );
  }

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <img src="/assets/sagittarius-logo.png" alt="SAGITTARIUS" className="w-40 h-auto mx-auto" />
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground text-sm">Loading SAGITTARIUS...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Use base44 redirect so it returns to the app after login
      base44.auth.redirectToLogin('/');
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-background">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto"></div>
            <p className="text-muted-foreground text-sm">Redirecting to login...</p>
          </div>
        </div>
      );
    }
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:courseKey" element={<CourseDetail />} />
        <Route path="/courses/:courseKey/:lessonId" element={<LessonPage />} />
        <Route path="/lessons" element={<Lessons />} />
        <Route path="/lessons/:category" element={<LessonDetail />} />
        <Route path="/compiler" element={<Compiler />} />
        <Route path="/notebook" element={<NotebookPage />} />
        <Route path="/forum" element={<Forum />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
        <Route path="/ai" element={<AIPage />} />
        <Route path="/quiz/:id" element={<QuizPage />} />
        <Route path="/certificate" element={<CertificatePage />} />
        <Route path="/verify" element={<VerifyCertificate />} />
        <Route path="*" element={<PageNotFound />} />
      </Route>
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <ChatProvider>
            <QueryClientProvider client={queryClientInstance}>
            <Router>
              <AuthenticatedApp />
            </Router>
            <Toaster />
            <SonnerToaster position="top-center" richColors />
          </QueryClientProvider>
            </ChatProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App