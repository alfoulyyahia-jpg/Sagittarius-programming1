import React, { useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Award, Download, Loader2, CheckCircle, XCircle, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { jsPDF } from 'jspdf';
import confetti from 'canvas-confetti';
import { PASS_SCORE } from '@/lib/quizGrading';
import { format } from 'date-fns';

function buildTrackingId() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CERT-EGY-${stamp}-${rand}`;
}

export default function CertificatePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: lessons = [] } = useQuery({
    queryKey: ['certLessons'],
    queryFn: () => base44.entities.Lesson.list('-created_date', 500),
  });

  const { data: progress = [] } = useQuery({
    queryKey: ['certProgress', user?.email],
    queryFn: () => base44.entities.UserProgress.filter({ created_by: user?.email }, '-created_date', 1000),
    enabled: !!user,
  });

  const { data: quizzes = [] } = useQuery({
    queryKey: ['certQuizzes'],
    queryFn: () => base44.entities.Quiz.list('-created_date', 100),
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['certAttempts', user?.email],
    queryFn: () => base44.entities.QuizAttempt.filter({ created_by: user?.email }, '-created_date', 500),
    enabled: !!user,
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ['certificates', user?.email],
    queryFn: () => base44.entities.Certificate.filter({ created_by: user?.email }, '-created_date', 20),
    enabled: !!user,
  });

  const certificate = certificates[0];

  const stats = useMemo(() => {
    const lessonTotal = lessons.filter((l) => l.content_type === 'lesson').length;
    const passedAttempts = attempts.filter((a) => a.passed);
    const quizIds = quizzes.map((q) => q.id);
    const bestScores = quizIds
      .map((qid) => {
        const scores = attempts.filter((a) => a.quiz_id === qid).map((a) => Number(a.score) || 0);
        return scores.length ? Math.max(...scores) : null;
      })
      .filter((s) => s !== null);
    const average = bestScores.length ? Math.round(bestScores.reduce((a, b) => a + b, 0) / bestScores.length) : 0;
    const quizzesDone = quizIds.length > 0 && quizIds.every((qid) => passedAttempts.some((a) => a.quiz_id === qid));
    const lessonsDone = lessonTotal > 0 && progress.length >= lessonTotal;
    return {
      lessonTotal,
      completedLessons: progress.length,
      lessonsDone,
      quizTotal: quizzes.length,
      quizzesDone,
      average,
      eligible: lessonsDone && quizzesDone,
    };
  }, [lessons, progress, quizzes, attempts]);

  const issue = useMutation({
    mutationFn: () => base44.entities.Certificate.create({
      student_name: user?.full_name || user?.email || 'Student',
      student_email: user?.email,
      track_title: 'SAGITTARIUS Full Track',
      average_score: stats.average,
      tracking_id: buildTrackingId(),
      issued_date: new Date().toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificates', user?.email] });
      confetti({ particleCount: 160, spread: 90, origin: { y: 0.6 } });
    },
  });

  const download = (cert) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, 297, 210, 'F');
    doc.setDrawColor(0, 123, 255);
    doc.setLineWidth(1.4);
    doc.rect(12, 12, 273, 186);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(30);
    doc.text('SAGITTARIUS', 148.5, 45, { align: 'center' });
    doc.setFontSize(16);
    doc.setTextColor(0, 123, 255);
    doc.text('CERTIFICATE OF COMPLETION', 148.5, 60, { align: 'center' });

    doc.setTextColor(230, 235, 245);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('This certificate is proudly presented to', 148.5, 82, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(26);
    doc.setTextColor(255, 255, 255);
    doc.text(cert.student_name || 'Student', 148.5, 100, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(230, 235, 245);
    doc.text(`for completing all lessons and scoring ${cert.average_score ?? 0}% across the associated quizzes`, 148.5, 118, { align: 'center' });

    doc.setFontSize(11);
    doc.setTextColor(160, 174, 192);
    doc.text(`Issued: ${cert.issued_date ? format(new Date(cert.issued_date), 'MMMM d, yyyy') : format(new Date(), 'MMMM d, yyyy')}`, 40, 168);
    doc.text(`Tracking ID: ${cert.tracking_id}`, 40, 177);
    doc.text('Verify authenticity with the tracking ID above.', 257, 177, { align: 'right' });

    doc.save(`SAGITTARIUS-Certificate-${cert.tracking_id}.pdf`);
    confetti({ particleCount: 90, spread: 60, origin: { y: 0.7 } });
  };

  const checks = [
    { label: `إكمال كل الدروس (${stats.completedLessons}/${stats.lessonTotal})`, done: stats.lessonsDone },
    { label: `النجاح في كل الكويزات (${PASS_SCORE}%+)`, done: stats.quizzesDone },
    { label: `المتوسط العام ${stats.average}%`, done: stats.average >= PASS_SCORE },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
        <Award className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">شهادة الإتمام</h1>
      </motion.div>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">شروط الاستحقاق</h2>
        {checks.map((c) => (
          <div key={c.label} className="flex items-center gap-2 text-sm">
            {c.done ? <CheckCircle className="w-4 h-4 text-accent" /> : <XCircle className="w-4 h-4 text-muted-foreground" />}
            <span className={c.done ? '' : 'text-muted-foreground'}>{c.label}</span>
          </div>
        ))}
      </Card>

      {certificate ? (
        <Card className="p-6 space-y-4 border-primary/30">
          <Badge className="gap-1 bg-accent/15 text-accent border-0"><ShieldCheck className="w-3 h-3" /> موثّقة</Badge>
          <div className="text-center space-y-1">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">SAGITTARIUS</p>
            <h2 className="text-xl font-bold">{certificate.student_name}</h2>
            <p className="text-sm text-muted-foreground">أكملت المسار بتقدير {certificate.average_score}%</p>
            <p className="font-mono text-xs text-primary mt-2">{certificate.tracking_id}</p>
          </div>
          <Button className="w-full gap-2" onClick={() => download(certificate)}>
            <Download className="w-4 h-4" /> تحميل PDF
          </Button>
        </Card>
      ) : (
        <Card className="p-6 text-center space-y-3">
          <Award className="w-10 h-10 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {stats.eligible ? 'كل الشروط مكتملة — أصدر شهادتك الآن.' : 'أكمل الدروس والكويزات لفتح الشهادة.'}
          </p>
          <Button
            disabled={!stats.eligible || issue.isPending}
            onClick={() => issue.mutate()}
            className="gap-2"
          >
            {issue.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
            إصدار الشهادة
          </Button>
        </Card>
      )}
    </div>
  );
}