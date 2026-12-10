import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLang } from '@/context/LanguageContext';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useLessonProgress } from '@/hooks/useLessonProgress';
import { accentClass, asItems, bi, difficultyClass, difficultyLabel, langLabel, localized, requirementsFor, sectionLabel } from '@/lib/courseMeta';
import { downloadCertificatePdf, printCertificate } from '@/lib/certificatePdf';
import PageNotFound from '@/lib/PageNotFound';
import { ArrowLeft, Award, CheckCircle2, ChevronRight, Circle, Download, Loader2, PlayCircle, Printer, ShieldCheck, Trophy } from 'lucide-react';

export default function CourseDetail() {
  const { courseKey } = useParams();
  const { lang, dir } = useLang();
  const isAr = lang === 'ar';
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const queryClient = useQueryClient();
  const [issueError, setIssueError] = useState('');

  const { data: course, isLoading } = useQuery({
    queryKey: ['course', courseKey],
    queryFn: () => base44.entities.Course.get(courseKey),
  });

  const { data: lessons = [] } = useQuery({
    queryKey: ['course-lessons', courseKey, isAdmin ? 'admin' : 'student'],
    queryFn: () =>
      base44.entities.CourseLesson
        .filter({ course_id: courseKey, ...(isAdmin ? {} : { published: true }) }, { sort: 'order', limit: 200 })
        .then(asItems),
    enabled: !!courseKey,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['course-enrollments', user?.email],
    queryFn: () => base44.entities.Enrollment.filter({}).then(asItems),
    enabled: !!user,
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ['course-certificates', courseKey, user?.email],
    queryFn: () => base44.entities.Certificate.filter({ course_id: courseKey }).then(asItems),
    enabled: !!user && !!courseKey,
  });

  const { byLesson } = useLessonProgress(courseKey);
  const certificate = certificates.find((row) => row.student_email === user?.email) || null;

  const done = lessons.filter((lesson) => byLesson[lesson.id]?.completed).length;
  const percent = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const nextLesson = useMemo(() => lessons.find((lesson) => !byLesson[lesson.id]?.completed) || lessons[0], [lessons, byLesson]);
  const enrolled = enrollments.some((row) => row.course_key === courseKey);

  const enroll = useMutation({
    mutationFn: async (lessonId) => {
      const existing = enrollments.find((row) => row.course_key === courseKey);
      if (existing) return base44.entities.Enrollment.update(existing.id, { last_lesson_id: lessonId, status: 'active' });
      return base44.entities.Enrollment.create({ course_key: courseKey, status: 'active', last_lesson_id: lessonId });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['course-enrollments'] }),
  });

  const issue = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('issueCertificate', { course_id: courseKey });
      return response.data;
    },
    onSuccess: (data) => {
      if (data?.error) {
        setIssueError(data.message || data.error);
        return;
      }
      setIssueError('');
      queryClient.invalidateQueries({ queryKey: ['course-certificates'] });
    },
    onError: (error) => setIssueError(error?.response?.data?.message || error?.message || 'Could not issue the certificate'),
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  // Admins preview drafts; students only reach published courses.
  if (!course || (!course.published && !isAdmin)) return <PageNotFound />;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <Link to="/courses">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          {bi(isAr, 'All courses', 'كل الكورسات')}
        </Button>
      </Link>

      <Card className="overflow-hidden p-0">
        <div className="relative h-36 sm:h-44">
          {course.image_url ? (
            <img src={course.image_url} alt={course.title} className="w-full h-full object-cover" />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${accentClass(course.accent)}`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-3 start-4 end-4 text-white space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className="bg-white/20 border-0 backdrop-blur text-white text-[10px]">{langLabel(course.language, isAr)}</Badge>
              <Badge className={`border-0 text-[10px] ${difficultyClass(course.difficulty)}`}>{difficultyLabel(course.difficulty, isAr)}</Badge>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold leading-tight">{course.title}</h1>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-sm text-muted-foreground">{course.description}</p>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{bi(isAr, 'Course progress', 'تقدّم الكورس')}</span>
              <span className="font-semibold">{done}/{lessons.length} · {percent}%</span>
            </div>
            <Progress value={percent} />
          </div>
          {nextLesson && (
            <Link to={`/courses/${courseKey}/${nextLesson.id}`} onClick={() => enroll.mutate(nextLesson.id)}>
              <Button className="w-full gap-2">
                <PlayCircle className="w-4 h-4" />
                {done === 0 && !enrolled
                  ? bi(isAr, 'Start learning', 'ابدأ التعلّم')
                  : bi(isAr, 'Continue learning', 'أكمل التعلّم')}
              </Button>
            </Link>
          )}
        </div>
      </Card>

      <div className="space-y-2">
        <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground px-1">
          {bi(isAr, 'Learning path', 'مسار التعلّم')}
        </h2>
        <div className="space-y-1.5">
          {lessons.map((lesson, index) => {
            const row = byLesson[lesson.id];
            const completed = !!row?.completed;
            const required = requirementsFor(lesson, course);
            return (
              <Link key={lesson.id} to={`/courses/${courseKey}/${lesson.id}`}>
                <Card className={`p-3 flex items-center gap-3 ${completed ? 'border-emerald-500/40' : ''}`}>
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${completed ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-primary/10 text-primary'}`}>
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate flex items-center gap-1.5">
                      {completed ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Circle className="w-3.5 h-3.5 text-muted-foreground" />}
                      {localized(lesson, 'title', lang)}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {required.filter((key) => row?.sections?.[key]).length}/{required.length} {bi(isAr, 'activities', 'أنشطة')} · {required.map((key) => sectionLabel(key, isAr)).join(' · ')}
                    </p>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-muted-foreground shrink-0 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
                </Card>
              </Link>
            );
          })}
          {!lessons.length && (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              {bi(isAr, 'This course has no published lessons yet.', 'لا توجد دروس منشورة في هذا الكورس بعد.')}
            </Card>
          )}
        </div>
      </div>

      <Card className={`p-4 space-y-3 ${percent === 100 && lessons.length ? 'border-emerald-500/40' : ''}`}>
        <h2 className="font-semibold flex items-center gap-2">
          <Trophy className="w-4 h-4 text-primary" />
          {bi(isAr, 'Certificate', 'الشهادة')}
        </h2>
        {certificate ? (
          <>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              {bi(isAr, 'Issued', 'صادرة')} · {certificate.tracking_id}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" className="gap-1.5" onClick={() => downloadCertificatePdf(certificate)}>
                <Download className="w-4 h-4" /> {bi(isAr, 'Download PDF', 'تحميل PDF')}
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => printCertificate(certificate)}>
                <Printer className="w-4 h-4" /> {bi(isAr, 'Print', 'طباعة')}
              </Button>
              <Link to={`/verify?id=${certificate.tracking_id}`}>
                <Button size="sm" variant="ghost" className="gap-1.5"><ShieldCheck className="w-4 h-4" />{bi(isAr, 'Verify', 'تحقق')}</Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {percent === 100 && lessons.length
                ? bi(isAr, 'All lessons are complete — you can issue your certificate.', 'أكملت كل الدروس — يمكنك إصدار شهادتك الآن.')
                : bi(isAr, `Complete every lesson to unlock the certificate (${done}/${lessons.length}).`, `أكمل كل الدروس لفتح الشهادة (${done}/${lessons.length}).`)}
            </p>
            {issueError && <p className="text-xs text-destructive">{issueError}</p>}
            <Button size="sm" className="gap-1.5" disabled={percent !== 100 || !lessons.length || issue.isPending} onClick={() => issue.mutate()}>
              {issue.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
              {bi(isAr, 'Issue certificate', 'إصدار الشهادة')}
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}