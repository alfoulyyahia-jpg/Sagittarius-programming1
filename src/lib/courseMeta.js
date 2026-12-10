// Shared vocabulary for the course system: labels, accents and the rules that
// decide when a lesson section counts as complete.

export const bi = (isAr, en, ar) => (isAr ? ar : en);

// filter() answers with an array, or with a page when options were passed.
export const asItems = (res) => (Array.isArray(res) ? res : res?.items || []);

// Every language the app can display. A lesson can carry content in each of them.
export const CONTENT_LANGS = [
  { key: 'en', short: 'EN', en: 'English', ar: 'الإنجليزية' },
  { key: 'ar', short: 'AR', en: 'Arabic', ar: 'العربية' },
  { key: 'de', short: 'DE', en: 'German', ar: 'الألمانية' },
  { key: 'fr', short: 'FR', en: 'French', ar: 'الفرنسية' },
];

// The content language a record is read in for an interface language.
// Egyptian Arabic reads the Arabic content.
const contentLangFor = (lang) => {
  if (lang === 'eg') return 'ar';
  return CONTENT_LANGS.some((option) => option.key === lang) ? lang : 'en';
};

// Content the administrator writes per language: the student always gets the
// version that matches the interface, falling back to what exists.
export const localized = (record, field, lang) => {
  const base = record?.[field] || '';
  const key = contentLangFor(lang);
  const own = key === 'en' ? '' : record?.[`${field}_${key}`] || '';
  return own || base || record?.[`${field}_ar`] || '';
};

// Same idea for list fields such as the learning objectives.
export const localizedList = (record, field, lang) => {
  const key = contentLangFor(lang);
  const own = key === 'en' ? null : record?.[`${field}_${key}`];
  if (Array.isArray(own) && own.length) return own;
  const base = record?.[field];
  if (Array.isArray(base) && base.length) return base;
  return record?.[`${field}_ar`] || [];
};

// Videos and files carry their own language; when nothing matches the interface
// language yet, everything is shown rather than an empty lesson.
export const forLang = (items, lang) => {
  const list = items || [];
  const key = contentLangFor(lang);
  const matching = list.filter((item) => (item.language || 'en') === key);
  return matching.length ? matching : list;
};

export const COURSE_LANGS = ['python', 'javascript', 'c', 'cpp', 'csharp', 'html_css', 'sql', 'figma', 'general'];

const LANG_LABELS = {
  python: ['Python', 'بايثون'],
  javascript: ['JavaScript', 'جافاسكربت'],
  c: ['C', 'لغة C'],
  cpp: ['C++', 'سي بلس بلس'],
  csharp: ['C#', 'سي شارب'],
  html_css: ['HTML & CSS', 'HTML و CSS'],
  sql: ['SQL', 'SQL'],
  figma: ['Figma', 'فيجما'],
  general: ['General', 'عام'],
};

export const langLabel = (key, isAr) => (LANG_LABELS[key] || [key, key])[isAr ? 1 : 0];

const DIFFICULTIES = {
  beginner: ['Beginner', 'مبتدئ', 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'],
  intermediate: ['Intermediate', 'متوسط', 'bg-amber-500/15 text-amber-600 dark:text-amber-400'],
  advanced: ['Advanced', 'متقدم', 'bg-rose-500/15 text-rose-600 dark:text-rose-400'],
};

export const difficultyLabel = (key, isAr) => (DIFFICULTIES[key] || DIFFICULTIES.beginner)[isAr ? 1 : 0];
export const difficultyClass = (key) => (DIFFICULTIES[key] || DIFFICULTIES.beginner)[2];

export const ACCENTS = {
  violet: 'from-violet-500 to-fuchsia-500',
  blue: 'from-sky-500 to-indigo-500',
  emerald: 'from-emerald-500 to-teal-500',
  amber: 'from-amber-500 to-orange-500',
  rose: 'from-rose-500 to-pink-500',
  cyan: 'from-cyan-500 to-blue-500',
};

export const accentClass = (key) => ACCENTS[key] || ACCENTS.violet;

export const SECTIONS = [
  { key: 'video', en: 'Video', ar: 'الفيديو' },
  { key: 'files', en: 'Files', ar: 'الملفات' },
  { key: 'reading', en: 'Reading', ar: 'القراءة' },
  { key: 'ai', en: 'AI Assistant', ar: 'المساعد الذكي' },
  { key: 'problems', en: 'Problems', ar: 'المسائل' },
  { key: 'game', en: 'Game', ar: 'اللعبة' },
  { key: 'quiz', en: 'Quiz', ar: 'الاختبار' },
];

export const sectionLabel = (key, isAr) => {
  const section = SECTIONS.find((item) => item.key === key);
  return section ? (isAr ? section.ar : section.en) : key;
};

// A lesson may override the course rules; otherwise the course rules apply.
export const requirementsFor = (lesson, course) => {
  if (Array.isArray(lesson?.required_sections) && lesson.required_sections.length) return lesson.required_sections;
  if (Array.isArray(course?.required_sections) && course.required_sections.length) return course.required_sections;
  return ['reading'];
};

export const lessonPercent = (sections = {}, required = []) => {
  if (!required.length) return 0;
  return Math.round((required.filter((key) => sections?.[key]).length / required.length) * 100);
};

export const STATUS_STYLES = {
  draft: ['Draft', 'مسودة', 'bg-muted text-muted-foreground'],
  processing: ['Processing', 'قيد المعالجة', 'bg-sky-500/15 text-sky-600 dark:text-sky-400'],
  needs_review: ['Needs review', 'يحتاج مراجعة', 'bg-amber-500/15 text-amber-600 dark:text-amber-400'],
  published: ['Published', 'منشور', 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'],
  failed: ['Processing failed', 'فشلت المعالجة', 'bg-rose-500/15 text-rose-600 dark:text-rose-400'],
};

export const statusLabel = (key, isAr) => (STATUS_STYLES[key] || STATUS_STYLES.draft)[isAr ? 1 : 0];
export const statusClass = (key) => (STATUS_STYLES[key] || STATUS_STYLES.draft)[2];