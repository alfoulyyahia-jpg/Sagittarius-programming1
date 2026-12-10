import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useLang } from '@/context/LanguageContext';
import { parseVoiceCommand, commandHint } from '@/lib/voiceCommands';
import { toast } from 'sonner';

const LOCALE = { en: 'en-US', ar: 'ar-EG', eg: 'ar-EG', de: 'de-DE', fr: 'fr-FR' };

const TEXT = {
  en: { listening: 'Listening… speak a command', denied: 'Microphone blocked. Allow it in your browser settings.', none: 'Nothing heard — try again.', error: 'Microphone error — try again.', stopped: 'Listening stopped', unsupported: 'This browser does not support voice input', heard: 'Heard', added: 'Added', unknown: 'Command not recognised.' },
  ar: { listening: 'جاري الاستماع… اتكلم بأمر برمجي', denied: 'الميكروفون محجوب. اسمح بالوصول من إعدادات المتصفح.', none: 'مسعتش حاجة. جرّب تاني.', error: 'حصل خطأ في الميكروفون. جرّب تاني.', stopped: 'تم إيقاف الاستماع', unsupported: 'المتصفح ده مش بيدعم الإدخال بالصوت', heard: 'سمعت', added: 'تمت الإضافة', unknown: 'مش فاهم الأمر.' },
  de: { listening: 'Höre zu… sprich einen Befehl', denied: 'Mikrofon blockiert. Erlaube es in den Browsereinstellungen.', none: 'Nichts gehört — versuch es erneut.', error: 'Mikrofonfehler — versuch es erneut.', stopped: 'Zuhören beendet', unsupported: 'Dieser Browser unterstützt keine Spracheingabe', heard: 'Gehört', added: 'Hinzugefügt', unknown: 'Befehl nicht erkannt.' },
  fr: { listening: 'Écoute… prononcez une commande', denied: 'Micro bloqué. Autorisez-le dans les réglages du navigateur.', none: 'Rien entendu — réessayez.', error: 'Erreur du micro — réessayez.', stopped: 'Écoute arrêtée', unsupported: "Ce navigateur ne prend pas en charge la saisie vocale", heard: 'Entendu', added: 'Ajouté', unknown: 'Commande non reconnue.' },
};

export default function VoiceInput({ language, onInject }) {
  const { lang: uiLang } = useLang();
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [status, setStatus] = useState('');

  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const uiLangRef = useRef(uiLang);
  const languageRef = useRef(language);
  const injectRef = useRef(onInject);

  useEffect(() => { uiLangRef.current = uiLang; }, [uiLang]);
  useEffect(() => { languageRef.current = language; }, [language]);
  useEffect(() => { injectRef.current = onInject; }, [onInject]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = LOCALE[uiLang] || 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      listeningRef.current = true;
      setListening(true);
      setStatus((TEXT[uiLangRef.current] || TEXT.en).listening);
    };

    recognition.onerror = (event) => {
      const copy = TEXT[uiLangRef.current] || TEXT.en;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        listeningRef.current = false;
        setListening(false);
        setStatus(copy.denied);
      } else if (event.error === 'no-speech') {
        setStatus(copy.none);
      } else if (event.error !== 'aborted') {
        setStatus(copy.error);
      }
    };

    // Keep the session alive: auto-restart while the toggle is still ON.
    recognition.onend = () => {
      if (listeningRef.current) {
        try {
          recognition.start();
          return;
        } catch {
          listeningRef.current = false;
        }
      }
      setListening(false);
    };

    recognition.onresult = (event) => {
      const copy = TEXT[uiLangRef.current] || TEXT.en;
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          finalTranscript += `${event.results[i][0].transcript} `;
        }
      }

      const latest = event.results[event.results.length - 1];
      if (latest && !latest.isFinal) {
        setStatus(`${copy.heard}: ${latest[0].transcript}`);
        return;
      }

      if (!finalTranscript.trim()) return;
      const code = parseVoiceCommand(finalTranscript, languageRef.current, uiLangRef.current);
      if (code) {
        injectRef.current(code);
        setStatus(`${copy.added}: ${code}`);
      } else {
        setStatus(`${copy.unknown} ${commandHint(uiLangRef.current)}`);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      listeningRef.current = false;
      recognition.onend = null;
      try { recognition.stop(); } catch { /* already stopped */ }
    };
  }, [uiLang]);

  const toggle = () => {
    const recognition = recognitionRef.current;
    const copy = TEXT[uiLang] || TEXT.en;
    if (!supported || !recognition) {
      toast.error(copy.unsupported);
      return;
    }
    if (listeningRef.current) {
      listeningRef.current = false;
      setListening(false);
      setStatus(copy.stopped);
      try { recognition.stop(); } catch { /* already stopped */ }
      return;
    }
    listeningRef.current = true;
    try {
      recognition.start();
    } catch {
      listeningRef.current = false;
      setListening(false);
      setStatus(copy.error);
    }
  };

  return (
    <div className="relative inline-flex items-center" role="group" aria-label="Voice code input">
      {listening && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-md bg-accent/40"
          animate={{
            boxShadow: ['0 0 0 0 hsl(var(--accent) / 0.55)', '0 0 0 12px hsl(var(--accent) / 0)'],
            opacity: [0.9, 0.35, 0.9],
          }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <Button
        type="button"
        variant={listening ? 'default' : 'outline'}
        size="icon"
        onClick={toggle}
        aria-pressed={listening}
        aria-label={listening ? 'Stop voice input' : 'Start voice input'}
        aria-describedby="voice-status"
        title={listening ? 'Stop voice input' : 'Voice code input'}
        className="relative z-10"
      >
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </Button>
      <span id="voice-status" role="status" aria-live="polite" className="sr-only">{status}</span>
    </div>
  );
}