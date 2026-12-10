import { base44 } from '@/api/base44Client';

export const PASS_SCORE = 70;

const LANG_NAMES = {
  en: 'English',
  ar: 'Arabic',
  eg: 'Egyptian Arabic',
  de: 'German',
  fr: 'French',
};

/**
 * Semantic grading for free-text quiz answers.
 * Scores conceptual closeness 0–100 and accepts casual / dialect phrasing.
 */
export async function gradeTextAnswer({ prompt, modelAnswer, answer, uiLang = 'en' }) {
  if (!answer?.trim()) return { score: 0, feedback: '', correct: false };

  const targetLang = LANG_NAMES[uiLang] || 'English';
  const res = await base44.integrations.Core.InvokeLLM({
    prompt: `You are a semantic grading engine for a programming quiz.

Question: ${prompt}
Model answer: ${modelAnswer}
Student answer: ${answer}

Rate the structural or conceptual closeness of the student's answer to the model answer from 0 to 100.
Accept casual phrasing, synonyms and localized dialect (e.g. Egyptian Arabic) as long as the concept is right.
Write the short feedback in ${targetLang}.

Respond only with the JSON object.`,
    response_json_schema: {
      type: 'object',
      properties: {
        score: { type: 'number' },
        feedback: { type: 'string' },
      },
      required: ['score', 'feedback'],
    },
  });

  const score = Math.max(0, Math.min(100, Math.round(Number(res.score) || 0)));
  return { score, feedback: res.feedback || '', correct: score >= PASS_SCORE };
}