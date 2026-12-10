import React from 'react';
import { useAuth } from '@/lib/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, ShieldCheck, BookOpen, Plus, ListChecks, Users, AlertCircle, UserCheck, GraduationCap } from 'lucide-react';
import { motion } from 'framer-motion';
import PageNotFound from '@/lib/PageNotFound';
import useAuthorizedAdmins from '@/hooks/useAuthorizedAdmins';
import { isRootAdmin } from '@/lib/adminAccess';
import LessonsManager from '@/components/admin/LessonsManager';
import CourseCreator from '@/components/admin/CourseCreator';
import QuizBuilder from '@/components/admin/QuizBuilder';
import ForumModeration from '@/components/admin/ForumModeration';
import ComplaintsManager from '@/components/admin/ComplaintsManager';
import UsersManager from '@/components/admin/UsersManager';
import AdminsManager from '@/components/admin/AdminsManager';
import ProjectOverview from '@/components/dashboard/ProjectOverview';
import CourseManager from '@/components/admin/CourseManager';

export default function AdminPanel() {
  const { user } = useAuth();
  const { admins } = useAuthorizedAdmins();
  const isAdmin = !!user?.email && admins.includes(String(user.email).toLowerCase());
  const isRoot = isRootAdmin(user?.email);

  if (!isAdmin) {
    return <PageNotFound />;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }} className="flex items-center gap-2">
        <Shield className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Console</h1>
      </motion.div>

      <Tabs defaultValue="content">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="learning" className="gap-1"><GraduationCap className="w-3 h-3" />الكورسات والدروس</TabsTrigger>
          <TabsTrigger value="content" className="gap-1"><BookOpen className="w-3 h-3" />الدروس القديمة</TabsTrigger>
          <TabsTrigger value="courses" className="gap-1"><Plus className="w-3 h-3" />إضافة كورس</TabsTrigger>
          <TabsTrigger value="quizzes" className="gap-1"><ListChecks className="w-3 h-3" />الكويزات</TabsTrigger>
          <TabsTrigger value="forum" className="gap-1"><Users className="w-3 h-3" />المنتدى</TabsTrigger>
          <TabsTrigger value="complaints" className="gap-1"><AlertCircle className="w-3 h-3" />الشكاوى</TabsTrigger>
          <TabsTrigger value="users" className="gap-1"><UserCheck className="w-3 h-3" />المستخدمين</TabsTrigger>
          {isRoot && (
            <TabsTrigger value="admins" className="gap-1"><ShieldCheck className="w-3 h-3" />إدارة المدراء</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="learning" className="mt-4"><CourseManager /></TabsContent>
        <TabsContent value="content" className="mt-4"><LessonsManager /></TabsContent>
        <TabsContent value="courses" className="mt-4"><CourseCreator /></TabsContent>
        <TabsContent value="quizzes" className="mt-4"><QuizBuilder /></TabsContent>
        <TabsContent value="forum" className="mt-4"><ForumModeration /></TabsContent>
        <TabsContent value="complaints" className="mt-4"><ComplaintsManager /></TabsContent>
        <TabsContent value="users" className="mt-4"><UsersManager /></TabsContent>
        {isRoot && <TabsContent value="admins" className="mt-4"><AdminsManager /></TabsContent>}
      </Tabs>

      <ProjectOverview />
    </div>
  );
}