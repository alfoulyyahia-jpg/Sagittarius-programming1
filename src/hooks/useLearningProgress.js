import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

// Progress is read from the database, never from local state, so switching
// language or device never resets a student's place.
export function useLearningProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: progress = [] } = useQuery({
    queryKey: ['learning-progress', user?.email],
    queryFn: () => base44.entities.UserProgress.filter({ created_by: user?.email }, '-created_date', 500),
    enabled: !!user,
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['learning-attempts', user?.email],
    queryFn: () => base44.entities.QuizAttempt.filter({ created_by: user?.email }, '-created_date', 200),
    enabled: !!user,
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['learning-submissions', user?.email],
    queryFn: () => base44.entities.Submission.filter({ created_by: user?.email }, '-created_date', 200),
    enabled: !!user,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['learning-enrollments', user?.email],
    queryFn: () => base44.entities.Enrollment.filter({ created_by: user?.email }, '-created_date', 50),
    enabled: !!user,
  });

  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lesson_id));

  const quizScores = attempts.reduce((acc, attempt) => {
    const best = acc[attempt.quiz_id] || 0;
    acc[attempt.quiz_id] = Math.max(best, Number(attempt.score) || 0);
    return acc;
  }, {});

  const completeLesson = useMutation({
    mutationFn: (lesson) =>
      base44.entities.UserProgress.create({
        lesson_id: lesson.id,
        lesson_title: typeof lesson.title === 'string' ? lesson.title : lesson.title?.en || lesson.id,
        category: lesson.courseKey,
        completed: true,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['learning-progress'] }),
  });

  const enroll = useMutation({
    mutationFn: (courseKey) => base44.entities.Enrollment.create({ course_key: courseKey, status: 'active' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['learning-enrollments'] }),
  });

  return {
    completedIds,
    quizScores,
    attempts,
    submissions,
    enrollments,
    completeLesson,
    enroll,
  };
}