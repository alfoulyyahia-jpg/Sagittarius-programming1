import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_CASES = 20;
const SUPPORTED_LANGUAGES = ['c', 'cpp', 'csharp', 'python', 'javascript', 'sql'];

function normalise(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n+$/g, '');
}

// Tolerant pass: same line structure and indentation, runs of spaces inside a
// line collapsed. "1   2" and "1 2" are the same answer; an indented line is
// still different from a flat one.
function normaliseLoose(text) {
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
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Spacing alone never fails a correct answer, and cases stored with the older
// strict pass keep working.
async function outputMatches(actual, expectedHash) {
  if (!expectedHash) return false;
  const [loose, strict] = await Promise.all([sha(normaliseLoose(actual)), sha(normalise(actual))]);
  return loose === expectedHash || strict === expectedHash;
}

function coachPrompt({ problem, language, verdict, stderr, passed, total, sourceCode }) {
  const outcome = verdict === 'accepted'
    ? `Every one of the ${total} test cases passed. The solution is correct.`
    : `The verdict is ${verdict.replace(/_/g, ' ')}: ${passed} of ${total} test cases passed, so the solution is NOT correct yet.`;

  return `You are a programming coach on the SAGITTARIUS platform. A student submitted ${language} code for the problem "${problem.title}".

Official judge result (final, do not question it): ${outcome}
${stderr ? `\nCompiler / runtime output from the judge:\n${stderr.slice(0, 1200)}\n` : ''}
The student's submitted code:
\`\`\`
${String(sourceCode || '').slice(0, 4000)}
\`\`\`

Problem statement:
${String(problem.statement || '').slice(0, 2000)}

Rules:
- The judge result above is the truth. Never contradict it: never say the code is broken or failing when every case passed, and never say it works when the verdict is not accepted.
- Base every claim on the submitted code and the judge output. Read the code and name the actual line or expression that causes the failure, quoting only a short fragment.
- If the code and the evidence do not show the cause, say what to check instead of asserting a cause.
- Never invent test inputs, expected outputs, error messages or case results you were not given.
- If every case passed: confirm in one sentence that all cases passed, name the idea the solution used correctly, then give one short suggestion for clearer or faster code. Do not mention errors or mistakes.
- If the verdict is not accepted: name the failure type in plain words, point at the real cause in the code, and give one concrete next step. Never paste a complete solution.
- 2 to 4 short sentences. No headings, no bullet lists, no filler.
- Write it in English, then repeat the same content in Arabic after the line "بالعربية:".`;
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
    if (!SUPPORTED_LANGUAGES.includes(language)) return Response.json({ error: 'unsupported_language' }, { status: 400 });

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

    // Every case is executed in one call: the runner compiles the program once
    // per case but runs them side by side, so a whole submission costs one round.
    const response = await base44.functions.invoke('codeRunner', {
      language,
      code: sourceCode,
      inputs: tests.map((test) => test.input || ''),
      time_limit_ms: Number(problem.time_limit_ms) || 4000,
    });
    const data = response?.data || {};
    const runs = Array.isArray(data.results) ? data.results : [];

    if (!runs.length || runs.some((run) => run.error)) {
      return Response.json(
        {
          status: 'judge_unavailable',
          error: data.error || 'runner_unavailable',
          message: 'The execution service is unavailable, so your code was not judged. Submit again in a moment.',
          passed_tests: 0,
          total_tests: 0,
        },
        { status: 503 },
      );
    }

    const detail = [];
    let passed = 0;
    let verdict = 'accepted';
    let totalMs = 0;
    let lastStderr = '';

    for (let i = 0; i < tests.length; i += 1) {
      const test = tests[i];
      const run = runs[i];
      totalMs += Number(run.time_ms) || 0;
      const stderr = run.compile_error ? String(run.compile_message || '') : String(run.program_error || '');
      if (stderr) lastStderr = stderr;

      let caseStatus = 'accepted';
      const exitCode = Number(run.exit_code);
      // The verdict uses the runner's own signal and exit code. Elapsed wall
      // time is never a verdict: it includes network and queue time.
      const timedOut =
        /killed|sigkill|sigterm|time ?limit|timed out/i.test(String(run.signal || '')) ||
        exitCode === 124 ||
        exitCode === 137 ||
        /time ?limit exceeded|timed out/i.test(String(run.program_error || ''));
      if (run.compile_error) caseStatus = 'compilation_error';
      else if (timedOut) caseStatus = 'time_limit';
      else if (Number.isFinite(exitCode) && exitCode !== 0) caseStatus = 'runtime_error';
      else if (!(await outputMatches(run.stdout, test.expected_hash))) caseStatus = 'wrong_answer';

      if (caseStatus === 'accepted') passed += 1;
      else if (verdict === 'accepted') verdict = caseStatus;

      const hidden = test.is_hidden !== false;
      detail.push({
        index: i + 1,
        label: test.label || `Case ${i + 1}`,
        hidden,
        status: caseStatus,
        time_ms: Number(run.time_ms) || 0,
        // Hidden cases never reveal their input or expected output.
        input: hidden ? null : test.input || '',
        stderr: caseStatus === 'accepted' ? '' : String(stderr).split('\n').slice(0, 10).join('\n'),
      });

      // A compile error stops the run: every later case would fail the same way.
      if (caseStatus === 'compilation_error') break;
    }

    const executed = detail.length;
    if (passed === executed && executed === tests.length) verdict = 'accepted';

    let aiFeedback = '';
    try {
      const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: coachPrompt({ problem, language, verdict, stderr: lastStderr, passed, total: executed, sourceCode }),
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
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}