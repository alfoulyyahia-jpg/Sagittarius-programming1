import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Download, FileText, Loader2 } from 'lucide-react';
import { bi } from '@/lib/courseMeta';

export default function FilesSection({ files, completed, onComplete, isAr, saving }) {
  const [opened, setOpened] = useState(!!completed);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const openFile = async (file) => {
    setBusy(file.id);
    setError('');
    try {
      const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: file.file_uri, expires_in: 600 });
      const url = res?.signed_url || res?.data?.signed_url || res?.url;
      if (!url) throw new Error('Could not open this file');
      window.open(url, '_blank', 'noopener');
      setOpened(true);
    } catch (err) {
      setError(String(err?.message || err));
    } finally {
      setBusy('');
    }
  };

  if (!files.length) {
    return (
      <Card className="p-8 text-center space-y-2">
        <FileText className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{bi(isAr, 'No learning files have been uploaded for this lesson yet.', 'لم تُرفع ملفات لهذا الدرس بعد.')}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        {files.map((file) => (
          <Card key={file.id} className="p-3 flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{file.name}</p>
              {file.description && <p className="text-[11px] text-muted-foreground line-clamp-2">{file.description}</p>}
              <p className="text-[11px] text-muted-foreground">
                {file.file_type || bi(isAr, 'file', 'ملف')}
                {file.size_kb ? ` · ${Math.round(file.size_kb)} KB` : ''}
                {file.created_date ? ` · ${new Date(file.created_date).toLocaleDateString(isAr ? 'ar-EG' : 'en-GB')}` : ''}
              </p>
            </div>
            <Button size="sm" variant="outline" className="gap-1.5 shrink-0" disabled={busy === file.id} onClick={() => openFile(file)}>
              {busy === file.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              {bi(isAr, 'Open', 'فتح')}
            </Button>
          </Card>
        ))}
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {completed ? (
        <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Files reviewed', 'تم استعراض الملفات')}
        </Badge>
      ) : (
        <Button size="sm" className="gap-1.5" disabled={!opened || saving} onClick={onComplete}>
          <CheckCircle2 className="w-4 h-4" /> {bi(isAr, 'Mark files as complete', 'أكملت استعراض الملفات')}
        </Button>
      )}
      {!opened && !completed && (
        <p className="text-xs text-muted-foreground">{bi(isAr, 'Open at least one file to complete this step.', 'افتح ملفاً واحداً على الأقل لإكمال هذه الخطوة.')}</p>
      )}
    </div>
  );
}