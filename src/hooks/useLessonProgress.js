import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { asItems, lessonPercent } from '@/lib/courseMeta';

// Section-level progress for one course. Every completion is a real record with
// the sections the student actually finished, so it survives a reload or a
// different device.
export function useLessonProgress(courseId) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['lesson-progress', courseId, user?.email],
    queryFn: () => base44.entities.LessonProgress.filter({ course_id: courseId }).then(asItems),
    enabled: !!user && !!courseId,
  });

  const byLesson = useMemo(() => {
    const map = {};
    rows.forEach((row) => {
      map[row.lesson_id] = row;
    });
    return map;
  }, [rows]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
    queryClient.invalidateQueries({ queryKey: ['lesson-progress-all'] });
  };

  const markSection = useMutation({
    mutationFn: async ({ lessonId, section, required }) => {
      const row = byLesson[lessonId];
      const sections = { ...(row?.sections || {}), [section]: true };
      const completed = required.every((key) => sections[key]);
      const payload = { sections, completed, percent: lessonPercent(sections, required) };
      if (row) return base44.entities.LessonProgress.update(row.id, payload);
      return base44.entities.LessonProgress.create({ course_id: courseId, lesson_id: lessonId, ...payload });
    },
    onSuccess: invalidate,
  });

  const saveVideoPosition = useMutation({
    mutationFn: async ({ lessonId, position }) => {
      const row = byLesson[lessonId];
      if (!row) {
        return base44.entities.LessonProgress.create({
          course_id: courseId,
          lesson_id: lessonId,
          sections: {},
          completed: false,
          percent: 0,
          video_position: position,
        });
      }
      return base44.entities.LessonProgress.update(row.id, { video_position: position });
    },
    onSuccess: invalidate,
  });

  return { rows, byLesson, isLoading, markSection, saveVideoPosition };
}