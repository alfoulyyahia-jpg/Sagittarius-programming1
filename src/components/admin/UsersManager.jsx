import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useLang } from '@/context/LanguageContext';

export default function UsersManager() {
  const { t } = useLang();

  const { data: allUsers = [] } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
  });

  const { data: allProgress = [] } = useQuery({
    queryKey: ['adminAllProgress'],
    queryFn: () => base44.entities.UserProgress.list('-created_date', 2000),
  });

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">إجمالي المستخدمين: <strong>{allUsers.length}</strong></p>
      {allUsers.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">{t('noData')}</p>
      ) : (
        allUsers.map((u) => {
          const progress = allProgress.filter((p) => p.created_by === u.email);
          const byCat = progress.reduce((acc, p) => {
            acc[p.category] = (acc[p.category] || 0) + 1;
            return acc;
          }, {});
          return (
            <Card key={u.id} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{u.full_name}</p>
                  <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    انضم: {u.created_date && format(new Date(u.created_date), 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-sm font-semibold">{progress.length} درس مكتمل</p>
                  <div className="flex flex-wrap gap-1 mt-1 sm:justify-end">
                    {Object.entries(byCat).map(([cat, count]) => (
                      <Badge key={cat} variant="secondary" className="text-xs">{cat}: {count}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}