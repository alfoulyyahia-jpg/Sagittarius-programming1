import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { base44 } from '@/api/base44Client';
import { pick } from '@/content/courses/helpers';
import { Bot, Loader2, Sparkles } from 'lucide-react';

const LANG_NAMES = { en: 'English', ar: 'Arabic', eg: 'Egyptian Arabic', de: 'German', fr: 'French' };

// Learning assistant: explains the current lesson in the site language,
// adapting to the student's level. Never used to hand out full problem solutions.
export default function AiHelper({ lesson, course, lang }) {
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(null);

  const run = async (mode) => {
    setLoading(mode);
    setOutput('');
    const target = LANG_NAMES[lang] || 'English';
    const levelLabel = pick(course.levels.find((l) => l.key === lesson.level)?.title, lang);
    const prompts = {
      explain: `Explain this lesson again with a different analogy and one extra worked example.`,
      simplify: `Explain this lesson as if to a complete beginner: short sentences, no jargon, one tiny example.`,
      lineByLine: `Explain the example code line by line, saying what each line does and what would break without it.`,
      next: `Based on a learner at level "${levelLabel}" working on "${pick(lesson.title, lang)}", suggest exactly what to study next and why, in 4 short bullet points.`,
    };

    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are the SAGITTARIUS learning assistant. Write your entire answer ONLY in ${target}. Do not translate code or keywords; keep code inside code blocks.

Course: ${pick(course.title, 'en')}
Level: ${levelLabel}
Lesson: ${pick(lesson.title, 'en')}
Lesson content: ${pick(lesson.body, 'en')}
Example code: ${lesson.example?.code || ''}

${prompts[mode]}

Never reveal full solutions to practice problems. Be concise and concrete.`,
      });
      setOutput(String(res).replace('[CANNOT_ANSWER]', '').trim());
    } catch (err) {
      const message = String(err?.message || err);
      setOutput(
        /limit|credit|quota/i.test(message)
          ? (lang === 'ar' || lang === 'eg'
              ? 'وصلنا للحد الشهري لاستخدام الذكاء الاصطناعي على المنصة. جرّب تاني بعد تجديد الخطة.'
              : 'The monthly AI limit for this app has been reached. Try again after the plan renews.')
          : (lang === 'ar' || lang === 'eg'
              ? 'تعذّر الاتصال بالمساعد دلوقتي، جرّب تاني.'
              : 'The assistant is unavailable right now. Please try again.'),
      );
    } finally {
      setLoading(null);
    }
  };

  const actions = [
    { key: 'explain', en: 'Explain differently', ar: 'اشرح بطريقة أخرى' },
    { key: 'simplify', en: 'Simplify', ar: 'بسّط لي' },
    { key: 'lineByLine', en: 'Line by line', ar: 'سطر بسطر' },
    { key: 'next', en: 'What next?', ar: 'أدرس إيه بعد كده؟' },
  ];

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-sm">
          {lang === 'ar' || lang === 'eg' ? 'مساعد التعلّم' : 'Learning assistant'}
        </h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.key}
            size="sm"
            variant="outline"
            className="gap-1.5"
            disabled={!!loading}
            onClick={() => run(action.key)}
          >
            {loading === action.key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
            {lang === 'ar' || lang === 'eg' ? action.ar : action.en}
          </Button>
        ))}
      </div>
      {output && (
        <div className="prose prose-sm max-w-none text-sm leading-relaxed space-y-2 [&_pre]:overflow-x-auto [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-lg [&_code]:text-xs" dir={lang === 'ar' || lang === 'eg' ? 'rtl' : 'ltr'}>
          <ReactMarkdown>{output}</ReactMarkdown>
        </div>
      )}
    </Card>
  );
}