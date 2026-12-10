export const SESSIONS_KEY = 'code_egy_sessions';

export function readSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && s.id && Array.isArray(s.messages));
  } catch {
    return [];
  }
}

export function writeSessions(sessions) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // storage full or unavailable
  }
}

export function makeTitle(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'New chat';
  const words = clean.split(' ').slice(0, 5).join(' ');
  return words.length > 48 ? `${words.slice(0, 48)}…` : words;
}