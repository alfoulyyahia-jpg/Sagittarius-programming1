import React, { useState } from 'react';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { motion } from 'framer-motion';
import { Mail, Send, Loader2, CheckCircle } from 'lucide-react';
import { CONTACT_EMAIL } from '@/lib/constants';
import { toast } from 'sonner';

export default function Contact() {
  const { t } = useLang();
  const { user } = useAuth();
  const [name, setName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill all fields');
      return;
    }
    setSending(true);
    await base44.entities.Complaint.create({ name, email, message, status: 'pending' });
    setSending(false);
    setSent(true);
    setMessage('');
    toast.success('Complaint submitted successfully!');
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
        <Mail className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">{t('contact')}</h1>
      </motion.div>

      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6 p-3 rounded-lg bg-primary/5 border border-primary/10">
          <Mail className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">{t('contactEmail')}</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-primary hover:underline">
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>

        {sent ? (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-center py-8">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <p className="font-medium">Thank you! Your message has been submitted.</p>
            <Button variant="outline" className="mt-4" onClick={() => setSent(false)}>
              Send Another
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">{t('yourName')}</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">{t('yourEmail')}</label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">{t('yourMessage')}</label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} />
            </div>
            <Button onClick={handleSubmit} disabled={sending} className="w-full gap-2">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {t('submit')}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}