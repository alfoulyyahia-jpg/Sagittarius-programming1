/**
 * Dynamic admin authorization store (Module 1).
 * The root owner is immutable and always present; secondary admins live in
 * localStorage under `code_egy_authorized_admins`.
 */
export const ROOT_ADMIN = 'alfoulyyahia@gmail.com';
export const ADMIN_STORAGE_KEY = 'code_egy_authorized_admins';
export const ADMINS_EVENT = 'codeegy:admins-updated';

// Previous misspelt root address — purged so it never grants access.
const LEGACY_ADMINS = ['alfoulyahia@gmail.com'];

const normalize = (email) => String(email || '').trim().toLowerCase();

const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

function uniqueWithRoot(list) {
  return Array.from(new Set([ROOT_ADMIN, ...list.map(normalize)])).filter(
    (email) => email && !LEGACY_ADMINS.includes(email),
  );
}

export function readAuthorizedAdmins() {
  if (typeof window === 'undefined') return [ROOT_ADMIN];
  let stored = [];
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify([ROOT_ADMIN]));
      return [ROOT_ADMIN];
    }
    const parsed = JSON.parse(raw);
    stored = Array.isArray(parsed) ? parsed : [];
  } catch {
    stored = [];
  }
  return uniqueWithRoot(stored);
}

function persist(list) {
  const next = uniqueWithRoot(list);
  window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(ADMINS_EVENT));
  return next;
}

export const isRootAdmin = (email) => normalize(email) === ROOT_ADMIN;

export function isAuthorizedAdmin(email) {
  const value = normalize(email);
  return !!value && readAuthorizedAdmins().includes(value);
}

export function addAuthorizedAdmin(email) {
  const value = normalize(email);
  if (!isEmail(value)) throw new Error('invalid_email');
  const list = readAuthorizedAdmins();
  if (list.includes(value)) throw new Error('already_admin');
  return persist([...list, value]);
}

export function removeAuthorizedAdmin(email) {
  const value = normalize(email);
  if (value === ROOT_ADMIN) throw new Error('root_locked');
  return persist(readAuthorizedAdmins().filter((admin) => admin !== value));
}