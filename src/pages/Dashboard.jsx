import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { BookOpen, Terminal, StickyNote, Users, ChevronRight, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import ProjectOverview from '@/components/dashboard/ProjectOverview';
import LearningProgress from '@/components/dashboard/LearningProgress';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function Dashboard() {
  const { t, dir } = useLang();
  const { user } = useAuth();
  const [isReturning, setIsReturning] = useState(false);

  useEffect(() => {
    const visited = localStorage.getItem('codeegy_visited');
    if (visited) setIsReturning(true);
    else localStorage.setItem('codeegy_visited', 'true');
  }, []);

  const { data: progress = [] } = useQuery({
    queryKey: ['userProgress'],
    queryFn: () => base44.entities.UserProgress.filter({ created_by: user?.email }),
    enabled: !!user,
  });

  const { data: notebooks = [] } = useQuery({
    queryKey: ['userNotebooks'],
    queryFn: () => base44.entities.Notebook.filter({ created_by: user?.email }, '-created_date', 3),
    enabled: !!user,
  });

  const cards = [
    { to: '/courses', icon: BookOpen, label: t('lessonsCard'), desc: t('lessonsCardDesc'), gradient: 'from-blue-500 to-purple-600' },
    { to: '/compiler', icon: Terminal, label: t('compilerCard'), desc: t('compilerCardDesc'), gradient: 'from-emerald-500 to-teal-600' },
    { to: '/notebook', icon: StickyNote, label: t('notebookCard'), desc: t('notebookCardDesc'), gradient: 'from-amber-500 to-orange-600' },
    { to: '/forum', icon: Users, label: t('forumCard'), desc: t('forumCardDesc'), gradient: 'from-pink-500 to-rose-600' },
  ];

  const name = user?.full_name?.split(' ')[0] || '';

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        <h1 className="text-3xl lg:text-4xl font-bold">
          {isReturning ? t('welcomeBack') : t('welcomeFirst')},{' '}
          <span className="gradient-text">{name}</span>
        </h1>
        <p className="text-muted-foreground text-lg">{t('dashboardSubtitle')}</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">{t('completedLessons')}</span>
          </div>
          <p className="text-2xl font-bold">{progress.length}</p>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-accent/10 to-transparent border-accent/20">
          <div className="flex items-center gap-2 mb-2">
            <StickyNote className="w-4 h-4 text-accent" />
            <span className="text-xs text-muted-foreground">{t('notebook')}</span>
          </div>
          <p className="text-2xl font-bold">{notebooks.length}</p>
        </Card>
      </div>

      <LearningProgress />

      {/* Navigation Cards */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {cards.map((card) => (
          <motion.div key={card.to} variants={item}>
            <Link to={card.to}>
              <Card className="group p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden relative">
                <div className={`absolute top-0 right-0 w-32 h-32 rounded-full bg-gradient-to-br ${card.gradient} opacity-10 -translate-y-8 translate-x-8 group-hover:scale-150 transition-transform duration-500`} />
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center mb-4 shadow-lg`}>
                  <card.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-semibold mb-1">{card.label}</h3>
                <p className="text-sm text-muted-foreground mb-3">{card.desc}</p>
                <div className="flex items-center text-primary text-sm font-medium group-hover:gap-2 transition-all">
                  <span>{t('lessons')}</span>
                  <ChevronRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </motion.div>

      {/* Recent Notebooks */}
      {notebooks.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">{t('myNotebooks')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {notebooks.map((nb) => (
              <Link key={nb.id} to="/notebook">
                <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                  <h3 className="font-medium truncate">{nb.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{nb.notes}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      <ProjectOverview />
    </div>
  );
}