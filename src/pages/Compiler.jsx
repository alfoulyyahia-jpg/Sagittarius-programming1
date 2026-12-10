import React, { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import VoiceInput from '@/components/compiler/VoiceInput';
import FrustrationModal from '@/components/compiler/FrustrationModal';
import { useLang } from '@/context/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PROGRAMMING_LANGUAGES } from '@/lib/constants';
import { runOnce } from '@/lib/judge';
import JudgePanel from '@/components/compiler/JudgePanel';
import { Play, Bot, Save, FolderOpen, Sun, Moon, Loader2, Terminal, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const defaultCode = {
  c: '#include <stdio.h>\n\nint main() {\n    printf("Hello, SAGITTARIUS!\\n");\n    return 0;\n}',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, SAGITTARIUS!" << endl;\n    return 0;\n}',
  csharp: 'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, SAGITTARIUS!");\n    }\n}',
  python: 'print("Hello, SAGITTARIUS!")',
  javascript: 'console.log("Hello, SAGITTARIUS!");',
  html_css: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    body { font-family: sans-serif; text-align: center; padding: 50px; }\n    h1 { color: #7c3aed; }\n  </style>\n</head>\n<body>\n  <h1>Hello, SAGITTARIUS!</h1>\n</body>\n</html>',
  sql: 'SELECT "Hello, SAGITTARIUS!" AS greeting;',
};

const LANG_NAMES = {
  en: 'English',
  ar: 'Arabic',
  eg: 'Egyptian Arabic (Masri)',
  de: 'German',
  fr: 'French',
};

const FALLBACK_HINT = {
  en: 'Take a breath — three errors in a row is normal. Look at the first line flagged only: is every variable declared before use? Is every bracket closed? Change one thing at a time and run again.',
  ar: 'متضايقش خالص… تلات أخطاء ورا بعض عادي جداً. بص على أول سطر فيه مشكلة بس: كل متغير مستخدم معرّف قبله؟ وكل قوس فتحته قفلته؟ عدّل حاجة واحدة وجرب تاني.',
  eg: 'متضايقش خالص… تلات أخطاء ورا بعض عادي جداً. بص على أول سطر فيه مشكلة بس: كل متغير مستخدم معرّف قبله؟ وكل قوس فتحته قفلته؟ عدّل حاجة واحدة وجرب تاني.',
  de: 'Durchatmen — drei Fehler hintereinander sind normal. Schau nur auf die erste markierte Zeile: Ist jede Variable vor der Nutzung deklariert? Ist jede Klammer geschlossen? Ändere eine Sache und starte erneut.',
  fr: 'Respire — trois erreurs de suite, c’est normal. Regarde seulement la première ligne signalée : chaque variable est-elle déclarée avant usage ? Chaque parenthèse est-elle fermée ? Change une chose et relance.',
};

export default function Compiler() {
  const { t, lang: uiLang } = useLang();
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [lang, setLang] = useState('python');
  const [code, setCode] = useState(defaultCode.python);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [errors, setErrors] = useState([]);
  const [running, setRunning] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [editorTheme, setEditorTheme] = useState(theme);
  const [showProjects, setShowProjects] = useState(false);
  const [errorCodeCounter, setErrorCodeCounter] = useState(0);
  const [showFrustration, setShowFrustration] = useState(false);
  const [frustrationHint, setFrustrationHint] = useState('');
  const [frustrationLoading, setFrustrationLoading] = useState(false);
  const [problem, setProblem] = useState(null);
  const [problemTests, setProblemTests] = useState([]);
  const problemId = new URLSearchParams(window.location.search).get('problem');

  // Opening the compiler from a practice problem loads its statement, its
  // language and its starter template — same editor, no second compiler.
  useEffect(() => {
    if (!problemId) return undefined;
    let active = true;
    // Only the statement is loaded: test cases stay on the server, where the
    // judge runs them.
    base44.entities.Problem.get(problemId)
      .then((loadedProblem) => {
        if (!active) return;
        setProblem(loadedProblem);
        setProblemTests([]);
        if (loadedProblem.language && defaultCode[loadedProblem.language]) {
          // Code handed over from the problem workspace wins over the template,
          // so a student never loses what they already typed.
          let handoff = '';
          let handoffLang = '';
          try {
            handoff = localStorage.getItem('sagittarius_handoff_code') || '';
            handoffLang = localStorage.getItem('sagittarius_handoff_lang') || '';
            localStorage.removeItem('sagittarius_handoff_code');
            localStorage.removeItem('sagittarius_handoff_lang');
          } catch (err) {
            handoff = '';
          }
          setLang(handoffLang && defaultCode[handoffLang] ? handoffLang : loadedProblem.language);
          setCode(handoff || loadedProblem.starter_code || defaultCode[loadedProblem.language]);
          setOutput('');
          setErrors([]);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [problemId]);

  const { data: projects = [] } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => base44.entities.Project.filter({ created_by: user?.email }, '-created_date', 50),
    enabled: !!user && showProjects,
  });

  const saveMutation = useMutation({
    mutationFn: (data) => base44.entities.Project.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project saved!');
      setProjectTitle('');
    },
  });

  const handleLangChange = (newLang) => {
    setLang(newLang);
    setCode(defaultCode[newLang] || '');
    setOutput('');
    setErrors([]);
  };

  const runCode = async () => {
    setRunning(true);
    setOutput('');
    setErrors([]);

    if (lang === 'html_css') {
      setOutput(code);
      setErrorCodeCounter(0);
      setRunning(false);
      return;
    }

    const langConfig = PROGRAMMING_LANGUAGES.find(l => l.id === lang);
    if (!langConfig) {
      setOutput('Language not supported for execution');
      setRunning(false);
      return;
    }

    try {
      const result = await runOnce({ language: lang, code, input });
      const combined = result.stderr && !result.output ? result.stderr : result.output;
      setOutput(combined || '');
      if (result.exitCode === 0) {
        setErrorCodeCounter(0);
      } else {
        setErrors([{ line: 0, message: (result.stderr || '').split('\n')[0] || `exit code ${result.exitCode}` }]);
        setErrorCodeCounter((c) => c + 1);
      }
    } catch (err) {
      setErrors([{ line: 0, message: t('runnerUnavailable') }]);
      setErrorCodeCounter((c) => c + 1);
    } finally {
      setRunning(false);
    }
  };

  const handleVoiceCommand = useCallback((snippet) => {
    setCode((prev) => (prev.trim() ? `${prev.replace(/\s*$/, '')}\n${snippet}` : snippet));
  }, []);

  const requestHint = useCallback(async () => {
    setFrustrationHint('');
    setShowFrustration(true);
    setFrustrationLoading(true);
    const targetLang = LANG_NAMES[uiLang] || 'English';
    const langLabel = PROGRAMMING_LANGUAGES.find((l) => l.id === lang)?.label || lang;
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an elite, highly encouraging programming mentor. Analyze the bug in this code.
You must write your entire explanation, fixed blocks and scaffolding hints utilizing ONLY the current active website language: ${targetLang}. Avoid English descriptions unless outputting raw code snippets.

Language: ${langLabel}
Active website language context: ${targetLang}

Code:
\`\`\`
${code}
\`\`\`

${errors.length > 0 ? `Compiler errors: ${JSON.stringify(errors)}` : ''}

Do not solve it directly. Provide progressive structural hints that scaffold the student's thinking, under 120 words.`,
      });
      setFrustrationHint(String(res));
    } catch {
      setFrustrationHint(FALLBACK_HINT[uiLang] || FALLBACK_HINT.en);
    } finally {
      setFrustrationLoading(false);
    }
  }, [code, errors, lang, uiLang]);

  useEffect(() => {
    if (errorCodeCounter < 3) return;
    setErrorCodeCounter(0);
    requestHint();
  }, [errorCodeCounter, requestHint]);

  const helpAI = () => {
    requestHint();
  };

  const saveProject = () => {
    if (!projectTitle.trim()) {
      toast.error('Please enter a project title');
      return;
    }
    saveMutation.mutate({ title: projectTitle, code, language: lang, description: '' });
  };

  const loadProject = (project) => {
    setCode(project.code);
    setLang(project.language);
    setShowProjects(false);
    setOutput('');
    setErrors([]);
  };

  const isDark = editorTheme === 'dark';

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">{t('compilerCard')}</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={lang} onValueChange={handleLangChange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROGRAMMING_LANGUAGES.map(l => (
                <SelectItem key={l.id} value={l.id}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditorTheme(isDark ? 'light' : 'dark')}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </motion.div>

      {problem && (
        <JudgePanel problem={problem} tests={problemTests} code={code} language={lang} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 notranslate" translate="no">
        {/* Editor stays LTR in every locale: Monaco cannot measure itself inside RTL flow */}
        <Card dir="ltr" className={`overflow-hidden ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
          <div dir="ltr" className={`flex items-center gap-2 px-4 py-2 border-b ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
            </div>
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {PROGRAMMING_LANGUAGES.find(l => l.id === lang)?.label}
            </span>
          </div>
          <Editor
            key={`editor-${uiLang}`}
            height="480px"
            language={lang === 'cpp' ? 'cpp' : lang === 'csharp' ? 'csharp' : lang === 'html_css' ? 'html' : lang === 'sql' ? 'sql' : lang}
            value={code}
            onChange={(val) => setCode(val || '')}
            theme={isDark ? 'vs-dark' : 'light'}
            options={{
              automaticLayout: true,
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              lineNumbers: 'on',
              glyphMargin: false,
              folding: true,
              lineDecorationsWidth: 0,
              renderLineHighlight: 'line',
            }}
          />
        </Card>

        {/* Output & Controls */}
        <div className="space-y-4">
          {/* Action buttons */}
          <div className="flex gap-2 flex-wrap">
            <Button onClick={runCode} disabled={running} className="gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:opacity-90">
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {t('run')}
            </Button>
            <VoiceInput language={lang} onInject={handleVoiceCommand} />
            <Button onClick={helpAI} disabled={frustrationLoading} variant="outline" className="gap-2">
              {frustrationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              {t('helpAI')}
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Save className="w-4 h-4" />
                  {t('saveProject')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('saveProject')}</DialogTitle>
                </DialogHeader>
                <Input
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder={t('contentTitle')}
                />
                <Button onClick={saveProject} disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  {t('save')}
                </Button>
              </DialogContent>
            </Dialog>
            <Button variant="outline" className="gap-2" onClick={() => setShowProjects(!showProjects)}>
              <FolderOpen className="w-4 h-4" />
              {t('showProjects')}
            </Button>
          </div>

          {/* Input */}
          <Card className="p-3 notranslate" translate="no">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('input')}</label>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('enterInput')}
              rows={3}
              className="font-mono text-sm"
            />
          </Card>

          {/* Output */}
          <Card className={`p-3 min-h-[200px] notranslate ${isDark ? 'bg-gray-900' : ''}`} translate="no">
            <div className="flex items-center gap-2 mb-2">
              <Terminal className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">{t('output')}</span>
            </div>
            {errors.length > 0 && (
              <div className="mb-2 space-y-1">
                {errors.map((err, i) => (
                  <div key={i} className="flex items-center gap-2 text-red-500 text-xs">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Line {err.line}: {err.message}</span>
                  </div>
                ))}
              </div>
            )}
            {lang === 'html_css' && output ? (
              <iframe srcDoc={output} className="w-full h-64 rounded border border-border" sandbox="allow-scripts" />
            ) : (
              <pre className={`font-mono text-sm whitespace-pre-wrap ${isDark ? 'text-gray-100' : 'text-gray-900'}`}>
                {output || (running ? t('loading') : '')}
              </pre>
            )}
          </Card>

          {/* Projects */}
          {showProjects && (
            <Card className="p-3 max-h-64 overflow-y-auto">
              <h3 className="text-sm font-medium mb-2">{t('showProjects')}</h3>
              {projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('noData')}</p>
              ) : (
                <div className="space-y-2">
                  {projects.map(p => (
                    <div
                      key={p.id}
                      onClick={() => loadProject(p)}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                    >
                      <Terminal className="w-4 h-4 text-primary" />
                      <div>
                        <p className="text-sm font-medium">{p.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">{p.language}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      <FrustrationModal
        open={showFrustration}
        onClose={() => setShowFrustration(false)}
        hint={frustrationHint}
        loading={frustrationLoading}
      />
    </div>
  );
}