import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { Code2, Rocket, ChevronRight, ChevronLeft, Globe, Sparkles, Zap, Brain } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LANGUAGE_OPTIONS } from '@/lib/constants';

const slides = [
  {
    titleKey: 'onboardingTitle1',
    descKey: 'onboardingDesc1',
    icon: Code2,
    gradient: 'from-violet-600 via-purple-600 to-blue-600',
    bgGlow: 'bg-violet-500',
    particles: ['{ }', '<>', '( )', '[ ]', '=>', '++'],
  },
  {
    titleKey: 'onboardingTitle2',
    descKey: 'onboardingDesc2',
    icon: Brain,
    gradient: 'from-cyan-500 via-blue-600 to-indigo-600',
    bgGlow: 'bg-blue-500',
    particles: ['AI', '✦', '◈', '⟡', '∞', '✧'],
  },
  {
    titleKey: 'onboardingTitle3',
    descKey: 'onboardingDesc3',
    icon: Rocket,
    gradient: 'from-pink-500 via-rose-500 to-orange-500',
    bgGlow: 'bg-pink-500',
    particles: ['🚀', '⚡', '🔥', '★', '◆', '▲'],
  },
];

const FloatingParticle = ({ text, x, y, delay }) => (
  <motion.div
    className="absolute text-white/20 font-mono font-bold select-none pointer-events-none"
    style={{ left: `${x}%`, top: `${y}%` }}
    initial={{ opacity: 0, scale: 0 }}
    animate={{
      opacity: [0, 0.6, 0],
      scale: [0, 1, 0],
      y: [0, -40],
    }}
    transition={{ duration: 2.5, delay, repeat: Infinity, repeatDelay: 1.5 }}
  >
    {text}
  </motion.div>
);

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const { t, lang, setLang, dir } = useLang();
  const [isFinishing, setIsFinishing] = useState(false);

  const slide = slides[step];
  const Icon = slide.icon;

  const finish = () => {
    setIsFinishing(true);
    localStorage.setItem('codeegy_onboarded', 'true');
    setTimeout(() => {
      base44.auth.redirectToLogin('/');
    }, 600);
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center p-6" dir={dir}>
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900" />
      <div className={`absolute inset-0 opacity-20 transition-all duration-1000`}>
        <div className={`absolute top-1/4 left-1/4 w-96 h-96 ${slide.bgGlow} rounded-full blur-[120px] opacity-40`} />
        <div className={`absolute bottom-1/4 right-1/4 w-80 h-80 ${slide.bgGlow} rounded-full blur-[100px] opacity-30`} />
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
        backgroundSize: '50px 50px'
      }} />

      {/* Floating particles */}
      {slide.particles.map((p, i) => (
        <FloatingParticle
          key={`${step}-${i}`}
          text={p}
          x={10 + i * 14}
          y={20 + (i % 3) * 25}
          delay={i * 0.4}
        />
      ))}

      {/* Language Selector */}
      <div className={`absolute top-6 ${dir === 'rtl' ? 'left-6' : 'right-6'} z-10`}>
        <Select value={lang} onValueChange={setLang}>
          <SelectTrigger className="w-36 gap-2 bg-white/10 border-white/20 text-white backdrop-blur-sm">
            <Globe className="w-4 h-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_OPTIONS.map(opt => (
              <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-6 left-1/2 -translate-x-1/2"
      >
        <img
          src="/assets/sagittarius-logo.png"
          alt="SAGITTARIUS"
          className="w-44 h-auto object-contain"
        />
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: dir === 'rtl' ? -80 : 80, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: dir === 'rtl' ? 80 : -80, scale: 0.95 }}
          transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          className="relative z-10 max-w-lg w-full text-center"
        >
          {/* Icon */}
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
            className="relative mx-auto mb-8 w-28 h-28"
          >
            <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${slide.gradient} opacity-30 blur-xl`} />
            <div className={`relative w-28 h-28 rounded-3xl bg-gradient-to-br ${slide.gradient} flex items-center justify-center shadow-2xl`}>
              <Icon className="w-14 h-14 text-white drop-shadow-lg" />
            </div>
            {/* Orbiting sparkle */}
            <motion.div
              className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-lg"
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            >
              <Sparkles className="w-4 h-4 text-purple-600" />
            </motion.div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-bold mb-4 text-white leading-tight"
          >
            {t(slide.titleKey)}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-white/70 text-lg mb-10 leading-relaxed"
          >
            {t(slide.descKey)}
          </motion.p>

          {/* Progress dots */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="flex justify-center gap-2 mb-10"
          >
            {slides.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => setStep(i)}
                animate={{ width: i === step ? 32 : 8 }}
                className={`h-2 rounded-full transition-colors ${i === step ? `bg-gradient-to-r ${slide.gradient}` : 'bg-white/30'}`}
              />
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-center gap-3"
          >
            {step > 0 && (
              <Button
                variant="ghost"
                onClick={() => setStep(step - 1)}
                className="gap-2 text-white/70 hover:text-white hover:bg-white/10"
              >
                {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                {t('back')}
              </Button>
            )}

            {step < slides.length - 1 ? (
              <>
                <Button
                  onClick={() => setStep(step + 1)}
                  className={`gap-2 bg-gradient-to-r ${slide.gradient} hover:opacity-90 text-white border-0 shadow-lg px-8`}
                >
                  {t('next')}
                  {dir === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </Button>
                <Button
                  variant="ghost"
                  onClick={finish}
                  className="text-white/50 hover:text-white/70 hover:bg-white/10"
                >
                  {t('skip')}
                </Button>
              </>
            ) : (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  onClick={finish}
                  disabled={isFinishing}
                  size="lg"
                  className={`gap-3 bg-gradient-to-r ${slide.gradient} hover:opacity-90 text-white border-0 shadow-2xl px-10 py-6 text-lg rounded-2xl`}
                >
                  {isFinishing ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.6, repeat: Infinity }}>
                      <Zap className="w-5 h-5" />
                    </motion.div>
                  ) : (
                    <Rocket className="w-5 h-5" />
                  )}
                  {t('getStarted')}
                </Button>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}