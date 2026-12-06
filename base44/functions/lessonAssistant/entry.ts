import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const LANG_NAME = { en: 'English', ar: 'Arabic', de: 'German', fr: 'French' };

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

    if (!lessonId) return Response.json({ error: 'lesson_id is required' }, { status: 400 });
    if (!message) return Response.json({ error: 'message is required' }, { status: 400 });

    const lesson = await base44.entities.CourseLesson.get(lessonId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!lesson) return Response.json({ error: 'Lesson not found' }, { status: 404 });

    const [files, problems, course, videos] = await Promise.all([
      base44.entities.LessonFile.filter({ lesson_id: lessonId }).catch(() => []),
      base44.entities.Problem.filter({ lesson_id: lessonId, published: true }).catch(() => []),
      base44.entities.Course.get(lesson.course_id).catch(() => null),
      base44.entities.LessonVideo.filter({ lesson_id: lessonId }).catch(() => []),
    ]);

    const fileNotes = files
      .filter((f) => f.extracted_text)
      .map((f) => `### File: ${f.name}\n${String(f.extracted_text).slice(0, 2500)}`)
      .join('\n\n');

    const videoNotes = videos
      .filter((v) => v.transcript || v.description)
      .map((v) => `### Lesson video: ${v.title}\n${String(v.transcript || v.description).slice(0, 2000)}`)
      .join('\n\n');

    const context = [
      `Course: ${course?.title || 'SAGITTARIUS course'} (${course?.language || lesson.course_id})`,
      `Lesson: ${lesson.title}`,
      lesson.summary ? `Summary: ${lesson.summary}` : '',
      Array.isArray(lesson.objectives) && lesson.objectives.length
        ? `Learning objectives:\n- ${lesson.objectives.join('\n- ')}`
        : '',
      lesson.ai_context ? `Lesson digest prepared for you:\n${String(lesson.ai_context).slice(0, 3000)}` : '',
      lesson.reading ? `Reading material:\n${String(lesson.reading).slice(0, 6000)}` : '',
      lesson.transcript ? `Video transcript:\n${String(lesson.transcript).slice(0, 2500)}` : '',
      videoNotes,
      fileNotes,
      problems.length
        ? `Practice problems in this lesson: ${problems.map((p) => `${p.title} (${p.difficulty})`).join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const hasMaterial = Boolean(lesson.reading || lesson.transcript || lesson.ai_context || fileNotes || videoNotes);
    if (!hasMaterial) return Response.json({ error: 'no_content', message: 'This lesson has no study material yet.' }, { status: 409 });

    const transcript = history
      .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${String(m.content || '').slice(0, 1200)}`)
      .join('\n');

    const prompt = `You are the SAGITTARIUS lesson tutor for one specific lesson. The block below is the student's actual lesson material, retrieved from the database.

<lesson_material>
${context.slice(0, 14000)}
</lesson_material>

Rules:
- Answer only from the lesson material above. If the material does not cover it, say so in one sentence, then offer the closest related idea from the lesson.
- If the question is unrelated to this lesson or to programming, say clearly that it is outside this lesson and bring the student back to the lesson topic.
- Explain step by step; use short code examples that match the lesson language.
- For exercises and problems, give a hint and the reasoning first. Do not paste a full working solution unless the student shows their own attempt and still asks.
- When explaining an error, name the concept from the lesson that fixes it.
- Never invent lesson content, and never claim the lesson says something it does not.
- Reply in ${language}.

${transcript ? `Earlier in this conversation:\n${transcript}\n` : ''}Student question: ${message}`;

    const res = await base44.asServiceRole.integrations.Core.InvokeLLM({ prompt });
    const reply = typeof res === 'string' ? res : String(res?.response || '');
    if (!reply.trim()) return Response.json({ error: 'empty_reply' }, { status: 502 });

    return Response.json({ reply, context_sources: { files: fileNotes ? files.length : 0, problems: problems.length } });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}