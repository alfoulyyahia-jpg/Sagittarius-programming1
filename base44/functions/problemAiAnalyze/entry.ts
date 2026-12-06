import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const SCHEMA = {
  type: 'object',
  properties: {
    expected_algorithm: { type: 'string' },
    time_complexity: { type: 'string' },
    space_complexity: { type: 'string' },
    suggested_constraints: { type: 'string' },
    edge_cases: { type: 'array', items: { type: 'string' } },
    suggested_tests: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          input: { type: 'string' },
          expected_output: { type: 'string' },
          reasoning: { type: 'string' },
        },
        required: ['input', 'expected_output', 'reasoning'],
      },
    },
    solution_approach: { type: 'string' },
    difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
    caveats: { type: 'string' },
  },
  required: ['expected_algorithm', 'time_complexity', 'space_complexity', 'suggested_constraints', 'edge_cases', 'suggested_tests', 'solution_approach', 'difficulty'],
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const problemId = String(body.problem_id || '');
    if (!problemId) return Response.json({ error: 'problem_id is required' }, { status: 400 });

    const problem = await base44.entities.Problem.get(problemId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!problem) return Response.json({ error: 'Problem not found' }, { status: 404 });
    if (!problem.statement) return Response.json({ error: 'Add the problem statement first' }, { status: 400 });

    const prompt = `You are helping a teacher on the SAGITTARIUS judge prepare a problem. You are NOT the judge: nothing you write is used to score students.

Title: ${problem.title}
Language: ${problem.language}
Statement:
${String(problem.statement).slice(0, 4000)}

Input format: ${problem.input_format || 'not specified'}
Output format: ${problem.output_format || 'not specified'}
Constraints: ${problem.constraints || 'not specified'}
Samples: ${JSON.stringify(problem.samples || []).slice(0, 1500)}

Suggest: the intended algorithm, expected time and space complexity, realistic constraints that make the intended solution pass, likely edge cases, a solution outline, and a difficulty band.
Also propose at most 6 additional test cases as input/expected_output pairs. You must be honest: these are unverified suggestions the teacher has to review by running a known-correct solution. In "caveats" state clearly that the tests are unverified and that you cannot guarantee correctness.`;

    const analysis = await base44.asServiceRole.integrations.Core.InvokeLLM({ prompt, response_json_schema: SCHEMA });

    const payload = {
      ...analysis,
      reviewed: false,
      generated_at: new Date().toISOString(),
    };
    await base44.entities.Problem.update(problemId, { ai_analysis: payload });

    return Response.json({ analysis: payload });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}