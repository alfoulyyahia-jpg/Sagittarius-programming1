import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { asItems, bi, COURSE_LANGS, langLabel, statusClass, statusLabel } from '@/lib/courseMeta';
import CourseEditor from '@/components/admin/CourseEditor';
import { GraduationCap, Loader2, Plus, Settings2 } from 'lucide-react';

export default function CourseManager() {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState('');
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('python');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => base44.entities.Course.list('-created_date', 200).then(asItems),
  });

  const create = useMutation({
    mutationFn: () =>
      base44.entities.Course.create({
        title: title.trim(),
        language,
        status: 'draft',
        published: false,
        required_sections: ['reading'],
      }),
    onSuccess: (course) => {
      setTitle('');
      setError('');
      setNotice(bi(isAr, 'Course created and saved. Add its lessons next.', 'تم إنشاء الكورس وحفظه. أضف دروسه الآن.'));
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses-overview'] });
      setEditing(course.id);
    },
    onError: (err) => {
      setNotice('');
      setError(String(err?.message || err));
    },
  });

  if (editing) {
    return <CourseEditor courseId={editing} onBack={() => setEditing('')} />;
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" /> {bi(isAr, 'New course', 'كورس جديد')}
        </h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={bi(isAr, 'Course title', 'عنوان الكورس')} />
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {COURSE_LANGS.map((key) => <SelectItem key={key} value={key}>{langLabel(key, isAr)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button className="gap-1.5" disabled={!title.trim() || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {bi(isAr, 'Create', 'إنشاء')}
          </Button>
        </div>
      </Card>

      {notice && (
        <Card className="p-3 border-emerald-500/40 bg-emerald-500/5 text-xs text-emerald-700 dark:text-emerald-400">{notice}</Card>
      )}
      {error && (
        <Card className="p-3 border-destructive/40 bg-destructive/5 text-xs text-destructive">
          {bi(isAr, 'The course was not saved:', 'لم يُحفظ الكورس:')} {error}
        </Card>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{bi(isAr, 'Loading courses…', 'جارٍ تحميل الكورسات…')}</p>
      ) : courses.length === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <GraduationCap className="w-8 h-8 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{bi(isAr, 'No courses yet. Create the first one above.', 'لا توجد كورسات بعد. أنشئ الأول بالأعلى.')}</p>
        </Card>
      ) : (
        <div className="space-y-1.5">
          {courses.map((course) => (
            <Card key={course.id} className="p-3 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{course.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {langLabel(course.language, isAr)} · {course.published ? bi(isAr, 'live', 'منشور') : bi(isAr, 'hidden', 'مخفي')}
                </p>
              </div>
              <Badge className={`border-0 text-[10px] shrink-0 ${statusClass(course.status)}`}>{statusLabel(course.status, isAr)}</Badge>
              <Button size="sm" variant="outline" className="gap-1.5 shrink-0" onClick={() => setEditing(course.id)}>
                <Settings2 className="w-3.5 h-3.5" /> {bi(isAr, 'Manage', 'إدارة')}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}