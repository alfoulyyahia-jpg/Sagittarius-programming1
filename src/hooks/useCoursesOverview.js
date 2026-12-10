import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { asItems } from '@/lib/courseMeta';

// One place that answers "what can I study and how far am I" for the whole app,
// so the courses grid, the course page and the dashboard stay in sync.
export function useCoursesOverview() {
  const { user } = useAuth();

  const coursesQuery = useQuery({
    queryKey: ['courses-overview'],
    queryFn: () => base44.entities.Course.list('order', 200).then(asItems),
  });

  const lessonsQuery = useQuery({
    queryKey: ['courses-lessons-all'],
    queryFn: () => base44.entities.CourseLesson.list('order', 500).then(asItems),
  });

  const progressQuery = useQuery({
    queryKey: ['lesson-progress-all', user?.email],
    queryFn: () => base44.entities.LessonProgress.filter({}).then(asItems),
    enabled: !!user,
  });

  const enrollmentsQuery = useQuery({
    queryKey: ['course-enrollments', user?.email],
    queryFn: () => base44.entities.Enrollment.filter({}).then(asItems),
    enabled: !!user,
  });

  const courses = useMemo(
    () => (coursesQuery.data || []).filter((course) => course.published),
    [coursesQuery.data],
  );

  const lessonsByCourse = useMemo(() => {
    const map = {};
    (lessonsQuery.data || [])
      .filter((lesson) => lesson.published)
      .forEach((lesson) => {
        map[lesson.course_id] = map[lesson.course_id] || [];
        map[lesson.course_id].push(lesson);
      });
    Object.values(map).forEach((list) => list.sort((a, b) => (a.order || 0) - (b.order || 0)));
    return map;
  }, [lessonsQuery.data]);

  const progressByCourse = useMemo(() => {
    const map = {};
    (progressQuery.data || []).forEach((row) => {
      map[row.course_id] = map[row.course_id] || [];
      map[row.course_id].push(row);
    });
    return map;
  }, [progressQuery.data]);

  const enrolled = useMemo(
    () => new Set((enrollmentsQuery.data || []).map((row) => row.course_key)),
    [enrollmentsQuery.data],
  );

  return {
    courses,
    lessonsByCourse,
    progressByCourse,
    enrolled,
    isLoading: coursesQuery.isLoading || lessonsQuery.isLoading,
  };
}