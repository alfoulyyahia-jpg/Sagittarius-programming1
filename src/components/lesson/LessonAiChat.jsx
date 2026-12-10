import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { AlertCircle, Bot, CheckCircle2, Loader2, Send, Sparkles } from 'lucide-react';
import { bi, localizedList } from '@/lib/courseMeta';

export default function LessonAiChat({ lesson, isAr, lang, completed, onComplete, saving }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const asked = messages.filter((message) => message.role === 'user').length;
  const canComplete = asked >= 2 || completed;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    const history = messages;
    setMessages([...history, { role: 'user', content: text }]);
    setInput('');
    setSending(true);
    setError('');
    try {
      const res = await base44.functions.invoke('lessonAssistant', {
        lesson_id: lesson.id,
        message: text,
        history,
        language: lang,
      });
      const data = res.data || {};
      if (data.error) throw new Error(data.message || data.error);
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || '';
      setError(String(message));
    } finally {
      setSending(false);
    }
  };

  const suggestions = localizedList(lesson, 'objectives', lang).slice(0, 3);

  return (
    <div className="space-y-3">
      <Card className="p-3 flex items-start gap-2 bg-primary/5 border-primary/20">
        <Bot className="w-4 h-4 text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground">
          {bi(
            isAr,
            'This assistant answers from the actual material of this lesson: its reading, video transcript, uploaded files and objectives.',
            'هذا المساعد يجيب من محتوى هذا الدرس الفعلي: القراءة، ونص الفيديو، والملفات المرفوعة، والأهداف.',
          )}
        </p>
      </Card>

      <Card className="p-3 space-y-3 min-h-[280px] max-h-[520px] overflow-y-auto">
        {messages.length === 0 && (
          <div className="text-center py-8 space-y-2">
            <Sparkles className="w-7 h-7 mx-auto text-primary" />
            <p className="text-sm font-medium">{bi(isAr, 'Ask about this lesson', 'اسأل عن هذا الدرس')}</p>
            <p className="text-xs text-muted-foreground">{bi(isAr, 'Ask at least two questions to complete this step.', 'اسأل سؤالين على الأقل لإكمال هذه الخطوة.')}</p>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
              }`}
            >
              <div dir="auto" className="prose prose-sm max-w-none [&_p]:my-1 [&_pre]:bg-black/20 [&_pre]:p-2 [&_pre]:rounded [&_code]:text-xs">
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {bi(isAr, 'Reading the lesson material…', 'يقرأ محتوى الدرس…')}
          </div>
        )}
        <div ref={endRef} />
      </Card>

      {error && (
        <p className="flex items-start gap-1.5 text-xs text-destructive">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {bi(isAr, 'The assistant could not answer', 'تعذّر على المساعد الإجابة')}
          {error ? `: ${error}` : ''}
        </p>
      )}

      {suggestions.length > 0 && messages.length === 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((objective, index) => (
            <button
              key={index}
              onClick={() => setInput(bi(isAr, `Explain this clearly: ${objective}`, `اشرح لي بوضوح: ${objective}`))}
              className="text-[11px] px-2 py-1 rounded-full border border-border hover:border-primary/50 hover:bg-muted transition-colors max-w-full truncate"
            >
              {objective}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') send();
          }}
          placeholder={bi(isAr, 'Ask a question about this lesson…', 'اسأل سؤالاً عن هذا الدرس…')}
          disabled={sending}
        />
        <Button size="icon" onClick={send} disabled={sending || !input.trim()} aria-label={bi(isAr, 'Send', 'إرسال')}>
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>

      {completed ? (
        <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Assistant activity complete', 'تم إكمال نشاط المساعد')}
        </Badge>
      ) : (
        <Button size="sm" className="gap-1.5" disabled={!canComplete || saving} onClick={onComplete}>
          <CheckCircle2 className="w-4 h-4" /> {bi(isAr, 'Complete the AI activity', 'إكمال نشاط المساعد')}
        </Button>
      )}
    </div>
  );
}