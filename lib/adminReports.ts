import type { Teacher } from "./types";
import type { AdminReport } from "./adminReportPdf";
import { dateInput, formatDate, isExpiringSoon, teacherStatus } from "./adminDashboard";
import { INTERVAL_LABELS, SUBSCRIPTION_LABELS, subscriptionAccountLabel, subscriptionMoney, type AdminSubscription, type SubscriptionFilters } from "./adminSubscriptions";

const teacherLabels = { active: "نشط", expired: "منتهي الاشتراك", disabled: "معطل", pending: "بانتظار المراجعة" };
const teacherFilterLabels: Record<string, string> = { all: "كل الحالات", ...teacherLabels, expiring: "ينتهي خلال 30 يومًا" };
const sourceLabels: Record<string, string> = { all: "الكل", real: "حقيقي", demo: "تجريبي" };
const today = () => dateInput(new Date().toISOString());
const num = (n: number) => n.toLocaleString("ar-EG-u-nu-latn");
export function buildTeachersReport(teachers: Teacher[], canViewFinance: boolean, search = "", filter = "all", counts?: { students: Record<string, number>; groups: Record<string, number> } | null): AdminReport {
  return {
    title: "تقرير حسابات المدرسين", fileName: `teachers-${today()}.pdf`,
    subtitle: `نطاق التقرير: ${teacherFilterLabels[filter] || filter}${search.trim() ? " | البحث: " + search.trim() : ""} | يشمل جميع النتائج المطابقة، وليس الصفحة الحالية فقط`,
    summary: [],
    columns: ["المدرس", "البريد الإلكتروني", "الهاتف", "الكود", "التسجيل", "آخر دخول", "المميزات", "الطلاب / المجموعات", ...(canViewFinance ? ["قيمة الاشتراك"] : []), "الحالة", "البداية", "الانتهاء", "الظهور للأدمن"],
    rows: teachers.map(teacher => [teacher.name, teacher.email || "-", teacher.phone || "-", teacher.teacherCode || "-", formatDate(teacher.created_at), formatDate(teacher.last_login_at || teacher.last_seen_at), [teacher.has_bills_feature ? "فواتير" : "", teacher.has_attendance_feature !== false ? "حضور" : "", teacher.is_center_mode ? "سنتر" : ""].filter(Boolean).join("، ") || "-", counts ? `${num(counts.students[teacher.id] || 0)} / ${num(counts.groups[teacher.id] || 0)}` : "غير متاح", ...(canViewFinance ? [`${num(teacher.subscription_price || 0)} ج.م`] : []), teacherLabels[teacherStatus(teacher)], formatDate(teacher.subscription_started_at), formatDate(teacher.subscription_expires_at), teacher.hidden_from_admin ? "مخفي" : "ظاهر"]),
    notes: ["التواريخ بتوقيت القاهرة. عدم وجود تاريخ انتهاء يعني أنه غير محدد.", ...(canViewFinance ? ["قيمة الاشتراك هي السعر المسجل للحساب، ولا تمثل إيصال تحصيل أو إيرادات فعلية."] : [])],
  };
}
export function buildDashboardReport(teachers: Teacher[], counts: { students: Record<string, number>; groups: Record<string, number> } | null, canViewFinance: boolean): AdminReport {
  const report = buildTeachersReport(teachers, canViewFinance);
  report.title = "التقرير العام للمنصة"; report.fileName = `dashboard-${today()}.pdf`;
  report.subtitle = "ملخص المدرسين والطلاب والمجموعات والاشتراكات في نطاق صلاحيات الحساب";
  report.summary.push({ label: "الطلاب", value: counts ? num(teachers.reduce((sum, teacher) => sum + (counts.students[teacher.id] || 0), 0)) : "غير متاح" }, { label: "المجموعات", value: counts ? num(teachers.reduce((sum, teacher) => sum + (counts.groups[teacher.id] || 0), 0)) : "غير متاح" }, { label: "تنتهي خلال 30 يومًا", value: num(teachers.filter(teacher => isExpiringSoon(teacher)).length) });
  report.columns = ["المدرس", "الكود", "الحالة", "الطلاب", "المجموعات", "البداية", "الانتهاء", ...(canViewFinance ? ["قيمة الاشتراك"] : [])];
  report.rows = teachers.map(teacher => [teacher.name, teacher.teacherCode || "-", teacherLabels[teacherStatus(teacher)], counts ? num(counts.students[teacher.id] || 0) : "غير متاح", counts ? num(counts.groups[teacher.id] || 0) : "غير متاح", formatDate(teacher.subscription_started_at), formatDate(teacher.subscription_expires_at), ...(canViewFinance ? [`${num(teacher.subscription_price || 0)} ج.م`] : [])]);
  return report;
}
export function buildSubscriptionsReport(rows: AdminSubscription[], filters: SubscriptionFilters): AdminReport {
  const totals = new Map<string, { amount: number; currency: string; interval: string; demo: boolean }>();
  for (const row of rows.filter(item => item.status === "active")) {
    const key = `${row.currency}:${row.billingInterval}:${row.isDemo}`;
    const previous = totals.get(key);
    totals.set(key, { amount: (previous?.amount || 0) + row.amount, currency: row.currency, interval: row.billingInterval, demo: row.isDemo });
  }
  return {
    title: "تقرير سجل الاشتراكات", fileName: `subscriptions-${today()}.pdf`,
    subtitle: `الحالة: ${SUBSCRIPTION_LABELS[filters.status] || "الكل"} | المصدر: ${sourceLabels[filters.source] || filters.source}${filters.search ? " | البحث: " + filters.search : ""}${filters.from || filters.to ? ` | تاريخ التسجيل: ${filters.from || "البداية"} - ${filters.to || "اليوم"}` : ""}`,
    summary: [{ label: "السجلات المطابقة", value: num(rows.length) }, { label: "نشطة", value: num(rows.filter(row => row.status === "active").length) }, { label: "حقيقية", value: num(rows.filter(row => !row.isDemo).length) }, { label: "تجريبية", value: num(rows.filter(row => row.isDemo).length) }],
    notes: ["يشمل التقرير كل النتائج المطابقة للفلاتر عبر جميع الصفحات. السجلات التجريبية لا تمثل مدفوعات حقيقية.", "القيم أدناه هي قيم الاشتراكات المسجلة، وليست تقرير تحصيل. كل عملة وفترة فوترة ومصدر محسوبة على حدة.", ...[...totals.values()].map(total => `${total.demo ? "تجريبي" : "حقيقي"} | ${INTERVAL_LABELS[total.interval] || total.interval}: ${subscriptionMoney(total.amount, total.currency)}`)],
    columns: ["مرجع الاشتراك", "المدرس / الكود", "البريد", "المنتج", "حالة الاشتراك", "حالة الحساب", "القيمة / الفوترة", "نهاية الفترة", "المصدر"],
    rows: rows.map(row => [row.polarSubscriptionId, `${row.userId?.name || row.customerName || "غير مرتبط"}\n${row.userId?.teacherCode || "-"}`, row.customerEmail, row.productName || "اشتراك نظامها", SUBSCRIPTION_LABELS[row.status] || row.status, subscriptionAccountLabel(row), `${subscriptionMoney(row.amount, row.currency)}\n${INTERVAL_LABELS[row.billingInterval] || row.billingInterval}`, formatDate(row.currentPeriodEnd), row.isDemo ? "تجريبي" : "حقيقي"]),
  };
}
