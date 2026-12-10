import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { asItems, bi, COURSE_LANGS, langLabel, SECTIONS, sectionLabel, statusClass, statusLabel } from '@/lib/courseMeta';
import LessonEditor from '@/components/admin/LessonEditor';
import CourseStudents from '@/components/admin/CourseStudents';
import { ArrowLeft, ArrowDown, ArrowUp, Check, Eye, EyeOff, Loader2, Plus, Save, Trash2, Users } from 'lucide-react';

export default function CourseEditor({ courseId, onBack }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [lessonId, setLessonId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [newLesson, setNewLesson] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: course } = useQuery({
    queryKey: ['admin-course', courseId],
    queryFn: () => base44.entities.Course.get(courseId),
  });

  const { data: lessons = [] } = useQuery({
    queryKey: ['admin-lessons', courseId],
    queryFn: () => base44.entities.CourseLesson.filter({ course_id: courseId }, { sort: 'order', limit: 200 }).then(asItems),
  });

  useEffect(() => {
    if (course && !form) setForm({ ...course });
  }, [course, form]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-course', courseId] });
    queryClient.invalidateQueries({ queryKey: ['admin-lessons', courseId] });
    queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    queryClient.invalidateQueries({ queryKey: ['courses-overview'] });
    queryClient.invalidateQueries({ queryKey: ['course', courseId] });
    queryClient.invalidateQueries({ queryKey: ['course-lessons', courseId] });
  };

  const save = useMutation({
    mutationFn: () => {
      const { id, created_date, updated_date, created_by_id, ...data } = form;
      return base44.entities.Course.update(courseId, data);
    },
    onSuccess: () => {
      refresh();
      setFeedback({ type: 'ok', text: bi(isAr, 'Course saved.', 'تم حفظ الكورس.') });
    },
    onError: (err) => setFeedback({ type: 'error', text: String(err?.message || err) }),
  });

  const publish = useMutation({
    mutationFn: () => {
      const published = !form.published;
      return base44.entities.Course.update(courseId, {
        published,
        status: published ? 'published' : 'draft',
      });
    },
    onSuccess: (updated) => {
      setForm((prev) => ({ ...prev, published: updated.published, status: updated.status }));
      refresh();
      const hasLiveLesson = lessons.some((lesson) => lesson.published);
      setFeedback({
        type: 'ok',
        text: updated.published
          ? hasLiveLesson
            ? bi(isAr, 'Course is now live in Courses.', 'الكورس ظاهر الآن في صفحة الكورسات.')
            : bi(isAr, 'Course is live. Publish its lessons so students can open them.', 'الكورس ظاهر الآن. انشر دروسه ليتمكن الطلاب من فتحها.')
          : bi(isAr, 'Course is hidden from students.', 'تم إخفاء الكورس عن الطلاب.'),
      });
    },
    onError: (err) => setFeedback({ type: 'error', text: String(err?.message || err) }),
  });

  const addLesson = useMutation({
    mutationFn: () => {
      const order = lessons.reduce((max, lesson) => Math.max(max, Number(lesson.order) || 0), 0) + 1;
      return base44.entities.CourseLesson.create({
        course_id: courseId,
        title: newLesson.trim(),
        order,
        status: 'draft',
        published: false,
      });
    },
    onSuccess: (lesson) => {
      setNewLesson('');
      refresh();
      setLessonId(lesson.id);
    },
  });

  const togglePublish = useMutation({
    mutationFn: (lesson) =>
      base44.entities.CourseLesson.update(lesson.id, {
        published: !lesson.published,
        status: lesson.published ? 'draft' : 'published',
      }),
    onSuccess: refresh,
  });

  const removeLesson = useMutation({
    mutationFn: (lesson) => base44.entities.CourseLesson.delete(lesson.id),
    onSuccess: refresh,
  });

  const move = useMutation({
    mutationFn: async ({ lesson, delta }) => {
      const ordered = [...lessons].sort((a, b) => (a.order || 0) - (b.order || 0));
      const position = ordered.findIndex((item) => item.id === lesson.id);
      const swapWith = ordered[position + delta];
      if (!swapWith) return null;
      return base44.entities.CourseLesson.bulkUpdate([
        { id: lesson.id, order: swapWith.order ?? position + delta + 1 },
        { id: swapWith.id, order: lesson.order ?? position + 1 },
      ]);
    },
    onSuccess: refresh,
  });

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      const url = res?.file_url || res?.data?.file_url;
      if (url) setForm((prev) => ({ ...prev, image_url: url }));
    } finally {
      setUploading(false);
    }
  };

  if (lessonId) return <LessonEditor lessonId={lessonId} onBack={() => setLessonId('')} />;
  if (!form) return <p className="text-sm text-muted-foreground">{bi(isAr, 'Loading course…', 'جارٍ تحميل الكورس…')}</p>;

  const toggleSection = (key) => {
    const current = form.required_sections || [];
    setForm({ ...form, required_sections: current.includes(key) ? current.filter((item) => item !== key) : [...current, key] });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={onBack}>
          <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} /> {bi(isAr, 'All courses', 'كل الكورسات')}
        </Button>
        <Badge className={`border-0 text-[10px] ${statusClass(form.status)}`}>{statusLabel(form.status, isAr)}</Badge>
        <Button
          size="sm"
          variant={form.published ? 'outline' : 'default'}
          className="ms-auto gap-1.5"
          disabled={publish.isPending}
          onClick={() => publish.mutate()}
        >
          {publish.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : form.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {form.published ? bi(isAr, 'Unpublish course', 'إخفاء الكورس') : bi(isAr, 'Publish course', 'نشر الكورس')}
        </Button>
      </div>

      {feedback.text && (
        <p className={`text-xs px-1 ${feedback.type === 'error' ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>{feedback.text}</p>
      )}

      <Tabs defaultValue="lessons">
        <TabsList>
          <TabsTrigger value="lessons">{bi(isAr, 'Lessons', 'الدروس')}</TabsTrigger>
          <TabsTrigger value="settings">{bi(isAr, 'Course details', 'بيانات الكورس')}</TabsTrigger>
          <TabsTrigger value="students" className="gap-1"><Users className="w-3.5 h-3.5" />{bi(isAr, 'Students', 'الطلاب')}</TabsTrigger>
        </TabsList>

        <TabsContent value="lessons" className="mt-3 space-y-2">
          <div className="flex gap-2">
            <Input value={newLesson} onChange={(event) => setNewLesson(event.target.value)} placeholder={bi(isAr, 'New lesson title', 'عنوان درس جديد')} />
            <Button className="gap-1.5 shrink-0" disabled={!newLesson.trim() || addLesson.isPending} onClick={() => addLesson.mutate()}>
              {addLesson.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {bi(isAr, 'Add lesson', 'إضافة درس')}
            </Button>
          </div>

          {lessons.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              {bi(isAr, 'No lessons yet. Add the first lesson to build the path.', 'لا توجد دروس. أضف الدرس الأول لبناء المسار.')}
            </Card>
          ) : (
            lessons.map((lesson, index) => (
              <Card key={lesson.id} className="p-3 flex items-center gap-2">
                <span className="w-7 h-7 rounded-md bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{index + 1}</span>
                <button className="min-w-0 flex-1 text-start" onClick={() => setLessonId(lesson.id)}>
                  <p className="text-sm font-medium truncate">{lesson.title}</p>
                  <p className="text-[11px] text-muted-foreground">{statusLabel(lesson.status, isAr)}{lesson.ai_ready ? ` · ${bi(isAr, 'AI ready', 'الذكاء جاهز')}` : ''}</p>
                </button>
                <Badge className={`border-0 text-[10px] shrink-0 ${statusClass(lesson.status)}`}>{statusLabel(lesson.status, isAr)}</Badge>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move.mutate({ lesson, delta: -1 })} aria-label="Move up"><ArrowUp className="w-3.5 h-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move.mutate({ lesson, delta: 1 })} aria-label="Move down"><ArrowDown className="w-3.5 h-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => togglePublish.mutate(lesson)} aria-label="Publish">
                  {lesson.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeLesson.mutate(lesson)} aria-label="Delete"><Trash2 className="w-3.5 h-3.5" /></Button>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="settings" className="mt-3 space-y-3">
          <Card className="p-4 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{bi(isAr, 'Title', 'العنوان')}</p>
                <Input value={form.title || ''} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{bi(isAr, 'Language', 'اللغة')}</p>
                <Select value={form.language} onValueChange={(value) => setForm({ ...form, language: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COURSE_LANGS.map((key) => <SelectItem key={key} value={key}>{langLabel(key, isAr)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{bi(isAr, 'Difficulty', 'الصعوبة')}</p>
                <Select value={form.difficulty || 'beginner'} onValueChange={(value) => setForm({ ...form, difficulty: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">{bi(isAr, 'Beginner', 'مبتدئ')}</SelectItem>
                    <SelectItem value="intermediate">{bi(isAr, 'Intermediate', 'متوسط')}</SelectItem>
                    <SelectItem value="advanced">{bi(isAr, 'Advanced', 'متقدم')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{bi(isAr, 'Accent', 'اللون')}</p>
                <Select value={form.accent || 'violet'} onValueChange={(value) => setForm({ ...form, accent: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['violet', 'blue', 'emerald', 'amber', 'rose', 'cyan'].map((key) => <SelectItem key={key} value={key}>{key}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">{bi(isAr, 'Description', 'الوصف')}</p>
              <Textarea rows={3} value={form.description || ''} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">{bi(isAr, 'Cover image', 'صورة الغلاف')}</p>
              <div className="flex items-center gap-2">
                {form.image_url && <img src={form.image_url} alt="cover" className="w-16 h-12 object-cover rounded-md" />}
                <Input type="file" accept="image/*" onChange={uploadImage} className="text-xs" />
                {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              </div>
              <p className="text-[10px] text-muted-foreground">{bi(isAr, 'Covers are public — anyone with the link can open them.', 'صور الغلاف عامة — أي شخص يملك الرابط يمكنه فتحها.')}</p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">{bi(isAr, 'Sections a student must complete in every lesson', 'الأقسام التي يجب أن يكملها الطالب في كل درس')}</p>
              <div className="flex flex-wrap gap-1.5">
                {SECTIONS.map((section) => {
                  const active = (form.required_sections || []).includes(section.key);
                  return (
                    <button
                      key={section.key}
                      onClick={() => toggleSection(section.key)}
                      className={`text-[11px] px-2 py-1 rounded-full border inline-flex items-center gap-1 ${active ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {sectionLabel(section.key, isAr)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{bi(isAr, 'Certificate minimum score', 'الحد الأدنى لدرجة الشهادة')}</p>
                <Input
                  type="number"
                  value={form.certificate_min_score ?? 70}
                  onChange={(event) => setForm({ ...form, certificate_min_score: Number(event.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{bi(isAr, 'Signature name', 'اسم التوقيع')}</p>
                <Input value={form.signature_name || ''} onChange={(event) => setForm({ ...form, signature_name: event.target.value })} />
              </div>
            </div>

            <Button className="gap-1.5" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {bi(isAr, 'Save course', 'حفظ الكورس')}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="students" className="mt-3">
          <CourseStudents courseId={courseId} lessons={lessons} />
        </TabsContent>
      </Tabs>
    </div>
  );
}