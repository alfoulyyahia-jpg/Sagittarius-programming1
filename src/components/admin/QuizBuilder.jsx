import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Loader2, Copy, ListChecks } from 'lucide-react';
import { allCourses } from '@/lib/customCourses';
import { toast } from 'sonner';

const blankQuestion = () => ({ type: 'mcq', prompt: '', options: ['', '', '', ''], correct_index: 0, model_answer: '' });

export default function QuizBuilder() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('python');
  const [questions, setQuestions] = useState([blankQuestion()]);

  const { data: quizzes = [] } = useQuery({
    queryKey: ['adminQuizzes'],
    queryFn: () => base44.entities.Quiz.list('-created_date', 100),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => base44.entities.Quiz.create(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['adminQuizzes'] });
      toast.success('تم حفظ الكويز');
      setTitle('');
      setDescription('');
      setQuestions([blankQuestion()]);
      if (created?.id) copyLink(created.id);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Quiz.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminQuizzes'] }),
  });

  const updateQuestion = (index, patch) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIndex, oIndex, value) => {
    setQuestions((prev) => prev.map((q, i) => {
      if (i !== qIndex) return q;
      const options = [...q.options];
      options[oIndex] = value;
      return { ...q, options };
    }));
  };

  const copyLink = (id) => {
    const url = `${window.location.origin}/quiz/${id}`;
    navigator.clipboard?.writeText(url);
    toast.success('تم نسخ رابط الكويز');
  };

  const save = () => {
    if (!title.trim()) {
      toast.error('اكتب عنوان الكويز');
      return;
    }
    const clean = questions
      .filter((q) => q.prompt.trim())
      .map((q) => (q.type === 'mcq'
        ? { type: 'mcq', prompt: q.prompt, options: q.options.filter((o) => o.trim()), correct_index: q.correct_index }
        : { type: 'text', prompt: q.prompt, model_answer: q.model_answer }));
    if (clean.length === 0) {
      toast.error('أضف سؤال واحد على الأقل');
      return;
    }
    saveMutation.mutate({ title, description, category, questions: clean });
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2"><ListChecks className="w-4 h-4 text-primary" /> بناء كويز</h3>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان الكويز" />
        <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف قصير" />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {allCourses().map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
          </SelectContent>
        </Select>

        {questions.map((q, qi) => (
          <Card key={qi} className="p-3 space-y-2 bg-muted/40">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">سؤال {qi + 1}</Badge>
              <Select value={q.type} onValueChange={(v) => updateQuestion(qi, { type: v })}>
                <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mcq">اختيار من متعدد</SelectItem>
                  <SelectItem value="text">إجابة نصية</SelectItem>
                </SelectContent>
              </Select>
              {questions.length > 1 && (
                <Button size="icon" variant="ghost" className="ml-auto" onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qi))} aria-label="حذف السؤال">
                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                </Button>
              )}
            </div>

            <Textarea value={q.prompt} onChange={(e) => updateQuestion(qi, { prompt: e.target.value })} placeholder="نص السؤال" rows={2} />

            {q.type === 'mcq' ? (
              <div className="space-y-1.5">
                {q.options.map((opt, oi) => (
                  <label key={oi} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${qi}`}
                      checked={q.correct_index === oi}
                      onChange={() => updateQuestion(qi, { correct_index: oi })}
                      aria-label={`الإجابة الصحيحة ${oi + 1}`}
                      className="accent-primary"
                    />
                    <Input value={opt} onChange={(e) => updateOption(qi, oi, e.target.value)} placeholder={`خيار ${oi + 1}`} className="h-8" />
                  </label>
                ))}
              </div>
            ) : (
              <Textarea value={q.model_answer} onChange={(e) => updateQuestion(qi, { model_answer: e.target.value })} placeholder="الإجابة النموذجية (Model answer)" rows={2} />
            )}
          </Card>
        ))}

        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" className="gap-1" onClick={() => setQuestions((prev) => [...prev, blankQuestion()])}>
            <Plus className="w-4 h-4" /> سؤال
          </Button>
          <Button onClick={save} disabled={saveMutation.isPending} className="gap-1">
            {saveMutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />} حفظ الكويز
          </Button>
        </div>
      </Card>

      <div className="space-y-2">
        {quizzes.map((q) => (
          <Card key={q.id} className="p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{q.title}</p>
              <p className="text-xs text-muted-foreground">{q.questions?.length || 0} سؤال · {q.category}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => copyLink(q.id)} aria-label="نسخ الرابط"><Copy className="w-3.5 h-3.5" /></Button>
            <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(q.id)} aria-label="حذف الكويز"><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
          </Card>
        ))}
      </div>
    </div>
  );
}