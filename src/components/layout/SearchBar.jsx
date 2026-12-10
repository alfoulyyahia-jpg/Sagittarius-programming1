import React, { useState, useEffect, useRef } from 'react';
import { useLang } from '@/context/LanguageContext';
import { Search, X, BookOpen, StickyNote, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function SearchBar() {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      const [lessons, notebooks, posts] = await Promise.all([
        base44.entities.Lesson.list('-created_date', 50),
        base44.entities.Notebook.list('-created_date', 50),
        base44.entities.ForumPost.list('-created_date', 50),
      ]);
      const q = query.toLowerCase();
      const filtered = [
        ...lessons.filter(l => l.title?.toLowerCase().includes(q)).map(l => ({ ...l, type: 'lesson', icon: BookOpen })),
        ...notebooks.filter(n => n.title?.toLowerCase().includes(q)).map(n => ({ ...n, type: 'notebook', icon: StickyNote })),
        ...posts.filter(p => p.title?.toLowerCase().includes(q)).map(p => ({ ...p, type: 'post', icon: Users })),
      ].slice(0, 8);
      setResults(filtered);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const getLink = (item) => {
    if (item.type === 'lesson') return `/lessons/${item.category}`;
    if (item.type === 'notebook') return '/notebook';
    if (item.type === 'post') return '/forum';
    return '/';
  };

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => query && setOpen(true)}
          placeholder={t('search')}
          className="pl-9 pr-8 bg-muted/50 border-border/50 focus:bg-card"
        />
        {query && (
          <button onClick={() => { setQuery(''); setResults([]); }} className="absolute right-3 top-1/2 -translate-y-1/2">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>
      <AnimatePresence>
        {open && query && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-2 w-full bg-card border border-border rounded-lg shadow-xl z-50 overflow-hidden"
          >
            {loading ? (
              <div className="p-4 text-center text-sm text-muted-foreground">{t('loading')}</div>
            ) : results.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">{t('noData')}</div>
            ) : (
              results.map((item) => (
                <Link
                  key={`${item.type}-${item.id}`}
                  to={getLink(item)}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <item.icon className="w-4 h-4 text-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground capitalize">{item.type}</p>
                  </div>
                </Link>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}