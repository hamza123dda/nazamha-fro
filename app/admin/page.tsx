"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Activity, AlertCircle, AlertTriangle, BookOpen, Building2, Check, Clock, DollarSign, LayoutDashboard, RefreshCw, Settings, Shield, TrendingUp, UserCog, UserPlus, Users } from "lucide-react";
import { AuthService } from "@/lib/services/authService";
import { SystemSettingsService } from "@/lib/services/systemSettingsService";
import { api } from "@/lib/apiClient";
import type { Teacher } from "@/lib/types";
import { isExpiringSoon, normalizeAdminTeacher, teacherStatus, type TeacherFilter } from "@/lib/adminDashboard";
import TeachersTable from "./_components/TeachersTable";
import FeaturesModal from "./_components/FeaturesModal";
import AdminDialog from "./_components/AdminDialog";



type Toast = { message: string; type: "success" | "error" };
const STATES = [
  { key: "active", label: "نشط", color: "#34d399" },
  { key: "pending", label: "بانتظار المراجعة", color: "#fbbf24" },
  { key: "expired", label: "منتهي الاشتراك", color: "#f87171" },
  { key: "disabled", label: "معطل", color: "#94a3b8" },
] as const;

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState<Teacher | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [counts, setCounts] = useState<{ students: Record<string, number>; groups: Record<string, number> } | null>(null);
  const [maintenance, setMaintenance] = useState<boolean | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [featureId, setFeatureId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [filter, setFilter] = useState<TeacherFilter>("all");
  const [now, setNow] = useState(Date.now());
  const busy = useRef(false);
  const fetching = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSuperAdmin = !!user?.is_super_admin;
  const canViewFinance = isSuperAdmin || !!user?.financial_permissions?.includes("financial.viewRevenue");
  const canViewCenters = isSuperAdmin || !!user?.financial_permissions?.includes("centers.view");
  const featureTeacher = teachers.find(teacher => teacher.id === featureId);

  const showToast = useCallback((message: string, type: Toast["type"] = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const loadData = useCallback(async () => {
    if (fetching.current || busy.current) return;
    fetching.current = true;
    setRefreshing(true);
    try {
      const currentUser = await AuthService.getUser({ throwOnError: true });
      if (!currentUser?.is_admin) { router.replace("/admin/login"); return; }
      setUser(currentUser);
      const [teacherResult, countResult, settingsResult] = await Promise.allSettled([
        api.get<Teacher[]>("/teachers"),
        api.get<{ students: Record<string, number>; groups: Record<string, number> }>("/teachers/counts"),
        SystemSettingsService.getSettings(true),
      ]);
      if (teacherResult.status === "rejected") throw teacherResult.reason;
      setTeachers(teacherResult.value.map(normalizeAdminTeacher));
      setCounts(countResult.status === "fulfilled" ? countResult.value : null);
      setMaintenance(settingsResult.status === "fulfilled" && settingsResult.value ? !!settingsResult.value.maintenance_mode : null);
      setWarnings([
        ...(countResult.status === "rejected" ? ["تعذر تحميل أعداد الطلاب والمجموعات. أعد التحديث للمحاولة."] : []),
        ...(settingsResult.status === "rejected" || !settingsResult.value ? ["تعذر التحقق من حالة صيانة المنصة."] : []),
      ]);
      setError(null);
      setLastUpdated(new Date());
      setNow(Date.now());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "تعذر تحميل بيانات لوحة التحكم.");
    } finally { setLoading(false); setRefreshing(false); fetching.current = false; }
  }, [router]);

  useEffect(() => {
    void loadData();
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => { clearInterval(timer); if (toastTimer.current) clearTimeout(toastTimer.current); };
  }, [loadData]);

  const updateTeacher = async (id: string, values: Record<string, unknown>, message: string) => {
    if (busy.current || fetching.current) return false;
    busy.current = true; setUpdatingId(id);
    try {
      const saved = await api.patch<Teacher>(`/teachers/${id}`, values);
      setTeachers(previous => previous.map(teacher => teacher.id === id ? normalizeAdminTeacher(saved) : teacher));
      setNow(Date.now()); showToast(message); return true;
    } catch (failure) {
      showToast(failure instanceof Error ? failure.message : "تعذر حفظ التغيير.", "error");
      return false;
    } finally { busy.current = false; setUpdatingId(null); }
  };

  const toggleActive = (teacher: Teacher) => updateTeacher(teacher.id, {
    is_active: !teacher.is_active,
    ...(!teacher.is_active && !teacher.subscription_started_at ? { subscription_started_at: new Date().toISOString() } : {}),
  }, teacher.is_active ? "تم تعطيل الحساب." : "تمت الموافقة وتفعيل الحساب.");

  const renewYear = (teacher: Teacher) => {
    const expiry = Date.parse(teacher.subscription_expires_at || "");
    const base = new Date(Number.isFinite(expiry) && expiry > Date.now() ? expiry : Date.now());
    base.setUTCFullYear(base.getUTCFullYear() + 1);
    return updateTeacher(teacher.id, {
      subscription_expires_at: base.toISOString(),
      subscription_started_at: teacher.subscription_started_at || new Date().toISOString(), is_active: true,
    }, "تم تجديد الاشتراك سنة وتفعيل الحساب.");
  };

  const toggleVisibility = async (teacher: Teacher) => {
    if (busy.current || fetching.current) return;
    busy.current = true; setUpdatingId(teacher.id);
    try {
      const result = await api.patch<{ hidden_from_admin: boolean }>(`/teachers/${teacher.id}/visibility`, {});
      setTeachers(previous => previous.map(item => item.id === teacher.id ? { ...item, hidden_from_admin: result.hidden_from_admin } : item));
      showToast(result.hidden_from_admin ? "تم إخفاء المدرس عن الأدمنز." : "تم إظهار المدرس للأدمنز.");
    } catch (failure) { showToast(failure instanceof Error ? failure.message : "تعذر تعديل الظهور.", "error"); }
    finally { busy.current = false; setUpdatingId(null); }
  };

  const deleteTeacher = async () => {
    if (!deleteTarget || busy.current || fetching.current) return;
    const target = deleteTarget;
    busy.current = true; setUpdatingId(target.id);
    try {
      await api.delete(`/teachers/${target.id}`);
      setTeachers(previous => previous.filter(item => item.id !== target.id));
      setDeleteTarget(null); showToast("تم تعطيل حساب المعلم وحذفه من القائمة.");
    } catch (failure) { showToast(failure instanceof Error ? failure.message : "تعذر حذف الحساب.", "error"); }
    finally { busy.current = false; setUpdatingId(null); }
  };

  const stateCounts = { active: 0, pending: 0, expired: 0, disabled: 0 };
  teachers.forEach(teacher => stateCounts[teacherStatus(teacher, now)]++);
  const expiring = teachers.filter(teacher => isExpiringSoon(teacher, now)).sort((a, b) => Date.parse(a.subscription_expires_at!) - Date.parse(b.subscription_expires_at!));
  const totalStudents = counts ? teachers.reduce((sum, teacher) => sum + (counts.students[teacher.id] || 0), 0) : null;
  const totalGroups = counts ? teachers.reduce((sum, teacher) => sum + (counts.groups[teacher.id] || 0), 0) : null;
  const subscriptionValue = teachers.reduce((sum, teacher) => sum + (Number(teacher.subscription_price) || 0), 0);
  const number = (value: number | null) => value === null ? "—" : value.toLocaleString("ar-EG-u-nu-latn");
  const focusTable = (next: TeacherFilter) => { setFilter(next); document.getElementById("admin-teachers")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const cards = [
    { label: "إجمالي المدرسين", value: number(teachers.length), detail: "حسابات المدرسين المتاحة لك", icon: Shield, color: "#a78bfa", filter: "all" as const },
    { label: "المدرسون النشطون", value: number(stateCounts.active), detail: `${number(teachers.length ? Math.round(stateCounts.active / teachers.length * 100) : 0)}٪ من إجمالي الحسابات`, icon: Users, color: "#34d399", filter: "active" as const },
    { label: "إجمالي الطلاب", value: number(totalStudents), detail: "لدى المدرسين في نطاق حسابك", icon: Users, color: "#2dd4bf" },
    { label: "إجمالي المجموعات", value: number(totalGroups), detail: "المجموعات المسجلة لدى المدرسين", icon: LayoutDashboard, color: "#60a5fa" },
    { label: "تنتهي خلال ٣٠ يوم", value: number(expiring.length), detail: "اشتراكات نشطة تحتاج إلى تجديد", icon: Clock, color: "#fbbf24", filter: "expiring" as const },
    ...(canViewFinance ? [{ label: "قيمة اشتراكات المدرسين", value: `${number(subscriptionValue)} ج`, detail: "مجموع الأسعار المسجلة، وليس تحصيلًا فعليًا", icon: DollarSign, color: "#4ade80" }] : []),
  ];

  return <div className="admin-dashboard" aria-busy={loading || refreshing}>
    <header className="admin-page-header admin-dashboard-header">
      <div className="admin-page-title"><span className="admin-eyebrow"><Activity size={14} /> نظرة عامة على المنصة</span><h1>لوحة التحكم</h1><p className="admin-page-subtitle">المدرسون والاشتراكات وكل ما يحتاج متابعتك في مكان واحد.</p></div>
      <div className="admin-header-tools"><span className="admin-date-badge">{lastUpdated ? `آخر تحديث ${lastUpdated.toLocaleTimeString("ar-EG", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" })}` : loading || refreshing ? "جاري تحميل البيانات" : "لم يتم تحميل البيانات"}</span><div className="admin-page-actions"><button className="btn btn-secondary" disabled={loading || refreshing || !!updatingId} onClick={() => void loadData()}><RefreshCw size={16} className={refreshing ? "admin-spinning" : ""} />{refreshing ? "جاري التحديث" : "تحديث"}</button>{isSuperAdmin && <Link href="/admin/teachers" className="btn btn-primary"><UserPlus size={16} />إضافة مدرس</Link>}</div></div>
    </header>
    {error && <div className="admin-notice admin-notice-error" role="alert"><AlertCircle size={20} /><div><strong>تعذر تحديث البيانات</strong><p>{error}{lastUpdated ? " — البيانات المعروضة من آخر تحديث ناجح." : ""}</p></div><button className="btn btn-secondary" disabled={refreshing} onClick={() => void loadData()}>إعادة المحاولة</button></div>}
    {warnings.map(warning => <div key={warning} className="admin-notice" role="status"><AlertTriangle size={18} /><p>{warning}</p></div>)}
    {maintenance && <div className="admin-notice" role="status"><AlertTriangle size={20} /><div><strong>المنصة في وضع الصيانة</strong><p>راجع إعدادات المنصة قبل إتاحة الخدمة للمستخدمين.</p></div><Link href="/admin/settings" className="btn btn-secondary">الإعدادات</Link></div>}
    {loading ? <div className="admin-kpi-grid">{Array.from({ length: 6 }, (_, i) => <div className="admin-kpi-card admin-skeleton" style={{ height: 108 }} key={i} />)}</div> : !lastUpdated ? null : <>
      <section className="admin-kpi-grid" aria-label="إحصائيات المنصة">{cards.map(card => <div className={`admin-kpi-card ${card.filter ? "admin-kpi-interactive" : ""}`} key={card.label} style={{ "--kpi-accent": card.color } as React.CSSProperties}>
        <div className="admin-kpi-top"><span className="admin-kpi-label">{card.label}</span><div className="admin-kpi-icon" style={{ color: card.color, background: `${card.color}16` }}><card.icon size={20} /></div></div><div className="admin-kpi-value">{card.value}</div><p className="admin-kpi-sub">{card.detail}</p>{card.filter && <button className="admin-card-action" aria-label={`عرض ${card.label}`} onClick={() => focusTable(card.filter!)} />}
      </div>)}</section>
      {stateCounts.pending > 0 && <div className="admin-notice"><UserPlus size={20} /><div><strong>{number(stateCounts.pending)} حساب بانتظار الموافقة</strong><p>راجع بيانات المدرسين الجدد قبل تفعيل حساباتهم.</p></div><button className="btn btn-secondary" onClick={() => focusTable("pending")}>مراجعة الحسابات</button></div>}
      <div className="admin-dash-grid">
        <section className="glass-panel panel-content admin-analytics-panel"><div className="admin-section-heading"><div><h2><TrendingUp size={18} /> توزيع الاشتراكات</h2><p>حالة كل حساب، بدون تكرار بين الأقسام</p></div><span className="admin-date-badge">{number(teachers.length)} مدرس</span></div>
          {teachers.length ? <><div className="admin-distribution" aria-hidden="true">{STATES.map(state => <span key={state.key} style={{ width: `${stateCounts[state.key] / teachers.length * 100}%`, background: state.color }} />)}</div><div className="admin-state-grid">{STATES.map(state => <button key={state.key} className="admin-state-item" onClick={() => focusTable(state.key)}><span className="admin-state-label"><i style={{ background: state.color }} />{state.label}</span><strong style={{ color: state.color }}>{number(stateCounts[state.key])}</strong><span>{number(Math.round(stateCounts[state.key] / teachers.length * 100))}٪</span></button>)}</div></> : <div className="admin-chart-empty"><Users size={32} /><p>تظهر إحصائيات الاشتراكات بعد إضافة أول مدرس.</p></div>}
        </section>
        <section className="glass-panel panel-content"><div className="admin-section-heading"><div><h2><Activity size={18} /> إجراءات سريعة</h2><p>الوصول مباشرة إلى أدوات الإدارة</p></div></div><div className="admin-quick-actions">
          {isSuperAdmin && <><Link className="admin-quick-action-btn" href="/admin/teachers"><UserPlus size={18} />المدرسون</Link><Link className="admin-quick-action-btn" href="/admin/admins"><UserCog size={18} />إدارة الأدمنز</Link></>}
          {canViewCenters && <Link className="admin-quick-action-btn" href="/admin/centers"><Building2 size={18} />السناتر</Link>}<Link className="admin-quick-action-btn" href="/admin/settings"><Settings size={18} />إعدادات المنصة</Link>
        </div></section>
      </div>
      {teachers.length > 0 && <div className="admin-dash-grid admin-secondary-grid"><section className="glass-panel panel-content"><div className="admin-section-heading"><div><h2><BookOpen size={18} /> استخدام المميزات</h2><p>المميزات المفعلة في حسابات المدرسين</p></div></div><div className="admin-adoption-grid">{[
        { label: "الفواتير", count: teachers.filter(t => t.has_bills_feature).length, color: "#34d399" },
        { label: "الحضور والغياب", count: teachers.filter(t => t.has_attendance_feature !== false).length, color: "#60a5fa" },
        { label: "نظام السنتر", count: teachers.filter(t => t.is_center_mode).length, color: "#a78bfa" },
        { label: "إدارة السناتر", count: teachers.filter(t => t.has_centers_feature).length, color: "#fbbf24" },
      ].map(feature => <div className="admin-adoption-item" key={feature.label}><div><span>{feature.label}</span><strong>{number(feature.count)} <small>/ {number(teachers.length)}</small></strong></div><div className="admin-adoption-track"><span style={{ width: `${feature.count / teachers.length * 100}%`, background: feature.color }} /></div></div>)}</div></section>
        <section className="glass-panel panel-content"><div className="admin-section-heading"><div><h2><Clock size={18} /> متابعة التجديد</h2><p>أقرب الاشتراكات للانتهاء خلال ٣٠ يوم</p></div></div>{expiring.length ? <div className="admin-expiring-list">{expiring.slice(0, 4).map(teacher => <button key={teacher.id} onClick={() => focusTable("expiring")}><span>{teacher.name}</span><span className="admin-status" data-status="pending">{number(Math.ceil((Date.parse(teacher.subscription_expires_at!) - now) / 86400000))} يوم</span></button>)}</div> : <p className="admin-muted">لا توجد اشتراكات تحتاج إلى تجديد قريبًا.</p>}</section>
      </div>}
      <section id="admin-teachers" className="admin-teachers-section"><TeachersTable teachers={teachers} studentCounts={counts?.students ?? null} groupCounts={counts?.groups ?? null} isSuperAdmin={isSuperAdmin} canViewFinance={canViewFinance} busy={refreshing || !!updatingId} updatingId={updatingId} now={now} filter={filter} onFilterChange={setFilter} onToggleActive={toggleActive} onToggleVisibility={toggleVisibility} onDeleteTeacher={setDeleteTarget} onUpdateTeacher={updateTeacher} onRenewYear={renewYear} onOpenFeatures={teacher => setFeatureId(teacher.id)} /></section>
    </>}
    {featureTeacher && <FeaturesModal teacher={featureTeacher} isSuperAdmin={isSuperAdmin} busy={!!updatingId || refreshing} onClose={() => setFeatureId(null)} onUpdate={updateTeacher} onApprove={() => toggleActive(featureTeacher)} />}
    {deleteTarget && <AdminDialog title="حذف حساب المعلم" subtitle={deleteTarget.name} busy={!!updatingId} onClose={() => setDeleteTarget(null)}><div className="admin-notice admin-notice-error"><AlertTriangle size={22} /><p>سيتم تعطيل دخول المعلم وإخفاء حسابه من القوائم. تبقى بياناته محفوظة في قاعدة البيانات.</p></div><div className="admin-dialog-actions"><button className="btn btn-secondary" disabled={!!updatingId} onClick={() => setDeleteTarget(null)}>إلغاء</button><button className="btn btn-danger" disabled={!!updatingId} onClick={() => void deleteTeacher()}>{updatingId ? "جاري الحذف…" : "تأكيد الحذف"}</button></div></AdminDialog>}
    {toast && <div className={`admin-dashboard-toast ${toast.type}`} role={toast.type === "error" ? "alert" : "status"}>{toast.type === "success" ? <Check size={18} /> : <AlertCircle size={18} />}<span>{toast.message}</span></div>}
  </div>;
}
