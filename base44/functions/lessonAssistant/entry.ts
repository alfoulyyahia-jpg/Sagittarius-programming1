import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const LANG_NAME = {
  en: 'English',
  ar: 'Arabic',
  eg: 'Egyptian Arabic',
  de: 'German',
  fr: 'French',
};

function buildPrompt({ context, language, transcript, message, lessonLanguage }) {
  return `You are the SAGITTARIUS lesson tutor for one specific lesson. The block below is the student's actual lesson material, retrieved from the database.

<lesson_material>
${context}
</lesson_material>

The student's question is the last line of this prompt. Answer that question and nothing else.

Rules:
- Your first sentence answers the question that was asked. Never open with an introduction, a greeting, a summary of the lesson, or a generic definition.
- Accuracy first: never invent lesson content, syntax, outputs, or facts, and never claim the lesson says something it does not. If you are not sure, say plainly what you are unsure about.
- Answer from the lesson material above. If the material does not cover it, say so in one sentence, then give the closest related idea the lesson does contain.
- If the question is unrelated to this lesson or to programming, say so in one sentence and bring the student back to the lesson topic. Do not answer unrelated questions.
- Explain step by step, in the order the student needs it, and use short ${lessonLanguage} code examples that match the lesson. Code stays exactly as written, never translated.
- For an exercise or problem, give a hint and the reasoning first. Paste a full working solution only if the student shows their own attempt and still asks.
- When explaining an error, name the concept from the lesson that fixes it and show the corrected fragment only.
- Keep the answer as long as the question needs, without filler. No "as an AI" disclaimers.
- Reply in ${language}, in the same language as the question.

${transcript ? `Earlier in this conversation (build on it, do not repeat it):\n${transcript}\n` : ''}Student question: ${message}`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const lessonId = String(body.lesson_id || '');
    const message = String(body.message || '').trim();
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const language = LANG_NAME[String(body.language || 'en')] || 'English';
    const langCode = String(body.language || 'en').toLowerCase();
    const wantsArabic = langCode.startsWith('ar') || langCode.startsWith('eg');
    // The content language the tutor reads: Egyptian Arabic reads Arabic.
    const contentKey = ['ar', 'de', 'fr'].includes(langCode) ? langCode : wantsArabic ? 'ar' : 'en';

    if (!lessonId) return Response.json({ error: 'lesson_id is required' }, { status: 400 });
    if (!message) return Response.json({ error: 'message is required' }, { status: 400 });

    const lesson = await base44.entities.CourseLesson.get(lessonId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!lesson) return Response.json({ error: 'Lesson not found' }, { status: 404 });

    const [files, problems, course, videos] = await Promise.all([
      base44.entities.LessonFile.filter({ lesson_id: lessonId }).catch(() => []),
      base44.entities.Problem.filter({ lesson_id: lessonId, published: true }).catch(() => []),
      lesson.course_id
        ? base44.entities.Course.get(lesson.course_id).catch(() => null)
        : Promise.resolve(null),
      base44.entities.LessonVideo.filter({ lesson_id: lessonId }).catch(() => []),
    ]);

    // A lesson can be written in both languages: the tutor reads the version that
    // matches the student's interface and falls back to whatever exists.
    const pickForLang = (items) => {
      const matching = items.filter((item) => (item.language || 'en') === contentKey);
      return matching.length ? matching : items;
    };
    const usedFiles = pickForLang(files);
    const usedVideos = pickForLang(videos);
    const pickText = (field) => {
      const own = contentKey === 'en' ? '' : lesson[`${field}_${contentKey}`] || '';
      return own || lesson[field] || (contentKey === 'ar' ? '' : lesson[`${field}_ar`] || '') || '';
    };

    const fileNotes = usedFiles
      .filter((f) => f.extracted_text)
      .map((f) => `### File: ${f.name}\n${String(f.extracted_text).slice(0, 2500)}`)
      .join('\n\n');

    const videoNotes = usedVideos
      .filter((v) => v.transcript || v.description)
      .map((v) => `### Lesson video: ${v.title}\n${String(v.transcript || v.description).slice(0, 2000)}`)
      .join('\n\n');

    const title = pickText('title');
    const summary = pickText('summary');
    const reading = pickText('reading');
    const transcriptText = pickText('transcript');
    const objectives =
      (contentKey === 'en' ? lesson.objectives : lesson[`objectives_${contentKey}`]) || lesson.objectives || [];

    const context = [
      `Course: ${course?.title || 'SAGITTARIUS course'} (${course?.language || lesson.course_id})`,
      `Lesson: ${title}`,
      summary ? `Summary: ${summary}` : '',
      Array.isArray(objectives) && objectives.length ? `Learning objectives:\n- ${objectives.join('\n- ')}` : '',
      lesson.ai_context ? `Lesson digest prepared for you:\n${String(lesson.ai_context).slice(0, 3000)}` : '',
      reading ? `Reading material:\n${String(reading).slice(0, 6000)}` : '',
      transcriptText ? `Video transcript:\n${String(transcriptText).slice(0, 2500)}` : '',
      videoNotes,
      fileNotes,
      problems.length
        ? `Practice problems in this lesson: ${problems.map((p) => `${p.title} (${p.difficulty})`).join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const hasMaterial = Boolean(reading || transcriptText || lesson.ai_context || fileNotes || videoNotes);
    if (!hasMaterial) return Response.json({ error: 'no_content', message: 'This lesson has no study material yet.' }, { status: 409 });

    const transcript = history
      .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${String(m.content || '').slice(0, 1200)}`)
      .join('\n');

    const lessonLanguage = course?.language || 'the language taught in this lesson';

    const ask = (material) =>
      base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: buildPrompt({ context: material, language, transcript, message, lessonLanguage }),
      });

    let reply = '';
    try {
      const res = await ask(context.slice(0, 14000));
      reply = typeof res === 'string' ? res : String(res?.response || '');
    } catch (firstError) {
      // A long prompt or a busy model: retry once with the core material only.
      try {
        const res = await ask(context.slice(0, 6000));
        reply = typeof res === 'string' ? res : String(res?.response || '');
      } catch (secondError) {
        const detail = String(secondError?.message || secondError);
        const busy = /limit|credit|quota|rate/i.test(detail);
        return Response.json(
          {
            error: busy ? 'ai_limit' : 'ai_unavailable',
            message: busy
              ? 'The AI quota for this workspace is used up right now. Try again once it renews.'
              : 'The assistant is temporarily unavailable. Send your question again.',
          },
          { status: 503 },
        );
      }
    }

    if (!reply.trim()) {
      return Response.json({ error: 'empty_reply', message: 'The assistant returned nothing. Send your question again.' }, { status: 503 });
    }

    return Response.json({ reply, context_sources: { files: fileNotes ? files.length : 0, problems: problems.length } });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}