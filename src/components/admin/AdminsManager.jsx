import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Lock, Trash2, UserPlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import useAuthorizedAdmins from '@/hooks/useAuthorizedAdmins';
import { ROOT_ADMIN, isRootAdmin } from '@/lib/adminAccess';

export default function AdminsManager() {
  const { user } = useAuth();
  const { admins, addAdmin, removeAdmin } = useAuthorizedAdmins();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busyEmail, setBusyEmail] = useState(null);

  // Secondary admins can never reach this view.
  if (!isRootAdmin(user?.email)) return null;

  const secondaryAdmins = admins.filter((admin) => admin !== ROOT_ADMIN);

  const syncDatabaseRole = async (targetEmail, role, notifyMissing = true) => {
    try {
      const users = await base44.entities.User.list('-created_date', 300);
      const match = users.find((u) => String(u.email || '').toLowerCase() === targetEmail);
      if (!match) {
        if (notifyMissing) {
          toast.info('الإيميل اتضاف للقائمة، لكنه لسه مش مسجل على المنصة — ابعتهوله دعوة من تاب المستخدمين.');
        }
        return;
      }
      if (match.role !== role) await base44.entities.User.update(match.id, { role });
    } catch {
      toast.warning('تم تحديث قائمة المدراء، لكن مزامنة صلاحية الحساب في قاعدة البيانات فشلت.');
    }
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('اكتب بريد إلكتروني صحيح.');
      return;
    }
    try {
      addAdmin(value);
    } catch (err) {
      setError(err.message === 'already_admin' ? 'الإيميل ده مدرج بالفعل ضمن المدراء.' : 'تعذّرت إضافة الإيميل.');
      return;
    }
    setError('');
    setEmail('');
    toast.success('تمت إضافة المدير — الصلاحية سارية فوراً.');
    setBusyEmail(value);
    await syncDatabaseRole(value, 'admin');
    setBusyEmail(null);
  };

  const handleRevoke = async (target) => {
    try {
      removeAdmin(target);
    } catch {
      toast.error('لا يمكن سحب صلاحية المالك الأساسي.');
      return;
    }
    toast.success('تم سحب الصلاحية وإلغاء الوصول للوحة التحكم.');
    setBusyEmail(target);
    await syncDatabaseRole(target, 'user', false);
    setBusyEmail(null);
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="w-4 h-4 text-primary" />
          <h3 className="font-semibold">إضافة مدير جديد</h3>
        </div>
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
          <Input
            type="email"
            value={email}
            onChange={(event) => { setEmail(event.target.value); setError(''); }}
            placeholder="admin@example.com"
            className="flex-1"
            dir="ltr"
            translate="no"
          />
          <Button type="submit" className="gap-2 shrink-0">
            <UserPlus className="w-4 h-4" /> إضافة المدير
          </Button>
        </form>
        {error && <p className="text-xs text-destructive mt-2">{error}</p>}
        <p className="text-xs text-muted-foreground mt-2">
          الصلاحية سارية لحظياً بدون إعادة تحميل؛ المالك الأساسي محمي ولا يمكن حذفه.
        </p>
      </Card>

      <Card className="overflow-hidden">
        <div className="hidden sm:grid grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-2.5 bg-muted/50 border-b border-border text-xs font-medium text-muted-foreground">
          <span>البريد الإلكتروني</span>
          <span>الصلاحية</span>
          <span className="w-24 text-center">إجراء</span>
        </div>

        <div className="divide-y divide-border">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-3 bg-primary/5">
            <div className="min-w-0" dir="ltr">
              <p className="text-sm font-medium truncate notranslate" translate="no">{ROOT_ADMIN}</p>
              <p className="text-[11px] text-muted-foreground">المالك الأساسي — صلاحية دائمة</p>
            </div>
            <Badge variant="secondary" className="gap-1 justify-self-start sm:justify-self-auto">
              <ShieldCheck className="w-3 h-3" /> Super Admin
            </Badge>
            <div className="w-24 flex justify-center">
              <Lock className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>

          {secondaryAdmins.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              لا يوجد مدراء إضافيون بعد.
            </p>
          ) : (
            secondaryAdmins.map((admin) => (
              <div key={admin} className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex items-center gap-2" dir="ltr">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                  <p className="text-sm truncate notranslate" translate="no">{admin}</p>
                </div>
                <Badge variant="outline" className="justify-self-start sm:justify-self-auto">Admin</Badge>
                <div className="w-24 flex justify-center">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRevoke(admin)}
                    disabled={busyEmail === admin}
                    className="gap-1.5 text-[hsl(356_72%_62%)] hover:text-[hsl(356_72%_70%)] hover:bg-[hsl(356_72%_56%/0.12)]"
                    aria-label={`سحب صلاحية ${admin}`}
                  >
                    {busyEmail === admin ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    سحب
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}