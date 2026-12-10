import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RUNNABLE, STATUS_LABEL } from '@/lib/judge';
import { asItems, bi, difficultyClass, difficultyLabel } from '@/lib/courseMeta';
import { AlertCircle, ArrowLeft, Clock, Code2, History, Loader2, Lock, Terminal } from 'lucide-react';

export default function ProblemWorkspace({ problem, isAr, onBack, onSolved }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const languages = (problem.supported_languages?.length ? problem.supported_languages : [problem.language]).filter((code) => RUNNABLE.includes(code));
  const [language, setLanguage] = useState(languages[0] || 'python');
  const draftKey = `sag_problem_draft_${problem.id}`;
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(draftKey) || problem.starter_code || '';
    } catch (err) {
      return problem.starter_code || '';
    }
  });

  // The student's work survives tab switches and page reloads.
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, code);
    } catch (err) {
      /* storage unavailable */
    }
  }, [code, draftKey]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const { data: history = [] } = useQuery({
    queryKey: ['submissions', problem.id, user?.email],
    queryFn: () => base44.entities.Submission.filter({ problem_id: problem.id }).then(asItems),
    enabled: !!user,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const res = await base44.functions.invoke('judgeSubmission', {
        problem_id: problem.id,
        language,
        source_code: code,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setResult(data);
      setError('');
      if (data.status === 'accepted') onSolved?.();
      queryClient.invalidateQueries({ queryKey: ['submissions', problem.id] });
    },
    onError: (err) => {
      const data = err?.response?.data || {};
      setError(data.message || data.error || err?.message || 'Judging failed');
    },
  });

  const verdict = result?.status ? STATUS_LABEL[result.status] : null;
  const toCompiler = () => {
    try {
      localStorage.setItem('sagittarius_handoff_code', code);
      localStorage.setItem('sagittarius_handoff_lang', language);
    } catch (err) {
      /* storage can be unavailable in private mode */
    }
    window.open(`/compiler?problem=${problem.id}`, '_self');
  };
  const fromCompiler = () => {
    try {
      const stored = localStorage.getItem('sagittarius_handoff_code');
      if (stored) setCode(stored);
    } catch (err) {
      /* ignore */
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={onBack}>
          <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
          {bi(isAr, 'All problems', 'كل المسائل')}
        </Button>
        <Badge className={`border-0 text-[10px] ${difficultyClass(problem.difficulty)}`}>{difficultyLabel(problem.difficulty, isAr)}</Badge>
        {problem.time_limit_ms ? (
          <Badge variant="outline" className="text-[10px] gap-1"><Clock className="w-3 h-3" />{problem.time_limit_ms} ms</Badge>
        ) : null}
      </div>

      <Card className="p-4 space-y-3">
        <h2 className="font-semibold">{problem.title}</h2>
        <div dir={isAr ? 'rtl' : 'ltr'} className="prose prose-sm max-w-none [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:text-xs [&_code]:text-xs">
          <ReactMarkdown>{problem.statement}</ReactMarkdown>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          {problem.input_format && (
            <div><p className="text-xs font-semibold text-muted-foreground mb-1">{bi(isAr, 'Input', 'المدخلات')}</p><p>{problem.input_format}</p></div>
          )}
          {problem.output_format && (
            <div><p className="text-xs font-semibold text-muted-foreground mb-1">{bi(isAr, 'Output', 'المخرجات')}</p><p>{problem.output_format}</p></div>
          )}
        </div>
        {problem.constraints && (
          <p className="text-xs text-muted-foreground"><span className="font-semibold text-foreground">{bi(isAr, 'Constraints', 'القيود')}: </span>{problem.constraints}</p>
        )}

        {(problem.samples || []).map((sample, index) => (
          <div key={index} className="grid sm:grid-cols-2 gap-2">
            <div dir="ltr" className="rounded-lg bg-muted p-2">
              <p className="text-[10px] uppercase text-muted-foreground mb-1">Sample input {index + 1}</p>
              <pre className="text-xs font-mono whitespace-pre-wrap">{sample.input}</pre>
            </div>
            <div dir="ltr" className="rounded-lg bg-muted p-2">
              <p className="text-[10px] uppercase text-muted-foreground mb-1">Sample output</p>
              <pre className="text-xs font-mono whitespace-pre-wrap">{sample.output}</pre>
            </div>
          </div>
        ))}
      </Card>

      <Card className="p-3 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {languages.map((code_) => <SelectItem key={code_} value={code_}>{code_}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={fromCompiler}>
            <Terminal className="w-3.5 h-3.5" /> {bi(isAr, 'Load from compiler', 'استورد من المترجم')}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={toCompiler}>
            <Code2 className="w-3.5 h-3.5" /> {bi(isAr, 'Open in compiler', 'افتح في المترجم')}
          </Button>
        </div>

        <textarea
          dir="ltr"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          spellCheck={false}
          rows={14}
          placeholder={bi(isAr, 'Write your solution here…', 'اكتب حلك هنا…')}
          className="w-full rounded-lg border border-border bg-card p-3 font-mono text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-ring"
        />

        <Button className="gap-2" disabled={submit.isPending || !code.trim()} onClick={() => submit.mutate()}>
          {submit.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Terminal className="w-4 h-4" />}
          {bi(isAr, 'Submit and judge', 'إرسال وتقييم')}
        </Button>
        {error && (
          <p className="flex items-start gap-1.5 text-xs text-destructive">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />{error}
          </p>
        )}
      </Card>

      {result && (
        <Card className="p-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={`${verdict?.color || ''} border-current font-semibold`}>{verdict ? verdict[isAr ? 'ar' : 'en'] : result.status}</Badge>
            {result.total_tests ? (
              <span className="text-xs text-muted-foreground">
                {result.passed_tests}/{result.total_tests} {bi(isAr, 'cases executed', 'حالة تم تنفيذها')}
                {result.time_ms ? ` · ${result.time_ms} ms` : ''}
                {` · ${bi(isAr, 'memory', 'الذاكرة')}: ${result.memory_kb ? `${result.memory_kb} KB` : bi(isAr, 'not reported', 'غير متاح')}`}
              </span>
            ) : null}
          </div>

          {(result.detail || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {result.detail.map((item) => (
                <span key={item.index} className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full border border-border">
                  {item.hidden && <Lock className="w-2.5 h-2.5" />}
                  {item.label}: <span className={STATUS_LABEL[item.status]?.color || ''}>{item.hidden && item.status === 'accepted' ? '✓' : item.status.replace('_', ' ')}</span>
                </span>
              ))}
            </div>
          )}

          {result.ai_feedback && (
            <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-sm">
              <p className="text-[10px] uppercase tracking-wide text-primary font-semibold mb-1">{bi(isAr, 'Coach feedback', 'ملاحظات المدرب')}</p>
              <div dir="auto" className="prose prose-sm max-w-none [&_p]:my-1"><ReactMarkdown>{result.ai_feedback}</ReactMarkdown></div>
            </div>
          )}
        </Card>
      )}

      <Card className="p-3 space-y-2">
        <p className="text-xs font-semibold flex items-center gap-1.5 text-muted-foreground">
          <History className="w-3.5 h-3.5" /> {bi(isAr, 'Your submissions', 'محاولاتك')}
        </p>
        {history.length === 0 ? (
          <p className="text-xs text-muted-foreground">{bi(isAr, 'No submissions yet.', 'لا توجد محاولات بعد.')}</p>
        ) : (
          <div className="space-y-1">
            {history.slice(0, 8).map((row) => (
              <div key={row.id} className="flex items-center gap-2 text-xs">
                <span className={`font-medium ${STATUS_LABEL[row.status]?.color || ''}`}>{STATUS_LABEL[row.status]?.[isAr ? 'ar' : 'en'] || row.status}</span>
                <span className="text-muted-foreground">{row.language}</span>
                <span className="text-muted-foreground">{row.passed_tests}/{row.total_tests}</span>
                <span className="text-muted-foreground ms-auto">{new Date(row.created_date).toLocaleString(isAr ? 'ar-EG' : 'en-GB')}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}