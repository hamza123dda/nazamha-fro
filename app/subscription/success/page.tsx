import type { Metadata } from "next";
import Link from "next/link";
import { Check, CheckCircle2, GraduationCap, LifeBuoy, LogIn, Mail, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: { absolute: "تم الاشتراك بنجاح | نظامها" },
  description: "شكرًا لاشتراكك في نظامها. ستصلك تفاصيل اشتراكك وخطوات تفعيل حسابك على بريدك الإلكتروني.",
  robots: { index: false, follow: false },
};

const nextSteps = [
  {
    title: "راجع بريدك الإلكتروني",
    description: "ستصلك رسالة على البريد الذي استخدمته أثناء الدفع، تتضمن تفاصيل اشتراكك والخطوات التالية.",
  },
  {
    title: "أكمل تفعيل حسابك",
    description: "اتبع التعليمات الموجودة في الرسالة لتجهيز حسابك أو ربط الاشتراك بحسابك الحالي.",
  },
  {
    title: "ابدأ رحلتك مع نظامها",
    description: "بعد اكتمال التفعيل، سجّل الدخول وابدأ تنظيم طلابك ومجموعاتك من مكان واحد.",
  },
];

// A standalone checkout return page. Account activation is handled separately.
export default function SubscriptionSuccessPage() {
  return (
    <main dir="rtl" className="relative isolate flex min-h-svh flex-col overflow-hidden bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.14),transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 bottom-0 -z-10 h-96 w-96 rounded-full bg-emerald-500/5 blur-3xl" />

      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
        <Link href="/landing" aria-label="نظامها — الصفحة الرئيسية" className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
          <span className="flex size-11 items-center justify-center rounded-2xl border border-teal-400/20 bg-teal-400/10 text-teal-300">
            <GraduationCap aria-hidden="true" className="size-6" />
          </span>
          <span className="text-xl font-black tracking-tight text-white">نظامها<span className="text-teal-400">.</span></span>
        </Link>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-sm text-emerald-300">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          اكتمل الاشتراك
        </span>
      </header>

      <div className="mx-auto my-10 w-full max-w-3xl flex-1 sm:my-14">
        <section aria-labelledby="success-title" className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl shadow-black/20">
          <div aria-hidden="true" className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-400/70 to-transparent" />
          <div className="px-5 pb-8 pt-10 text-center sm:px-12 sm:pt-12">
            <div className="relative mx-auto mb-7 flex size-24 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/5">
              <span className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-teal-300 to-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20">
                <Check aria-hidden="true" className="size-9" strokeWidth={3} />
              </span>
              <Sparkles aria-hidden="true" className="absolute -left-2 top-1 size-5 text-teal-300" />
            </div>
            <p className="mb-3 text-sm font-semibold text-teal-300">خطوة جديدة نحو يوم أكثر تنظيمًا</p>
            <h1 id="success-title" className="text-3xl font-black leading-tight text-white sm:text-4xl">تم اشتراكك بنجاح!</h1>
            <p className="mx-auto mt-4 max-w-lg text-base leading-8 text-slate-300">شكرًا لانضمامك إلى نظامها. سعداء بثقتك، ونتطلع إلى أن نكون جزءًا من نجاحك في إدارة طلابك ومجموعاتك.</p>

            <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-teal-400/20 bg-teal-400/5 p-5 sm:flex-row sm:items-start sm:text-right">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300">
                <Mail aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-teal-100">تفاصيل اشتراكك في طريقها إلى بريدك</h2>
                <p className="mt-1 text-base leading-7 text-slate-300">ستصلك رسالة تأكيد تحتوي على تفاصيل الاشتراك وتعليمات تفعيل حسابك على البريد الإلكتروني الذي سجلته أثناء الدفع.</p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 px-5 py-8 sm:px-12">
            <h2 className="mb-6 text-lg font-bold text-white">ماذا بعد الاشتراك؟</h2>
            <ol className="space-y-6">
              {nextSteps.map((step) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border border-teal-400/20 bg-teal-400/10 text-teal-300">
                    <Check aria-hidden="true" className="size-3.5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-100">{step.title}</h3>
                    <p className="mt-1 text-base leading-7 text-slate-400">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-7 rounded-xl bg-slate-800/60 px-4 py-3 text-sm leading-7 text-slate-400">لم تجد الرسالة؟ راجع مجلد الرسائل غير المرغوب فيها (Spam)، وتأكد من مراجعة البريد المستخدم أثناء الدفع. إذا احتجت إلى مساعدة، يسعدنا تواصلك مع الدعم.</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link href="/teacher/login" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-base font-bold text-slate-950 transition-colors hover:bg-teal-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
                <LogIn aria-hidden="true" className="size-5" />
                تسجيل الدخول
              </Link>
              <a href="mailto:alihyden@pm.me?subject=استفسار%20عن%20تفعيل%20اشتراك%20نظامها" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-5 py-3 text-base font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
                <LifeBuoy aria-hidden="true" className="size-5" />
                تواصل مع الدعم
              </a>
            </div>
          </div>
        </section>
        <p className="mt-6 text-center text-sm leading-7 text-slate-400">احتفظ بإيصال الدفع في بريدك للرجوع إليه عند الحاجة.</p>
      </div>

      <footer className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-slate-500">
        <span>نظامها — مساحة أهدأ لإدارة يومك التعليمي</span>
        <Link href="/landing" className="rounded transition-colors hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">العودة للرئيسية</Link>
      </footer>
    </main>
  );
}
