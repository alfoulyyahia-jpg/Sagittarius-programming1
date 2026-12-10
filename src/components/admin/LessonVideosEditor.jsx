import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { asItems, bi, CONTENT_LANGS } from '@/lib/courseMeta';
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Plus, Save, Trash2, Upload, Video } from 'lucide-react';

export default function LessonVideosEditor({ lesson }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState({});
  const [language, setLanguage] = useState('en');

  const { data: videos = [] } = useQuery({
    queryKey: ['lesson-videos', lesson.id],
    queryFn: () => base44.entities.LessonVideo.filter({ lesson_id: lesson.id }, { sort: 'order', limit: 100 }).then(asItems),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['lesson-videos', lesson.id] });
    queryClient.invalidateQueries({ queryKey: ['lesson-video-list', lesson.id] });
  };

  const nextOrder = () => videos.reduce((max, video) => Math.max(max, Number(video.order) || 0), 0) + 1;

  const addVideo = useMutation({
    mutationFn: (payload) =>
      base44.entities.LessonVideo.create({
        lesson_id: lesson.id,
        course_id: lesson.course_id,
        order: nextOrder(),
        ...payload,
      }),
    onSuccess: () => {
      setTitle('');
      setUrl('');
      setDescription('');
      setError('');
      refresh();
    },
    onError: (err) => setError(String(err?.message || err)),
  });

  const updateVideo = useMutation({
    mutationFn: ({ video, data }) => base44.entities.LessonVideo.update(video.id, data),
    onSuccess: refresh,
    onError: (err) => setError(String(err?.message || err)),
  });

  const removeVideo = useMutation({
    mutationFn: (video) => base44.entities.LessonVideo.delete(video.id),
    onSuccess: refresh,
  });

  const move = useMutation({
    mutationFn: async ({ video, delta }) => {
      const ordered = [...videos].sort((a, b) => (a.order || 0) - (b.order || 0));
      const position = ordered.findIndex((item) => item.id === video.id);
      const swapWith = ordered[position + delta];
      if (!swapWith) return null;
      return base44.entities.LessonVideo.bulkUpdate([
        { id: video.id, order: swapWith.order ?? position + delta + 1 },
        { id: swapWith.id, order: video.order ?? position + 1 },
      ]);
    },
    onSuccess: refresh,
  });

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      const fileUri = res?.file_uri || res?.data?.file_uri;
      if (!fileUri) throw new Error(bi(isAr, 'Upload failed', 'فشل الرفع'));
      await addVideo.mutateAsync({
        title: title.trim() || file.name,
        description: description.trim(),
        source_type: 'file',
        url: fileUri,
        language,
      });
    } catch (err) {
      setError(String(err?.message || err));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const openPreview = async (video) => {
    try {
      if (video.source_type === 'file') {
        const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: video.url, expires_in: 600 });
        const link = res?.signed_url || res?.data?.signed_url;
        if (link) window.open(link, '_blank', 'noopener');
        return;
      }
      window.open(video.url, '_blank', 'noopener');
    } catch (err) {
      setError(String(err?.message || err));
    }
  };

  const draftFor = (video) =>
    drafts[video.id] || { title: video.title || '', description: video.description || '', transcript: video.transcript || '' };
  const setDraft = (video, patch) => setDrafts((prev) => ({ ...prev, [video.id]: { ...draftFor(video), ...patch } }));

  return (
    <Card className="p-4 space-y-3">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <Video className="w-4 h-4 text-primary" /> {bi(isAr, 'Lesson videos', 'فيديوهات الدرس')}
      </h3>
      <p className="text-[11px] text-muted-foreground">
        {bi(isAr, 'Upload video files or paste a YouTube / MP4 link. Each video carries its language, so students only see the videos of the language they chose.', 'ارفع ملفات فيديو أو ألصق رابط يوتيوب أو MP4. لكل فيديو لغته، فيرى الطالب فيديوهات لغته فقط.')}
      </p>

      <div className="space-y-2">
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={bi(isAr, 'Video title', 'عنوان الفيديو')} />
        <Input dir="ltr" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://youtu.be/…  ·  https://…/lesson.mp4" />
        <Input value={description} onChange={(event) => setDescription(event.target.value)} placeholder={bi(isAr, 'Short description (optional)', 'وصف قصير (اختياري)')} />
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">{bi(isAr, 'Video language', 'لغة الفيديو')}</span>
          {CONTENT_LANGS.map((option) => (
            <button
              key={option.key}
              onClick={() => setLanguage(option.key)}
              className={`text-[11px] px-2 py-0.5 rounded-full border ${language === option.key ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}
            >
              {isAr ? option.ar : option.en}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="gap-1.5"
            disabled={!url.trim() || !title.trim() || addVideo.isPending}
            onClick={() => addVideo.mutate({ title: title.trim(), description: description.trim(), source_type: /youtu\.?be/.test(url) ? 'youtube' : 'url', url: url.trim(), language })}
          >
            {addVideo.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            {bi(isAr, 'Add video link', 'إضافة رابط فيديو')}
          </Button>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer rounded-md border border-border px-3 py-2 hover:bg-muted">
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {bi(isAr, 'Upload video file', 'رفع ملف فيديو')}
            <input type="file" accept="video/*" className="hidden" onChange={upload} disabled={uploading} />
          </label>
        </div>
        <p className="text-[10px] text-muted-foreground">
          {bi(isAr, 'Uploaded videos are stored privately and opened through a signed link.', 'الفيديوهات المرفوعة تُخزَّن بشكل خاص وتُفتح عبر رابط موقّع.')}
        </p>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="space-y-2">
        {videos.map((video, index) => {
          const draft = draftFor(video);
          const dirty =
            draft.title !== (video.title || '') ||
            draft.description !== (video.description || '') ||
            draft.transcript !== (video.transcript || '');
          return (
            <div key={video.id} className="rounded-lg border border-border p-2 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center shrink-0">{index + 1}</span>
                <span className="text-[11px] text-muted-foreground truncate flex-1">{video.source_type === 'file' ? bi(isAr, 'uploaded file', 'ملف مرفوع') : video.source_type}</span>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => move.mutate({ video, delta: -1 })} aria-label="Move up"><ArrowUp className="w-3 h-3" /></Button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => move.mutate({ video, delta: 1 })} aria-label="Move down"><ArrowDown className="w-3 h-3" /></Button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => openPreview(video)} aria-label="Preview"><ExternalLink className="w-3 h-3" /></Button>
                <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => removeVideo.mutate(video)} aria-label="Delete"><Trash2 className="w-3 h-3" /></Button>
              </div>
              <Input className="h-8 text-xs" value={draft.title} onChange={(event) => setDraft(video, { title: event.target.value })} />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground">{bi(isAr, 'Language', 'اللغة')}</span>
                {CONTENT_LANGS.map((option) => (
                  <button
                    key={option.key}
                    onClick={() => updateVideo.mutate({ video, data: { language: option.key } })}
                    className={`text-[10px] px-2 py-0.5 rounded-full border ${(video.language || 'en') === option.key ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}
                  >
                    {option.short}
                  </button>
                ))}
              </div>
              <Textarea rows={2} className="text-xs" value={draft.description} onChange={(event) => setDraft(video, { description: event.target.value })} placeholder={bi(isAr, 'Description', 'الوصف')} />
              <Textarea
                rows={2}
                className="text-xs"
                value={draft.transcript}
                onChange={(event) => setDraft(video, { transcript: event.target.value })}
                placeholder={bi(isAr, 'Video transcript (used by the lesson AI)', 'نص الفيديو (يستخدمه المساعد الذكي)')}
              />
              {dirty && (
                <Button size="sm" variant="outline" className="gap-1.5 h-7 text-[11px]" onClick={() => updateVideo.mutate({ video, data: { title: draft.title, description: draft.description, transcript: draft.transcript } })}>
                  <Save className="w-3 h-3" /> {bi(isAr, 'Save video', 'حفظ الفيديو')}
                </Button>
              )}
            </div>
          );
        })}
        {!videos.length && (
          <p className="text-[11px] text-muted-foreground">{bi(isAr, 'No videos yet for this lesson.', 'لا توجد فيديوهات لهذا الدرس بعد.')}</p>
        )}
      </div>
    </Card>
  );
}