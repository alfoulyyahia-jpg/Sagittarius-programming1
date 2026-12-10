import { useEffect, useState } from 'react';
import {
  ADMINS_EVENT,
  addAuthorizedAdmin,
  readAuthorizedAdmins,
  removeAuthorizedAdmin,
} from '@/lib/adminAccess';

/**
 * Live view of the authorized admin list. Re-renders whenever the list changes
 * in this tab (custom event) or in another tab (storage event).
 */
export default function useAuthorizedAdmins() {
  const [admins, setAdmins] = useState(() => readAuthorizedAdmins());

  useEffect(() => {
    const sync = () => setAdmins(readAuthorizedAdmins());
    window.addEventListener(ADMINS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ADMINS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { admins, addAdmin: addAuthorizedAdmin, removeAdmin: removeAuthorizedAdmin };
}