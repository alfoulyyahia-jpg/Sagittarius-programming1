import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Public check: the tracking ID is the only thing a visitor supplies, and the
// response is limited to what is printed on the certificate itself.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const trackingId = String(body.tracking_id || '').trim();
    if (!trackingId) return Response.json({ valid: false, message: 'tracking_id is required' }, { status: 400 });

    const matches = await base44.asServiceRole.entities.Certificate.filter({ tracking_id: trackingId });
    if (!matches.length) return Response.json({ valid: false });

    const cert = matches[0];
    return Response.json({
      valid: true,
      certificate: {
        student_name: cert.student_name,
        course_title: cert.track_title,
        language: cert.language || '',
        result_status: cert.result_status || '',
        average_score: cert.average_score ?? null,
        issued_date: cert.issued_date,
        tracking_id: cert.tracking_id,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}