import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const courseId = String(body.course_id || '');
    if (!courseId) return Response.json({ error: 'course_id is required' }, { status: 400 });

    const course = await base44.entities.Course.get(courseId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!course) return Response.json({ error: 'Course not found' }, { status: 404 });
    if (!course.published) return Response.json({ error: 'Course is not published' }, { status: 403 });

    const lessons = await base44.entities.CourseLesson.filter({ course_id: courseId, published: true });
    if (!lessons.length) return Response.json({ error: 'not_eligible', message: 'This course has no published lessons yet.' }, { status: 409 });

    const progress = await base44.entities.LessonProgress.filter({ course_id: courseId });
    const completedIds = new Set(progress.filter((row) => row.completed).map((row) => row.lesson_id));
    const missing = lessons.filter((lesson) => !completedIds.has(lesson.id));

    const quizzes = await base44.entities.Quiz.filter({ course_id: courseId });
    const attempts = await base44.entities.QuizAttempt.filter({});
    const quizAverages = quizzes.map((quiz) => {
      const scores = attempts.filter((a) => a.quiz_id === quiz.id).map((a) => Number(a.score) || 0);
      return scores.length ? Math.max(...scores) : 0;
    });
    const average = quizAverages.length
      ? Math.round(quizAverages.reduce((sum, value) => sum + value, 0) / quizAverages.length)
      : 0;
    const minScore = Number(course.certificate_min_score) || 70;
    const quizzesPassed = quizzes.every((quiz, index) => quizAverages[index] >= (Number(quiz.passing_score) || minScore));

    if (missing.length || !quizzesPassed) {
      return Response.json(
        {
          error: 'not_eligible',
          message: 'Every published lesson and its quiz must be completed first.',
          remaining_lessons: missing.map((lesson) => lesson.title),
          quizzes_passed: quizzesPassed,
          average,
        },
        { status: 409 },
      );
    }

    const existing = await base44.entities.Certificate.filter({ course_id: courseId });
    if (existing.length) return Response.json({ certificate: existing[0], reused: true });

    const trackingId = `SAG-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const certificate = await base44.entities.Certificate.create({
      student_name: user.full_name || user.email,
      student_email: user.email,
      course_id: courseId,
      track_title: course.title,
      language: course.language,
      average_score: average,
      result_status: `Completed all ${lessons.length} lessons with an average of ${average}%`,
      signature_name: course.signature_name || 'SAGITTARIUS Academy',
      tracking_id: trackingId,
      issued_date: new Date().toISOString(),
    });

    return Response.json({ certificate });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}