import React, { useState, useEffect } from 'react';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { User, Mail, Phone, BookOpen, Save, Loader2, CheckCircle, MessageSquare, Award } from 'lucide-react';
import { toast } from 'sonner';

export default function Profile() {
  const { t } = useLang();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.full_name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const { data: progress = [] } = useQuery({
    queryKey: ['allProgress', user?.email],
    queryFn: () => base44.entities.UserProgress.filter({ created_by: user?.email }),
    enabled: !!user,
  });

  const { data: chats = [] } = useQuery({
    queryKey: ['aiChatsCount', user?.email],
    queryFn: () => base44.entities.AIChat.filter({ created_by: user?.email }, '-created_date', 200),
    enabled: !!user,
  });

  const handleSave = async () => {
    setSaving(true);
    await base44.auth.updateMe({ phone });
    toast.success('Profile updated!');
    setSaving(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
        <User className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">{t('profile')}</h1>
      </motion.div>

      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-2xl font-bold">
            {(user?.full_name || 'U')[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-semibold">{user?.full_name}</h2>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Label className="flex items-center gap-1 mb-1"><User className="w-3 h-3" />{t('fullName')}</Label>
            <Input value={name} disabled className="bg-muted" />
            <p className="text-xs text-muted-foreground mt-1">Name cannot be changed here</p>
          </div>
          <div>
            <Label className="flex items-center gap-1 mb-1"><Mail className="w-3 h-3" />{t('email')}</Label>
            <Input value={user?.email || ''} disabled className="bg-muted" />
          </div>
          <div>
            <Label className="flex items-center gap-1 mb-1"><Phone className="w-3 h-3" />{t('phone')}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('phone')} />
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {t('saveChanges')}
        </Button>
      </Card>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{progress.length}</p>
            <p className="text-xs text-muted-foreground">{t('completedLessons')}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-bold">{chats.length}</p>
            <p className="text-xs text-muted-foreground">AI Chats</p>
          </div>
        </Card>
      </div>

      <Link to="/certificate">
        <Card className="p-4 flex items-center gap-3 hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <Award className="w-5 h-5 text-accent" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold">شهادة الإتمام</p>
            <p className="text-xs text-muted-foreground">أكمل الدروس والكويزات وحمّل شهادتك</p>
          </div>
        </Card>
      </Link>

      {/* Completed Lessons */}
      <Card className="p-6">
        <h3 className="font-semibold flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-primary" />
            {t('completedLessons')} ({progress.length})
        </h3>
        {progress.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('noData')}</p>
        ) : (
          <div className="space-y-2">
            {progress.map((p) => (
              <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <div>
                  <p className="text-sm font-medium">{p.lesson_title}</p>
                  <p className="text-xs text-muted-foreground capitalize">{p.category}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}