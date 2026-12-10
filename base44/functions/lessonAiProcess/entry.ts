import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const GAME_SCHEMA = {
  type: 'object',
  properties: {
    objectives_en: { type: 'array', items: { type: 'string' } },
    objectives_ar: { type: 'array', items: { type: 'string' } },
    digest: { type: 'string' },
    game: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        format: { type: 'string', enum: ['mcq', 'predict_output', 'find_error', 'match'] },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              prompt: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correct_index: { type: 'number' },
              explanation: { type: 'string' },
            },
            required: ['prompt', 'options', 'correct_index', 'explanation'],
          },
        },
      },
      required: ['title', 'format', 'questions'],
    },
  },
  required: ['objectives_en', 'objectives_ar', 'digest', 'game'],
};

export default async function (req) {
  const base44 = createClientFromRequest(req);
  let lessonId = '';
  try {
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    lessonId = String(body.lesson_id || '');
    if (!lessonId) return Response.json({ error: 'lesson_id is required' }, { status: 400 });

    const lesson = await base44.entities.CourseLesson.get(lessonId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!lesson) return Response.json({ error: 'Lesson not found' }, { status: 404 });

    await base44.asServiceRole.entities.CourseLesson.update(lessonId, { status: 'processing', ai_error: '' });

    // 1. Pull text out of the uploaded material. A file that cannot be read is
    // reported back to the administrator instead of being silently skipped.
    const files = await base44.asServiceRole.entities.LessonFile.filter({ lesson_id: lessonId });
    const [videos, problems] = await Promise.all([
      base44.asServiceRole.entities.LessonVideo.filter({ lesson_id: lessonId }).catch(() => []),
      base44.asServiceRole.entities.Problem.filter({ lesson_id: lessonId }).catch(() => []),
    ]);
    const fileReports = [];
    const extracted = [];

    for (const file of files.slice(0, 8)) {
      if (file.extracted_text && file.extraction_status === 'ok') {
        extracted.push(`### ${file.name}\n${String(file.extracted_text).slice(0, 3000)}`);
        fileReports.push({ name: file.name, status: 'ok' });
        continue;
      }
      try {
        const signed = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: file.file_uri, expires_in: 900 });
        const url = signed?.signed_url || signed?.url;
        if (!url) throw new Error('Could not create a signed URL for this file');
        const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
          prompt: 'Extract the complete readable text of this document. Return plain text only, keep headings and code blocks, no commentary. If the document has no readable text, return an empty string.',
          file_urls: [url],
        });
        const text = typeof res === 'string' ? res : String(res?.response || '');
        if (!text.trim()) throw new Error('The document returned no readable text');
        await base44.asServiceRole.entities.LessonFile.update(file.id, {
          extracted_text: text.slice(0, 20000),
          extraction_status: 'ok',
          extraction_error: '',
        });
        extracted.push(`### ${file.name}\n${text.slice(0, 3000)}`);
        fileReports.push({ name: file.name, status: 'ok' });
      } catch (error) {
        const message = String(error?.message || error).slice(0, 300);
        await base44.asServiceRole.entities.LessonFile.update(file.id, {
          extraction_status: 'failed',
          extraction_error: message,
        });
        fileReports.push({ name: file.name, status: 'failed', error: message });
      }
    }

    const material = [
      lesson.reading ? `Reading content:\n${String(lesson.reading).slice(0, 7000)}` : '',
      lesson.reading_ar ? `Reading content (Arabic):\n${String(lesson.reading_ar).slice(0, 7000)}` : '',
      lesson.transcript ? `Video transcript:\n${String(lesson.transcript).slice(0, 3000)}` : '',
      lesson.transcript_ar ? `Video transcript (Arabic):\n${String(lesson.transcript_ar).slice(0, 3000)}` : '',
      ...videos
        .filter((video) => video.transcript || video.description)
        .map((video) => `Video "${video.title}":\n${String(video.transcript || video.description).slice(0, 2000)}`),
      problems.length
        ? `Practice problems:\n${problems
            .map((problem) => `- ${problem.title}: ${String(problem.statement || '').slice(0, 700)}`)
            .join('\n')}`
        : '',
      ...extracted,
    ]
      .filter(Boolean)
      .join('\n\n');

    if (!material) {
      await base44.asServiceRole.entities.CourseLesson.update(lessonId, {
        status: 'failed',
        ai_error: 'No reading content, transcript or readable file was found for this lesson.',
      });
      return Response.json({ error: 'no_material', message: 'Add reading content, a transcript or an uploadable file first.', files: fileReports }, { status: 409 });
    }

    // 2. Objectives, a digest for the tutor, and a draft mini-game.
    const prompt = `You are an instructional designer preparing a lesson for the SAGITTARIUS programming platform.

<lesson>
Title: ${lesson.title}
${lesson.summary ? `Summary: ${lesson.summary}` : ''}
${material}
</lesson>

Produce:
- objectives_en: 3-5 concrete learning objectives in English, starting with an action verb.
- objectives_ar: the same objectives in clear Modern Standard Arabic.
- digest: a compact study note (max 1800 characters) that states the key definitions, syntax, one worked code example and the most common mistake, taken only from the material.
- game: one short interactive mini-game that tests exactly the concepts above. Choose the format that fits the material best ("mcq" for concept checks, "predict_output" for code reading, "find_error" for debugging, "match" for terminology). Give 6 questions. Each question has 4 options, exactly one correct answer, and an explanation that teaches why it is right. Never invent facts outside the material.`;

    const generated = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: GAME_SCHEMA,
    });

    const game = generated?.game || {};
    const questions = Array.isArray(game.questions) ? game.questions.filter((q) => Array.isArray(q.options) && q.options.length >= 2).slice(0, 8) : [];
    if (!questions.length) throw new Error('The AI did not return usable game questions');

    const existing = await base44.asServiceRole.entities.LessonGame.filter({ lesson_id: lessonId });
    const gamePayload = {
      lesson_id: lessonId,
      course_id: lesson.course_id,
      title: String(game.title || `${lesson.title} challenge`).slice(0, 160),
      format: ['mcq', 'predict_output', 'find_error', 'match'].includes(game.format) ? game.format : 'mcq',
      questions: questions.map((q) => ({
        prompt: String(q.prompt || '').slice(0, 600),
        options: q.options.slice(0, 4).map((o) => String(o).slice(0, 300)),
        correct_index: Math.max(0, Math.min(Number(q.correct_index) || 0, q.options.slice(0, 4).length - 1)),
        explanation: String(q.explanation || '').slice(0, 600),
      })),
      status: 'needs_review',
      ai_generated: true,
    };

    const savedGame = existing.length
      ? await base44.asServiceRole.entities.LessonGame.update(existing[0].id, gamePayload)
      : await base44.asServiceRole.entities.LessonGame.create(gamePayload);

    await base44.asServiceRole.entities.CourseLesson.update(lessonId, {
      objectives: Array.isArray(generated.objectives_en) ? generated.objectives_en.slice(0, 6) : [],
      objectives_ar: Array.isArray(generated.objectives_ar) ? generated.objectives_ar.slice(0, 6) : [],
      ai_context: String(generated.digest || '').slice(0, 4000),
      ai_ready: true,
      ai_error: '',
      status: 'needs_review',
    });

    return Response.json({ ok: true, game_id: savedGame.id, files: fileReports });
  } catch (error) {
    const message = String(error?.message || error).slice(0, 400);
    if (lessonId) {
      await base44.asServiceRole.entities.CourseLesson.update(lessonId, { status: 'failed', ai_error: message }).catch(() => null);
    }
    return Response.json({ error: 'ai_failed', message }, { status: 502 });
  }
}