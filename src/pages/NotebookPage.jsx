import React, { useState } from 'react';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'framer-motion';
import { StickyNote, Save, Bot, Trash2, Loader2, Plus, CheckCircle, AlertTriangle, Sparkles, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { CONTACT_EMAIL } from '@/lib/constants';

const LANG_NAMES = {
  en: 'English',
  ar: 'Arabic',
  eg: 'Egyptian Arabic',
  de: 'German',
  fr: 'French',
};

export default function NotebookPage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [code, setCode] = useState('');
  const [editId, setEditId] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [aiFeedback, setAiFeedback] = useState(null); // { hasErrors, feedback, correctedCode, correctedNotes, enrichment }

  const { data: notebooks = [], isLoading } = useQuery({
    queryKey: ['notebooks', user?.email],
    queryFn: () => base44.entities.Notebook.filter({ created_by: user?.email }, '-created_date', 50),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (data) => editId
      ? base44.entities.Notebook.update(editId, data)
      : base44.entities.Notebook.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      toast.success(lang === 'ar' || lang === 'eg' ? 'تم الحفظ!' : lang === 'de' ? 'Gespeichert!' : lang === 'fr' ? 'Sauvegardé!' : 'Saved!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Notebook.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notebooks'] }),
  });

  const resetForm = () => {
    setTitle(''); setNotes(''); setCode(''); setEditId(null); setAiFeedback(null);
  };

  const handleSave = () => {
    if (!title.trim()) { toast.error('Please enter a title'); return; }
    createMutation.mutate({ title, notes, code, verified_by_ai: false, ai_feedback: null });
  };

  const handleSaveVerify = async () => {
    if (!title.trim()) { toast.error('Please enter a title'); return; }
    setVerifying(true);
    setAiFeedback(null);

    const targetLang = LANG_NAMES[lang] || 'English';

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are SAGITTARIUS AI notebook reviewer. Review the following notebook entry and respond ENTIRELY in ${targetLang}.

Title: ${title}
Notes: ${notes || '(empty)'}
Code:
\`\`\`
${code || '(empty)'}
\`\`\`

Analyze and return a JSON with:
- "hasErrors": boolean — true if there are mistakes in the code or notes
- "feedback": string — your analysis/explanation in ${targetLang}
- "correctedCode": string — the corrected code if hasErrors is true, otherwise empty string
- "correctedNotes": string — corrected/improved notes if hasErrors is true, otherwise empty string  
- "enrichment": string — if hasErrors is false, provide extra enrichment tips and related facts in ${targetLang}; otherwise empty string`,
      response_json_schema: {
        type: 'object',
        properties: {
          hasErrors: { type: 'boolean' },
          feedback: { type: 'string' },
          correctedCode: { type: 'string' },
          correctedNotes: { type: 'string' },
          enrichment: { type: 'string' },
        }
      }
    });

    setAiFeedback(result);
    createMutation.mutate({
      title, notes, code,
      verified_by_ai: true,
      ai_feedback: JSON.stringify(result),
    });
    setVerifying(false);
  };

  const loadNotebook = (nb) => {
    setTitle(nb.title);
    setNotes(nb.notes || '');
    setCode(nb.code || '');
    setEditId(nb.id);
    // Parse and restore AI feedback if it exists
    if (nb.ai_feedback) {
      try {
        setAiFeedback(JSON.parse(nb.ai_feedback));
      } catch {
        setAiFeedback(null);
      }
    } else {
      setAiFeedback(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
        <StickyNote className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">{t('notebook')}</h1>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Editor */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-4 space-y-4 backdrop-blur-sm bg-card/90 border border-border/60">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('notebookTitle')}
              className="text-lg font-medium"
            />
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">{t('notebookNotes')}</label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('notebookNotes')}
                rows={5}
                className="bg-background/50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1 block">{t('notebookCode')}</label>
              <Textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="// code..."
                rows={8}
                className="font-mono text-sm bg-background/50"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button onClick={handleSave} disabled={createMutation.isPending && !verifying} className="gap-2">
                {createMutation.isPending && !verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {t('saveNote')}
              </Button>
              <Button onClick={handleSaveVerify} disabled={verifying || createMutation.isPending} variant="outline" className="gap-2">
                {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
                {t('saveVerifyAI')}
              </Button>
              {editId && (
                <Button variant="ghost" onClick={resetForm} className="gap-2">
                  <Plus className="w-4 h-4" /> {t('create')}
                </Button>
              )}
            </div>
          </Card>

          {/* AI Feedback Panel */}
          <AnimatePresence>
            {aiFeedback && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {aiFeedback.hasErrors ? (
                  /* Scenario A: Errors Found */
                  <div
                    className="rounded-xl border p-5 space-y-4"
                    style={{
                      background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.08), rgba(99, 102, 241, 0.06))',
                      borderColor: 'rgba(14, 165, 233, 0.4)',
                      backdropFilter: 'blur(16px)',
                    }}
                  >
                    <div className="flex items-center gap-2" style={{ color: '#0ea5e9' }}>
                      <AlertTriangle className="w-5 h-5" />
                      <span className="font-bold text-sm uppercase tracking-wide">AI Feedback</span>
                    </div>
                    {/* Feedback message */}
                    <div
                      className="text-sm leading-relaxed p-3 rounded-lg"
                      style={{
                        color: '#38bdf8',
                        background: 'rgba(14, 165, 233, 0.08)',
                        border: '1px solid rgba(14, 165, 233, 0.2)',
                      }}
                    >
                      {aiFeedback.feedback}
                    </div>
                    {/* Corrected Notes */}
                    {aiFeedback.correctedNotes && (
                      <div>
                        <div className="text-xs font-semibold mb-1" style={{ color: '#0ea5e9' }}>
                          ✦ AI Corrected Notes
                        </div>
                        <div
                          className="text-sm p-3 rounded-lg leading-relaxed"
                          style={{
                            color: '#7dd3fc',
                            background: 'rgba(14, 165, 233, 0.06)',
                            border: '1px solid rgba(14, 165, 233, 0.15)',
                            fontStyle: 'italic',
                          }}
                        >
                          {aiFeedback.correctedNotes}
                        </div>
                      </div>
                    )}
                    {/* Corrected Code */}
                    {aiFeedback.correctedCode && (
                      <div>
                        <div className="text-xs font-semibold mb-1" style={{ color: '#0ea5e9' }}>
                          ✦ AI Corrected Code
                        </div>
                        <pre
                          className="text-sm p-3 rounded-lg font-mono overflow-x-auto"
                          style={{
                            color: '#7dd3fc',
                            background: 'rgba(14, 165, 233, 0.06)',
                            border: '1px solid rgba(14, 165, 233, 0.15)',
                          }}
                        >
                          {aiFeedback.correctedCode}
                        </pre>
                      </div>
                    )}
                    {/* Message Admin fallback */}
                    {!aiFeedback.feedback && (
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="flex items-center gap-2 text-sm font-medium"
                        style={{ color: '#0ea5e9' }}
                      >
                        <Mail className="w-4 h-4" />
                        {t('messageAdmin')}
                      </a>
                    )}
                  </div>
                ) : (
                  /* Scenario B: Correct — show enrichment */
                  <div
                    className="rounded-xl border p-5 space-y-4"
                    style={{
                      background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(14, 165, 233, 0.06))',
                      borderColor: 'rgba(16, 185, 129, 0.4)',
                      backdropFilter: 'blur(16px)',
                    }}
                  >
                    <div className="flex items-center gap-2" style={{ color: '#10b981' }}>
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-bold text-sm uppercase tracking-wide">AI Verified ✓</span>
                    </div>
                    {/* Confirmation */}
                    <div
                      className="text-sm leading-relaxed p-3 rounded-lg"
                      style={{
                        color: '#34d399',
                        background: 'rgba(16, 185, 129, 0.08)',
                        border: '1px solid rgba(16, 185, 129, 0.2)',
                      }}
                    >
                      {aiFeedback.feedback}
                    </div>
                    {/* Enrichment Info */}
                    {aiFeedback.enrichment && (
                      <div>
                        <div className="flex items-center gap-1 text-xs font-semibold mb-1" style={{ color: '#0ea5e9' }}>
                          <Sparkles className="w-3 h-3" />
                          Extra Enrichment
                        </div>
                        <div
                          className="text-sm p-3 rounded-lg leading-relaxed"
                          style={{
                            color: '#7dd3fc',
                            background: 'rgba(14, 165, 233, 0.06)',
                            border: '1px solid rgba(14, 165, 233, 0.15)',
                          }}
                        >
                          {aiFeedback.enrichment}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Saved Notebooks */}
        <div>
          <h2 className="text-lg font-semibold mb-3">{t('myNotebooks')}</h2>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {isLoading ? (
              <div className="text-center py-4"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></div>
            ) : notebooks.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('noData')}</p>
            ) : (
              <AnimatePresence>
                {notebooks.map((nb) => (
                  <motion.div
                    key={nb.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <Card
                      className={`p-3 cursor-pointer hover:shadow-md transition-all ${editId === nb.id ? 'ring-2 ring-primary' : ''}`}
                      onClick={() => loadNotebook(nb)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1">
                            <h3 className="text-sm font-medium truncate">{nb.title}</h3>
                            {nb.verified_by_ai && <CheckCircle className="w-3 h-3 text-green-500 flex-shrink-0" />}
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{nb.notes}</p>
                          {nb.verified_by_ai && (
                            <div
                              className="text-xs mt-1 font-medium"
                              style={{ color: '#0ea5e9' }}
                            >
                              ✦ AI Reviewed
                            </div>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(nb.id); }}
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}