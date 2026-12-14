"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Copy, CreditCard, RefreshCw, Search, X } from "lucide-react";
import { AuthService } from "@/lib/services/authService";
import { api } from "@/lib/apiClient";
import { formatDate } from "@/lib/adminDashboard";
import { allMatchingSubscriptions, EMPTY_SUBSCRIPTION_FILTERS, INTERVAL_LABELS, SUBSCRIPTION_LABELS, subscriptionAccountLabel, subscriptionMoney, subscriptionQuery, type AdminSubscription, type SubscriptionFilters, type SubscriptionListing } from "@/lib/adminSubscriptions";
import { buildSubscriptionsReport } from "@/lib/adminReports";
import AdminDialog from "../_components/AdminDialog";
import AdminReportButton from "../_components/AdminReportButton";

export default function AdminSubscriptionsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [filters, setFilters] = useState<SubscriptionFilters>(EMPTY_SUBSCRIPTION_FILTERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1), [limit, setLimit] = useState(10);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SubscriptionListing | null>(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<AdminSubscription | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const updateFilter = (key: keyof SubscriptionFilters, value: string) => {
    setPage(1); setFilters(previous => previous[key] === value ? previous : { ...previous, [key]: value });
  };
  useEffect(() => {
    if (authorized) return;
    let cancelled = false;
    setLoading(true); setError("");
    AuthService.getUser({ throwOnError: true }).then(user => {
      if (cancelled) return;
      if (!user?.is_super_admin) { router.replace(user?.is_admin ? "/admin" : "/admin/login"); return; }
      setAuthorized(true);
    }).catch(() => { if (!cancelled) { setError("تعذر الاتصال بالسيرفر للتحقق من صلاحيات الحساب. أعد المحاولة."); setLoading(false); } });
    return () => { cancelled = true; };
  }, [router, revision, authorized]);
  useEffect(() => {
    const timer = setTimeout(() => updateFilter("search", search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (!authorized) return;
    if (filters.from && filters.to && filters.from > filters.to) {
      setLoading(false); setError("تاريخ البداية يجب ألا يتجاوز تاريخ النهاية."); return;
    }
    let cancelled = false;
    setLoading(true); setError("");
    api.get<SubscriptionListing>(subscriptionQuery(filters, page, limit)).then(result => {
      if (cancelled) return;
      setData(result);
      if (result.page !== page) setPage(result.page);
    }).catch(failure => {
      if (!cancelled) setError(failure instanceof Error ? failure.message : "تعذر تحميل الاشتراكات.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [authorized, filters, page, limit, revision]);
  const reset = () => { setSearch(""); setFilters(EMPTY_SUBSCRIPTION_FILTERS); setPage(1); };
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); setCopyMessage("تم نسخ المرجع."); }
    catch { setCopyMessage("تعذر النسخ. يمكنك تحديد المرجع ونسخه يدويًا."); }
  };
  const number = (value: number | undefined) => value === undefined ? "—" : value.toLocaleString("ar-EG-u-nu-latn");
  const pendingSearch = search.trim() !== filters.search;
  const exportDisabled = !authorized || loading || pendingSearch || !data || !!error;

  return <div className="admin-dashboard admin-subscriptions" aria-busy={loading}>
    <header className="admin-page-header admin-dashboard-header"><div className="admin-page-title"><span className="admin-eyebrow"><CreditCard size={15} /> سجل الاشتراكات</span><h1>اشتراكات المنصة</h1><p className="admin-page-subtitle">متابعة اشتراكات Polar وحالة حسابات المدرسين، مع فصل واضح للبيانات التجريبية.</p></div><div className="admin-page-actions"><Link className="btn btn-secondary" href="/admin">لوحة التحكم</Link><AdminReportButton disabled={exportDisabled} getReport={async () => buildSubscriptionsReport(await allMatchingSubscriptions(filters, path => api.get<SubscriptionListing>(path)), filters)} /><button className="btn btn-secondary" disabled={!authorized || loading} onClick={() => setRevision(value => value + 1)}><RefreshCw size={15} className={loading ? "admin-spinning" : ""} />تحديث البيانات</button></div></header>
    {error && <div className="admin-notice admin-notice-error" role="alert"><AlertCircle size={20} /><p>{error}{data ? " النتائج المعروضة من آخر تحميل ناجح." : ""}</p><button className="btn btn-secondary" onClick={() => setRevision(value => value + 1)}>إعادة المحاولة</button></div>}
    <section className="admin-teacher-metrics" aria-label="إحصائيات الاشتراكات">{[
      { label: "السجلات المطابقة", value: data?.total }, { label: "اشتراكات نشطة", value: data?.stats.active?.count },
      { label: "بانتظار التأكيد", value: data?.stats.pending_verification?.count }, { label: "سجلات تجريبية", value: data?.sources.demo },
    ].map(metric => <div className="glass-panel" key={metric.label}><span>{metric.label}</span><strong>{number(data && metric.value === undefined ? 0 : metric.value)}</strong></div>)}</section>
    {data && data.sources.demo > 0 && <div className="admin-notice" role="status"><CreditCard size={18} /><p>المعروض يشمل {number(data.sources.demo)} اشتراكًا تجريبيًا. البيانات التجريبية لا تمثل دفعًا حقيقيًا، ولا تُستخدم لتفعيل حسابات مدفوعة.</p></div>}
    <section className="glass-panel panel-content admin-subscription-filters" aria-label="فلاتر الاشتراكات">
      <div className="admin-teacher-search"><Search size={17} /><input aria-label="البحث في الاشتراكات" maxLength={200} placeholder="اسم، بريد، كود المدرس أو مرجع الاشتراك…" value={search} onChange={event => setSearch(event.target.value)} />{search && <button aria-label="مسح البحث" onClick={() => setSearch("")}><X size={16} /></button>}</div>
      <div className="admin-subscription-filter-grid">
        <label>حالة الاشتراك<select aria-label="حالة الاشتراك" value={filters.status} onChange={event => updateFilter("status", event.target.value)}><option value="all">كل الحالات</option>{Object.entries(SUBSCRIPTION_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>مصدر البيانات<select aria-label="مصدر البيانات" value={filters.source} onChange={event => updateFilter("source", event.target.value)}><option value="all">حقيقي وتجريبي</option><option value="real">حقيقي فقط</option><option value="demo">تجريبي فقط</option></select></label>
        <label>تاريخ التسجيل من<input type="date" aria-label="تاريخ التسجيل من" value={filters.from} onInput={event => updateFilter("from", event.currentTarget.value)} onChange={event => updateFilter("from", event.target.value)} /></label>
        <label>تاريخ التسجيل إلى<input type="date" aria-label="تاريخ التسجيل إلى" value={filters.to} onInput={event => updateFilter("to", event.currentTarget.value)} onChange={event => updateFilter("to", event.target.value)} /></label>
        <button className="btn btn-secondary" onClick={reset}>مسح الفلاتر</button>
      </div>
    </section>
    {data && <section className="glass-panel panel-content admin-subscription-amounts"><div className="admin-section-heading"><div><h2>قيمة الاشتراكات النشطة المسجلة</h2><p>كل عملة وفترة فوترة ومصدر بشكل مستقل. هذه القيم ليست تقرير تحصيل أو إيصالات دفع.</p></div></div>{data.amounts.length ? <div className="admin-money-groups">{data.amounts.map(total => <div key={`${total.currency}:${total.billingInterval}:${total.isDemo}`}><span className="admin-status" data-status={total.isDemo ? "pending" : "active"}>{total.isDemo ? "تجريبي" : "حقيقي"}</span><strong>{subscriptionMoney(total.totalAmount, total.currency)}</strong><span>{INTERVAL_LABELS[total.billingInterval] || total.billingInterval} | {number(total.count)} اشتراك</span></div>)}</div> : <p className="admin-muted">لا توجد اشتراكات نشطة ضمن الفلاتر الحالية.</p>}</section>}
    <section className="glass-panel panel-content"><div className="admin-section-heading"><div><h2>تفاصيل الاشتراكات</h2><p>كل سجل في صف واحد. مرّر الجدول يمينًا ويسارًا لعرض بقية الأعمدة.</p></div><label className="admin-page-size">عدد الصفوف<select aria-label="عدد الصفوف" value={limit} onChange={event => { setPage(1); setLimit(Number(event.target.value)); }}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label></div>
      {loading || pendingSearch ? <p className="admin-chart-empty" role="status">جاري تحميل سجل الاشتراكات…</p> : !data?.subscriptions.length ? <div className="admin-table-empty"><CreditCard size={32} /><h3>{error ? "تعذر عرض الاشتراكات" : "لا توجد اشتراكات مطابقة"}</h3><p>{error ? "راجع رسالة الخطأ وحاول مرة أخرى." : "جرّب تغيير البحث أو الحالة أو مصدر البيانات."}</p><button className="btn btn-secondary" onClick={reset}>عرض كل الاشتراكات</button></div> : <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="جدول الاشتراكات"><table className="report-table admin-subscription-table"><thead><tr>{["مرجع الاشتراك", "المدرس", "البريد", "كود المدرس", "المنتج", "القيمة / الفوترة", "حالة الاشتراك", "حالة الحساب", "نهاية الفترة", "المصدر", "التفاصيل"].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>{data.subscriptions.map(subscription => <tr key={`${subscription.isDemo}:${subscription._id}`}>
        <td><code dir="ltr">{subscription.polarSubscriptionId || "—"}</code></td><td>{subscription.userId?.name || subscription.customerName || "—"}</td><td dir="ltr">{subscription.customerEmail}</td><td><code dir="ltr">{subscription.userId?.teacherCode || "—"}</code></td><td>{subscription.productName || "اشتراك نظامها"}</td><td className="admin-money">{subscriptionMoney(subscription.amount, subscription.currency)} / {INTERVAL_LABELS[subscription.billingInterval] || subscription.billingInterval}</td><td><span className="admin-status" data-status={["active", "trialing"].includes(subscription.status) ? "active" : ["pending_verification", "past_due", "incomplete"].includes(subscription.status) ? "pending" : "expired"}>{SUBSCRIPTION_LABELS[subscription.status] || subscription.status}</span></td><td>{subscriptionAccountLabel(subscription)}</td><td>{formatDate(subscription.currentPeriodEnd)}{subscription.cancelAtPeriodEnd ? " | يتوقف بنهاية الفترة" : ""}</td><td><span className="admin-status" data-status={subscription.isDemo ? "pending" : "active"}>{subscription.isDemo ? "تجريبي" : "حقيقي"}</span></td><td><button className="btn btn-secondary" aria-label={`تفاصيل ${subscription.polarSubscriptionId}`} onClick={() => setDetail(subscription)}>التفاصيل</button></td>
      </tr>)}</tbody></table></div>}
      {data && data.total > 0 && <div className="admin-table-pagination"><span>صفحة {number(page)} من {number(data.pages)} | {number(data.total)} سجل مطابق</span><div><button className="btn btn-secondary" disabled={loading || page <= 1} onClick={() => setPage(value => value - 1)}>السابق</button><button className="btn btn-secondary" disabled={loading || page >= data.pages} onClick={() => setPage(value => value + 1)}>التالي</button></div></div>}
    </section>
    {detail && <AdminDialog title="تفاصيل الاشتراك" subtitle={detail.polarSubscriptionId} onClose={() => { setDetail(null); setCopyMessage(""); }}><dl className="admin-subscription-details">{[
      ["المصدر", detail.isDemo ? "بيانات تجريبية - ليست مدفوعات حقيقية" : "سجل Polar"], ["المدرس", detail.userId?.name || detail.customerName || "غير مرتبط"], ["البريد", detail.customerEmail], ["حالة الحساب", subscriptionAccountLabel(detail)], ["توثيق بريد الحساب", detail.userId?.is_email_verified ? "موثق" : "غير موثق / غير متاح"], ["مرجع الاشتراك", detail.polarSubscriptionId], ["مرجع العميل", detail.polarCustomerId], ["مرجع المنتج", detail.polarProductId], ["المنتج", detail.productName || "—"], ["القيمة", subscriptionMoney(detail.amount, detail.currency)], ["الفوترة", INTERVAL_LABELS[detail.billingInterval] || detail.billingInterval], ["الحالة", SUBSCRIPTION_LABELS[detail.status] || detail.status], ["بداية الفترة", formatDate(detail.currentPeriodStart || detail.startedAt)], ["نهاية الفترة", formatDate(detail.currentPeriodEnd)], ["التسجيل", formatDate(detail.createdAt)], ["التوقف بنهاية الفترة", detail.cancelAtPeriodEnd ? "نعم" : "لا"], ["آخر حدث", detail.isDemo ? "سجل تجريبي؛ لا يوجد Webhook حقيقي" : detail.lastWebhookEvent || "غير مسجل"], ["تاريخ آخر حدث", formatDate(detail.lastWebhookAt)],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd dir="auto">{value}</dd></div>)}</dl><div className="admin-dialog-actions"><button className="btn btn-secondary" onClick={() => void copy(detail.polarSubscriptionId)}><Copy size={15} />نسخ مرجع الاشتراك</button><button className="btn btn-primary" onClick={() => setDetail(null)}>إغلاق</button></div>{copyMessage && <p className="admin-muted" role="status">{copyMessage}</p>}</AdminDialog>}
  </div>;
}
