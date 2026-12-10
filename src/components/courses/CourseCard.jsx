import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ChevronRight, Sparkles } from 'lucide-react';
import { accentClass, difficultyClass, difficultyLabel, langLabel } from '@/lib/courseMeta';
import { bi } from '@/lib/courseMeta';

export default function CourseCard({ course, lessonCount, progress, enrolled, isAr, dir }) {
  return (
    <Link to={`/courses/${course.id}`} className="block h-full">
      <Card className="h-full overflow-hidden flex flex-col p-0">
        <div className="relative h-32 overflow-hidden">
          {course.image_url ? (
            <img src={course.image_url} alt={course.title} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${accentClass(course.accent)} opacity-90`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute bottom-2 start-3 end-3 flex items-center gap-2">
            <Badge className="bg-black/40 text-white border-0 backdrop-blur text-[10px]">{langLabel(course.language, isAr)}</Badge>
            <Badge className={`border-0 text-[10px] ${difficultyClass(course.difficulty)}`}>{difficultyLabel(course.difficulty, isAr)}</Badge>
          </div>
        </div>

        <div className="p-4 flex flex-col gap-2 flex-1">
          <h3 className="font-semibold leading-snug line-clamp-2">{course.title}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2">{course.description || bi(isAr, 'Start learning today.', 'ابدأ التعلّم اليوم.')}</p>

          <div className="mt-auto space-y-2 pt-2">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{lessonCount} {bi(isAr, 'lessons', 'درس')}</span>
              <span className="font-medium text-foreground">{progress.percent}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className={`h-full rounded-full bg-gradient-to-r ${accentClass(course.accent)} transition-[width] duration-500`} style={{ width: `${progress.percent}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                {enrolled || progress.done > 0 ? <Sparkles className="w-3 h-3" /> : null}
                {progress.done > 0
                  ? bi(isAr, 'Continue learning', 'أكمل التعلّم')
                  : enrolled
                    ? bi(isAr, 'Resume course', 'استئناف الكورس')
                    : bi(isAr, 'Start learning', 'ابدأ التعلّم')}
              </span>
              <ChevronRight className={`w-4 h-4 text-muted-foreground ${dir === 'rtl' ? 'rotate-180' : ''}`} />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}