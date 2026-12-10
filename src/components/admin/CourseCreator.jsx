import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Palette } from 'lucide-react';
import { addCustomCourse, readCustomCourses, removeCustomCourse, CORE_TRACKS } from '@/lib/customCourses';
import { toast } from 'sonner';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export default function CourseCreator() {
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [accent, setAccent] = useState('#007BFF');
  const [courses, setCourses] = useState(readCustomCourses());

  const create = () => {
    if (!title.trim()) {
      toast.error('اكتب اسم الكورس');
      return;
    }
    addCustomCourse({ title, level, accent });
    setCourses(readCustomCourses());
    setTitle('');
    toast.success('تمت إضافة الكورس بعد Figma');
  };

  const remove = (id) => {
    removeCustomCourse(id);
    setCourses(readCustomCourses());
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold">إضافة كورس جديد</h3>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="اسم الكورس (مثال: React Fundamentals)" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select value={level} onValueChange={setLevel}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-input bg-background cursor-pointer">
            <Palette className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm">لون الأيقونة</span>
            <input
              type="color"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="ml-auto h-7 w-12 bg-transparent cursor-pointer"
              aria-label="لون أيقونة الكورس"
            />
          </label>
        </div>
        <Button onClick={create} className="gap-2"><Plus className="w-4 h-4" /> إضافة كورس</Button>
      </Card>

      <div>
        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">المسارات الأساسية (ثابتة) · {CORE_TRACKS.length}</p>
        <div className="flex flex-wrap gap-2">
          {CORE_TRACKS.map((c) => (
            <span key={c.id} className="px-2.5 py-1 rounded-md bg-muted text-xs text-muted-foreground">{c.label}</span>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">كورسات مضافة · {courses.length}</p>
        {courses.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد كورسات مضافة بعد.</p>
        ) : (
          courses.map((c) => (
            <Card key={c.id} className="p-3 flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: c.accent }} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{c.label}</p>
                <p className="text-xs text-muted-foreground">{c.level}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => remove(c.id)} aria-label="حذف الكورس">
                <Trash2 className="w-3.5 h-3.5 text-destructive" />
              </Button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}