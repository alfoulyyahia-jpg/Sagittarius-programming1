import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { asItems, bi } from '@/lib/courseMeta';
import { Award, Users } from 'lucide-react';

export default function CourseStudents({ courseId, lessons }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';

  const { data: progress = [] } = useQuery({
    queryKey: ['admin-course-progress', courseId],
    queryFn: () => base44.entities.LessonProgress.filter({ course_id: courseId }).then(asItems),
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list().then(asItems),
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ['admin-course-certificates', courseId],
    queryFn: () => base44.entities.Certificate.filter({ course_id: courseId }).then(asItems),
  });

  const rows = useMemo(() => {
    const grouped = {};
    progress.forEach((row) => {
      const email = row.created_by || 'unknown';
      grouped[email] = grouped[email] || { email, completed: 0, last: '' };
      if (row.completed) grouped[email].completed += 1;
      const stamp = row.updated_date || row.created_date || '';
      if (stamp > grouped[email].last) grouped[email].last = stamp;
    });
    return Object.values(grouped).map((row) => {
      const user = users.find((item) => item.email === row.email);
      const certificate = certificates.find((item) => item.student_email === row.email);
      return { ...row, name: user?.full_name || row.email, certificate };
    });
  }, [progress, users, certificates]);

  if (!rows.length) {
    return (
      <Card className="p-8 text-center space-y-2">
        <Users className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{bi(isAr, 'No student activity in this course yet.', 'لا يوجد نشاط طلاب في هذا الكورس بعد.')}</p>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-2">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <Users className="w-4 h-4 text-primary" /> {bi(isAr, 'Enrolled students', 'الطلاب المسجلون')}
      </h3>
      <div className="space-y-1">
        {rows.map((row) => (
          <div key={row.email} className="flex items-center gap-2 text-xs border-t border-border pt-2">
            <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
            <span className="text-muted-foreground">{row.completed}/{lessons.length}</span>
            {row.certificate && (
              <Badge className="border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 gap-1">
                <Award className="w-3 h-3" /> {row.certificate.tracking_id}
              </Badge>
            )}
            {row.last && <span className="text-muted-foreground hidden sm:inline">{new Date(row.last).toLocaleDateString(isAr ? 'ar-EG' : 'en-GB')}</span>}
          </div>
        ))}
      </div>
    </Card>
  );
}