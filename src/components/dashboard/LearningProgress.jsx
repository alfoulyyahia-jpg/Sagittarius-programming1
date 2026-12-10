import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { useLang } from '@/context/LanguageContext';
import { allCourses } from '@/content/courses';
import { pick } from '@/content/courses/helpers';
import { courseProgress, flattenLessons } from '@/lib/learning';
import { useLearningProgress } from '@/hooks/useLearningProgress';
import { CheckCircle2, ListChecks, Award, TrendingUp, ArrowRight, Target } from 'lucide-react';

// Every number here is read from the student's own database records.
export default function LearningProgress() {
  const { lang, dir, t } = useLang();
  const { completedIds, attempts, submissions, submissions: allSubmissions } = useLearningProgress();
  const isAr = lang === 'ar' || lang === 'eg';

  const started = allCourses
    .map((course) => ({ course, progress: courseProgress(course, completedIds) }))
    .filter((row) => row.progress.done > 0);

  const accepted = allSubmissions.filter((s) => s.status === 'accepted').length;
  const totalSolved = new Set(allSubmissions.filter((s) => s.status === 'accepted').map((s) => s.problem_id)).size;
  const avgQuiz = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / attempts.length)
    : 0;

  const next = started
    .map(({ course }) => {
      const lessons = flattenLessons(course);
      const lesson = lessons.find((l) => !completedIds.has(l.id));
      return lesson ? { course, lesson } : null;
    })
    .filter(Boolean)[0];

  const stats = [
    { icon: CheckCircle2, label: isAr ? 'دروس مكتملة' : 'Lessons done', value: completedIds.size },
    { icon: ListChecks, label: isAr ? 'متوسط الاختبارات' : 'Quiz average', value: `${avgQuiz}%` },
    { icon: Award, label: isAr ? 'مسائل مقبولة' : 'Accepted solutions', value: totalSolved || accepted },
    { icon: TrendingUp, label: isAr ? 'مسارات بدأتها' : 'Courses started', value: started.length },
  ];

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Target className="w-4 h-4 text-primary" />
        <h2 className="font-semibold">{t('courseProgress')}</h2>
        <Link to="/courses" className="ms-auto text-xs text-primary hover:underline flex items-center gap-1">
          {t('courses')}
          <ArrowRight className={`w-3 h-3 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg bg-muted/50 p-3">
            <stat.icon className="w-4 h-4 text-primary mb-1.5" />
            <p className="text-xl font-bold leading-none">{stat.value}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {started.length > 0 ? (
        <div className="space-y-2.5">
          {started.slice(0, 4).map(({ course, progress }) => (
            <Link key={course.key} to={`/lessons/${course.key}`} className="block group">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium">{pick(course.title, lang)}</span>
                <span className="text-muted-foreground">{progress.done}/{progress.total} · {progress.percent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className={`h-full bg-gradient-to-r ${course.accent}`} style={{ width: `${progress.percent}%` }} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {isAr ? 'لم تبدأ أي مسار بعد — اختر مساراً وابدأ من أول درس.' : 'No course started yet — pick a track and begin with lesson one.'}
        </p>
      )}

      {next && (
        <Link to={`/lessons/${next.course.key}`} className="block">
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
            <p className="text-[11px] text-primary font-medium mb-0.5">
              {isAr ? 'الدرس التالي المقترح' : 'Recommended next lesson'}
            </p>
            <p className="text-sm font-medium">{pick(next.lesson.title, lang)}</p>
            <p className="text-[11px] text-muted-foreground">{pick(next.course.title, lang)}</p>
          </div>
        </Link>
      )}

      {submissions.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
            {t('submissionHistory')}
          </p>
          {submissions.slice(0, 3).map((submission) => (
            <div key={submission.id} className="flex items-center gap-2 text-[11px]">
              <span className="truncate flex-1">{submission.problem_title}</span>
              <span className={submission.status === 'accepted' ? 'text-accent' : 'text-destructive'}>
                {submission.status}
              </span>
              <span className="text-muted-foreground">{submission.passed_tests}/{submission.total_tests}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}