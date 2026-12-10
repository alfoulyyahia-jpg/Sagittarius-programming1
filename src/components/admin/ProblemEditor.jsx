import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { hashOutput, RUNNABLE } from '@/lib/judge';
import { asItems, bi } from '@/lib/courseMeta';
import { AlertTriangle, ArrowLeft, Check, Loader2, Plus, Save, Sparkles, Trash2 } from 'lucide-react';

export default function ProblemEditor({ problemId, onBack }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [test, setTest] = useState({ input: '', expected: '', hidden: true, label: '' });
  const [error, setError] = useState('');

  const { data: problem } = useQuery({
    queryKey: ['admin-problem', problemId],
    queryFn: () => base44.entities.Problem.get(problemId),
  });

  const { data: tests = [] } = useQuery({
    queryKey: ['admin-problem-tests', problemId],
    queryFn: () => base44.entities.ProblemTest.filter({ problem_id: problemId }).then(asItems),
  });

  useEffect(() => {
    if (problem && !form) {
      setForm({ ...problem });
      setAnalysis(problem.ai_analysis || null);
    }
  }, [problem, form]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-problem', problemId] });
    queryClient.invalidateQueries({ queryKey: ['admin-problem-tests', problemId] });
    queryClient.invalidateQueries({ queryKey: ['admin-lesson-problems'] });
    queryClient.invalidateQueries({ queryKey: ['lesson-problems'] });
  };

  const save = useMutation({
    mutationFn: () => {
      const { id, created_date, updated_date, created_by_id, ...data } = form;
      return base44.entities.Problem.update(problemId, data);
    },
    onSuccess: refresh,
  });

  const addTest = useMutation({
    mutationFn: async ({ input, expected, hidden, label }) => {
      const expectedHash = await hashOutput(expected);
      const order = tests.reduce((max, row) => Math.max(max, Number(row.order) || 0), 0) + 1;
      return base44.entities.ProblemTest.create({
        problem_id: problemId,
        input,
        expected_hash: expectedHash,
        is_hidden: hidden,
        order,
        label: label || (hidden ? `Hidden ${order}` : `Sample ${order}`),
      });
    },
    onSuccess: () => {
      setTest({ input: '', expected: '', hidden: true, label: '' });
      refresh();
    },
  });

  const removeTest = useMutation({
    mutationFn: (row) => base44.entities.ProblemTest.delete(row.id),
    onSuccess: refresh,
  });

  const analyze = useMutation({
    mutationFn: async () => {
      const res = await base44.functions.invoke('problemAiAnalyze', { problem_id: problemId });
      return res.data;
    },
    onSuccess: (data) => {
      if (data?.error) {
        setError(data.error);
        return;
      }
      setError('');
      setAnalysis(data.analysis);
    },
    onError: (err) => setError(err?.response?.data?.message || err?.message || 'Analysis failed'),
  });

  const approve = useMutation({
    mutationFn: async () => {
      const reviewed = { ...analysis, reviewed: true };
      await base44.entities.Problem.update(problemId, { ai_analysis: reviewed });
      return reviewed;
    },
    onSuccess: (reviewed) => {
      setAnalysis(reviewed);
      refresh();
    },
  });

  if (!form) return <p className="text-sm text-muted-foreground">{bi(isAr, 'Loading problem…', 'جارٍ تحميل المسألة…')}</p>;

  const languages = form.supported_languages?.length ? form.supported_languages : [form.language];
  const toggleLanguage = (code) => {
    const next = languages.includes(code) ? languages.filter((item) => item !== code) : [...languages, code];
    setForm({ ...form, supported_languages: next });
  };

  const updateSample = (index, field, value) => {
    const samples = [...(form.samples || [])];
    samples[index] = { ...samples[index], [field]: value };
    setForm({ ...form, samples });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={onBack}>
          <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} /> {bi(isAr, 'Problems', 'المسائل')}
        </Button>
        <Badge variant="outline" className="text-[10px]">{form.published ? bi(isAr, 'published', 'منشورة') : bi(isAr, 'draft', 'مسودة')}</Badge>
      </div>

      <Card className="p-4 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Title', 'العنوان')}</p>
            <Input value={form.title || ''} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Difficulty', 'الصعوبة')}</p>
            <Select value={form.difficulty || 'easy'} onValueChange={(value) => setForm({ ...form, difficulty: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">{bi(isAr, 'Easy', 'سهل')}</SelectItem>
                <SelectItem value="medium">{bi(isAr, 'Medium', 'متوسط')}</SelectItem>
                <SelectItem value="hard">{bi(isAr, 'Hard', 'صعب')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Time limit (ms)', 'الحد الزمني (مللي ثانية)')}</p>
            <Input type="number" value={form.time_limit_ms ?? 4000} onChange={(event) => setForm({ ...form, time_limit_ms: Number(event.target.value) })} />
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Memory limit (MB)', 'حد الذاكرة (ميجابايت)')}</p>
            <Input type="number" value={form.memory_limit_mb ?? 256} onChange={(event) => setForm({ ...form, memory_limit_mb: Number(event.target.value) })} />
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Accepted languages', 'اللغات المقبولة')}</p>
          <div className="flex flex-wrap gap-1.5">
            {RUNNABLE.map((code) => (
              <button
                key={code}
                onClick={() => toggleLanguage(code)}
                className={`text-[11px] px-2 py-1 rounded-full border inline-flex items-center gap-1 ${languages.includes(code) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}
              >
                {languages.includes(code) && <Check className="w-3 h-3" />}
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Statement (markdown)', 'المسألة (ماركداون)')}</p>
          <Textarea rows={6} className="font-mono text-xs" value={form.statement || ''} onChange={(event) => setForm({ ...form, statement: event.target.value })} />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Input format', 'صيغة المدخلات')}</p>
            <Textarea rows={2} value={form.input_format || ''} onChange={(event) => setForm({ ...form, input_format: event.target.value })} />
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Output format', 'صيغة المخرجات')}</p>
            <Textarea rows={2} value={form.output_format || ''} onChange={(event) => setForm({ ...form, output_format: event.target.value })} />
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Constraints', 'القيود')}</p>
          <Input value={form.constraints || ''} onChange={(event) => setForm({ ...form, constraints: event.target.value })} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Starter code', 'كود البداية')}</p>
          <Textarea rows={4} dir="ltr" className="font-mono text-xs" value={form.starter_code || ''} onChange={(event) => setForm({ ...form, starter_code: event.target.value })} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Sample cases (visible to students)', 'أمثلة ظاهرة للطلاب')}</p>
            <Button size="sm" variant="outline" className="h-7 gap-1" onClick={() => setForm({ ...form, samples: [...(form.samples || []), { input: '', output: '', explanation: '' }] })}>
              <Plus className="w-3 h-3" /> {bi(isAr, 'Add sample', 'إضافة مثال')}
            </Button>
          </div>
          {(form.samples || []).map((sample, index) => (
            <div key={index} className="grid sm:grid-cols-3 gap-2">
              <Textarea rows={2} dir="ltr" className="font-mono text-xs" placeholder="input" value={sample.input || ''} onChange={(event) => updateSample(index, 'input', event.target.value)} />
              <Textarea rows={2} dir="ltr" className="font-mono text-xs" placeholder="output" value={sample.output || ''} onChange={(event) => updateSample(index, 'output', event.target.value)} />
              <Textarea rows={2} className="text-xs" placeholder={bi(isAr, 'Explanation', 'شرح')} value={sample.explanation || ''} onChange={(event) => updateSample(index, 'explanation', event.target.value)} />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button className="gap-1.5" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {bi(isAr, 'Save problem', 'حفظ المسألة')}
          </Button>
          <Button variant="outline" className="gap-1.5" onClick={() => setForm({ ...form, published: !form.published })}>
            {form.published ? bi(isAr, 'Unpublish', 'إخفاء') : bi(isAr, 'Publish', 'نشر')}
          </Button>
        </div>
      </Card>

      <Card className="p-4 space-y-2">
        <h3 className="font-semibold text-sm">{bi(isAr, 'Judge test cases', 'حالات الاختبار')}</h3>
        <p className="text-[11px] text-muted-foreground">
          {bi(isAr, 'Expected outputs are stored as SHA-256 hashes, so no one — students included — can read them. To change a case, delete it and add it again.', 'تُخزَّن المخرجات المتوقعة كبصمات SHA-256، فلا يمكن لأحد قراءتها. لتغيير حالة، احذفها وأضفها من جديد.')}
        </p>
        {tests.map((row) => (
          <div key={row.id} className="flex items-center gap-2 text-xs border-t border-border pt-2">
            <Badge className={`border-0 text-[10px] ${row.is_hidden ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'}`}>
              {row.is_hidden ? bi(isAr, 'hidden', 'مخفية') : bi(isAr, 'visible', 'ظاهرة')}
            </Badge>
            <span className="truncate flex-1 font-mono">{row.label || row.input?.slice(0, 30)}</span>
            <span className="font-mono text-[10px] text-muted-foreground">{String(row.expected_hash).slice(0, 10)}…</span>
            <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => removeTest.mutate(row)} aria-label="Delete case"><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}

        <div className="grid sm:grid-cols-2 gap-2 pt-2">
          <Textarea rows={3} dir="ltr" className="font-mono text-xs" placeholder={bi(isAr, 'Test input', 'مدخلات الاختبار')} value={test.input} onChange={(event) => setTest({ ...test, input: event.target.value })} />
          <Textarea rows={3} dir="ltr" className="font-mono text-xs" placeholder={bi(isAr, 'Expected output', 'المخرجات المتوقعة')} value={test.expected} onChange={(event) => setTest({ ...test, expected: event.target.value })} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={test.hidden ? 'default' : 'outline'}
            onClick={() => setTest({ ...test, hidden: !test.hidden })}
          >
            {test.hidden ? bi(isAr, 'Hidden case', 'حالة مخفية') : bi(isAr, 'Visible case', 'حالة ظاهرة')}
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            disabled={!test.expected || (!test.input && !test.expected) || addTest.isPending}
            onClick={() => addTest.mutate(test)}
          >
            {addTest.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {bi(isAr, 'Add case', 'إضافة حالة')}
          </Button>
        </div>
      </Card>

      <Card className="p-4 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" /> {bi(isAr, 'AI analysis', 'تحليل الذكاء الاصطناعي')}
          </h3>
          <Button size="sm" variant="outline" className="ms-auto gap-1.5" disabled={analyze.isPending} onClick={() => analyze.mutate()}>
            {analyze.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {analysis ? bi(isAr, 'Re-analyse', 'إعادة التحليل') : bi(isAr, 'Analyse', 'تحليل')}
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}

        {analysis && (
          <div className="space-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{analysis.difficulty}</Badge>
              <Badge variant="outline">T: {analysis.time_complexity}</Badge>
              <Badge variant="outline">S: {analysis.space_complexity}</Badge>
              {analysis.reviewed ? (
                <Badge className="border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">{bi(isAr, 'Reviewed', 'تمت المراجعة')}</Badge>
              ) : (
                <Badge className="border-0 bg-amber-500/15 text-amber-600 dark:text-amber-400">{bi(isAr, 'Needs review', 'يحتاج مراجعة')}</Badge>
              )}
            </div>
            <p><span className="font-medium">{bi(isAr, 'Algorithm', 'الخوارزمية')}: </span>{analysis.expected_algorithm}</p>
            <p><span className="font-medium">{bi(isAr, 'Approach', 'المقاربة')}: </span>{analysis.solution_approach}</p>
            <p><span className="font-medium">{bi(isAr, 'Suggested constraints', 'قيود مقترحة')}: </span>{analysis.suggested_constraints}</p>
            <div>
              <p className="font-medium">{bi(isAr, 'Edge cases', 'الحالات الحدية')}</p>
              <ul className="list-disc ps-4 text-muted-foreground">
                {(analysis.edge_cases || []).map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </div>
            {(analysis.suggested_tests || []).length > 0 && (
              <div className="space-y-1">
                <p className="font-medium">{bi(isAr, 'Suggested tests (unverified)', 'اختبارات مقترحة (غير متحقق منها)')}</p>
                {analysis.caveats && (
                  <p className="flex items-start gap-1.5 text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />{analysis.caveats}
                  </p>
                )}
                {analysis.suggested_tests.map((suggestion, index) => (
                  <div key={index} className="rounded-md bg-muted p-2 space-y-1">
                    <p className="font-mono text-[10px] whitespace-pre-wrap">{suggestion.input || '(empty)'} → {suggestion.expected_output}</p>
                    <p className="text-muted-foreground">{suggestion.reasoning}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 text-[10px] gap-1"
                      onClick={() => addTest.mutate({ input: suggestion.input || '', expected: suggestion.expected_output || '', hidden: true, label: 'AI suggestion' })}
                    >
                      <Plus className="w-3 h-3" /> {bi(isAr, 'Add as hidden case', 'أضف كحالة مخفية')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {!analysis.reviewed && (
              <Button size="sm" className="gap-1.5" onClick={() => approve.mutate()}>
                <Check className="w-3.5 h-3.5" /> {bi(isAr, 'I reviewed this analysis', 'راجعت هذا التحليل')}
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}