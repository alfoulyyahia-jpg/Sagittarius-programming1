import React from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import SearchBar from './SearchBar';
import AIFloatingButton from './AIFloatingButton';
import AmbientBackground from './AmbientBackground';
import Logo from './Logo';
import { useAuth } from '@/lib/AuthContext';
import { useLang } from '@/context/LanguageContext';

export default function AppLayout() {
  const { user } = useAuth();
  const { dir } = useLang();
  const location = useLocation();

  return (
    <div className={`relative flex min-h-screen ${dir === 'rtl' ? 'flex-row-reverse' : ''}`} dir={dir}>
      <AmbientBackground />
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col min-h-screen relative z-10">
        <header className="sticky top-0 z-30 bg-card/80 glass border-b border-border px-4 lg:px-6 py-3 flex items-center gap-4">
          <div className="lg:hidden w-10" />
          <Link to="/" aria-label="SAGITTARIUS home" className="lg:hidden transition-all duration-200 hover:opacity-90">
            <Logo className="w-[126px] max-w-full" />
          </Link>
          <SearchBar />
        </header>
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 18, scale: 0.994, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="page-stagger"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <AIFloatingButton />
    </div>
  );
}