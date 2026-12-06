import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const RUNNERS = {
  c: 'gcc-13.2.0-c',
  cpp: 'gcc-13.2.0',
  csharp: 'mono-6.12.0.199',
  python: 'cpython-3.12.7',
  javascript: 'nodejs-20.17.0',
  sql: 'sqlite-3.46.1',
};

const MAX_CASES = 20;

function normalise(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n+$/g, '');
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalise(text)));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function runCase(compiler, code, stdin, timeLimitMs) {
  const started = Date.now();
  const res = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler, code, stdin: stdin || '' }),
    signal: AbortSignal.timeout(Math.max(timeLimitMs * 6, 20000)),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'rate_limited' : `runner_${res.status}`);
  const detail = await res.json();
  return {
    stdout: String(detail.program_output || ''),
    compileError: Boolean(String(detail.compiler_error || '').trim()),
    compilerMessage: String(detail.compiler_error || '').slice(0, 4000),
    programError: String(detail.program_error || '').slice(0, 4000),
    status: String(detail.status ?? '').trim(),
    signal: String(detail.signal || ''),
    ms: Date.now() - started,
  };
}

function coachPrompt({ problem, language, verdict, stderr, passed, total }) {
  const base = `You are a programming coach on the SAGITTARIUS platform. A student submitted ${language} code for the problem "${problem.title}".
Verdict: ${verdict}. Test cases passed: ${passed} of ${total}.
Problem statement:
${String(problem.statement || '').slice(0, 2500)}
${stderr ? `\nCompiler / runtime output:\n${stderr.slice(0, 1500)}` : ''}

Write 2-4 short sentences: point at the likely cause using the evidence above, give one concrete hint, and mention the concept they should review. Never paste a complete solution. Never claim tests you did not see. Answer in English, then repeat in Arabic under the heading "بالعربية:".`;
  return base;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const problemId = String(body.problem_id || '');
    const language = String(body.language || '');
    const sourceCode = String(body.source_code || '');

    if (!problemId) return Response.json({ error: 'problem_id is required' }, { status: 400 });
    if (!sourceCode.trim()) return Response.json({ error: 'source_code is required' }, { status: 400 });
    if (!RUNNERS[language]) return Response.json({ error: 'unsupported_language' }, { status: 400 });

    const problem = await base44.entities.Problem.get(problemId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!problem) return Response.json({ error: 'Problem not found' }, { status: 404 });
    if (!problem.published) return Response.json({ error: 'Problem is not published' }, { status: 403 });

    const allowed = Array.isArray(problem.supported_languages) && problem.supported_languages.length
      ? problem.supported_languages
      : [problem.language].filter(Boolean);
    if (allowed.length && !allowed.includes(language)) {
      return Response.json({ error: 'language_not_allowed', allowed }, { status: 400 });
    }

    const { items: tests } = await base44.asServiceRole.entities.ProblemTest.filter(
      { problem_id: problemId },
      { sort: 'order', limit: MAX_CASES },
    );
    if (!tests.length) {
      return Response.json({ status: 'judge_unavailable', error: 'no_test_cases', message: 'No test cases are configured for this problem yet.' }, { status: 409 });
    }

    const timeLimitMs = Number(problem.time_limit_ms) || 4000;
    const detail = [];
    let passed = 0;
    let verdict = 'accepted';
    let totalMs = 0;
    let executed = 0;
    let lastStderr = '';

    for (let i = 0; i < tests.length; i += 1) {
      let run;
      try {
        run = await runCase(RUNNERS[language], sourceCode, tests[i].input || '', timeLimitMs);
      } catch (error) {
        // The runner itself is down or rate limited: nothing was judged.
        return Response.json(
          { status: 'judge_unavailable', error: String(error?.message || error), passed_tests: passed, total_tests: 0 },
          { status: 503 },
        );
      }
      executed += 1;
      totalMs += run.ms;
      lastStderr = run.compileError ? run.compilerMessage : run.programError;

      let caseStatus = 'accepted';
      if (run.compileError) caseStatus = 'compilation_error';
      else if (/killed|sigkill|sigterm/i.test(run.signal) || run.ms > timeLimitMs * 4) caseStatus = 'time_limit';
      else if (run.status !== '' && run.status !== '0') caseStatus = 'runtime_error';
      else if ((await sha256(run.stdout)) !== tests[i].expected_hash) caseStatus = 'wrong_answer';

      if (caseStatus === 'accepted') passed += 1;
      else if (verdict === 'accepted') verdict = caseStatus;

      const hidden = tests[i].is_hidden !== false;
      detail.push({
        index: i + 1,
        label: tests[i].label || `Case ${i + 1}`,
        hidden,
        status: caseStatus,
        time_ms: run.ms,
        // Hidden cases never reveal their input or expected output.
        input: hidden ? null : tests[i].input || '',
        stderr: caseStatus === 'accepted' ? '' : String(lastStderr).split('\n').slice(0, 10).join('\n'),
      });

      if (caseStatus === 'compilation_error') break;
    }

    if (passed === executed && executed === tests.length) verdict = 'accepted';

    let aiFeedback = '';
    try {
      const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: coachPrompt({ problem, language, verdict, stderr: lastStderr, passed, total: executed }),
      });
      aiFeedback = typeof res === 'string' ? res : String(res?.response || '');
    } catch (error) {
      aiFeedback = '';
    }

    const submission = await base44.entities.Submission.create({
      problem_id: problemId,
      problem_title: problem.title,
      course_id: problem.course_id || '',
      course_key: problem.course_key || '',
      lesson_id: problem.lesson_id || '',
      language,
      source_code: sourceCode.slice(0, 20000),
      status: verdict,
      passed_tests: passed,
      total_tests: executed,
      time_ms: totalMs,
      detail: { cases: detail },
      ai_feedback: aiFeedback,
    });

    return Response.json({
      submission_id: submission.id,
      status: verdict,
      passed_tests: passed,
      total_tests: executed,
      time_ms: totalMs,
      memory_kb: null,
      detail,
      ai_feedback: aiFeedback,
      judge: 'wandbox',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}