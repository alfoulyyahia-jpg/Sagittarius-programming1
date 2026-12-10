import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useLang } from '@/context/LanguageContext';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useLessonProgress } from '@/hooks/useLessonProgress';
import { asItems, bi, forLang, localized, localizedList, requirementsFor, sectionLabel } from '@/lib/courseMeta';
import VideoSection from '@/components/lesson/VideoSection';
import FilesSection from '@/components/lesson/FilesSection';
import ReadingSection from '@/components/lesson/ReadingSection';
import LessonAiChat from '@/components/lesson/LessonAiChat';
import ProblemsSection from '@/components/lesson/ProblemsSection';
import GameSection from '@/components/lesson/GameSection';
import QuizSection from '@/components/lesson/QuizSection';
import PageNotFound from '@/lib/PageNotFound';
import {
  ArrowLeft, ArrowRight, BookOpen, Bot, CheckCircle2, ChevronRight, Circle, Clock,
  FileText, Gamepad2, Info, ListChecks, Lock, Target, Video,
} from 'lucide-react';

const TAB_ICONS = {
  overview: Info,
  video: Video,
  files: FileText,
  reading: BookOpen,
  ai: Bot,
  problems: ListChecks,
  game: Gamepad2,
  quiz: ListChecks,
};

export default function LessonPage() {
  const { courseKey, lessonId } = useParams();
  const { lang, dir } = useLang();
  // Egyptian Arabic reads the lesson in Arabic too.
  const isAr = lang === 'ar' || lang === 'eg';
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tab, setTab] = useState('overview');
  const savedFor = useRef('');

  const { data: course, isLoading: courseLoading } = useQuery({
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

  const { data: files = [] } = useQuery({
    queryKey: ['lesson-files', lessonId],
    queryFn: () => base44.entities.LessonFile.filter({ lesson_id: lessonId }).then(asItems),
    enabled: !!lessonId,
  });

  const { data: videos = [] } = useQuery({
    queryKey: ['lesson-video-list', lessonId],
    queryFn: () => base44.entities.LessonVideo.filter({ lesson_id: lessonId }, { sort: 'order', limit: 100 }).then(asItems),
    enabled: !!lessonId,
  });

  const { data: games = [] } = useQuery({
    queryKey: ['lesson-game', lessonId],
    queryFn: () => base44.entities.LessonGame.filter({ lesson_id: lessonId }).then(asItems),
    enabled: !!lessonId,
  });

  const { data: quizzes = [] } = useQuery({
    queryKey: ['lesson-quiz', lessonId],
    queryFn: () => base44.entities.Quiz.filter({ lesson_id: lessonId }).then(asItems),
    enabled: !!lessonId,
  });

  const { data: problems = [] } = useQuery({
    queryKey: ['lesson-problems', lessonId],
    queryFn: () => base44.entities.Problem.filter({ lesson_id: lessonId, published: true }).then(asItems),
    enabled: !!lessonId,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['course-enrollments', user?.email],
    queryFn: () => base44.entities.Enrollment.filter({}).then(asItems),
    enabled: !!user,
  });

  // The lesson is written in both languages: text falls back to whatever exists,
  // videos and files are shown for the interface language.
  const visibleVideos = useMemo(() => forLang(videos, lang), [videos, lang]);
  const visibleFiles = useMemo(() => forLang(files, lang), [files, lang]);

  const { byLesson, markSection, saveVideoPosition } = useLessonProgress(courseKey);

  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  const lesson = lessons[index];
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;
  const reading = localized(lesson, 'reading', lang);
  const objectives = localizedList(lesson, 'objectives', lang);

  // A required section that has no content can never be finished, so it is not
  // counted until the administrator adds it.
  const available = useMemo(
    () => ({
      video: visibleVideos.length > 0 || !!lesson?.video_url,
      files: visibleFiles.length > 0,
      problems: problems.length > 0,
      game: games[0]?.status === 'published',
      quiz: quizzes.length > 0,
      reading: !!reading,
      ai: !!lesson,
    }),
    [lesson, reading, visibleVideos.length, visibleFiles.length, problems.length, games, quizzes.length],
  );

  const required = useMemo(
    () => (lesson ? requirementsFor(lesson, course).filter((key) => available[key]) : []),
    [lesson, course, available],
  );
  const row = lesson ? byLesson[lesson.id] : null;
  const sectionsDone = required.filter((key) => row?.sections?.[key]).length;
  const percent = required.length ? Math.round((sectionsDone / required.length) * 100) : 0;

  // Opening a new lesson starts on the overview tab.
  useEffect(() => {
    setTab('overview');
  }, [lessonId]);

  // Remember the student's place without blocking the page.
  useEffect(() => {
    if (!user || !courseKey || !lessonId || savedFor.current === lessonId) return;
    savedFor.current = lessonId;
    const existing = enrollments.find((item) => item.course_key === courseKey);
    if (existing && existing.last_lesson_id !== lessonId) {
      base44.entities.Enrollment.update(existing.id, { last_lesson_id: lessonId }).catch(() => null);
    } else if (!existing) {
      base44.entities.Enrollment.create({ course_key: courseKey, status: 'active', last_lesson_id: lessonId }).catch(() => null);
    }
  }, [user, courseKey, lessonId, enrollments]);

  useEffect(() => {
    const meta = document.createElement('meta');
    if (!courseLoading && (!course || !lesson)) {
      meta.name = 'prerender-status-code';
      meta.content = '404';
      document.head.appendChild(meta);
      return () => meta.remove();
    }
    return undefined;
  }, [courseLoading, course, lesson]);

  if (courseLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (!course || !lesson) return <PageNotFound />;

  const complete = (key) => markSection.mutate({ lessonId: lesson.id, section: key, required });
  const saving = markSection.isPending;

  const tabs = [
    { key: 'overview' },
    ...(visibleVideos.length || lesson.video_url ? [{ key: 'video' }] : []),
    ...(visibleFiles.length ? [{ key: 'files' }] : []),
    { key: 'reading' },
    { key: 'ai' },
    ...(problems.length ? [{ key: 'problems' }] : []),
    ...(games[0]?.status === 'published' ? [{ key: 'game' }] : []),
    ...(quizzes.length ? [{ key: 'quiz' }] : []),
  ];

  const isSectionDone = (key) => !!row?.sections?.[key];
  const nextRequired = required.find((key) => !isSectionDone(key));
  const availableSection = tabs.find((item) => item.key === nextRequired)?.key;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/courses/${courseKey}`}>
          <Button variant="ghost" size="sm" className="gap-1.5 max-w-[190px]">
            <ArrowLeft className={`w-4 h-4 shrink-0 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            <span className="truncate">{course.title}</span>
          </Button>
        </Link>
        <Badge variant="outline" className="ms-auto text-[10px]">
          {bi(isAr, 'Lesson', 'درس')} {index + 1}/{lessons.length}
        </Badge>
        <Badge variant="outline" className="text-[10px] gap-1">
          <Clock className="w-3 h-3" /> {lesson.estimated_minutes || 15} {bi(isAr, 'min', 'دقيقة')}
        </Badge>
      </div>

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-2xl font-bold leading-tight">{localized(lesson, 'title', lang)}</h1>
          {row?.completed && (
            <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Complete', 'مكتمل')}
            </Badge>
          )}
        </div>
        {localized(lesson, 'summary', lang) && <p className="text-sm text-muted-foreground">{localized(lesson, 'summary', lang)}</p>}
        <div className="flex items-center gap-2">
          <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-[width] duration-500" style={{ width: `${percent}%` }} />
          </div>
          <span className="text-xs font-medium shrink-0">{sectionsDone}/{required.length}</span>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full flex overflow-x-auto h-auto justify-start gap-1 p-1">
          {tabs.map((item) => {
            const Icon = TAB_ICONS[item.key] || Info;
            const done = isSectionDone(item.key);
            return (
              <TabsTrigger key={item.key} value={item.key} className="gap-1.5 text-xs whitespace-nowrap">
                <Icon className="w-3.5 h-3.5" />
                {item.key === 'overview' ? bi(isAr, 'Overview', 'نظرة عامة') : sectionLabel(item.key, isAr)}
                {done && item.key !== 'overview' && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="overview" className="mt-3 space-y-3">
          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" /> {bi(isAr, 'Learning objectives', 'أهداف الدرس')}
            </h2>
            {objectives.length ? (
              <ul className="space-y-1.5">
                {objectives.map((objective, objectiveIndex) => (
                  <li key={objectiveIndex} className="text-sm flex gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{objective}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{bi(isAr, 'Objectives will appear here once the administrator processes the lesson.', 'ستظهر الأهداف بعد معالجة الدرس من المسؤول.')}</p>
            )}
          </Card>

          <Card className="p-4 space-y-2">
            <h2 className="text-sm font-semibold">{bi(isAr, 'Required activities', 'الأنشطة المطلوبة')}</h2>
            {required.map((key) => (
              <div key={key} className="flex items-center gap-2 text-sm">
                {isSectionDone(key) ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-muted-foreground" />}
                <span className={isSectionDone(key) ? '' : 'text-muted-foreground'}>{sectionLabel(key, isAr)}</span>
                {isSectionDone(key) && <span className="text-[10px] text-emerald-600 dark:text-emerald-400 ms-auto">{bi(isAr, 'done', 'مكتمل')}</span>}
              </div>
            ))}
            {nextRequired && (
              <Button
                size="sm"
                className="gap-1.5 mt-1"
                disabled={!availableSection}
                onClick={() => availableSection && setTab(availableSection)}
              >
                {bi(isAr, 'Next:', 'التالي:')} {sectionLabel(nextRequired, isAr)}
                <ChevronRight className={`w-3.5 h-3.5 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
              </Button>
            )}
            {!required.length && <p className="text-xs text-muted-foreground">{bi(isAr, 'No completion rules configured.', 'لا توجد قواعد إكمال.')}</p>}
          </Card>

          <Card className="p-4 space-y-1 text-sm">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Inside this lesson', 'داخل هذا الدرس')}</p>
            <p>
              {[
                visibleVideos.length || lesson.video_url ? sectionLabel('video', isAr) : null,
                visibleFiles.length ? `${visibleFiles.length} ${bi(isAr, 'files', 'ملفات')}` : null,
                reading ? sectionLabel('reading', isAr) : null,
                problems.length ? `${problems.length} ${bi(isAr, 'problems', 'مسائل')}` : null,
                games[0]?.status === 'published' ? sectionLabel('game', isAr) : null,
                quizzes.length ? sectionLabel('quiz', isAr) : null,
              ].filter(Boolean).join(' · ')}
            </p>
          </Card>
        </TabsContent>

        <TabsContent value="video" className="mt-3">
          <VideoSection
            videos={visibleVideos}
            lesson={lesson}
            completed={isSectionDone('video')}
            onComplete={() => complete('video')}
            isAr={isAr}
            saving={saving}
            savedPosition={row?.video_position}
            onPosition={(position) => saveVideoPosition.mutate({ lessonId: lesson.id, position })}
          />
        </TabsContent>

        <TabsContent value="files" className="mt-3">
          <FilesSection files={visibleFiles} completed={isSectionDone('files')} onComplete={() => complete('files')} isAr={isAr} saving={saving} />
        </TabsContent>

        <TabsContent value="reading" className="mt-3">
          <ReadingSection reading={reading} completed={isSectionDone('reading')} onComplete={() => complete('reading')} isAr={isAr} saving={saving} />
        </TabsContent>

        <TabsContent value="ai" className="mt-3">
          <LessonAiChat
            lesson={lesson}
            isAr={isAr}
            lang={lang}
            completed={isSectionDone('ai')}
            onComplete={() => complete('ai')}
            saving={saving}
          />
        </TabsContent>

        <TabsContent value="problems" className="mt-3">
          <ProblemsSection
            problems={problems}
            lesson={lesson}
            isAr={isAr}
            dir={dir}
            completed={isSectionDone('problems')}
            onComplete={() => complete('problems')}
            saving={saving}
          />
        </TabsContent>

        <TabsContent value="game" className="mt-3">
          <GameSection game={games[0]} isAr={isAr} completed={isSectionDone('game')} onComplete={() => complete('game')} saving={saving} />
        </TabsContent>

        <TabsContent value="quiz" className="mt-3">
          <QuizSection quiz={quizzes[0]} isAr={isAr} completed={isSectionDone('quiz')} onComplete={() => complete('quiz')} saving={saving} />
        </TabsContent>
      </Tabs>

      <div className="flex items-center gap-2 pb-8">
        {previous ? (
          <Link to={`/courses/${courseKey}/${previous.id}`}>
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
              {bi(isAr, 'Previous', 'السابق')}
            </Button>
          </Link>
        ) : null}
        {next ? (
          <Link to={`/courses/${courseKey}/${next.id}`} className="ms-auto">
            <Button size="sm" className={`gap-1.5 ${row?.completed ? '' : 'opacity-80'}`}>
              {bi(isAr, 'Next lesson', 'الدرس التالي')}
              <ArrowRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </Button>
          </Link>
        ) : (
          <Link to={`/courses/${courseKey}`} className="ms-auto">
            <Button size="sm" variant="outline" className="gap-1.5">
              {bi(isAr, 'Back to course', 'العودة للكورس')}
              <ChevronRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </Button>
          </Link>
        )}
      </div>
      {!row?.completed && next && (
        <p className="text-[11px] text-muted-foreground flex items-center gap-1 pb-6">
          <Lock className="w-3 h-3" /> {bi(isAr, 'Finish the required activities to complete this lesson.', 'أكمل الأنشطة المطلوبة لإكمال هذا الدرس.')}
        </p>
      )}
    </div>
  );
}