import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Loader2, FileUp } from 'lucide-react';
import { allCourses } from '@/lib/customCourses';
import { toast } from 'sonner';

const EMPTY = { title: '', description: '', content: '', category: 'beginner', content_type: 'lesson', file_url: '', quiz_id: '' };

export default function LessonsManager() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);

  const { data: lessons = [] } = useQuery({
    queryKey: ['adminLessons'],
    queryFn: () => base44.entities.Lesson.list('-created_date', 200),
  });

  const { data: quizzes = [] } = useQuery({
    queryKey: ['adminQuizzes'],
    queryFn: () => base44.entities.Quiz.list('-created_date', 100),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => (editItem ? base44.entities.Lesson.update(editItem.id, data) : base44.entities.Lesson.create(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminLessons'] });
      toast.success(editItem ? 'Content updated' : 'Content added');
      reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Lesson.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminLessons'] }),
  });

  const reset = () => {
    setForm(EMPTY);
    setShowForm(false);
    setEditItem(null);
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm((prev) => ({ ...prev, file_url }));
    setUploading(false);
  };

  const submit = () => {
    if (!form.title.trim()) {
      toast.error('Title required');
      return;
    }
    if (form.content_type === 'quiz' && !form.quiz_id) {
      toast.error('Choose a quiz for this content');
      return;
    }
    saveMutation.mutate(form);
  };

  const startEdit = (item) => {
    setEditItem(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      content: item.content || '',
      category: item.category || 'beginner',
      content_type: item.content_type || 'lesson',
      file_url: item.file_url || '',
      quiz_id: item.quiz_id || '',
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-4">
      <Button onClick={() => { reset(); setShowForm(true); }} className="gap-2">
        <Plus className="w-4 h-4" /> أضف محتوى
      </Button>

      {showForm && (
        <Card className="p-4 space-y-3">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="عنوان المحتوى" />
          <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="وصف قصير" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {allCourses().map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={form.content_type} onValueChange={(v) => setForm({ ...form, content_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="lesson">درس</SelectItem>
                <SelectItem value="video">فيديو</SelectItem>
                <SelectItem value="file">ملف</SelectItem>
                <SelectItem value="image">صورة</SelectItem>
                <SelectItem value="quiz">كويز</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.content_type === 'lesson' && (
            <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="محتوى الدرس (Markdown)" rows={6} />
          )}

          {form.content_type === 'quiz' && (
            <Select value={form.quiz_id} onValueChange={(v) => setForm({ ...form, quiz_id: v })}>
              <SelectTrigger><SelectValue placeholder="اختر كويز" /></SelectTrigger>
              <SelectContent>
                {quizzes.length === 0 && <SelectItem value="none" disabled>لا توجد كويزات بعد</SelectItem>}
                {quizzes.map((q) => <SelectItem key={q.id} value={q.id}>{q.title}</SelectItem>)}
              </SelectContent>
            </Select>
          )}

          {['file', 'image', 'video'].includes(form.content_type) && (
            <div className="flex items-center gap-2">
              <label className="text-sm cursor-pointer">
                <input type="file" className="hidden" onChange={handleUpload} />
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-md border border-input bg-background hover:bg-muted transition-colors text-sm">
                  <FileUp className="w-3 h-3" /> رفع ملف
                </span>
              </label>
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              {form.file_url && <span className="text-xs text-accent">تم الرفع</span>}
            </div>
          )}

          <div className="flex gap-2">
            <Button onClick={submit} disabled={saveMutation.isPending} className="gap-1">
              {saveMutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
              {editItem ? 'تحديث' : 'إنشاء'}
            </Button>
            <Button variant="outline" onClick={reset}>إلغاء</Button>
          </div>
        </Card>
      )}

      <div className="space-y-2">
        {lessons.map((l) => (
          <Card key={l.id} className="p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-medium truncate">{l.title}</h3>
                <Badge variant="secondary" className="text-xs capitalize">{l.category}</Badge>
                <Badge variant="outline" className="text-xs capitalize">{l.content_type}</Badge>
              </div>
            </div>
            <Button size="icon" variant="ghost" onClick={() => startEdit(l)} aria-label="تعديل"><Pencil className="w-3 h-3" /></Button>
            <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(l.id)} aria-label="حذف"><Trash2 className="w-3 h-3 text-destructive" /></Button>
          </Card>
        ))}
      </div>
    </div>
  );
}