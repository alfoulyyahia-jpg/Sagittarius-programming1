import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { ListChecks, Loader2, CheckCircle, XCircle, AlertTriangle, Award, ArrowLeft } from 'lucide-react';
import { gradeTextAnswer, PASS_SCORE } from '@/lib/quizGrading';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';

export default function QuizPage() {
  const { id } = useParams();
  const { lang, dir } = useLang();
  const { user } = useAuth();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [answers, setAnswers] = useState({});
  const [grading, setGrading] = useState(false);
  const [result, setResult] = useState(null);
  const [warnings, setWarnings] = useState(0);

  const submittedRef = useRef(false);
  const warningRef = useRef(0);
  const submitRef = useRef(() => {});

  useEffect(() => {
    let active = true;
    base44.entities.Quiz.get(id)
      .then((data) => { if (active) setQuiz(data); })
      .catch(() => { if (active) setNotFound(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const submit = async (auto = false) => {
    if (submittedRef.current || !quiz) return;
    submittedRef.current = true;
    setGrading(true);

    const details = [];
    let correctCount = 0;

    for (let i = 0; i < quiz.questions.length; i += 1) {
      const q = quiz.questions[i];
      if (q.type === 'mcq') {
        const picked = Number(answers[i]);
        const isCorrect = picked === Number(q.correct_index);
        if (isCorrect) correctCount += 1;
        details.push({ index: i, prompt: q.prompt, isCorrect, answer: q.options?.[picked] || '', feedback: '' });
      } else {
        try {
          const graded = await gradeTextAnswer({
            prompt: q.prompt,
            modelAnswer: q.model_answer,
            answer: answers[i] || '',
            uiLang: lang,
          });
          if (graded.correct) correctCount += 1;
          details.push({ index: i, prompt: q.prompt, isCorrect: graded.correct, score: graded.score, answer: answers[i] || '', feedback: graded.feedback });
        } catch {
          details.push({ index: i, prompt: q.prompt, isCorrect: false, score: 0, answer: answers[i] || '', feedback: '' });
        }
      }
    }

    const score = Math.round((correctCount / quiz.questions.length) * 100);
    const passed = score >= PASS_SCORE;
    setResult({ score, passed, details, auto });
    setGrading(false);

    if (passed) {
      confetti({ particleCount: 130, spread: 75, origin: { y: 0.6 } });
    }

    try {
      await base44.entities.QuizAttempt.create({
        quiz_id: quiz.id,
        quiz_title: quiz.title,
        score,
        passed,
        auto_submitted: auto,
      });
    } catch {
      // Attempt logging is best-effort; the result stays on screen either way.
    }
  };

  submitRef.current = submit;

  useEffect(() => {
    if (!quiz || result) return undefined;
    const onBlur = () => {
      warningRef.current += 1;
      setWarnings(warningRef.current);
      if (warningRef.current >= 3) {
        toast.error('تم تسليم الكويز تلقائياً بعد 3 مرات خروج من التبويب');
        submitRef.current(true);
      } else {
        toast.warning(`تحذير ${warningRef.current}/3 — الخروج من التبويب يلغي الكويز`);
      }
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [quiz, result]);

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (notFound || !quiz) {
    return (
      <div className="max-w-xl mx-auto text-center py-20 space-y-4">
        <ListChecks className="w-10 h-10 mx-auto text-muted-foreground" />
        <p className="text-muted-foreground">الكويز غير موجود أو تم حذفه.</p>
        <Link to="/lessons"><Button variant="outline">رجوع للدروس</Button></Link>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).filter((k) => String(answers[k] ?? '').trim() !== '').length;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/lessons">
          <Button variant="ghost" size="icon" aria-label="رجوع">
            <ArrowLeft className={`w-5 h-5 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </Button>
        </Link>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold truncate">{quiz.title}</h1>
          <p className="text-sm text-muted-foreground">{quiz.description || `${quiz.questions.length} سؤال · النجاح من ${PASS_SCORE}%`}</p>
        </div>
        <Badge variant="secondary" className="ml-auto">{answeredCount}/{quiz.questions.length}</Badge>
      </div>

      {!result && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
          تحذيرات الخروج من التبويب: {warnings}/3 — عند 3 يتم التسليم تلقائياً.
        </div>
      )}

      {result ? (
        <Card className="p-6 space-y-4">
          <div className="text-center space-y-2">
            <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${result.passed ? 'bg-accent/15' : 'bg-destructive/15'}`}>
              {result.passed ? <Award className="w-8 h-8 text-accent" /> : <XCircle className="w-8 h-8 text-destructive" />}
            </div>
            <h2 className="text-3xl font-bold">{result.score}%</h2>
            <p className={`text-sm font-medium ${result.passed ? 'text-accent' : 'text-destructive'}`}>
              {result.passed ? 'ناجح 🎉' : `يحتاج ${PASS_SCORE}% للنجاح`}
            </p>
            {result.auto && <p className="text-xs text-muted-foreground">تم التسليم تلقائياً بواسطة نظام منع الغش.</p>}
          </div>

          <div className="space-y-2">
            {result.details.map((d) => (
              <div key={d.index} className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-start gap-2">
                  {d.isCorrect ? <CheckCircle className="w-4 h-4 text-accent mt-0.5" /> : <XCircle className="w-4 h-4 text-destructive mt-0.5" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{d.index + 1}. {d.prompt}</p>
                    {d.answer && <p className="text-xs text-muted-foreground mt-1">إجابتك: {d.answer}</p>}
                    {typeof d.score === 'number' && <p className="text-xs text-muted-foreground">تقارب دلالي: {d.score}%</p>}
                    {d.feedback && <p className="text-xs text-muted-foreground mt-1">{d.feedback}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 flex-wrap">
            <Link to="/certificate"><Button variant="outline" className="gap-2"><Award className="w-4 h-4" /> شهادة الإتمام</Button></Link>
            <Link to="/lessons"><Button variant="ghost">رجوع للدروس</Button></Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {quiz.questions.map((q, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                  <p className="font-medium">{q.prompt}</p>
                </div>

                {q.type === 'mcq' ? (
                  <div className="space-y-2">
                    {q.options?.map((opt, oi) => (
                      <label
                        key={oi}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                          answers[i] === oi ? 'border-primary bg-primary/5' : 'border-input hover:bg-muted'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${i}`}
                          checked={answers[i] === oi}
                          onChange={() => setAnswers((prev) => ({ ...prev, [i]: oi }))}
                          className="accent-primary"
                        />
                        <span className="text-sm">{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <Textarea
                    value={answers[i] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [i]: e.target.value }))}
                    placeholder="اكتب إجابتك…"
                    rows={3}
                  />
                )}
              </Card>
            </motion.div>
          ))}

          <Button onClick={() => submit(false)} disabled={grading} className="gap-2 w-full">
            {grading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ListChecks className="w-4 h-4" />}
            {grading ? 'جاري التصحيح الذكي…' : 'تسليم الكويز'}
          </Button>
        </div>
      )}

      {!user && <p className="text-xs text-center text-muted-foreground">سجّل الدخول لحفظ نتيجتك في الشهادة.</p>}
    </div>
  );
}