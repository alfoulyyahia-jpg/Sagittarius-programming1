import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useChat } from '@/context/ChatContext';
import {
  LayoutDashboard, Terminal, StickyNote, Users,
  User, Settings, Mail, Shield, Bot, Sun, Moon, Menu, X, Award, GraduationCap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import ChatHistoryList from '@/components/ai/ChatHistoryList';
import Logo from '@/components/layout/Logo';
import useAuthorizedAdmins from '@/hooks/useAuthorizedAdmins';
import { readCustomCourses } from '@/lib/customCourses';

export default function Sidebar({ user }) {
  const { t, dir } = useLang();
  const { theme, toggleTheme } = useTheme();
  const { sessions, activeSessionId, setActiveSessionId, renameSession, deleteSession } = useChat();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [, setCoursesVersion] = useState(0);
  const { admins } = useAuthorizedAdmins();
  const isAdmin = !!user?.email && admins.includes(String(user.email).toLowerCase());

  useEffect(() => {
    const refresh = () => setCoursesVersion((v) => v + 1);
    window.addEventListener('codeegy:courses-updated', refresh);
    return () => window.removeEventListener('codeegy:courses-updated', refresh);
  }, []);

  const links = [
    { to: '/', icon: LayoutDashboard, label: t('dashboard') },
    { to: '/courses', icon: GraduationCap, label: t('courses') },
    { to: '/compiler', icon: Terminal, label: t('compiler') },
    { to: '/notebook', icon: StickyNote, label: t('notebook') },
    { to: '/forum', icon: Users, label: t('forum') },
    { to: '/ai', icon: Bot, label: t('aiAssistant') },
    { to: '/profile', icon: User, label: t('profile') },
    { to: '/settings', icon: Settings, label: t('settings') },
    { to: '/contact', icon: Mail, label: t('contact') },
  ];

  const isActive = (path) => location.pathname === path;
  const onAIPage = location.pathname.startsWith('/ai');
  readCustomCourses();

  const NavContent = ({ onNavigate }) => (
    <div className="flex flex-col h-full">
      <Link
        to="/"
        onClick={onNavigate}
        aria-label="SAGITTARIUS home"
        className="p-4 flex items-center transition-all duration-200 hover:opacity-90"
      >
        <Logo className="w-[178px] max-w-full" />
      </Link>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <React.Fragment key={link.to}>
            <Link
              to={link.to}
              onClick={onNavigate}
              className={`nav-link group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive(link.to)
                  ? 'bg-gradient-to-r from-primary/15 via-primary/10 to-accent/10 text-primary shadow-[0_0_20px_-8px_hsl(var(--primary)/0.8)]'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
              }`}
            >
              <link.icon className="w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span>{link.label}</span>
              {isActive(link.to) && (
                <motion.div
                  layoutId="activeTab"
                  className={`w-1 h-4 bg-primary rounded-full ${dir === 'rtl' ? 'mr-auto' : 'ml-auto'}`}
                />
              )}
            </Link>

            {link.to === '/ai' && onAIPage && (
              <div className={`${dir === 'rtl' ? 'pr-3' : 'pl-3'} pt-1 pb-2 border-l border-border/60 ml-3`}>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 mb-1">Chats</p>
                <ChatHistoryList
                  sessions={sessions}
                  activeSessionId={activeSessionId}
                  onSelect={(id) => { setActiveSessionId(id); onNavigate?.(); }}
                  onRename={renameSession}
                  onDelete={deleteSession}
                />
              </div>
            )}
          </React.Fragment>
        ))}
      </nav>

      <div className="p-3 border-t border-border space-y-1">
        <Link
          to="/certificate"
          onClick={onNavigate}
          className={`nav-link group flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
            isActive('/certificate')
              ? 'bg-gradient-to-r from-primary/15 to-accent/10 text-primary shadow-[0_0_20px_-8px_hsl(var(--primary)/0.8)]'
              : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
          }`}
        >
          <Award className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
          <span>Certificate</span>
        </Link>
        <Button variant="ghost" size="sm" onClick={toggleTheme} className="w-full justify-start gap-3">
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? t('lightTheme') : t('darkTheme')}
        </Button>
        {isAdmin && (
          <Link
            to="/admin"
            onClick={onNavigate}
            aria-label="Console"
            title="Console"
            className={`flex items-center justify-center px-3 py-2 rounded-lg transition-all duration-200 ${
              isActive('/admin') ? 'bg-primary/10 text-primary' : 'text-muted-foreground/60 hover:bg-muted hover:text-foreground'
            }`}
          >
            <Shield className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-3 left-3 z-50 lg:hidden"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close menu' : 'Open menu'}
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </Button>

      <aside className="sidebar-glow hidden lg:flex flex-col w-60 border-r border-border bg-card h-screen sticky top-0 z-20">
        <NavContent />
      </aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: dir === 'rtl' ? 280 : -280 }}
              animate={{ x: 0 }}
              exit={{ x: dir === 'rtl' ? 280 : -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`sidebar-glow fixed top-0 ${dir === 'rtl' ? 'right-0' : 'left-0'} w-64 h-screen bg-card z-50 shadow-2xl`}
            >
              <NavContent onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}