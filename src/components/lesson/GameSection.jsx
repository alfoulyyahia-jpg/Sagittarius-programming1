import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Gamepad2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { bi } from '@/lib/courseMeta';

export default function GameSection({ game, isAr, completed, onComplete }) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);

  if (!game) {
    return (
      <Card className="p-8 text-center space-y-2">
        <Gamepad2 className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {bi(isAr, 'No game has been generated for this lesson yet.', 'لم تُنشأ لعبة لهذا الدرس بعد.')}
        </p>
      </Card>
    );
  }

  if (game.status !== 'published') {
    return (
      <Card className="p-8 text-center space-y-2">
        <Sparkles className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {bi(isAr, 'The lesson game is still being reviewed before it opens to students.', 'لعبة الدرس قيد المراجعة قبل نشرها للطلاب.')}
        </p>
      </Card>
    );
  }

  const questions = game.questions || [];
  const passScore = Number(game.pass_score) || 70;
  const score = questions.length ? Math.round((answers.filter((item) => item.correct).length / questions.length) * 100) : 0;

  const restart = () => {
    setStarted(true);
    setIndex(0);
    setChoice(null);
    setAnswers([]);
    setFinished(false);
  };

  const answer = (optionIndex) => {
    if (choice !== null) return;
    setChoice(optionIndex);
    setAnswers((prev) => [...prev, { correct: optionIndex === questions[index].correct_index }]);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      const finalScore = Math.round((answers.filter((item) => item.correct).length / questions.length) * 100);
      if (finalScore >= passScore && !completed) onComplete();
      return;
    }
    setIndex(index + 1);
    setChoice(null);
  };

  if (!started) {
    return (
      <Card className="p-6 text-center space-y-3">
        <Gamepad2 className="w-9 h-9 mx-auto text-primary" />
        <h3 className="font-semibold">{game.title}</h3>
        <p className="text-sm text-muted-foreground">
          {questions.length} {bi(isAr, 'questions', 'أسئلة')} · {bi(isAr, 'pass mark', 'حد النجاح')} {passScore}%
        </p>
        <p className="text-xs text-muted-foreground">
          {bi(isAr, 'Every answer comes with an explanation so you learn as you play.', 'كل إجابة يصحبها تفسير لتتعلم أثناء اللعب.')}
        </p>
        <Button className="gap-1.5" onClick={() => setStarted(true)}>
          <Gamepad2 className="w-4 h-4" /> {bi(isAr, 'Play', 'العب')}
        </Button>
      </Card>
    );
  }

  if (finished) {
    const passed = score >= passScore;
    return (
      <Card className="p-6 text-center space-y-3">
        <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${passed ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
          {passed ? <CheckCircle2 className="w-7 h-7" /> : <Sparkles className="w-7 h-7" />}
        </div>
        <h3 className="font-semibold text-lg">{score}%</h3>
        <p className="text-sm text-muted-foreground">
          {answers.filter((item) => item.correct).length}/{questions.length} {bi(isAr, 'correct', 'إجابة صحيحة')}
          {passed ? ` · ${bi(isAr, 'you passed', 'لقد نجحت')}` : ` · ${bi(isAr, `pass mark ${passScore}%`, `حد النجاح ${passScore}%`)}`}
        </p>
        <Button variant="outline" className="gap-1.5" onClick={restart}>
          <RotateCcw className="w-4 h-4" /> {bi(isAr, 'Play again', 'العب مرة أخرى')}
        </Button>
      </Card>
    );
  }

  const question = questions[index];
  const answered = choice !== null;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{bi(isAr, 'Question', 'سؤال')} {index + 1}/{questions.length}</span>
        <span>{game.format}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <p dir="auto" className="font-medium">{question.prompt}</p>

      <div className="space-y-1.5">
        {question.options.map((option, optionIndex) => {
          const isCorrect = optionIndex === question.correct_index;
          const isPicked = choice === optionIndex;
          const stateClass = !answered
            ? 'border-border hover:border-primary/50'
            : isCorrect
              ? 'border-emerald-500/60 bg-emerald-500/10'
              : isPicked
                ? 'border-rose-500/60 bg-rose-500/10'
                : 'border-border opacity-70';
          return (
            <button
              key={optionIndex}
              dir="auto"
              onClick={() => answer(optionIndex)}
              disabled={answered}
              className={`w-full text-start text-sm rounded-lg border px-3 py-2 transition-colors flex items-center gap-2 ${stateClass}`}
            >
              {answered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
              {answered && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
              <span className="font-mono text-[10px] text-muted-foreground">{String.fromCharCode(65 + optionIndex)}</span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="rounded-lg bg-muted p-3 text-xs space-y-1">
          <Badge className={`border-0 text-[10px] ${choice === question.correct_index ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'}`}>
            {choice === question.correct_index ? bi(isAr, 'Correct', 'إجابة صحيحة') : bi(isAr, 'Not quite', 'إجابة غير صحيحة')}
          </Badge>
          <p className="text-muted-foreground">{question.explanation}</p>
        </div>
      )}

      <Button size="sm" className="w-full" disabled={!answered} onClick={next}>
        {index + 1 >= questions.length ? bi(isAr, 'See result', 'عرض النتيجة') : bi(isAr, 'Next question', 'السؤال التالي')}
      </Button>
    </Card>
  );
}