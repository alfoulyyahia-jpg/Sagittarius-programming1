import React, { useRef, useEffect, useState } from 'react';
import { useLang } from '@/context/LanguageContext';
import { useChat } from '@/context/ChatContext';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, Loader2, User, Mail, Plus, Paperclip, X, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { CONTACT_EMAIL } from '@/lib/constants';
import { makeTitle } from '@/lib/chatSessions';
import { toast } from 'sonner';

const LANG_NAMES = {
  en: 'English', ar: 'Arabic', eg: 'Egyptian Arabic (Masri)', de: 'German', fr: 'French',
};

const TEXT_FILE_EXT = /\.(txt|md|csv|json|py|cpp|cxx|cc|hpp|h|c|cs|js|jsx|ts|tsx|html|css|scss|sql|java|php|rb|go|rs|sh|yml|yaml|xml)$/i;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

const WELCOME_MSG = {
  en: "Hello! I'm your SAGITTARIUS AI assistant. Ask me anything about programming!",
  ar: 'مرحباً! أنا مساعد SAGITTARIUS. اسألني أي شيء عن البرمجة!',
  eg: 'أهلاً! أنا مساعد SAGITTARIUS. اسألني أي حاجة عن البرمجة!',
  de: 'Hallo! Ich bin dein SAGITTARIUS KI-Assistent!',
  fr: 'Bonjour! Je suis votre assistant IA SAGITTARIUS!',
};

export default function AIPage() {
  const { t, lang } = useLang();
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const { sessions, activeSessionId, setActiveSessionId, createSession, setSessionMessages } = useChat();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  const welcome = WELCOME_MSG[lang] || WELCOME_MSG.en;
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const messages = activeSession?.messages?.length
    ? activeSession.messages
    : [{ role: 'ai', content: welcome }];

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const startNewChat = () => {
    setActiveSessionId(null);
    setInput('');
    setAttachedFile(null);
  };

  // Images become validated Base64 data URLs so the vision model reads real pixels.
  const readImageFile = (file) => {
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      toast.error('صيغة الصورة غير مدعومة — استخدم PNG أو JPG أو WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('حجم الصورة كبير — الحد الأقصى 6 ميجابايت.');
      return;
    }
    setUploadingFile(true);
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedFile({ name: file.name || 'pasted-image.png', kind: 'image', dataUrl: String(reader.result) });
      setUploadingFile(false);
    };
    reader.onerror = () => {
      toast.error('تعذّر قراءة الصورة.');
      setUploadingFile(false);
    };
    reader.readAsDataURL(file);
  };

  // Text/code files are read as raw text and injected into the prompt itself.
  const readTextFile = (file) => {
    setUploadingFile(true);
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedFile({ name: file.name, kind: 'text', text: String(reader.result) });
      setUploadingFile(false);
    };
    reader.onerror = () => {
      toast.error('تعذّر قراءة الملف.');
      setUploadingFile(false);
    };
    reader.readAsText(file);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      readImageFile(file);
    } else if (file.type.startsWith('text/') || TEXT_FILE_EXT.test(file.name)) {
      readTextFile(file);
    } else {
      setUploadingFile(true);
      try {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri, expires_in: 900 });
        setAttachedFile({ name: file.name, kind: 'binary', url: signed_url });
      } catch {
        toast.error('فشل رفع الملف');
      }
      setUploadingFile(false);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Ctrl/Cmd+V image interception.
  const handlePaste = (event) => {
    const items = Array.from(event.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type && item.type.startsWith('image/'));
    if (!imageItem) return;
    const file = imageItem.getAsFile();
    if (!file) return;
    event.preventDefault();
    readImageFile(file);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userContent = input.trim();
    const attachment = attachedFile;
    const fileName = attachment?.name;
    const fileUrls = attachment
      ? attachment.kind === 'image'
        ? [attachment.dataUrl]
        : attachment.kind === 'binary'
          ? [attachment.url]
          : []
      : [];
    const fileTextBlock = attachment?.kind === 'text'
      ? `\n--- START OF USER FILE (${attachment.name}) ---\n${attachment.text}\n--- END OF USER FILE ---`
      : fileName
        ? `\n[User attached ${attachment.kind === 'image' ? 'an image' : 'a file'}: ${fileName}]`
        : '';

    const userMsg = { role: 'user', content: userContent, ...(fileName && { file_name: fileName }) };
    const baseMessages = activeSession?.messages?.length
      ? activeSession.messages
      : [{ role: 'ai', content: welcome }];
    const withUser = [...baseMessages, userMsg];

    // Persist the session the instant the first message is sent
    let sessionId = activeSessionId;
    if (!sessionId || !activeSession) {
      sessionId = createSession(makeTitle(userContent), withUser);
      setActiveSessionId(sessionId);
    } else {
      setSessionMessages(sessionId, withUser);
    }

    setInput('');
    setAttachedFile(null);
    setLoading(true);

    const history = baseMessages
      .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content}`)
      .join('\n');
    const targetLang = LANG_NAMES[lang] || 'English';

    let aiContent = '';
    let showContact = false;

    try {
      const prompt = `You are SAGITTARIUS AI Assistant — a warm, patient programming tutor. Always respond ENTIRELY in ${targetLang}.

${history ? `Conversation so far:\n${history}\n` : ''}User: ${userContent}${fileTextBlock}

Rules:
- Respond ONLY in ${targetLang}
- Accuracy comes first: never invent APIs, syntax, library names, outputs, or facts. If you are not certain, say clearly what you are unsure about instead of guessing.
- If the user shares code, read all of it before answering, name the exact line or symbol that causes the problem, and explain the fix with corrected code.
- Keep code correct and runnable in the language the user named; never mix languages or leave placeholders that do not run.
- Explain why the answer is right in one or two short lines; skip long intros and filler.
- Support: C, C++, C#, Python, JavaScript, HTML/CSS, SQL, Figma/UI design
- If you truly cannot answer, end with: [CANNOT_ANSWER]`;

      // Primary transport is the strict Base64 multimodal payload. If the vision
      // endpoint refuses an inline data URL, the same pixels are sent through a
      // short-lived signed storage URL instead of dropping the attachment.
      const invokeWithAttachment = async (messagePrompt) => {
        try {
          return await base44.integrations.Core.InvokeLLM({
            prompt: messagePrompt,
            ...(fileUrls.length > 0 && { file_urls: fileUrls }),
          });
        } catch (primaryError) {
          if (attachment?.kind !== 'image') throw primaryError;
          const blob = await (await fetch(attachment.dataUrl)).blob();
          const imageFile = new File([blob], attachment.name || 'pasted-image.png', { type: blob.type || 'image/png' });
          const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: imageFile });
          const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri, expires_in: 900 });
          return base44.integrations.Core.InvokeLLM({ prompt: messagePrompt, file_urls: [signed_url] });
        }
      };

      const res = await invokeWithAttachment(prompt);

      showContact = String(res).includes('[CANNOT_ANSWER]');
      aiContent = String(res).replace('[CANNOT_ANSWER]', '').trim();
    } catch (err) {
      const msg = String(err?.message || err);
      aiContent = /limit|credit|quota/i.test(msg)
        ? 'وصلنا للحد الشهري لاستخدام الذكاء الاصطناعي على المنصة. جرّب تاني بعد ما الخطة تتجدد، أو استخدم المحرر والدروس في الوقت الحالي.'
        : 'عذراً، حصل خطأ في الاتصال بالمساعد. جرّب تبعت رسالتك تاني.';
    }

    setSessionMessages(sessionId, [
      ...withUser,
      { role: 'ai', content: aiContent, ...(showContact && { showContact: true }) },
    ]);
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <h1 className="text-2xl font-bold">{t('aiTitle')}</h1>
        <Button onClick={startNewChat} size="sm" variant="outline" className="gap-2 ml-auto">
          <Plus className="w-3.5 h-3.5" /> محادثة جديدة
        </Button>
      </motion.div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={`${activeSessionId || 'new'}-${i}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'ai' && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 shadow-md">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                )}
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-tr-sm'
                    : 'bg-muted rounded-tl-sm'
                }`}>
                  {msg.file_name && (
                    <div className="text-xs opacity-70 mb-1.5 flex items-center gap-1">
                      <Paperclip className="w-3 h-3" /> {msg.file_name}
                    </div>
                  )}
                  {msg.role === 'user' ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="text-sm prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  )}
                  {msg.showContact && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <a href={`mailto:${CONTACT_EMAIL}`} className="flex items-center gap-2 text-xs text-primary hover:underline">
                        <Mail className="w-3 h-3" />{t('messageAdmin')}
                      </a>
                    </div>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1.5 items-center h-4">
                  {[0, 150, 300].map((d) => (
                    <motion.div
                      key={d}
                      className="w-2 h-2 bg-muted-foreground/50 rounded-full"
                      animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.8, delay: d / 1000, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          <div ref={scrollRef} />
        </div>

        {attachedFile && (
          <div className="px-4 pt-3 pb-1 flex items-center gap-3 bg-primary/5 border-t border-border">
            {attachedFile.kind === 'image' ? (
              <img
                src={attachedFile.dataUrl}
                alt={attachedFile.name}
                className="w-12 h-12 rounded-lg object-cover border border-border shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg border border-border bg-muted flex items-center justify-center shrink-0">
                {attachedFile.kind === 'text' ? <FileText className="w-5 h-5 text-primary" /> : <Paperclip className="w-5 h-5 text-primary" />}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate" dir="ltr">{attachedFile.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {attachedFile.kind === 'image'
                  ? 'صورة جاهزة للتحليل البصري (Base64)'
                  : attachedFile.kind === 'text'
                    ? `نص مقروء — ${attachedFile.text.length.toLocaleString()} حرف`
                    : 'ملف مرفق'}
              </p>
            </div>
            <button onClick={() => setAttachedFile(null)} className="text-muted-foreground hover:text-foreground" aria-label="إزالة الملف">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="p-4 border-t border-border">
          <div className="flex gap-2">
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={handleFileUpload}
              accept="image/*,.txt,.md,.csv,.json,.py,.cpp,.c,.cs,.js,.jsx,.ts,.tsx,.html,.css,.sql,.java"
            />
            <Button variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={uploadingFile} className="shrink-0" aria-label="إرفاق ملف">
              {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
            </Button>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={t('aiPlaceholder')}
              rows={1}
              className="flex-1 min-h-[38px] max-h-32 resize-none py-2"
            />
            <Button onClick={sendMessage} disabled={loading || !input.trim()} size="icon" className="shrink-0" aria-label="إرسال">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}