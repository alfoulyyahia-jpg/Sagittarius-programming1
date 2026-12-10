import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Pencil, Trash2, Check, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';

export default function ChatHistoryList({ sessions, activeSessionId, onSelect, onRename, onDelete, compact = true }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const navigate = useNavigate();

  const openSession = (session) => {
    onSelect(session.id);
    navigate('/ai');
  };

  const startRename = (e, session) => {
    e.stopPropagation();
    setEditingId(session.id);
    setDraft(session.title || 'Chat');
  };

  const commitRename = (e, session) => {
    e?.stopPropagation();
    const title = draft.trim();
    if (title) onRename(session.id, title);
    setEditingId(null);
  };

  const confirmDelete = () => {
    if (pendingDelete) onDelete(pendingDelete.id);
    setPendingDelete(null);
  };

  if (sessions.length === 0) {
    return <p className="text-[11px] text-muted-foreground px-3 py-2">لا توجد محادثات محفوظة</p>;
  }

  return (
    <>
      <div className="space-y-0.5">
        <AnimatePresence initial={false}>
          {sessions.map((session) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className={`group flex items-center gap-0.5 rounded-lg transition-all duration-200 ${
                activeSessionId === session.id
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {editingId === session.id ? (
                <div className="flex items-center gap-1 px-2 py-1 flex-1 min-w-0">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(e, session);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="h-7 text-xs px-2"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    aria-label="اسم المحادثة الجديد"
                  />
                  <button
                    onClick={(e) => commitRename(e, session)}
                    className="p-1 text-green-500 hover:scale-110 transition-all duration-200"
                    aria-label="حفظ الاسم"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingId(null); }}
                    className="p-1 hover:scale-110 transition-all duration-200"
                    aria-label="إلغاء"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => openSession(session)}
                    className={`flex-1 min-w-0 flex items-center gap-2 text-left transition-colors duration-200 ${
                      compact ? 'px-3 py-2 text-[11px]' : 'px-3 py-2.5 text-sm'
                    }`}
                    title={session.title}
                  >
                    <MessageSquare className="w-3 h-3 opacity-60 shrink-0" />
                    <span className="truncate">{session.title || 'Chat'}</span>
                  </button>
                  <div className="flex items-center gap-0.5 pr-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 shrink-0">
                    <button
                      onClick={(e) => startRename(e, session)}
                      className="p-1 rounded hover:scale-110 hover:text-primary transition-all duration-200"
                      aria-label="إعادة تسمية المحادثة"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setPendingDelete(session); }}
                      className="p-1 rounded hover:scale-110 hover:text-destructive transition-all duration-200"
                      aria-label="حذف المحادثة"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف المحادثة؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف «{pendingDelete?.title}» وكل رسائلها نهائياً. لا يمكن التراجع.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}