import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { Code2, ChevronRight } from 'lucide-react';
import { allCourses } from '@/lib/customCourses';

const categoryGradients = {
  beginner: 'from-green-500 to-emerald-600',
  c: 'from-blue-500 to-blue-700',
  cpp: 'from-blue-400 to-indigo-600',
  csharp: 'from-purple-500 to-violet-700',
  python: 'from-yellow-400 to-amber-600',
  javascript: 'from-yellow-500 to-orange-500',
  html_css: 'from-orange-500 to-red-500',
  sql: 'from-cyan-500 to-blue-500',
  figma: 'from-purple-600 to-pink-500',
};

export default function Lessons() {
  const { t, dir } = useLang();
  const [courses, setCourses] = useState(allCourses());

  useEffect(() => {
    const refresh = () => setCourses(allCourses());
    window.addEventListener('codeegy:courses-updated', refresh);
    return () => window.removeEventListener('codeegy:courses-updated', refresh);
  }, []);

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}>
        <h1 className="text-3xl font-bold mb-2">{t('lessonsCard')}</h1>
        <p className="text-muted-foreground mb-8">{t('lessonsCardDesc')}</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {courses.map((cat, i) => (
          <motion.div
            key={cat.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            <Link to={`/lessons/${cat.id}`}>
              <Card className="group p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden relative h-full">
                <div
                  className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 -translate-y-6 translate-x-6 group-hover:scale-150 transition-transform duration-500"
                  style={{ background: cat.custom ? cat.accent : undefined }}
                />
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg ${
                    cat.custom ? '' : `bg-gradient-to-br ${categoryGradients[cat.id] || 'from-primary to-accent'}`
                  }`}
                  style={cat.custom ? { background: `linear-gradient(135deg, ${cat.accent}, ${cat.accent}99)` } : undefined}
                >
                  <Code2 className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold text-lg">{cat.label}</h3>
                {cat.custom && <p className="text-xs text-muted-foreground mt-1">{cat.level}</p>}
                <div className="flex items-center text-primary text-sm mt-3 font-medium">
                  <span>{t('lessons')}</span>
                  <ChevronRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}