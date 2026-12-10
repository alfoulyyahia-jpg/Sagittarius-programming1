import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Globe2, Target, BrainCircuit, Languages, Cpu, Gavel, Mic, ShieldCheck, ScanSearch, Route,
} from 'lucide-react';

const PILLARS = [
  {
    icon: BrainCircuit,
    code: 'adaptive_scaffolding',
    title: 'التدريس التكيفي عند ٣ أخطاء',
    body: 'عدّاد أخطاء التشغيل يرصد التعثر المتتالي، وعند الخطأ الثالث يفتح المساعد طبقة توجيه تدريجي (Scaffolding) تشرح لا تحل: أين الخطأ، ولماذا، وما الخطوة التالية.',
  },
  {
    icon: Languages,
    code: 'multilingual_context',
    title: 'ربط السياق متعدد اللغات',
    body: 'كل استدعاء للذكاء الاصطناعي يحمل اللغة النشطة للمنصة (عربية، مصرية، ألمانية، فرنسية)، فيأتي الشرح بنفس اللغة مع اتجاه كتابة سليم RTL/LTR.',
  },
  {
    icon: Cpu,
    code: 'compiler_isolation',
    title: 'عزل التشغيل الفوري',
    body: 'المحرر ومنطقة المخرجات معزولان عن الترجمة الآلية وعن أي تداخل لغوي، فيبقى الكود والرموز كما كُتبت تماماً أثناء تبديل لغة الواجهة.',
  },
  {
    icon: Gavel,
    code: 'semantic_grading',
    title: 'التقييم الدلالي للكويزات',
    body: 'أسئلة الإجابة النصية لا تُصحح بمطابقة حرفية، بل يقيس المحرك الدلالي مطابقة المعنى للمفتاح النموذجي، ثم يمنح ٧٠٪ كحد نجاح.',
  },
  {
    icon: Mic,
    code: 'web_speech_parsing',
    title: 'البرمجة بدون يدين',
    body: 'تحليل صوتي متعدد اللغات يحوّل الأوامر المنطوقة إلى أكواد جاهزة داخل المحرر، مع دعم اللهجة المصرية والألمانية والفرنسية.',
  },
];

const SECURITY = [
  {
    icon: Route,
    title: 'بوابات مسارات تُخفي بوابة الإدارة',
    body: 'مسار لوحة التحكم محمي ببوابة تُقارن بريد الجلسة بقائمة المدراء المعتمدين، وغير المصرح له يرى صفحة 404 فقط دون أي إشارة لوجود بوابة إدارة.',
  },
  {
    icon: ScanSearch,
    title: 'فحص أمني آلي للملفات',
    body: 'كل مرفق في المنتدى يمر على فحص ذكاء اصطناعي لحظي قبل النشر؛ المحتوى المشبوه أو الخطير يُرفض، والبريد والكود يُفحصان قبل أن يصلا لباقي الطلاب.',
  },
];

export default function ProjectOverview() {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
          <Target className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary font-mono notranslate" translate="no">
            About SAGITTARIUS — Project Overview
          </p>
          <h2 className="text-xl font-bold">شرح المشروع بالكامل</h2>
        </div>
        <Badge variant="outline" className="gap-1 mr-auto">
          <Globe2 className="w-3 h-3" /> منصة تعليمية متكاملة
        </Badge>
      </div>

      <Card className="p-5 bg-gradient-to-br from-primary/5 via-card to-card border-primary/15">
        <p className="text-sm leading-7 text-muted-foreground">
          <strong className="text-foreground">SAGITTARIUS</strong> منصة تعليم برمجة تفاعلية تجمع محرر تنفيذ فوري، ومساعد
          ذكاء اصطناعي مدرّب على شرح الأخطاء، وكويزات بتصحيح دلالي، ومجتمع نقاش محمي بفحص أمني آلي — كل ذلك داخل واجهة
          واحدة تعمل بأربع لغات ولهجة مصرية، ومبنية لتكون بوابة الطالب الأولى من أول سطر كود حتى شهادة الإتمام.
        </p>
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold font-mono notranslate" translate="no">
          <span className="text-primary">01</span> ENGINEERING GOALS — الأهداف الهندسية
        </h3>
        <p className="text-sm leading-7 text-muted-foreground">
          الهدف الأساسي هو <strong className="text-foreground">إتاحة تعلم البرمجة للجميع</strong> بغض النظر عن الجهاز أو
          اللغة أو القدرة المالية: محتوى منظّم في مسارات واضحة، محرر يعمل من المتصفح دون تثبيت أي بيئة تطوير، ومحتوى
          يشرح المفاهيم بلغة الطالب نفسها. المنصة تقيس تقدّم الطالب درساً بدرس، تحفظ مشاريعه ودفاتره، وتفتح له مسار
          الشهادة عندما يجتاز تقييمات المسار.
        </p>
      </Card>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold font-mono notranslate" translate="no">
          <span className="text-primary">02</span> INNOVATION PILLARS — ركائز الابتكار
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PILLARS.map((pillar, index) => (
            <Card key={pillar.code} className="p-4 space-y-2 hover:border-primary/30 transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <pillar.icon className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight">{pillar.title}</p>
                  <p className="text-[10px] font-mono text-muted-foreground notranslate" translate="no">
                    {String(index + 1).padStart(2, '0')} · {pillar.code}
                  </p>
                </div>
              </div>
              <p className="text-xs leading-6 text-muted-foreground">{pillar.body}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold font-mono notranslate" translate="no">
          <span className="text-primary">03</span> SECURITY ARCHITECTURE — هندسة الأمان
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SECURITY.map((layer) => (
            <Card key={layer.title} className="p-4 space-y-2 border-[hsl(160_84%_39%/0.25)] bg-[hsl(160_84%_39%/0.04)]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
                <p className="text-sm font-semibold leading-tight">{layer.title}</p>
              </div>
              <p className="text-xs leading-6 text-muted-foreground">{layer.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}