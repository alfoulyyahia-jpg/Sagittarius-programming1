import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Wandbox compiler ids. These are exact catalogue names: a retired id makes
// every run fail with "Unknown compiler", so they are checked against
// https://wandbox.org/api/list.json.
const WANDBOX_RUNNERS = {
  c: 'gcc-13.2.0-c',
  cpp: 'gcc-13.2.0',
  csharp: 'mono-6.12.0.199',
  python: 'cpython-3.12.16',
  javascript: 'nodejs-20.17.0',
  sql: 'sqlite-3.46.1',
};

// Second, independent sandbox (Judge0 CE): a Wandbox outage or rate limit never
// stops a run.
const JUDGE0_IDS = {
  c: 50,
  cpp: 54,
  csharp: 51,
  javascript: 63,
  python: 71,
  sql: 82,
};

const LANGUAGES = Object.keys(WANDBOX_RUNNERS);

// A container that failed to start is never the student's code failing.
function isRunnerFailure(run) {
  const text = `${run?.compilerMessage || ''}\n${run?.programError || ''}`;
  return /OCI runtime error|crun:|runc:|Resource temporarily unavailable|cannot allocate memory|failed to (create|start|run) (container|process)|no space left on device/i.test(
    text,
  );
}

async function runWandbox({ language, code, stdin, timeLimitMs }) {
  const compiler = WANDBOX_RUNNERS[language];
  if (!compiler) throw new Error('unsupported_language');
  const started = Date.now();
  const res = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler, code, stdin: stdin || '', save: false }),
    signal: AbortSignal.timeout(Math.max(timeLimitMs * 5, 18000)),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'rate_limited' : `wandbox_${res.status}`);
  const detail = await res.json();
  const compileError = Boolean(String(detail.compiler_error || '').trim());
  return {
    stdout: String(detail.program_output || ''),
    compileError,
    compilerMessage: String(detail.compiler_error || '').slice(0, 4000),
    programError: String(detail.program_error || '').slice(0, 4000),
    status: String(detail.status ?? '').trim(),
    signal: String(detail.signal || ''),
    ms: Date.now() - started,
    provider: 'wandbox',
  };
}

async function runJudge0({ language, code, stdin, timeLimitMs }) {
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
      cpu_time_limit: Math.min(Math.max(timeLimitMs / 1000, 1), 10),
    }),
    signal: AbortSignal.timeout(Math.max(timeLimitMs * 5, 20000)),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'rate_limited' : `judge0_${res.status}`);
  const detail = await res.json();
  const statusId = Number(detail.status?.id ?? 0);
  const compileError = statusId === 6 || Boolean(String(detail.compile_output || '').trim());
  const timedOut = statusId === 5;
  return {
    stdout: String(detail.stdout || ''),
    compileError,
    compilerMessage: String(detail.compile_output || '').slice(0, 4000),
    programError: String(detail.stderr || detail.message || '').slice(0, 4000),
    status: statusId === 3 ? '0' : timedOut ? '124' : compileError ? '0' : '1',
    signal: timedOut ? 'SIGKILL' : '',
    ms: Date.now() - started,
    provider: 'judge0',
  };
}

// Tries both sandboxes; only throws when neither could run the program at all.
async function runProgram({ language, code, stdin = '', timeLimitMs = 4000 }) {
  const reasons = [];
  // Judge0 answers in about a second per compile, Wandbox takes several: it is
  // asked first and Wandbox only takes over when it is unavailable.
  for (const provider of [runJudge0, runWandbox]) {
    try {
      const run = await provider({ language, code, stdin, timeLimitMs });
      if (isRunnerFailure(run)) {
        reasons.push(`${run.provider}_sandbox_failed`);
        continue;
      }
      return run;
    } catch (error) {
      reasons.push(String(error?.message || error));
    }
  }
  throw new Error(`runner_unavailable: ${reasons.join(' | ') || 'no provider answered'}`);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const language = String(body.language || '');
    const code = String(body.code || '');
    const stdin = String(body.stdin || '');

    if (!LANGUAGES.includes(language)) {
      return Response.json({ error: 'unsupported_language' }, { status: 400 });
    }
    if (!code.trim()) return Response.json({ error: 'code_required' }, { status: 400 });
    if (code.length > 60000) return Response.json({ error: 'code_too_large' }, { status: 400 });

    const timeLimitMs = Number(body.time_limit_ms) || 4000;
    const inputs = Array.isArray(body.inputs) ? body.inputs.slice(0, 20) : null;

    const runOne = async (input) => {
      try {
        const run = await runProgram({ language, code, stdin: input || '', timeLimitMs });
        return {
          stdout: run.stdout,
          stderr: run.compileError ? run.compilerMessage : run.programError,
          compile_message: run.compilerMessage,
          program_error: run.programError,
          compile_error: run.compileError,
          exit_code: run.status === '' ? (run.signal ? 137 : 0) : Number(run.status) || 0,
          signal: run.signal,
          time_ms: run.ms,
          provider: run.provider,
        };
      } catch (error) {
        console.log('codeRunner: no sandbox answered —', String(error?.message || error));
        return { error: 'runner_unavailable' };
      }
    };

    // A judge sends every case at once: one round trip, four runs in flight.
    if (inputs) {
      const results = [];
      for (let start = 0; start < inputs.length; start += 6) {
        const batch = await Promise.all(inputs.slice(start, start + 6).map((input) => runOne(input)));
        results.push(...batch);
      }
      return Response.json({ results });
    }

    const single = await runOne(stdin);
    if (single.error) {
      return Response.json(
        { error: 'runner_unavailable', message: 'The execution service is busy right now. Try again in a moment.' },
        { status: 503 },
      );
    }
    return Response.json(single);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}