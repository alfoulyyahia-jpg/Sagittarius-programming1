import React, { useEffect, useMemo, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, PlayCircle, Video } from 'lucide-react';
import { bi } from '@/lib/courseMeta';

const positionKey = (id) => `sag_video_pos_${id}`;

const readPosition = (id) => {
  try {
    return Number(localStorage.getItem(positionKey(id))) || 0;
  } catch (err) {
    return 0;
  }
};

const writePosition = (id, value) => {
  try {
    localStorage.setItem(positionKey(id), String(Math.round(value)));
  } catch (err) {
    /* storage unavailable */
  }
};

export default function VideoSection({ videos = [], lesson, completed, onComplete, isAr, saving }) {
  // Videos added through the admin videos manager; a lesson created before that
  // still plays its single video_url.
  const list = useMemo(() => {
    if (videos.length) return [...videos].sort((a, b) => (a.order || 0) - (b.order || 0));
    const url = lesson?.video_url || '';
    if (!url) return [];
    return [{ id: 'lesson-video', title: lesson.title, url, source_type: /youtu\.?be/.test(url) ? 'youtube' : 'url' }];
  }, [videos, lesson]);

  const [activeId, setActiveId] = useState(list[0]?.id || '');
  const [signed, setSigned] = useState('');
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState('');
  const [watched, setWatched] = useState(!!completed);
  const lastSaved = useRef(0);

  useEffect(() => {
    setWatched(!!completed);
  }, [completed]);

  useEffect(() => {
    if (list.length && !list.some((item) => item.id === activeId)) setActiveId(list[0].id);
  }, [list, activeId]);

  const active = list.find((item) => item.id === activeId) || list[0];
  const isYoutube = active?.source_type === 'youtube' || /youtu\.?be/.test(active?.url || '');
  const index = list.findIndex((item) => item.id === active?.id);

  // Private uploads are opened through a signed link; public links play directly.
  useEffect(() => {
    setSigned('');
    setError('');
    if (!active || isYoutube || active.source_type !== 'file') return undefined;
    let cancelled = false;
    setSigning(true);
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: active.url, expires_in: 3600 })
      .then((res) => {
        if (!cancelled) setSigned(res?.signed_url || res?.data?.signed_url || '');
      })
      .catch((err) => {
        if (!cancelled) setError(String(err?.message || err));
      })
      .finally(() => {
        if (!cancelled) setSigning(false);
      });
    return () => {
      cancelled = true;
    };
  }, [active, isYoutube]);

  const embedUrl = useMemo(() => {
    const match = (active?.url || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : '';
  }, [active]);

  if (!list.length) {
    return (
      <Card className="p-8 text-center space-y-2">
        <Video className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {bi(isAr, 'No video has been added to this lesson yet.', 'لم يُضف فيديو لهذا الدرس بعد.')}
        </p>
      </Card>
    );
  }

  const source = isYoutube ? '' : active.source_type === 'file' ? signed : active.url;

  return (
    <div className="space-y-3">
      <Card className="overflow-hidden p-0">
        {isYoutube && embedUrl ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              key={active.id}
              src={embedUrl}
              title={active.title || lesson?.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        ) : signing ? (
          <div className="aspect-video w-full bg-black flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-white/70 animate-spin" />
          </div>
        ) : source ? (
          <video
            key={active.id}
            src={source}
            controls
            preload="metadata"
            className="w-full aspect-video bg-black"
            onLoadedMetadata={(event) => {
              const saved = readPosition(active.id);
              const video = event.currentTarget;
              if (saved > 5 && (!video.duration || saved < video.duration - 5)) video.currentTime = saved;
            }}
            onTimeUpdate={(event) => {
              const video = event.currentTarget;
              if (video.duration && video.currentTime >= video.duration * 0.9) setWatched(true);
              if (Math.abs(video.currentTime - lastSaved.current) > 5) {
                lastSaved.current = video.currentTime;
                writePosition(active.id, video.currentTime);
              }
            }}
            onPause={(event) => writePosition(active.id, event.currentTarget.currentTime)}
          />
        ) : (
          <div className="aspect-video w-full bg-black/80 flex items-center justify-center px-4 text-center">
            <p className="text-xs text-white/70">{error || bi(isAr, 'This video could not be loaded.', 'تعذّر تحميل هذا الفيديو.')}</p>
          </div>
        )}
      </Card>

      {list.length > 1 && (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            disabled={index <= 0}
            onClick={() => setActiveId(list[index - 1].id)}
          >
            <ChevronLeft className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
            {bi(isAr, 'Previous video', 'الفيديو السابق')}
          </Button>
          <span className="text-xs text-muted-foreground mx-auto">{index + 1}/{list.length}</span>
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            disabled={index >= list.length - 1}
            onClick={() => setActiveId(list[index + 1].id)}
          >
            {bi(isAr, 'Next video', 'الفيديو التالي')}
            <ChevronRight className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
          </Button>
        </div>
      )}

      {list.length > 1 && (
        <div className="space-y-1.5">
          {list.map((video, videoIndex) => {
            const selected = video.id === active.id;
            return (
              <button
                key={video.id}
                onClick={() => setActiveId(video.id)}
                className={`w-full text-start rounded-xl border px-3 py-2 flex items-center gap-3 transition-colors ${
                  selected ? 'border-primary/60 bg-primary/5' : 'border-border hover:bg-muted'
                }`}
              >
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                  {videoIndex + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">{video.title || bi(isAr, 'Lesson video', 'فيديو الدرس')}</span>
                  {video.description && <span className="block text-[11px] text-muted-foreground truncate">{video.description}</span>}
                </span>
                {selected && <PlayCircle className="w-4 h-4 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {completed ? (
          <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Video complete', 'تم إكمال الفيديو')}
          </Badge>
        ) : (
          <Button size="sm" className="gap-1.5" disabled={!watched || saving} onClick={() => onComplete()}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
            {bi(isAr, 'Mark video as complete', 'أكملت مشاهدة الفيديو')}
          </Button>
        )}
        {!watched && !completed && (
          <span className="text-xs text-muted-foreground">
            {bi(isAr, 'Watch a video to the end to unlock this step.', 'شاهد أحد الفيديوهات حتى النهاية لفتح هذه الخطوة.')}
          </span>
        )}
      </div>
    </div>
  );
}