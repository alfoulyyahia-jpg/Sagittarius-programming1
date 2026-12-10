import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { bi } from '@/lib/courseMeta';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, XCircle } from 'lucide-react';

export default function VerifyCertificate() {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get('id') || '');
  const [state, setState] = useState({ loading: false, checked: false, valid: false, certificate: null, error: '' });

  const check = async (trackingId) => {
    if (!trackingId.trim()) return;
    setState({ loading: true, checked: false, valid: false, certificate: null, error: '' });
    try {
      const res = await base44.functions.invoke('verifyCertificate', { tracking_id: trackingId.trim() });
      const data = res.data || {};
      setState({ loading: false, checked: true, valid: !!data.valid, certificate: data.certificate || null, error: data.error || '' });
    } catch (error) {
      setState({ loading: false, checked: true, valid: false, certificate: null, error: String(error?.message || error) });
    }
  };

  useEffect(() => {
    const initial = params.get('id');
    if (initial) check(initial);
  }, []);

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-primary" />
          {bi(isAr, 'Verify a certificate', 'تحقق من شهادة')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {bi(isAr, 'Enter the certificate ID printed on the document.', 'أدخل معرّف الشهادة المطبوع على المستند.')}
        </p>
      </div>

      <Card className="p-4 space-y-2">
        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') check(value);
            }}
            placeholder="SAG-XXXXXX-XXXXXX"
            dir="ltr"
          />
          <Button onClick={() => check(value)} disabled={state.loading || !value.trim()} className="gap-1.5">
            {state.loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {bi(isAr, 'Check', 'تحقق')}
          </Button>
        </div>
        {state.error && <p className="flex items-center gap-1.5 text-xs text-destructive"><AlertCircle className="w-3.5 h-3.5" />{state.error}</p>}
      </Card>

      {state.checked && (
        <Card className={`p-5 space-y-2 ${state.valid ? 'border-emerald-500/40' : 'border-destructive/40'}`}>
          {state.valid ? (
            <>
              <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Valid certificate', 'شهادة صحيحة')}
              </Badge>
              <h2 className="text-lg font-semibold">{state.certificate.student_name}</h2>
              <p className="text-sm text-muted-foreground">{state.certificate.course_title}</p>
              {state.certificate.result_status && <p className="text-xs text-muted-foreground">{state.certificate.result_status}</p>}
              <p className="text-xs font-mono text-primary" dir="ltr">{state.certificate.tracking_id}</p>
              <p className="text-xs text-muted-foreground">
                {bi(isAr, 'Issued on', 'صادرة بتاريخ')} {new Date(state.certificate.issued_date).toLocaleDateString(isAr ? 'ar-EG' : 'en-GB')}
              </p>
            </>
          ) : (
            <>
              <Badge variant="destructive" className="gap-1"><XCircle className="w-3.5 h-3.5" /> {bi(isAr, 'No certificate found', 'لا توجد شهادة')}</Badge>
              <p className="text-sm text-muted-foreground">
                {bi(isAr, 'This ID does not match any issued certificate.', 'هذا المعرّف لا يطابق أي شهادة صادرة.')}
              </p>
            </>
          )}
        </Card>
      )}
    </div>
  );
}