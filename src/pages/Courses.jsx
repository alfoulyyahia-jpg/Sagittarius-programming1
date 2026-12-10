import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCoursesOverview } from '@/hooks/useCoursesOverview';
import { bi } from '@/lib/courseMeta';
import CourseCard from '@/components/courses/CourseCard';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

export default function Courses() {
  const { dir, lang } = useLang();
  const isAr = lang === 'ar';
  const { courses, lessonsByCourse, progressByCourse, enrolled, isLoading } = useCoursesOverview();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-primary" />
            {bi(isAr, 'Courses', 'الكورسات')}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {bi(isAr, 'Pick a course, work through its lessons, and complete the activities inside each one.', 'اختر كورساً، وتابع دروسه، وأكمل الأنشطة داخل كل درس.')}
          </p>
        </div>
        <Link to="/verify">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {bi(isAr, 'Verify a certificate', 'تحقق من شهادة')}
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <Skeleton key={key} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Sparkles className="w-8 h-8 mx-auto text-muted-foreground" />
          <p className="font-medium">{bi(isAr, 'No courses are published yet', 'لا توجد كورسات منشورة بعد')}</p>
          <p className="text-sm text-muted-foreground">
            {bi(isAr, 'An administrator can create the first course from the console.', 'يمكن للمسؤول إنشاء أول كورس من لوحة التحكم.')}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 page-stagger">
          {courses.map((course) => {
            const lessons = lessonsByCourse[course.id] || [];
            const done = (progressByCourse[course.id] || []).filter((row) => row.completed).length;
            return (
              <CourseCard
                key={course.id}
                course={course}
                lessonCount={lessons.length}
                progress={{ done, percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0 }}
                enrolled={enrolled.has(course.id)}
                isAr={isAr}
                dir={dir}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}