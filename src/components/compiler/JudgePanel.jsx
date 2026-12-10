import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLang } from '@/context/LanguageContext';
import { STATUS_LABEL, DIFFICULTY_LABEL } from '@/lib/judge';
import { pick } from '@/content/courses/helpers';
import { Loader2, Send, CheckCircle2, XCircle, Clock, Lightbulb, ChevronDown, History } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const CASE_ICON = {
  accepted: <CheckCircle2 className="w-3.5 h-3.5 text-accent" />,
  wrong_answer: <XCircle className="w-3.5 h-3.5 text-destructive" />,
  compilation_error: <XCircle className="w-3.5 h-3.5 text-destructive" />,
  runtime_error: <XCircle className="w-3.5 h-3.5 text-destructive" />,
  time_limit: <Clock className="w-3.5 h-3.5 text-amber-500" />,
};

export default function JudgePanel({ problem, tests, code, language, onResult }) {
  const { lang, t } = useLang();
  const [verdict, setVerdict] = useState(null);
  const [running, setRunning] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const isAr = lang === 'ar' || lang === 'eg';

  const { data: history = [], refetch } = useQuery({
    queryKey: ['submissions', problem?.id],
    queryFn: () => base44.entities.Submission.filter({ problem_id: problem.id }, '-created_date', 8),
    enabled: !!problem?.id,
  });

  // Judging happens on the server so hidden cases never reach the browser and
  // every verdict comes from a real sandbox execution.
  const submit = async () => {
    if (!problem) return;
    setRunning(true);
    setVerdict({ status: 'running' });
    try {
      const response = await base44.functions.invoke('judgeSubmission', {
        problem_id: problem.id,
        language,
        source_code: code,
      });
      const data = response.data || {};
      if (data.error && !data.status) {
        setVerdict({ status: 'judge_unavailable', message: data.message || data.error, passed: 0, total: 0, results: [] });
      } else {
        setVerdict({
          status: data.status,
          passed: data.passed_tests || 0,
          total: data.total_tests || 0,
          time_ms: data.time_ms || 0,
          feedback: data.ai_feedback || '',
          results: (data.detail || []).map((item) => ({
            status: item.status,
            hidden: item.hidden,
            time_ms: item.time_ms,
            input: item.input,
            actual: null,
            stderr: item.stderr,
          })),
        });
        onResult?.(data);
      }
      refetch();
    } catch (err) {
      const data = err?.response?.data || {};
      setVerdict({
        status: 'judge_unavailable',
        message: data.message || data.error || String(err?.message || err),
        passed: 0,
        total: 0,
        results: [],
      });
    } finally {
      setRunning(false);
    }
  };

  if (!problem) return null;

  const status = verdict?.status;
  const label = STATUS_LABEL[status] || null;
  const hints = problem.hints || [];

  return (
    <div className="space-y-3">
      <Card className="p-4 space-y-3">
        <div className="flex items-start gap-2 flex-wrap">
          <Badge variant="secondary" className="text-[10px]">{pick(DIFFICULTY_LABEL[problem.difficulty], lang)}</Badge>
          <h2 className="font-semibold text-sm flex-1 min-w-[120px]">{problem.title}</h2>
          <Badge variant="outline" className="text-[10px]" dir="ltr">{problem.language}</Badge>
        </div>

        <div className="prose prose-sm max-w-none text-sm leading-relaxed" dir={isAr ? 'rtl' : 'ltr'}>
          <ReactMarkdown>{problem.statement}</ReactMarkdown>
        </div>

        {problem.input_format && (
          <p className="text-xs"><span className="font-semibold">{t('inputFormat')}: </span>{problem.input_format}</p>
        )}
        {problem.output_format && (
          <p className="text-xs"><span className="font-semibold">{t('outputFormat')}: </span>{problem.output_format}</p>
        )}
        {problem.constraints && (
          <p className="text-xs text-muted-foreground"><span className="font-semibold">{t('constraints')}: </span>{problem.constraints}</p>
        )}

        {(problem.samples || []).map((sample, i) => (
          <div key={i} className="grid grid-cols-2 gap-2" dir="ltr" translate="no">
            <div className="rounded-lg bg-muted/50 p-2">
              <p className="text-[10px] uppercase text-muted-foreground mb-1">{t('sampleInput')} {i + 1}</p>
              <pre className="text-xs font-mono whitespace-pre-wrap">{sample.input || '—'}</pre>
            </div>
            <div className="rounded-lg bg-muted/50 p-2">
              <p className="text-[10px] uppercase text-muted-foreground mb-1">{t('sampleOutput')} {i + 1}</p>
              <pre className="text-xs font-mono whitespace-pre-wrap">{sample.output}</pre>
            </div>
          </div>
        ))}
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={submit} disabled={running} className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600">
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {running ? t('judging') : t('submitSolution')}
        </Button>
        {hints.length > 0 && hintsShown < hints.length && (
          <Button variant="outline" className="gap-2" onClick={() => setHintsShown((n) => n + 1)}>
            <Lightbulb className="w-4 h-4" />
            {t('hint')} {hintsShown + 1}/{hints.length}
          </Button>
        )}
        <span className="text-[11px] text-muted-foreground ms-auto">
          {tests?.length || 0} {isAr ? 'حالة اختبار' : 'test cases'}
        </span>
      </div>

      {hintsShown > 0 && (
        <div className="space-y-2">
          {hints.slice(0, hintsShown).map((hint, i) => (
            <div key={i} className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm flex gap-2">
              <ChevronDown className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{hint}</span>
            </div>
          ))}
        </div>
      )}

      {verdict && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            {status === 'running' ? (
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            ) : status === 'accepted' ? (
              <CheckCircle2 className="w-4 h-4 text-accent" />
            ) : (
              <XCircle className="w-4 h-4 text-destructive" />
            )}
            <span className={`font-semibold text-sm ${label?.color || ''}`}>{label ? pick(label, lang) : status}</span>
            {typeof verdict.passed === 'number' && (
              <span className="text-xs text-muted-foreground">
                {verdict.passed}/{verdict.total} · {verdict.time_ms} ms
              </span>
            )}
          </div>

          {verdict.status === 'judge_unavailable' && (
            <p className="text-xs text-muted-foreground">
              {isAr
                ? 'خدمة التشغيل غير متاحة حالياً (حد الطلبات أو انقطاع). لم يتم الحكم على حلك — أعد الإرسال بعد قليل.'
                : 'The execution service is unavailable right now (rate limit or outage). Your solution was not judged — resubmit shortly.'}
            </p>
          )}

          <div className="space-y-1.5">
            {(verdict.results || []).map((result, i) => (
              <div key={i} className="rounded-lg bg-muted/40 p-2.5 text-xs space-y-1">
                <div className="flex items-center gap-2">
                  {CASE_ICON[result.status]}
                  <span className="font-medium">
                    {result.hidden ? `${isAr ? 'حالة خفية' : 'Hidden case'} #${i + 1}` : `${isAr ? 'حالة عامة' : 'Public case'} #${i + 1}`}
                  </span>
                  <span className="text-muted-foreground ms-auto">{result.time_ms} ms</span>
                </div>
                {!result.hidden && result.status !== 'accepted' && (
                  <div className="grid grid-cols-2 gap-2 pt-1" dir="ltr" translate="no">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground mb-0.5">{t('expectedOutput')}</p>
                      <pre className="bg-background rounded p-1.5 whitespace-pre-wrap font-mono">
                        {(problem.samples || []).find((s) => (s.input || '') === (result.input || ''))?.output || '—'}
                      </pre>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground mb-0.5">{t('yourOutput')}</p>
                      <pre className="bg-background rounded p-1.5 whitespace-pre-wrap font-mono">{result.actual || '—'}</pre>
                    </div>
                  </div>
                )}
                {result.stderr && (
                  <pre className="bg-background rounded p-1.5 whitespace-pre-wrap font-mono text-[10px] text-destructive" dir="ltr">{result.stderr}</pre>
                )}
              </div>
            ))}
          </div>

          {status === 'compilation_error' && (
            <p className="text-xs text-muted-foreground">
              {isAr ? 'راجع الأقواس والفاصلة المنقوطة وأسماء المتغيرات: الكود لم يُترجم أصلاً.' : 'Check brackets, semicolons and names: the code never compiled.'}
            </p>
          )}
          {status === 'time_limit' && (
            <p className="text-xs text-muted-foreground">
              {isAr ? 'حلك بطيء: فكّر في تقليل الحلقات المتداخلة أو تحسين الخوارزمية.' : 'Your solution is too slow: reduce nested loops or improve the algorithm.'}
            </p>
          )}
          {status === 'wrong_answer' && (
            <p className="text-xs text-muted-foreground">
              {isAr ? 'الناتج لا يطابق المتوقع. جرّب الحالات الحدّية: صفر، فارغ، وأكبر قيمة.' : 'Output does not match. Test the edges: zero, empty and the largest input.'}
            </p>
          )}
          {verdict.feedback && (
            <div dir="auto" className="rounded-lg bg-primary/5 border border-primary/20 p-2.5 text-xs prose prose-sm max-w-none [&_p]:my-1">
              <ReactMarkdown>{verdict.feedback}</ReactMarkdown>
            </div>
          )}
        </Card>
      )}

      {history.length > 0 && (
        <Card className="p-3 space-y-2">
          <h3 className="text-xs font-semibold flex items-center gap-1.5 text-muted-foreground">
            <History className="w-3.5 h-3.5" /> {t('submissionHistory')}
          </h3>
          <div className="space-y-1">
            {history.map((submission) => (
              <div key={submission.id} className="flex items-center gap-2 text-[11px]">
                <span className={STATUS_LABEL[submission.status]?.color || ''}>
                  {pick(STATUS_LABEL[submission.status] || { en: submission.status, ar: submission.status }, lang)}
                </span>
                <span className="text-muted-foreground">{submission.passed_tests}/{submission.total_tests}</span>
                <span className="text-muted-foreground ms-auto" dir="ltr">
                  {new Date(submission.created_date).toLocaleString(isAr ? 'ar-EG' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}