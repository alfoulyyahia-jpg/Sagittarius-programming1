import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { motion } from 'framer-motion';
import { BookOpen, Video, FileText, Image, ChevronDown, CheckCircle, ArrowLeft, Bot, Loader2, ListChecks } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';

const LANG_NAMES = {
  en: 'English',
  ar: 'Arabic',
  eg: 'Egyptian Arabic (Masri)',
  de: 'German',
  fr: 'French',
};

export default function LessonDetail() {
  const { category } = useParams();
  const { t, dir, lang } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [aiExplaining, setAiExplaining] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const activeLanguage = LANG_NAMES[lang] || 'English';

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['lessons', category],
    queryFn: () => base44.entities.Lesson.filter({ category }, 'order', 100),
  });

  const { data: progress = [] } = useQuery({
    queryKey: ['progress', category],
    queryFn: () => base44.entities.UserProgress.filter({ category, created_by: user?.email }),
    enabled: !!user,
  });

  const completeMutation = useMutation({
    mutationFn: (lesson) => base44.entities.UserProgress.create({
      lesson_id: lesson.id, lesson_title: lesson.title, category, completed: true
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress', category] });
      toast.success('Lesson completed!');
    },
  });

  const completedIds = new Set(progress.map(p => p.lesson_id));
  const totalLessons = lessons.filter(l => l.content_type === 'lesson').length;
  const completedCount = progress.length;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const lessonItems = lessons.filter(l => l.content_type === 'lesson');
  const videoItems = lessons.filter(l => l.content_type === 'video');
  const fileItems = lessons.filter(l => l.content_type === 'file');
  const imageItems = lessons.filter(l => l.content_type === 'image');
  const quizItems = lessons.filter(l => l.content_type === 'quiz');

  const explainWithAI = async (lesson) => {
    setAiExplaining(lesson.id);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an elite educational assistant for SAGITTARIUS. Analyze the requested course post text context. CRITICAL CONSTRAINT: You must write your entire explanation, conceptual breakdown, and analysis using ONLY the active language parameter passed to you (${activeLanguage}). Avoid English descriptions completely except for raw code syntax blocks.

Active language: ${activeLanguage}
Course track: ${category}
Post title: ${lesson.title}
Post content:
"""
${lesson.content || lesson.description || 'No content provided'}
"""

Output structure: a short conceptual breakdown, one worked code example with comments in ${activeLanguage}, then two common beginner mistakes.`,
      });
      setAiResult({
        lessonId: lesson.id,
        text: String(res).replace('[CANNOT_ANSWER]', '').trim(),
        dir,
      });
    } catch (err) {
      const message = String(err?.message || err);
      setAiResult({
        lessonId: lesson.id,
        text: /limit|credit|quota/i.test(message)
          ? 'وصلنا للحد الشهري لاستخدام الذكاء الاصطناعي على المنصة. جرّب تاني بعد ما الخطة تتجدد.'
          : 'تعذّر الاتصال بالمساعد دلوقتي، جرّب تاني.',
        dir,
      });
    } finally {
      setAiExplaining(null);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/lessons">
          <Button variant="ghost" size="icon">
            <ArrowLeft className={`w-5 h-5 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold capitalize">{category?.replace('_', '/')}</h1>
          <p className="text-muted-foreground text-sm">{lessons.length} {t('lessons')}</p>
        </div>
      </div>

      {/* Progress Bar */}
      <Card className="p-4">
        <div className="flex justify-between text-sm mb-2">
          <span>{t('completedLessons')}</span>
          <span className="font-medium">{progressPercent}%</span>
        </div>
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
          />
        </div>
      </Card>

      <Tabs defaultValue="lessons">
        <TabsList className="w-full grid grid-cols-5">
          <TabsTrigger value="lessons" className="gap-1"><BookOpen className="w-3 h-3" />{t('lessons')}</TabsTrigger>
          <TabsTrigger value="videos" className="gap-1"><Video className="w-3 h-3" />{t('videos')}</TabsTrigger>
          <TabsTrigger value="files" className="gap-1"><FileText className="w-3 h-3" />{t('files')}</TabsTrigger>
          <TabsTrigger value="images" className="gap-1"><Image className="w-3 h-3" />{t('image')}</TabsTrigger>
          <TabsTrigger value="quizzes" className="gap-1"><ListChecks className="w-3 h-3" />كويزات</TabsTrigger>
        </TabsList>

        <TabsContent value="lessons" className="space-y-3 mt-4">
          {lessonItems.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{t('noData')}</p>
          ) : (
            lessonItems.map((lesson, i) => (
              <Collapsible key={lesson.id}>
                <Card className="overflow-hidden">
                  <CollapsibleTrigger className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors text-left">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      completedIds.has(lesson.id) ? 'bg-green-500/20 text-green-500' : 'bg-primary/10 text-primary'
                    }`}>
                      {completedIds.has(lesson.id) ? <CheckCircle className="w-4 h-4" /> : i + 1}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium">{lesson.title}</h3>
                      {lesson.description && <p className="text-xs text-muted-foreground mt-0.5">{lesson.description}</p>}
                    </div>
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-4 pb-4 border-t border-border pt-4">
                      {lesson.content && (
                        <div className="prose prose-sm dark:prose-invert max-w-none mb-4">
                          <ReactMarkdown>{lesson.content}</ReactMarkdown>
                        </div>
                      )}
                      <div className="flex gap-2 flex-wrap">
                        {!completedIds.has(lesson.id) && (
                          <Button size="sm" onClick={() => completeMutation.mutate(lesson)} className="gap-1">
                            <CheckCircle className="w-3 h-3" /> Mark Complete
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => explainWithAI(lesson)}
                          disabled={aiExplaining === lesson.id}
                          className="gap-1"
                        >
                          {aiExplaining === lesson.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Bot className="w-3 h-3" />}
                          {t('helpAI')}
                        </Button>
                      </div>
                      {aiResult?.lessonId === lesson.id && (
                        <Card
                          className="mt-3 p-3 bg-primary/5 border-primary/20"
                          dir={aiResult.dir}
                          style={{ textAlign: aiResult.dir === 'rtl' ? 'right' : 'left' }}
                        >
                          <p className="text-xs font-medium text-primary mb-2 flex items-center gap-1.5">
                            <Bot className="w-3 h-3" /> AI Explanation · {activeLanguage}
                          </p>
                          <div className="text-sm prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                            <ReactMarkdown>{aiResult.text}</ReactMarkdown>
                          </div>
                        </Card>
                      )}
                    </div>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            ))
          )}
        </TabsContent>

        <TabsContent value="videos" className="space-y-3 mt-4">
          {videoItems.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{t('noData')}</p>
          ) : (
            videoItems.map((v) => (
              <Card key={v.id} className="p-4">
                <h3 className="font-medium mb-2">{v.title}</h3>
                {v.description && <p className="text-sm text-muted-foreground mb-3">{v.description}</p>}
                {v.file_url && (
                  <video controls className="w-full rounded-lg" src={v.file_url} />
                )}
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="files" className="space-y-3 mt-4">
          {fileItems.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{t('noData')}</p>
          ) : (
            fileItems.map((f) => (
              <Card key={f.id} className="p-4 flex items-center gap-3">
                <FileText className="w-5 h-5 text-primary" />
                <div className="flex-1">
                  <h3 className="font-medium">{f.title}</h3>
                  {f.description && <p className="text-xs text-muted-foreground">{f.description}</p>}
                </div>
                {f.file_url && (
                  <a href={f.file_url} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">Download</Button>
                  </a>
                )}
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="quizzes" className="space-y-3 mt-4">
          {quizItems.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">{t('noData')}</p>
          ) : (
            quizItems.map((quizLesson) => (
              <Card key={quizLesson.id} className="p-4 flex items-center gap-3">
                <ListChecks className="w-5 h-5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium truncate">{quizLesson.title}</h3>
                  {quizLesson.description && <p className="text-xs text-muted-foreground">{quizLesson.description}</p>}
                </div>
                <Link to={`/quiz/${quizLesson.quiz_id}`}>
                  <Button size="sm" className="transition-transform duration-200 hover:scale-[1.03]">ابدأ الكويز</Button>
                </Link>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="images" className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {imageItems.length === 0 ? (
            <p className="text-center text-muted-foreground py-8 col-span-2">{t('noData')}</p>
          ) : (
            imageItems.map((img) => (
              <Card key={img.id} className="overflow-hidden">
                {img.file_url && <img src={img.file_url} alt={img.title} className="w-full h-48 object-cover" />}
                <div className="p-3">
                  <h3 className="font-medium">{img.title}</h3>
                </div>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}