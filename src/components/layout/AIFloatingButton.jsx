import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, X, MessageSquare, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useLang } from '@/context/LanguageContext';

export default function AIFloatingButton() {
  const [open, setOpen] = useState(false);
  const { t } = useLang();

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="mb-3 bg-card border border-border rounded-xl shadow-2xl p-4 w-64"
          >
            <p className="text-sm font-medium mb-3">{t('aiTitle')}</p>
            <Link to="/ai" onClick={() => setOpen(false)}>
              <Button size="sm" className="w-full gap-2">
                <MessageSquare className="w-4 h-4" />
                {t('aiTitle')}
                <ExternalLink className="w-3 h-3" />
              </Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent shadow-lg flex items-center justify-center text-white animate-glow"
      >
        {open ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
      </motion.button>
    </div>
  );
}