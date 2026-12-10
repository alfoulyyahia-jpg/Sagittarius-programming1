import React from 'react';
import { Youtube, ExternalLink, Info } from 'lucide-react';

// Videos are linked, never faked: the search surfaces current, working lessons
// for the exact topic. We state plainly that subtitles come from the creator.
export default function VideoCard({ query, title, lang }) {
  const isAr = lang === 'ar' || lang === 'eg';
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} ${isAr ? 'بالعربي' : ''}`.trim())}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-xl border border-border bg-card p-4 hover:border-primary/50 transition-colors"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
          <Youtube className="w-5 h-5 text-destructive" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm">{title}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {isAr
              ? 'فيديوهات مختارة لنفس موضوع الدرس — الترجمة متاحة حسب ما يوفره الناشر.'
              : 'Curated videos on this exact lesson topic — subtitles depend on what the publisher provides.'}
          </p>
          <span className="inline-flex items-center gap-1 text-xs text-primary mt-2">
            {isAr ? 'فتح الفيديوهات' : 'Open videos'} <ExternalLink className="w-3 h-3" />
          </span>
        </div>
      </div>
      <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground mt-3">
        <Info className="w-3 h-3 mt-0.5 shrink-0" />
        {isAr
          ? 'لا ندّعي وجود دبلجة عربية؛ الصوت بلغة الناشر.'
          : 'No dubbed audio is claimed; the audio language is the publisher’s.'}
      </p>
    </a>
  );
}