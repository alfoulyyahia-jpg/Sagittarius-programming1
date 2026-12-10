import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { asItems, bi, CONTENT_LANGS, SECTIONS, sectionLabel, statusClass, statusLabel } from '@/lib/courseMeta';
import LessonProblemsEditor from '@/components/admin/LessonProblemsEditor';
import LessonQuizEditor from '@/components/admin/LessonQuizEditor';
import LessonGameReview from '@/components/admin/LessonGameReview';
import LessonVideosEditor from '@/components/admin/LessonVideosEditor';
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, ExternalLink, FileText, Loader2, Save, Sparkles, Trash2, Upload } from 'lucide-react';

export default function LessonEditor({ lessonId, onBack }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savedAt, setSavedAt] = useState(false);
  // Which language version of the content is being written right now.
  const [contentLang, setContentLang] = useState('en');

  const { data: lesson } = useQuery({
    queryKey: ['admin-lesson', lessonId],
    queryFn: () => base44.entities.CourseLesson.get(lessonId),
  });

  const { data: files = [] } = useQuery({
    queryKey: ['admin-lesson-files', lessonId],
    queryFn: () => base44.entities.LessonFile.filter({ lesson_id: lessonId }).then(asItems),
  });

  useEffect(() => {
    if (lesson && !form) setForm({ ...lesson });
  }, [lesson, form]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-lesson', lessonId] });
    queryClient.invalidateQueries({ queryKey: ['admin-lesson-files', lessonId] });
    queryClient.invalidateQueries({ queryKey: ['admin-lessons'] });
    queryClient.invalidateQueries({ queryKey: ['lesson-files', lessonId] });
    queryClient.invalidateQueries({ queryKey: ['lesson-game', lessonId] });
    queryClient.invalidateQueries({ queryKey: ['course-lessons'] });
  };

  const save = useMutation({
    mutationFn: () => {
      const { id, created_date, updated_date, created_by_id, ...data } = form;
      return base44.entities.CourseLesson.update(lessonId, data);
    },
    onSuccess: () => {
      setSavedAt(true);
      refresh();
    },
  });

  const process = useMutation({
    mutationFn: async () => {
      const res = await base44.functions.invoke('lessonAiProcess', { lesson_id: lessonId });
      return res.data;
    },
    onSuccess: (data) => {
      if (data?.error) {
        setError(data.message || data.error);
        setReport(data.files || null);
        return;
      }
      setError('');
      setReport(data.files || null);
      setForm(null);
      refresh();
    },
    onError: (err) => {
      const data = err?.response?.data || {};
      setError(data.message || data.error || err?.message || 'Processing failed');
    },
  });

  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      const fileUri = res?.file_uri || res?.data?.file_uri;
      if (!fileUri) throw new Error('Upload failed');
      await base44.entities.LessonFile.create({
        lesson_id: lessonId,
        course_id: lesson.course_id,
        name: file.name,
        file_uri: fileUri,
        file_type: file.type || file.name.split('.').pop(),
        size_kb: Math.round(file.size / 1024),
        language: contentLang,
        extraction_status: 'pending',
      });
      refresh();
    } catch (err) {
      setError(String(err?.message || err));
    } finally {
      setUploading(false);
    }
  };

  const removeFile = useMutation({
    mutationFn: (file) => base44.entities.LessonFile.delete(file.id),
    onSuccess: refresh,
  });

  const updateFile = useMutation({
    mutationFn: ({ file, data }) => base44.entities.LessonFile.update(file.id, data),
    onSuccess: refresh,
  });

  if (!form) return <p className="text-sm text-muted-foreground">{bi(isAr, 'Loading lesson…', 'جارٍ تحميل الدرس…')}</p>;

  // Text content is written once per language: the base field holds English and
  // every other language has its own `_<code>` field, so the student reads the
  // version that matches the language they chose.
  const contentField = (name) => (contentLang === 'en' ? name : `${name}_${contentLang}`);
  const setContentField = (name, value) => setForm({ ...form, [contentField(name)]: value });
  const contentLangLabel = CONTENT_LANGS.find((option) => option.key === contentLang);
  const shownObjectives = (contentLang === 'en' ? form.objectives : form[contentField('objectives')]) || [];

  const toggleSection = (key) => {
    const current = form.required_sections || [];
    setForm({ ...form, required_sections: current.includes(key) ? current.filter((item) => item !== key) : [...current, key] });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={onBack}>
          <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} /> {bi(isAr, 'Lessons', 'الدروس')}
        </Button>
        <Badge className={`border-0 text-[10px] ${statusClass(form.status)}`}>{statusLabel(form.status, isAr)}</Badge>
        <span className="text-xs text-muted-foreground truncate max-w-[140px]">{form.title}</span>
        <div className="ms-auto flex gap-1.5">
          <Link to={`/courses/${form.course_id}/${form.id}`}>
            <Button size="sm" variant="outline" className="gap-1.5">
              <ExternalLink className="w-3.5 h-3.5" /> {bi(isAr, 'Preview', 'معاينة')}
            </Button>
          </Link>
          <Button size="sm" variant="outline" className="gap-1.5" disabled={process.isPending} onClick={() => process.mutate()}>
            {process.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {bi(isAr, 'Process with AI', 'معالجة بالذكاء')}
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              const published = !form.published;
              setForm({ ...form, published, status: published ? 'published' : 'needs_review' });
            }}
          >
            {form.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {form.published ? bi(isAr, 'Unpublish', 'إخفاء') : bi(isAr, 'Publish', 'نشر')}
          </Button>
        </div>
      </div>

      {(error || form.ai_error) && (
        <Card className="p-3 border-destructive/40 bg-destructive/5 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <div className="text-xs space-y-1">
            <p className="font-medium text-destructive">{bi(isAr, 'Processing error', 'خطأ في المعالجة')}</p>
            <p className="text-muted-foreground">{error || form.ai_error}</p>
          </div>
        </Card>
      )}

      {report?.length > 0 && (
        <Card className="p-3 space-y-1">
          <p className="text-xs font-medium">{bi(isAr, 'File processing report', 'تقرير معالجة الملفات')}</p>
          {report.map((item) => (
            <p key={item.name} className={`text-[11px] ${item.status === 'failed' ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {item.name}: {item.status === 'ok' ? bi(isAr, 'text extracted', 'تم استخراج النص') : item.error}
            </p>
          ))}
        </Card>
      )}

      <Card className="p-3 flex flex-wrap items-center gap-1.5 text-[11px]">
        <Badge className={`border-0 ${savedAt || form.updated_date ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}`}>
          {savedAt || form.updated_date ? bi(isAr, 'Content saved', 'المحتوى محفوظ') : bi(isAr, 'Draft', 'مسودة')}
        </Badge>
        <span className="text-muted-foreground">→</span>
        <Badge
          className={`border-0 ${
            process.isPending
              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
              : form.ai_ready
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground'
          }`}
        >
          {process.isPending
            ? bi(isAr, 'AI analyzing…', 'الذكاء يحلّل…')
            : form.ai_ready
              ? bi(isAr, 'Knowledge updated', 'المعرفة محدّثة')
              : bi(isAr, 'AI not processed yet', 'لم تُعالج بالذكاء بعد')}
        </Badge>
        <span className="text-muted-foreground">→</span>
        <Badge className={`border-0 ${form.published ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}`}>
          {form.published ? bi(isAr, 'Published', 'منشور') : bi(isAr, 'Not published', 'غير منشور')}
        </Badge>
      </Card>

      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-sm">{bi(isAr, 'Lesson content', 'محتوى الدرس')}</h3>
          <div className="flex items-center gap-1 rounded-full border border-border p-0.5">
            {CONTENT_LANGS.map((option) => (
              <button
                key={option.key}
                onClick={() => setContentLang(option.key)}
                className={`text-[11px] px-2.5 py-1 rounded-full ${contentLang === option.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
              >
                {isAr ? option.ar : option.en}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {bi(isAr, 'Pick the language of the content you upload. Students see the version that matches the language they chose in the app.', 'اختر لغة المحتوى الذي ترفعه. يرى الطالب النسخة المطابقة للغة التي اختارها في التطبيق.')}
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              {bi(isAr, 'Title', 'العنوان')} · {isAr ? contentLangLabel?.ar : contentLangLabel?.en}
            </p>
            <Input
              dir={contentLang === 'ar' ? 'rtl' : 'ltr'}
              value={form[contentField('title')] || ''}
              placeholder={contentLang === 'en' ? '' : form.title || ''}
              onChange={(event) => setContentField('title', event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Estimated minutes', 'المدة بالدقائق')}</p>
            <Input type="number" value={form.estimated_minutes ?? 15} onChange={(event) => setForm({ ...form, estimated_minutes: Number(event.target.value) })} />
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Summary', 'ملخص')}</p>
          <Input
            dir={contentLang === 'ar' ? 'rtl' : 'ltr'}
            value={form[contentField('summary')] || ''}
            placeholder={contentLang === 'en' ? '' : form.summary || ''}
            onChange={(event) => setContentField('summary', event.target.value)}
          />
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Video URL (MP4 or YouTube)', 'رابط الفيديو (MP4 أو يوتيوب)')}</p>
          <Input
            dir="ltr"
            value={form.video_url || ''}
            onChange={(event) => {
              const url = event.target.value;
              const type = !url ? 'none' : /youtu/.test(url) ? 'youtube' : 'file';
              setForm({ ...form, video_url: url, video_type: type });
            }}
          />
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Video transcript (used by the AI assistant)', 'نص الفيديو (يستخدمه المساعد الذكي)')}</p>
          <Textarea
            rows={3}
            dir={contentLang === 'ar' ? 'rtl' : 'ltr'}
            value={form[contentField('transcript')] || ''}
            onChange={(event) => setContentField('transcript', event.target.value)}
          />
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Reading content (markdown)', 'محتوى القراءة (ماركداون)')}</p>
          <Textarea
            rows={10}
            className="font-mono text-xs"
            dir={contentLang === 'ar' ? 'rtl' : 'ltr'}
            value={form[contentField('reading')] || ''}
            onChange={(event) => setContentField('reading', event.target.value)}
          />
        </div>

        {shownObjectives.length > 0 && (
          <div className="rounded-lg bg-muted p-3 space-y-1">
            <p className="text-[11px] font-medium">{bi(isAr, 'Generated objectives', 'الأهداف المولّدة')}</p>
            {shownObjectives.map((objective, index) => (
              <p key={index} className="text-[11px] text-muted-foreground">• {objective}</p>
            ))}
          </div>
        )}

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Required sections for this lesson (optional override)', 'أقسام مطلوبة لهذا الدرس (اختياري)')}</p>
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

        <Button className="gap-1.5" disabled={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {bi(isAr, 'Save lesson', 'حفظ الدرس')}
        </Button>
        {save.isSuccess && (
          <p className="text-xs text-emerald-600 dark:text-emerald-400">{bi(isAr, 'Lesson saved.', 'تم حفظ الدرس.')}</p>
        )}
        {save.isError && <p className="text-xs text-destructive">{String(save.error?.message || save.error)}</p>}
      </Card>

      <Card className="p-4 space-y-2">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" /> {bi(isAr, 'Learning files', 'ملفات التعلّم')}
        </h3>
        <p className="text-[11px] text-muted-foreground">
          {bi(isAr, 'Files are stored privately and opened through a signed link. Pick the language of each file so students only see their own language.', 'تُخزَّن الملفات بشكل خاص وتُفتح عبر رابط موقّع. اختر لغة كل ملف حتى يرى الطالب ملفات لغته فقط.')}
        </p>
        <label className="inline-flex items-center gap-2 text-xs cursor-pointer rounded-md border border-border px-3 py-2 hover:bg-muted">
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {bi(isAr, 'Upload file', 'رفع ملف')}
          <input type="file" className="hidden" onChange={uploadFile} disabled={uploading} />
        </label>

        {files.map((file) => (
          <div key={file.id} className="space-y-1 border-t border-border pt-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="truncate flex-1">{file.name}</span>
              <div className="flex items-center gap-1">
                {CONTENT_LANGS.map((option) => (
                  <button
                    key={option.key}
                    onClick={() => updateFile.mutate({ file, data: { language: option.key } })}
                    className={`text-[10px] px-1.5 py-0.5 rounded border ${(file.language || 'en') === option.key ? 'border-primary text-primary' : 'border-border text-muted-foreground'}`}
                  >
                    {option.short}
                  </button>
                ))}
              </div>
              <Badge
                className={`border-0 text-[10px] ${
                  file.extraction_status === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : file.extraction_status === 'failed'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {file.extraction_status}
              </Badge>
              <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => removeFile.mutate(file)} aria-label="Delete file">
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
            <Input
              className="h-7 text-[11px]"
              defaultValue={file.description || ''}
              placeholder={bi(isAr, 'File description shown to students', 'وصف الملف الذي يراه الطالب')}
              onBlur={(event) => {
                if (event.target.value !== (file.description || '')) updateFile.mutate({ file, data: { description: event.target.value } });
              }}
            />
          </div>
        ))}
        {files.some((file) => file.extraction_status === 'failed') && (
          <p className="text-[11px] text-destructive">
            {bi(isAr, 'A file could not be read. Re-upload it as a plain PDF or text document.', 'تعذّرت قراءة أحد الملفات. أعد رفعه بصيغة PDF أو نصية.')}
          </p>
        )}
      </Card>

      <LessonVideosEditor lesson={form} />

      <LessonProblemsEditor lesson={form} />
      <LessonQuizEditor lesson={form} />
      <LessonGameReview lesson={form} onRegenerate={() => process.mutate()} regenerating={process.isPending} />
    </div>
  );
}