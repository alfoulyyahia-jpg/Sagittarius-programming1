import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/context/LanguageContext';

const COPY = {
  en: {
    title: 'Hold on… we are with you 💪',
    body: 'Three errors in a row? That is completely normal. Let us think it through instead of handing you the answer.',
    cta: 'I will try again myself',
    close: 'Close the hint',
  },
  ar: {
    title: 'استنى شوية… إحنا معاك 💪',
    body: 'تلات أخطاء ورا بعض؟ ده طبيعي جداً. خلّينا نفكر سوا بدل ما نحلّها لك.',
    cta: 'هحاول تاني بنفسي',
    close: 'إغلاق التنبيه',
  },
  de: {
    title: 'Moment… wir sind bei dir 💪',
    body: 'Drei Fehler hintereinander? Das ist völlig normal. Denken wir gemeinsam nach, statt dir die Lösung zu geben.',
    cta: 'Ich versuche es selbst',
    close: 'Hinweis schließen',
  },
  fr: {
    title: 'Doucement… on est avec toi 💪',
    body: "Trois erreurs d'affilée ? C'est parfaitement normal. Réfléchissons ensemble au lieu de te donner la réponse.",
    cta: 'Je réessaie moi-même',
    close: 'Fermer indice',
  },
};

export default function FrustrationModal({ open, onClose, hint, loading }) {
  const { lang, dir } = useLang();
  const copy = COPY[lang] || COPY.en;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40"
            style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
            aria-hidden="true"
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="frustration-title"
            aria-describedby="frustration-desc"
            dir={dir}
            initial={{ y: -120, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 12 }}
            className="fixed z-50 top-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-primary/30 bg-card shadow-2xl p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
                <Lightbulb className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 id="frustration-title" className="font-bold text-base">{copy.title}</h2>
                <p id="frustration-desc" className="text-xs text-muted-foreground mt-1">{copy.body}</p>
              </div>
              <button onClick={onClose} aria-label={copy.close} className="p-1 text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-muted/60 p-3 text-sm leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto">
              {loading ? (
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> {lang === 'ar' ? 'بنجهزلك تلميح…' : lang === 'de' ? 'Hinweis wird erstellt…' : lang === 'fr' ? 'Préparation de l’indice…' : 'Preparing your hint…'}
                </span>
              ) : (
                hint
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <Button size="sm" onClick={onClose} className="transition-transform duration-200 hover:scale-[1.03]">
                {copy.cta}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}