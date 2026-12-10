import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { useLang } from '@/context/LanguageContext';

export default function ComplaintsManager() {
  const { t } = useLang();
  const queryClient = useQueryClient();

  const { data: complaints = [] } = useQuery({
    queryKey: ['complaints'],
    queryFn: () => base44.entities.Complaint.list('-created_date', 200),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Complaint.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['complaints'] }),
  });

  if (complaints.length === 0) {
    return <p className="text-muted-foreground text-center py-8">{t('noData')}</p>;
  }

  return (
    <div className="space-y-3">
      {complaints.map((c) => (
        <Card key={c.id} className="p-4">
          <div className="flex items-start justify-between mb-2 gap-3">
            <div className="min-w-0">
              <p className="font-medium truncate">{c.name}</p>
              <p className="text-sm text-muted-foreground truncate">{c.email}</p>
            </div>
            <Select value={c.status || 'pending'} onValueChange={(v) => updateStatus.mutate({ id: c.id, status: v })}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm whitespace-pre-wrap">{c.message}</p>
          <p className="text-xs text-muted-foreground mt-2">
            {c.created_date && format(new Date(c.created_date), 'MMM d, yyyy h:mm a')}
          </p>
        </Card>
      ))}
    </div>
  );
}