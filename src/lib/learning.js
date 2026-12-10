import { allCourses, getCourse, LEVELS } from '@/content/courses';
import { pick } from '@/content/courses/helpers';

export { allCourses, getCourse, LEVELS, pick };

export function flattenLessons(course) {
  const out = [];
  course.levels.forEach((level) => {
    level.modules.forEach((module) => {
      module.lessons.forEach((lesson) => {
        out.push({ ...lesson, level: level.key, moduleKey: module.key, module });
      });
    });
  });
  return out;
}

export function courseLessonCount(course) {
  return flattenLessons(course).length;
}

export function courseProgress(course, completedIds) {
  const lessons = flattenLessons(course);
  const done = lessons.filter((l) => completedIds.has(l.id)).length;
  return {
    total: lessons.length,
    done,
    percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
  };
}

// A lesson opens once the previous one is done; earlier lessons stay reachable.
export function isLessonUnlocked(course, lessonId, completedIds) {
  const lessons = flattenLessons(course);
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index <= 0) return true;
  return lessons.slice(0, index).every((l) => completedIds.has(l.id));
}

export function levelUnlocked(course, levelKey, completedIds, moduleQuizScores = {}) {
  const index = course.levels.findIndex((l) => l.key === levelKey);
  if (index <= 0) return true;
  const previous = course.levels[index - 1];
  const lessons = previous.modules.flatMap((m) => m.lessons);
  const lessonsDone = lessons.every((l) => completedIds.has(l.id));
  const quizzesDone = previous.modules.every((m) => {
    const score = moduleQuizScores[m.key];
    return typeof score === 'number' && score >= 70;
  });
  return lessonsDone && quizzesDone;
}

export function quizPool(course, levelKey) {
  const levels = levelKey ? course.levels.filter((l) => l.key === levelKey) : course.levels;
  return levels.flatMap((level) => level.modules.flatMap((m) => m.quiz || []));
}