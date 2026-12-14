"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, AlertTriangle, Check, Copy, Eye, EyeOff, RefreshCw, Shield, UserPlus } from "lucide-react";
import { AuthService } from "@/lib/services/authService";
import { api } from "@/lib/apiClient";
import type { Teacher } from "@/lib/types";
import { normalizeAdminTeacher, teacherStatus, type TeacherFilter } from "@/lib/adminDashboard";
import { teacherForm, teacherFormPayload, validateTeacherForm, type AdminPlan, type TeacherForm } from "@/lib/teacherManagement";
import TeachersTable from "../_components/TeachersTable";
import FeaturesModal from "../_components/FeaturesModal";
import AdminDialog from "../_components/AdminDialog";
import AdminReportButton from "../_components/AdminReportButton";
import { buildTeachersReport } from "@/lib/adminReports";

export default function TeachersManagementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [plansUnavailable, setPlansUnavailable] = useState(false);
  const [counts, setCounts] = useState<{ students: Record<string, number>; groups: Record<string, number> } | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [modal, setModal] = useState<{ teacher?: Teacher } | null>(null);
  const [form, setForm] = useState<TeacherForm>(() => teacherForm());
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof TeacherForm, string>>>({});
  const [saveError, setSaveError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [featureId, setFeatureId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<TeacherFilter>("all");
  const [now, setNow] = useState(Date.now());
  const busy = useRef(false);
  const fetching = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);
  const loadData = useCallback(async () => {
    if (fetching.current || busy.current) return;
    fetching.current = true; setRefreshing(true);
    try {
      const user = await AuthService.getUser({ throwOnError: true });
      if (!user?.is_super_admin) { router.replace(user?.is_admin ? "/admin" : "/admin/login"); return; }
      setAuthorized(true);
      const [rows, planRows, countRows] = await Promise.allSettled([
        api.get<Teacher[]>("/teachers"), api.get<AdminPlan[]>("/plans"),
        api.get<{ students: Record<string, number>; groups: Record<string, number> }>("/teachers/counts"),
      ]);
      if (rows.status === "rejected") throw rows.reason;
      setTeachers(rows.value.map(normalizeAdminTeacher));
      setPlans(planRows.status === "fulfilled" ? planRows.value : []);
      setPlansUnavailable(planRows.status === "rejected");
      setCounts(countRows.status === "fulfilled" ? countRows.value : null);
      setError(""); setNow(Date.now());
    } catch (failure) { setError(failure instanceof Error ? failure.message : "تعذر تحميل قائمة المدرسين."); }
    finally { fetching.current = false; setRefreshing(false); setLoading(false); }
  }, [router]);
  useEffect(() => {
    void loadData();
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => { clearInterval(timer); if (toastTimer.current) clearTimeout(toastTimer.current); };
  }, [loadData]);

  const openForm = (teacher?: Teacher) => {
    setForm(teacherForm(teacher)); setFormErrors({}); setSaveError(""); setShowPassword(false); setModal({ teacher });
  };
  const field = <K extends keyof TeacherForm,>(key: K, value: TeacherForm[K]) => {
    setForm(previous => ({ ...previous, [key]: value }));
    setFormErrors(previous => ({ ...previous, [key]: undefined })); setSaveError("");
  };
  const updateTeacher = async (id: string, values: Record<string, unknown>, message: string) => {
    if (!authorized || busy.current || fetching.current) return false;
    busy.current = true; setUpdatingId(id);
    try {
      const saved = await api.patch<Teacher>(`/teachers/${id}`, values);
      setTeachers(previous => previous.map(teacher => teacher.id === id ? normalizeAdminTeacher(saved) : teacher));
      setNow(Date.now()); showToast(message); return true;
    } catch (failure) { showToast(failure instanceof Error ? failure.message : "تعذر حفظ التعديل.", "error"); return false; }
    finally { busy.current = false; setUpdatingId(null); }
  };
  const toggleActive = (teacher: Teacher) => updateTeacher(teacher.id, {
    is_active: !teacher.is_active,
    ...(!teacher.is_active && !teacher.subscription_started_at ? { subscription_started_at: new Date().toISOString() } : {}),
  }, teacher.is_active ? "تم تعطيل حساب المدرس." : "تم تفعيل حساب المدرس.");
  const renewYear = (teacher: Teacher) => {
    const expiry = Date.parse(teacher.subscription_expires_at || "");
    const next = new Date(Number.isFinite(expiry) && expiry > Date.now() ? expiry : Date.now());
    next.setUTCFullYear(next.getUTCFullYear() + 1);
    return updateTeacher(teacher.id, { subscription_expires_at: next.toISOString(), subscription_started_at: teacher.subscription_started_at || new Date().toISOString(), is_active: true }, "تم تجديد الاشتراك سنة وتفعيل الحساب.");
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
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!modal || !authorized || busy.current || fetching.current) return;
    const errors = validateTeacherForm(form, teachers, modal.teacher);
    setFormErrors(errors);
    if (Object.keys(errors).length) {
      setSaveError("راجع الحقول الموضحة قبل الحفظ."); return;
    }
    busy.current = true; setSaving(true); setSaveError("");
    try {
      const payload = teacherFormPayload(form, modal.teacher);
      const saved = normalizeAdminTeacher(modal.teacher
        ? await api.patch<Teacher>(`/teachers/${modal.teacher.id}`, payload)
        : await api.post<Teacher>("/teachers", payload));
      setTeachers(previous => modal.teacher ? previous.map(teacher => teacher.id === saved.id ? saved : teacher) : [saved, ...previous]);
      setFilter("all"); setModal(null); setNow(Date.now());
      showToast(modal.teacher ? "تم حفظ بيانات المدرس." : `تم إنشاء المدرس بنجاح. الكود: ${saved.teacherCode}`);
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : "تعذر حفظ بيانات المدرس.";
      if (/البريد|موجود بالفعل|مستخدم بالفعل/.test(message)) setFormErrors(previous => ({ ...previous, email: "هذا البريد الإلكتروني مستخدم بالفعل" }));
      setSaveError(message);
    } finally { busy.current = false; setSaving(false); }
  };
  const deleteTeacher = async () => {
    if (!deleteTarget || busy.current || fetching.current) return;
    const target = deleteTarget;
    busy.current = true; setUpdatingId(target.id);
    try {
      await api.delete(`/teachers/${target.id}`);
      setTeachers(previous => previous.filter(teacher => teacher.id !== target.id));
      setDeleteTarget(null); showToast("تم تعطيل حساب المدرس وحذفه من القوائم.");
    } catch (failure) { showToast(failure instanceof Error ? failure.message : "تعذر حذف المدرس.", "error"); }
    finally { busy.current = false; setUpdatingId(null); }
  };
  const copyCode = async (code: string) => {
    try { await navigator.clipboard.writeText(code); showToast("تم نسخ كود المدرس."); }
    catch { showToast("تعذر النسخ. يمكنك تحديد الكود ونسخه يدويًا.", "error"); }
  };
  const featureTeacher = teachers.find(teacher => teacher.id === featureId);
  const selectedPlan = plans.find(plan => plan.id === form.plan_id);
  const disabled = saving || !!updatingId || refreshing;
  const inputError = (key: keyof TeacherForm) => formErrors[key] && <span id={`teacher-error-${key}`} className="admin-inline-error">{formErrors[key]}</span>;
  const errorProps = (key: keyof TeacherForm) => ({ "aria-invalid": !!formErrors[key], "aria-describedby": formErrors[key] ? `teacher-error-${key}` : undefined });

  if (loading || (!authorized && !error)) return <div className="admin-dashboard" role="status">جاري التحقق من صلاحيات إدارة المدرسين…</div>;
  if (!authorized) return <div className="admin-dashboard"><h1>إدارة المدرسين</h1><div className="admin-notice admin-notice-error" role="alert"><AlertCircle size={20} /><p>{error}</p><button className="btn btn-secondary" disabled={refreshing} onClick={() => void loadData()}>إعادة المحاولة</button></div></div>;
  return <div className="admin-dashboard admin-teacher-management">
    <header className="admin-page-header admin-dashboard-header"><div className="admin-page-title"><span className="admin-eyebrow"><Shield size={14} /> إدارة الحسابات — للسوبر أدمن</span><h1>إدارة المدرسين</h1><p className="admin-page-subtitle">إضافة المدرسين وتعديل بياناتهم ومتابعة المميزات والاشتراكات.</p></div><div className="admin-page-actions"><Link href="/admin" className="btn btn-secondary">لوحة التحكم</Link><AdminReportButton disabled={disabled || !!error || !authorized} getReport={() => buildTeachersReport(teachers, true, "", "all", counts)} /><button className="btn btn-secondary" disabled={disabled} onClick={() => void loadData()}><RefreshCw size={15} className={refreshing ? "admin-spinning" : ""} />تحديث</button><button className="btn btn-primary" disabled={disabled} onClick={() => openForm()}><UserPlus size={16} />إضافة مدرس جديد</button></div></header>
    {error && <div className="admin-notice admin-notice-error" role="alert"><AlertCircle size={20} /><p>{error}</p><button className="btn btn-secondary" disabled={disabled} onClick={() => void loadData()}>إعادة المحاولة</button></div>}
    {plansUnavailable && <div className="admin-notice" role="status"><AlertTriangle size={18} /><p>تعذر تحميل الباقات. يمكنك إضافة مدرس بدون باقة، أو إعادة التحديث.</p></div>}
    {!counts && !error && <p className="admin-muted">أعداد الطلاب والمجموعات غير متاحة حاليًا؛ أعد التحديث للمحاولة.</p>}
    <div className="admin-teacher-metrics">{[
      { label: "إجمالي المدرسين", value: teachers.length }, { label: "نشطون", value: teachers.filter(teacher => teacherStatus(teacher, now) === "active").length },
      { label: "منتهي الاشتراك", value: teachers.filter(teacher => teacherStatus(teacher, now) === "expired").length },
      { label: "بانتظار المراجعة", value: teachers.filter(teacher => teacherStatus(teacher, now) === "pending").length },
    ].map(metric => <div className="glass-panel" key={metric.label}><span>{metric.label}</span><strong>{metric.value.toLocaleString("ar-EG-u-nu-latn")}</strong></div>)}</div>
    <TeachersTable teachers={teachers} studentCounts={counts?.students ?? null} groupCounts={counts?.groups ?? null} isSuperAdmin canViewFinance busy={disabled} updatingId={updatingId} now={now} filter={filter} onFilterChange={setFilter} onToggleActive={toggleActive} onToggleVisibility={toggleVisibility} onDeleteTeacher={setDeleteTarget} onUpdateTeacher={updateTeacher} onRenewYear={renewYear} onOpenFeatures={teacher => setFeatureId(teacher.id)} onEditTeacher={openForm} onCreateTeacher={() => openForm()} />
    {featureTeacher && <FeaturesModal key={featureTeacher.id} teacher={featureTeacher} isSuperAdmin busy={disabled} onClose={() => setFeatureId(null)} onUpdate={updateTeacher} onApprove={() => toggleActive(featureTeacher)} />}
    {modal && <AdminDialog title={modal.teacher ? "تعديل بيانات المدرس" : "إضافة مدرس جديد"} subtitle={modal.teacher?.name || "أنشئ حسابًا للمدرس وحدد اشتراكه ومميزاته."} busy={saving} onClose={() => setModal(null)}>
      {modal.teacher?.teacherCode && <div className="admin-edit-teacher-code"><code dir="ltr">{modal.teacher.teacherCode}</code><button type="button" className="btn btn-secondary" onClick={() => void copyCode(modal.teacher!.teacherCode!)}><Copy size={14} />نسخ الكود</button><small>الكود ثابت ولا يتغير عند تعديل البيانات.</small></div>}
      <form className="admin-subscription-form" onSubmit={save} noValidate>
        <fieldset className="admin-teacher-fields" disabled={saving}>
          <label htmlFor="teacher-name">اسم المدرس<input id="teacher-name" aria-label="اسم المدرس" autoComplete="off" value={form.name} onChange={event => field("name", event.target.value)} {...errorProps("name")} />{inputError("name")}</label>
          <label htmlFor="teacher-email">البريد الإلكتروني<input id="teacher-email" aria-label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="off" value={form.email} onChange={event => field("email", event.target.value)} {...errorProps("email")} />{inputError("email")}</label>
          <label htmlFor="teacher-password">{modal.teacher ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور"}<div className="admin-password-field"><input id="teacher-password" aria-label={modal.teacher ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور"} type={showPassword ? "text" : "password"} dir="ltr" autoComplete="new-password" value={form.password} onChange={event => field("password", event.target.value)} {...errorProps("password")} /><button type="button" aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} aria-pressed={showPassword} onClick={() => setShowPassword(previous => !previous)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{inputError("password")}{modal.teacher && <small className="admin-muted">اتركها فارغة للاحتفاظ بكلمة المرور الحالية.</small>}</label>
          <label htmlFor="teacher-phone">الهاتف (اختياري)<input id="teacher-phone" aria-label="الهاتف (اختياري)" type="tel" dir="ltr" value={form.phone} onChange={event => field("phone", event.target.value)} {...errorProps("phone")} />{inputError("phone")}</label>
          <label htmlFor="teacher-price">قيمة الاشتراك بالجنيه<input id="teacher-price" aria-label="قيمة الاشتراك بالجنيه" type="number" min="0" step="0.01" value={form.subscription_price} onChange={event => field("subscription_price", event.target.value)} {...errorProps("subscription_price")} />{inputError("subscription_price")}</label>
          <label htmlFor="teacher-expiry">انتهاء الاشتراك (اختياري)<input id="teacher-expiry" aria-label="انتهاء الاشتراك (اختياري)" type="date" value={form.subscription_expires_at} onInput={event => field("subscription_expires_at", event.currentTarget.value)} onChange={event => field("subscription_expires_at", event.target.value)} {...errorProps("subscription_expires_at")} />{inputError("subscription_expires_at")}</label>
          <label htmlFor="teacher-plan" className="admin-form-full">الباقة (اختياري)<select id="teacher-plan" aria-label="الباقة (اختياري)" value={form.plan_id} disabled={plansUnavailable} onChange={event => {
            const plan = plans.find(item => item.id === event.target.value);
            field("plan_id", event.target.value);
            if (plan) field("subscription_price", String(plan.price_egp));
          }}><option value="">بدون باقة</option>{form.plan_id && !selectedPlan && <option value={form.plan_id}>الباقة الحالية غير متاحة</option>}{plans.map(plan => <option key={plan.id} value={plan.id}>{plan.name} — {plan.price_egp.toLocaleString("ar-EG-u-nu-latn")} ج</option>)}</select><small className="admin-muted">اختيار الباقة يملأ سعرها. راجع المميزات المطلوبة أدناه قبل الحفظ.</small>{selectedPlan?.features?.length ? <small className="admin-muted">{selectedPlan.features.join(" • ")}</small> : null}</label>
          <div className="admin-form-full admin-teacher-feature-options">{[
            { key: "has_bills_feature", label: "الفواتير المالية" }, { key: "has_attendance_feature", label: "الحضور والغياب" }, { key: "is_center_mode", label: "نظام السنتر" },
          ].map(item => <label key={item.key}><input type="checkbox" checked={form[item.key as "has_bills_feature"]} onChange={event => field(item.key as "has_bills_feature" | "has_attendance_feature" | "is_center_mode", event.target.checked)} />{item.label}</label>)}</div>
        </fieldset>
        <p className="admin-muted">تاريخ الانتهاء يشمل اليوم المحدد كاملًا بتوقيت القاهرة. تركه فارغًا يعني عدم تحديد موعد انتهاء.</p>
        {saveError && <p role="alert" className="admin-inline-error">{saveError}</p>}
        <div className="admin-dialog-actions"><button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setModal(null)}>إلغاء</button><button type="submit" className="btn btn-primary" disabled={saving}><Check size={16} />{saving ? "جاري الحفظ…" : modal.teacher ? "حفظ التعديلات" : "إنشاء المدرس"}</button></div>
      </form>
    </AdminDialog>}
    {deleteTarget && <AdminDialog title="حذف حساب المدرس" subtitle={deleteTarget.name} busy={!!updatingId} onClose={() => setDeleteTarget(null)}><div className="admin-notice admin-notice-error"><AlertTriangle size={22} /><p>سيتم تعطيل دخول المدرس وإخفاؤه من القوائم. تبقى بياناته محفوظة في قاعدة البيانات.</p></div><div className="admin-dialog-actions"><button className="btn btn-secondary" disabled={!!updatingId} onClick={() => setDeleteTarget(null)}>إلغاء</button><button className="btn btn-danger" disabled={!!updatingId} onClick={() => void deleteTeacher()}>{updatingId ? "جاري الحذف…" : "تأكيد الحذف"}</button></div></AdminDialog>}
    {toast && <div className={`admin-dashboard-toast ${toast.type}`} role={toast.type === "error" ? "alert" : "status"}>{toast.type === "success" ? <Check size={17} /> : <AlertCircle size={17} />}<span>{toast.message}</span></div>}
  </div>;
}
