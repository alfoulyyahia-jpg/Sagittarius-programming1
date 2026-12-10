import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, ShieldCheck, ShieldAlert, Loader2, Send } from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
import { toast } from 'sonner';

const ALLOWED_EXT = ['png', 'jpg', 'jpeg', 'pdf', 'txt', 'cpp', 'py', 'js', 'md', 'csv'];
const TEXT_EXT = ['txt', 'cpp', 'py', 'js', 'md', 'csv', 'json', 'html', 'css', 'sql'];

const extensionOf = (name) => (name.split('.').pop() || '').toLowerCase();

function readAsText(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').slice(0, 6000));
    reader.onerror = () => resolve('');
    reader.readAsText(file);
  });
}

export default function PostComposer({ user, onPublished }) {
  const [form, setForm] = useState({ title: '', content: '', category: 'general' });
  const [file, setFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const fileRef = useRef(null);

  const pickFile = (e) => {
    const picked = e.target.files[0];
    if (!picked) return;
    if (!ALLOWED_EXT.includes(extensionOf(picked.name))) {
      toast.error('الملفات المسموحة: صور، PDF، أو ملفات كود نصية');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setFile(picked);
  };

  const publish = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('اكتب العنوان والمحتوى');
      return;
    }

    setScanning(true);
    let payload = `TITLE: ${form.title}\nCONTENT: ${form.content}`;
    if (file && TEXT_EXT.includes(extensionOf(file.name))) {
      payload += `\nFILE (${file.name}):\n${await readAsText(file)}`;
    } else if (file) {
      payload += `\nATTACHMENT: ${file.name} (${file.type || 'binary'})`;
    }

    let verdict;
    try {
      verdict = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a strict security scanner for user-generated community forum content.
Scan the string payload below for malicious indicators, script injections, severe obfuscation, obfuscated shell commands, or XSS loops.
Return a strict JSON format verdict.

PAYLOAD:
"""
${payload}
"""`,
        response_json_schema: {
          type: 'object',
          properties: {
            safe: { type: 'boolean' },
            reason: { type: 'string' },
          },
          required: ['safe', 'reason'],
        },
      });
    } catch {
      setScanning(false);
      toast.error('تعذر إتمام فحص الأمان، جرّب تاني');
      return;
    }
    setScanning(false);

    if (!verdict?.safe) {
      toast.error(`تم حظر النشر: ${verdict?.reason || 'محتوى غير آمن'}`);
      return;
    }

    setPublishing(true);
    let file_url = '';
    if (file) {
      const uploaded = await base44.integrations.Core.UploadPublicFile({ file });
      file_url = uploaded.file_url;
    }

    await base44.entities.ForumPost.create({
      ...form,
      file_url,
      attachment_name: file?.name || '',
      attachment_type: file?.type || '',
      security_verified: true,
      author_name: user?.full_name || 'Student',
    });

    setPublishing(false);
    setForm({ title: '', content: '', category: 'general' });
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
    toast.success('تم النشر بعد فحص الأمان');
    onPublished?.();
  };

  return (
    <Card className="p-4 space-y-3">
      <h3 className="text-sm font-semibold flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-accent" /> نشر جديد في المنتدى
      </h3>
      <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="عنوان المنشور" />
      <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="general">General</SelectItem>
          {CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
        </SelectContent>
      </Select>

      <AnimatePresence>
        {scanning && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 rounded-lg bg-primary/10 border border-primary/30 px-3 py-2 text-xs text-primary overflow-hidden"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>AI Scanning for safety…</span>
            <span className="flex gap-1 ml-1">
              {[0, 120, 240].map((delay) => (
                <motion.span
                  key={delay}
                  className="w-1.5 h-1.5 rounded-full bg-primary"
                  animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 0.7, repeat: Infinity, delay: delay / 1000 }}
                />
              ))}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <Textarea
        value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })}
        placeholder="اكتب سؤالك أو شارك الكود…"
        rows={4}
        disabled={scanning}
      />

      <div className="flex items-center gap-2 flex-wrap">
        <label className="text-sm cursor-pointer">
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            accept=".png,.jpg,.jpeg,.pdf,.txt,.cpp,.py,.js,.md,.csv"
            onChange={pickFile}
          />
          <span className="flex items-center gap-1 px-3 py-1.5 rounded-md border border-input bg-background hover:bg-muted transition-colors text-sm">
            <Paperclip className="w-3 h-3" /> إرفاق ملف
          </span>
        </label>
        {file && <span className="text-xs text-muted-foreground truncate max-w-[160px]">{file.name}</span>}
        <Button onClick={publish} disabled={scanning || publishing} className="gap-1 ml-auto">
          {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : scanning ? <ShieldAlert className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          نشر
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">كل منشور يمر بفحص أمان آلي قبل النشر.</p>
    </Card>
  );
}