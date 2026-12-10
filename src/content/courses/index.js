import beginner from './beginner';
import c from './c';
import cpp from './cpp';
import csharp from './csharp';
import python from './python';
import javascript from './javascript';
import htmlCss from './html_css';
import sql from './sql';
import figma from './figma';

export const LEVELS = [
  { key: 'beginner', title: { en: 'Beginner', ar: 'مبتدئ' }, short: { en: 'B', ar: 'م' } },
  { key: 'elementary', title: { en: 'Elementary', ar: 'أساسي' }, short: { en: 'E', ar: 'أ' } },
  { key: 'intermediate', title: { en: 'Intermediate', ar: 'متوسط' }, short: { en: 'I', ar: 'ت' } },
  { key: 'upper_intermediate', title: { en: 'Upper-Intermediate', ar: 'فوق المتوسط' }, short: { en: 'U', ar: 'ف' } },
  { key: 'advanced', title: { en: 'Advanced', ar: 'متقدم' }, short: { en: 'A', ar: 'ق' } },
];

// Order matches the courses already offered by the platform.
export const allCourses = [beginner, python, javascript, htmlCss, sql, c, cpp, csharp, figma];

export const getCourse = (key) => allCourses.find((course) => course.key === key) || null;

export const levelByKey = (key) => LEVELS.find((level) => level.key === key) || LEVELS[0];