import { CATEGORIES } from '@/lib/constants';

const STORAGE_KEY = 'code_egy_custom_courses';

/** The 8 core tracks are an immutable baseline. */
export const CORE_TRACKS = CATEGORIES.filter((c) => c.id !== 'beginner');

export function readCustomCourses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomCourses(courses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  window.dispatchEvent(new Event('codeegy:courses-updated'));
}

export function addCustomCourse({ title, level, accent }) {
  const base = title.trim().toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '_').replace(/^_|_$/g, '');
  const id = `custom_${base || 'track'}_${Date.now().toString(36)}`;
  const course = {
    id,
    label: title.trim(),
    level: level || 'Beginner',
    accent: accent || '#007BFF',
    custom: true,
    createdAt: Date.now(),
  };
  writeCustomCourses([...readCustomCourses(), course]);
  return course;
}

export function removeCustomCourse(id) {
  writeCustomCourses(readCustomCourses().filter((c) => c.id !== id));
}

/** Core 8 tracks first, custom tracks appended after Figma. */
export function allCourses() {
  return [...CATEGORIES, ...readCustomCourses()];
}

export function findCourse(id) {
  return allCourses().find((c) => c.id === id) || null;
}