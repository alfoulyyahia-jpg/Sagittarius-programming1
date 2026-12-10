import React from 'react';
import { useAuth } from '@/lib/AuthContext';
import useAuthorizedAdmins from '@/hooks/useAuthorizedAdmins';
import PageNotFound from '@/lib/PageNotFound';

export default function AdminRoute({ children }) {
  const { user, isLoadingAuth } = useAuth();
  const { admins } = useAuthorizedAdmins();

  if (isLoadingAuth) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const email = String(user?.email || '').toLowerCase();
  const allowed = !!email && admins.includes(email);
  if (!allowed) {
    return <PageNotFound />;
  }

  return children;
}