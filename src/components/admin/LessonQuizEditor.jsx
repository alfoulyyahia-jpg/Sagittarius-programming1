import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { asItems, bi } from '@/lib/courseMeta';
import { ListChecks, Loader2, Plus, Save, Trash2 } from 'lucide-react';

const emptyQuestion = () => ({ type: 'mcq', prompt: '', options: ['', '', '', ''], correct_index: 0, points: 1, explanation: '' });

export default function LessonQuizEditor({ lesson }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);

  const { data: quizzes = [] } = useQuery({
    queryKey: ['admin-lesson-quiz', lesson.id],
    queryFn: () => base44.entities.Quiz.filter({ lesson_id: lesson.id }).then(asItems),
  });

  useEffect(() => {
    if (quizzes.length && !form) setForm({ ...quizzes[0] });
  }, [quizzes, form]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-lesson-quiz', lesson.id] });
    queryClient.invalidateQueries({ queryKey: ['lesson-quiz', lesson.id] });
  };

  const create = useMutation({
    mutationFn: () =>
      base44.entities.Quiz.create({
        title: `${lesson.title} quiz`,
        course_id: lesson.course_id,
        lesson_id: lesson.id,
        questions: [emptyQuestion()],
        duration_minutes: 10,
        passing_score: 70,
        allow_retry: true,
      }),
    onSuccess: (quiz) => {
      setForm({ ...quiz });
      refresh();
    },
  });

  const save = useMutation({
    mutationFn: () => {
      const { id, created_date, updated_date, created_by_id, ...data } = form;
      return base44.entities.Quiz.update(form.id, data);
    },
    onSuccess: refresh,
  });

  const updateQuestion = (index, field, value) => {
    const questions = [...(form.questions || [])];
    questions[index] = { ...questions[index], [field]: value };
    setForm({ ...form, questions });
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    const questions = [...(form.questions || [])];
    const options = [...(questions[questionIndex].options || [])];
    options[optionIndex] = value;
    questions[questionIndex] = { ...questions[questionIndex], options };
    setForm({ ...form, questions });
  };

  if (!form) {
    return (
      <Card className="p-4 space-y-2">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-primary" /> {bi(isAr, 'Lesson quiz', 'اختبار الدرس')}
        </h3>
        <p className="text-xs text-muted-foreground">{bi(isAr, 'This lesson has no quiz yet.', 'لا يوجد اختبار لهذا الدرس بعد.')}</p>
        <Button size="sm" className="gap-1.5" disabled={create.isPending} onClick={() => create.mutate()}>
          {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {bi(isAr, 'Create quiz', 'إنشاء اختبار')}
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <ListChecks className="w-4 h-4 text-primary" /> {bi(isAr, 'Lesson quiz', 'اختبار الدرس')}
      </h3>

      <div className="grid sm:grid-cols-3 gap-2">
        <div className="space-y-1 sm:col-span-3">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Title', 'العنوان')}</p>
          <Input value={form.title || ''} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Duration (min, 0 = none)', 'المدة (دقائق، 0 = بلا حد)')}</p>
          <Input type="number" value={form.duration_minutes ?? 10} onChange={(event) => setForm({ ...form, duration_minutes: Number(event.target.value) })} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Passing score %', 'درجة النجاح %')}</p>
          <Input type="number" value={form.passing_score ?? 70} onChange={(event) => setForm({ ...form, passing_score: Number(event.target.value) })} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Retries', 'إعادة المحاولة')}</p>
          <Button variant={form.allow_retry ? 'default' : 'outline'} size="sm" onClick={() => setForm({ ...form, allow_retry: !form.allow_retry })}>
            {form.allow_retry ? bi(isAr, 'Allowed', 'مسموحة') : bi(isAr, 'Blocked', 'ممنوعة')}
          </Button>
        </div>
      </div>

      {(form.questions || []).map((question, questionIndex) => (
        <div key={questionIndex} className="rounded-lg border border-border p-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium">{bi(isAr, 'Question', 'سؤال')} {questionIndex + 1}</span>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 ms-auto text-destructive"
              aria-label="Delete question"
              onClick={() => setForm({ ...form, questions: form.questions.filter((_, index) => index !== questionIndex) })}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
          <Textarea rows={2} className="text-xs" placeholder={bi(isAr, 'Question prompt', 'نص السؤال')} value={question.prompt || ''} onChange={(event) => updateQuestion(questionIndex, 'prompt', event.target.value)} />
          <div className="grid sm:grid-cols-2 gap-1.5">
            {(question.options || []).map((option, optionIndex) => (
              <div key={optionIndex} className="flex items-center gap-1.5">
                <button
                  onClick={() => updateQuestion(questionIndex, 'correct_index', optionIndex)}
                  className={`w-6 h-6 rounded-full text-[10px] font-bold shrink-0 border ${question.correct_index === optionIndex ? 'bg-emerald-500 text-white border-emerald-500' : 'border-border text-muted-foreground'}`}
                  aria-label="Mark correct"
                >
                  {String.fromCharCode(65 + optionIndex)}
                </button>
                <Input dir="auto" className="h-8 text-xs" value={option} onChange={(event) => updateOption(questionIndex, optionIndex, event.target.value)} />
              </div>
            ))}
          </div>
          <div className="grid sm:grid-cols-3 gap-1.5">
            <Input type="number" className="h-8 text-xs" value={question.points ?? 1} onChange={(event) => updateQuestion(questionIndex, 'points', Number(event.target.value))} />
            <Input className="h-8 text-xs sm:col-span-2" placeholder={bi(isAr, 'Explanation', 'شرح الإجابة')} value={question.explanation || ''} onChange={(event) => updateQuestion(questionIndex, 'explanation', event.target.value)} />
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" className="gap-1" onClick={() => setForm({ ...form, questions: [...(form.questions || []), emptyQuestion()] })}>
          <Plus className="w-3.5 h-3.5" /> {bi(isAr, 'Add question', 'إضافة سؤال')}
        </Button>
        <Button size="sm" className="gap-1.5" disabled={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {bi(isAr, 'Save quiz', 'حفظ الاختبار')}
        </Button>
      </div>
    </Card>
  );
}