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
    <main dir="rtl" className="relative isolate flex min-h-svh min-w-0 flex-col overflow-x-clip bg-slate-950 px-3 py-5 text-slate-100 [overflow-wrap:anywhere] sm:px-6 sm:py-8 lg:px-8 lg:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.14),transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 bottom-0 -z-10 h-96 w-96 rounded-full bg-emerald-500/5 blur-3xl" />

      <header className="mx-auto flex w-full min-w-0 max-w-4xl flex-wrap items-center justify-between gap-3">
        <Link href="/landing" aria-label="نظامها — الصفحة الرئيسية" className="inline-flex shrink-0 items-center gap-2 rounded-xl sm:gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl sm:size-11 border border-teal-400/20 bg-teal-400/10 text-teal-300">
            <GraduationCap aria-hidden="true" className="size-6" />
          </span>
          <span className="text-xl font-black tracking-tight text-white">نظامها<span className="text-teal-400">.</span></span>
        </Link>
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-sm text-emerald-300">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          اكتمل الاشتراك
        </span>
      </header>

      <div className="mx-auto my-6 w-full min-w-0 max-w-4xl flex-1 sm:my-10 lg:my-12">
        <section aria-labelledby="success-title" className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-800 sm:rounded-3xl bg-slate-900/80 shadow-2xl shadow-black/20">
          <div aria-hidden="true" className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-400/70 to-transparent" />
          <div className="px-4 pb-6 pt-7 text-center sm:px-8 sm:pb-8 sm:pt-10 lg:px-12 lg:pt-12">
            <div className="relative mx-auto mb-5 flex size-20 items-center sm:mb-7 sm:size-24 justify-center rounded-full border border-emerald-400/20 bg-emerald-400/5">
              <span className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-teal-300 to-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20">
                <Check aria-hidden="true" className="size-9" strokeWidth={3} />
              </span>
              <Sparkles aria-hidden="true" className="absolute -left-2 top-1 size-5 text-teal-300" />
            </div>
            <p className="mb-3 text-sm font-semibold text-teal-300">خطوة جديدة نحو يوم أكثر تنظيمًا</p>
            <h1 id="success-title" className="text-2xl font-black leading-snug text-white min-[375px]:text-3xl sm:text-4xl">تم اشتراكك بنجاح!</h1>
            <p className="mx-auto mt-3 max-w-lg text-base leading-7 sm:mt-4 sm:leading-8 text-slate-300">شكرًا لانضمامك إلى نظامها. سعداء بثقتك، ونتطلع إلى أن نكون جزءًا من نجاحك في إدارة طلابك ومجموعاتك.</p>

            <div className="mt-6 flex min-w-0 flex-col items-center gap-3 rounded-2xl border border-teal-400/20 bg-teal-400/5 p-4 sm:mt-8 sm:flex-row sm:items-start sm:gap-4 sm:p-5 sm:text-right">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300">
                <Mail aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold leading-7 text-teal-100 sm:text-lg">تفاصيل اشتراكك في طريقها إلى بريدك</h2>
                <p className="mt-1 text-base leading-7 text-slate-300">ستصلك رسالة تأكيد تحتوي على تفاصيل الاشتراك وتعليمات تفعيل حسابك على البريد الإلكتروني الذي سجلته أثناء الدفع.</p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 px-4 py-6 sm:px-8 sm:py-8 lg:px-12">
            <h2 className="mb-5 text-lg font-bold text-white sm:mb-6">ماذا بعد الاشتراك؟</h2>
            <ol className="grid min-w-0 gap-5 md:grid-cols-3 md:gap-6">
              {nextSteps.map((step) => (
                <li key={step.title} className="flex min-w-0 items-start gap-3 md:flex-col">
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border border-teal-400/20 bg-teal-400/10 text-teal-300">
                    <Check aria-hidden="true" className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-100">{step.title}</h3>
                    <p className="mt-1 text-base leading-7 text-slate-400">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 rounded-xl bg-slate-800/60 px-3 py-3 text-sm leading-7 sm:mt-7 sm:px-4 text-slate-400">لم تجد الرسالة؟ راجع مجلد الرسائل غير المرغوب فيها (Spam)، وتأكد من مراجعة البريد المستخدم أثناء الدفع. إذا احتجت إلى مساعدة، يسعدنا تواصلك مع الدعم.</p>
            <div className="mt-6 grid min-w-0 gap-3 sm:mt-7 sm:grid-cols-2">
              <Link href="/teacher/login" className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-base font-bold text-slate-950 transition-colors hover:bg-teal-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
                <LogIn aria-hidden="true" className="size-5" />
                تسجيل الدخول
              </Link>
              <a href="mailto:alihyden@pm.me?subject=استفسار%20عن%20تفعيل%20اشتراك%20نظامها" className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-5 py-3 text-base font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
                <LifeBuoy aria-hidden="true" className="size-5" />
                تواصل مع الدعم
              </a>
            </div>
          </div>
        </section>
        <p className="mx-auto mt-4 max-w-lg px-2 text-center text-sm leading-7 sm:mt-6 text-slate-400">احتفظ بإيصال الدفع في بريدك للرجوع إليه عند الحاجة.</p>
      </div>

      <footer className="mx-auto flex w-full min-w-0 max-w-4xl flex-col items-center justify-center gap-3 pb-[env(safe-area-inset-bottom)] text-center text-sm sm:flex-row sm:flex-wrap sm:gap-x-5 text-slate-500">
        <span>نظامها — مساحة أهدأ لإدارة يومك التعليمي</span>
        <Link href="/landing" className="rounded transition-colors hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">العودة للرئيسية</Link>
      </footer>
    </main>
  );
}
