import { base44 } from '@/api/base44Client';

// Wandbox compiler ids, which allow direct browser calls. A retired id fails
// every run with "Unknown compiler", so these are checked against
// https://wandbox.org/api/list.json.
export const RUNNERS = {
  c: 'gcc-13.2.0-c',
  cpp: 'gcc-13.2.0',
  csharp: 'mono-6.12.0.199',
  python: 'cpython-3.12.16',
  javascript: 'nodejs-20.17.0',
  sql: 'sqlite-3.46.1',
};

export const RUNNABLE = Object.keys(RUNNERS);

// Second sandbox, reached in parallel with Wandbox.
const JUDGE0_IDS = {
  c: 50,
  cpp: 54,
  csharp: 51,
  javascript: 63,
  python: 71,
  sql: 82,
};

// Same normalisation on both sides of the comparison: line endings, trailing
// spaces and trailing blank lines never decide a verdict.
export function normalise(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n+$/g, '');
}

// Tolerant pass: keeps the line structure and the leading indentation, but
// collapses runs of spaces inside a line, so "1   2" and "1 2" are the same
// answer while an intentionally indented line is still different from a flat one.
export function normaliseLoose(text) {
  return normalise(
    String(text ?? '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => {
        const indent = (line.match(/^[ \t]*/) || [''])[0];
        return indent + line.slice(indent.length).replace(/[ \t]+/g, ' ');
      })
      .join('\n'),
  );
}

async function sha(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// New expected outputs are stored with the tolerant pass, so spacing alone
// never fails a correct solution.
export async function hashOutput(text) {
  return sha(normaliseLoose(text));
}

// A run matches when either pass equals the stored hash, which keeps cases
// created before the tolerant pass working unchanged.
export async function outputMatches(actual, expectedHash) {
  if (!expectedHash) return false;
  const [loose, strict] = await Promise.all([sha(normaliseLoose(actual)), sha(normalise(actual))]);
  return loose === expectedHash || strict === expectedHash;
}

function shape({ stdout, stderr, compileError, exitCode, signal, ms }) {
  return {
    stdout: normalise(stdout || ''),
    stderr: String(stderr || ''),
    exitCode,
    signal: signal || null,
    compileError: Boolean(compileError),
    ms,
  };
}

async function runWandbox({ language, code, stdin }) {
  const compiler = RUNNERS[language];
  if (!compiler) throw new Error('unsupported_language');
  const started = Date.now();
  const res = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler, code, stdin: stdin || '', save: false }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'rate_limited' : `wandbox_${res.status}`);
  const detail = await res.json();
  const compileError = Boolean(String(detail.compiler_error || '').trim());
  const rawExit = String(detail.status ?? '').trim();
  const exitCode = rawExit === '' ? (detail.signal ? 137 : 0) : Number(rawExit);
  return shape({
    stdout: detail.program_output,
    stderr: compileError ? detail.compiler_error : detail.program_error,
    compileError,
    exitCode: Number.isFinite(exitCode) ? exitCode : 1,
    signal: detail.signal,
    ms: Date.now() - started,
  });
}

async function runJudge0({ language, code, stdin }) {
  const languageId = JUDGE0_IDS[language];
  if (!languageId) throw new Error('unsupported_language');
  const started = Date.now();
  const res = await fetch('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source_code: code,
      language_id: languageId,
      stdin: stdin || '',
      cpu_time_limit: 5,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'rate_limited' : `judge0_${res.status}`);
  const detail = await res.json();
  const statusId = Number(detail.status?.id ?? 0);
  const compileError = statusId === 6 || Boolean(String(detail.compile_output || '').trim());
  const timedOut = statusId === 5;
  return shape({
    stdout: detail.stdout,
    stderr: compileError ? detail.compile_output : detail.stderr || detail.message,
    compileError,
    exitCode: statusId === 3 ? 0 : timedOut ? 124 : 1,
    signal: timedOut ? 'SIGKILL' : null,
    ms: Date.now() - started,
  });
}

// Last resort: the server runner reaches the sandboxes from a different network,
// so a blocked or rate-limited browser still runs code.
async function runOnServer({ language, code, stdin }) {
  const response = await base44.functions.invoke('codeRunner', {
    language,
    code,
    stdin: stdin || '',
  });
  const data = response?.data || {};
  if (data.error) throw new Error(data.error);
  return shape({
    stdout: data.stdout,
    stderr: data.stderr,
    compileError: data.compile_error,
    exitCode: data.exit_code,
    signal: data.signal,
    ms: data.time_ms,
  });
}

// Both sandboxes are asked at the same time and the faster healthy one wins; if
// both refuse, the server runner takes over.
async function execute({ language, code, stdin }) {
  if (!RUNNERS[language]) throw new Error('unsupported_language');
  try {
    return await Promise.any([runWandbox({ language, code, stdin }), runJudge0({ language, code, stdin })]);
  } catch (raceError) {
    return runOnServer({ language, code, stdin });
  }
}

export async function runOnce({ language, code, input }) {
  const result = await execute({ language, code, stdin: input });
  return {
    output: result.stdout,
    stderr: result.stderr,
    exitCode: result.exitCode,
    time_ms: result.ms,
    unavailable: false,
  };
}

// Executes every stored case and derives the verdict from the real run.
export async function judgeSubmission({ problem, cases, language, code }) {
  const results = [];
  let passed = 0;
  let verdict = 'accepted';
  let totalMs = 0;

  for (let i = 0; i < cases.length; i += 1) {
    const test = cases[i];
    let run;
    try {
      run = await execute({ language, code, stdin: test.input || '' });
    } catch (err) {
      return {
        status: 'judge_unavailable',
        passed,
        total: cases.length,
        time_ms: totalMs,
        results,
        message: String(err?.message || err),
      };
    }
    totalMs += run.ms;

    const timedOut = /killed|sigkill|sigterm|time ?limit|timed out/i.test(String(run.signal || '')) || /time ?limit|timed out/i.test(run.stderr) || run.exitCode === 124 || run.exitCode === 137;
    let status = 'accepted';
    if (run.compileError) status = 'compilation_error';
    else if (timedOut) status = 'time_limit';
    else if (run.exitCode !== 0) status = 'runtime_error';
    else if (!(await outputMatches(run.stdout, test.expected_hash))) status = 'wrong_answer';
    else passed += 1;

    if (status !== 'accepted' && verdict === 'accepted') verdict = status;

    results.push({
      index: i,
      hidden: !!test.is_hidden,
      status,
      time_ms: run.ms,
      // Public cases can show what happened. Hidden cases reveal pass/fail only.
      input: test.is_hidden ? null : test.input || '',
      actual: test.is_hidden ? null : run.stdout,
      stderr: String(run.stderr || '').split('\n').slice(0, 12).join('\n'),
    });

    if (status === 'compilation_error') break;
  }

  if (passed === cases.length) verdict = 'accepted';
  return { status: verdict, passed, total: cases.length, time_ms: totalMs, results, message: '' };
}

export const DIFFICULTY_LABEL = {
  easy: { en: 'Easy', ar: 'سهل' },
  medium: { en: 'Medium', ar: 'متوسط' },
  hard: { en: 'Hard', ar: 'صعب' },
};

export const STATUS_LABEL = {
  accepted: { en: 'Accepted', ar: 'مقبول', color: 'text-emerald-500' },
  wrong_answer: { en: 'Wrong Answer', ar: 'إجابة خاطئة', color: 'text-destructive' },
  compilation_error: { en: 'Compilation Error', ar: 'خطأ في الترجمة', color: 'text-destructive' },
  runtime_error: { en: 'Runtime Error', ar: 'خطأ أثناء التشغيل', color: 'text-destructive' },
  time_limit: { en: 'Time Limit Exceeded', ar: 'تجاوز الحد الزمني', color: 'text-amber-500' },
  running: { en: 'Running', ar: 'قيد التشغيل', color: 'text-primary' },
  judge_unavailable: { en: 'Judge Unavailable', ar: 'المحكم غير متاح', color: 'text-muted-foreground' },
};