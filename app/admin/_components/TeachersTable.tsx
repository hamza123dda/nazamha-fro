"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Calendar, Check, Copy, Edit3, Eye, EyeOff, RefreshCw, Search, Settings, Trash2, Users, X } from "lucide-react";
import type { Teacher } from "@/lib/types";
import { dateInput, formatDate, matchesTeacherFilter, subscriptionDateIso, teacherStatus, type TeacherFilter } from "@/lib/adminDashboard";
import AdminDialog from "./AdminDialog";



interface Props {
  teachers: Teacher[];
  studentCounts: Record<string, number> | null;
  groupCounts: Record<string, number> | null;
  isSuperAdmin: boolean;
  canViewFinance: boolean;
  busy: boolean;
  updatingId: string | null;
  now: number;
  filter: TeacherFilter;
  onFilterChange: (filter: TeacherFilter) => void;
  onToggleActive: (teacher: Teacher) => unknown;
  onToggleVisibility: (teacher: Teacher) => unknown;
  onDeleteTeacher: (teacher: Teacher) => void;
  onUpdateTeacher: (id: string, values: Record<string, unknown>, message: string) => Promise<boolean>;
  onRenewYear: (teacher: Teacher) => unknown;
  onOpenFeatures: (teacher: Teacher) => void;
  onEditTeacher?: (teacher: Teacher) => void;
  onCreateTeacher?: () => void;
}
const FILTERS: { key: TeacherFilter; label: string }[] = [
  { key: "all", label: "الكل" }, { key: "active", label: "نشط" },
  { key: "pending", label: "مراجعة" }, { key: "expired", label: "منتهي" },
  { key: "disabled", label: "معطل" }, { key: "expiring", label: "ينتهي قريبًا" },
];
const LABELS = { active: "نشط", pending: "بانتظار المراجعة", expired: "منتهي الاشتراك", disabled: "معطل" };
const PAGE_SIZE = 15;

export default function TeachersTable(props: Props) {
  const { teachers, studentCounts, groupCounts, isSuperAdmin, canViewFinance, busy, updatingId, now, filter, onFilterChange, onToggleActive, onToggleVisibility, onDeleteTeacher, onUpdateTeacher, onRenewYear, onOpenFeatures, onEditTeacher, onCreateTeacher } = props;
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [price, setPrice] = useState("");
  const [start, setStart] = useState("");
  const [expiry, setExpiry] = useState("");
  const [formError, setFormError] = useState("");
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

  const copyCode = async (teacher: Teacher) => {
    try {
      await navigator.clipboard.writeText(teacher.teacherCode!);
      setCopyError(""); setCopiedId(teacher.id);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedId(null), 2000);
    } catch { setCopyError("تعذر النسخ. يمكنك تحديد كود المعلم ونسخه يدويًا."); }
  };
  const query = search.trim().toLocaleLowerCase();
  const searched = teachers.filter(teacher => !query || [teacher.name, teacher.email, teacher.teacherCode, teacher.phone].some(value => value?.toLocaleLowerCase().includes(query)));
  const filtered = searched.filter(teacher => matchesTeacherFilter(teacher, filter, now));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const shown = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const number = (value: number) => value.toLocaleString("ar-EG-u-nu-latn");
  const edit = (teacher: Teacher) => {
    setEditing(teacher); setPrice(String(teacher.subscription_price ?? 0));
    setStart(dateInput(teacher.subscription_started_at)); setExpiry(dateInput(teacher.subscription_expires_at)); setFormError("");
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || busy) return;
    if (!price.trim() || !Number.isFinite(Number(price)) || Number(price) < 0) { setFormError("أدخل سعرًا صحيحًا يساوي صفرًا أو أكبر."); return; }
    if (start && expiry && expiry < start) { setFormError("تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية أو في نفس اليوم."); return; }
    const values: Record<string, unknown> = {};
    if (Number(price) !== (editing.subscription_price ?? 0)) values.subscription_price = Number(price);
    if (start !== dateInput(editing.subscription_started_at)) values.subscription_started_at = start ? subscriptionDateIso(start) : null;
    if (expiry !== dateInput(editing.subscription_expires_at)) values.subscription_expires_at = expiry ? subscriptionDateIso(expiry, true) : null;
    if (!Object.keys(values).length) { setEditing(null); return; }
    if (await onUpdateTeacher(editing.id, values, "تم حفظ بيانات الاشتراك.")) setEditing(null);
  };

  return <div className="glass-panel panel-content admin-teachers-panel admin-single-line">
    <div className="admin-section-heading"><div><h2><Users size={19} /> حسابات المدرسين</h2><p>البحث والمتابعة وإدارة المميزات{isSuperAdmin ? " والاشتراكات" : " للمدرسين المخصصين لك"}</p></div><div className="admin-table-heading-actions"><span className="admin-date-badge">{number(teachers.length)} حساب</span></div></div>
    <div className="admin-table-toolbar"><div className="admin-teacher-search"><Search size={18} /><input aria-label="البحث عن مدرس" placeholder="اسم المدرس، البريد، الهاتف أو الكود…" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />{search && <button aria-label="مسح البحث" onClick={() => { setSearch(""); setPage(1); }}><X size={17} /></button>}</div>
      <div className="admin-table-filters" role="group" aria-label="تصفية حسابات المدرسين">{FILTERS.map(tab => <button key={tab.key} aria-pressed={filter === tab.key} onClick={() => { onFilterChange(tab.key); setPage(1); }}>{tab.label}<span>{number(searched.filter(teacher => matchesTeacherFilter(teacher, tab.key, now)).length)}</span></button>)}</div>
    </div>
    {copyError && <p className="admin-inline-error" role="alert">{copyError}</p>}
    {shown.length === 0 ? <div className="admin-table-empty"><Users size={36} /><h3>{teachers.length === 0 ? "لا يوجد مدرسون بعد" : "لا توجد نتائج مطابقة"}</h3><p>{teachers.length === 0 ? (isSuperAdmin ? "أضف أول مدرس لبدء إدارة الحسابات والاشتراكات." : "لم يتم تخصيص مدرسين لحسابك بعد. تواصل مع السوبر أدمن.") : "جرّب اسمًا آخر أو اعرض كل حالات الحسابات."}</p>{teachers.length === 0 ? isSuperAdmin && (onCreateTeacher ? <button className="btn btn-primary" onClick={onCreateTeacher}>إضافة مدرس</button> : <Link href="/admin/teachers" className="btn btn-primary">إضافة مدرس</Link>) : <button className="btn btn-secondary" onClick={() => { setSearch(""); onFilterChange("all"); setPage(1); }}>مسح البحث والفلاتر</button>}</div> :
    <><p className="admin-table-hint">يمكنك تمرير الجدول أفقيًا لعرض جميع التفاصيل.</p><div className="admin-table-scroll" tabIndex={0} role="region" aria-label="جدول حسابات المدرسين"><table className="report-table admin-teachers-table"><thead><tr><th>المعلم</th><><th>البريد الإلكتروني</th><th>الهاتف</th><th>كود المعلم</th><th>تاريخ التسجيل</th><th>آخر دخول</th><th>المميزات</th></><th>الطلاب والمجموعات</th>{canViewFinance && <th>قيمة الاشتراك</th>}<th>حالة الحساب</th>{canViewFinance && <th>مدة الاشتراك</th>}<th>الإجراءات</th></tr></thead><tbody>{shown.map(teacher => {
      const state = teacherStatus(teacher, now);
      const updating = updatingId === teacher.id;
      const digits = (teacher.phone || "").replace(/[^0-9]/g, "").replace(/^00/, "");
      const whatsappPhone = digits.length === 11 && digits.startsWith("0") ? "20" + digits.slice(1) : digits;
      return <tr key={teacher.id} aria-busy={updating} className={updating ? "admin-row-updating" : ""}>
        <><td><strong className="admin-single-row-name">{teacher.name}</strong></td><td dir="ltr">{teacher.email || "—"}</td><td dir="ltr">{whatsappPhone ? <a className="admin-phone-link" href={`https://wa.me/${whatsappPhone}`} target="_blank" rel="noopener noreferrer" aria-label={`واتساب ${teacher.name}`}>{teacher.phone}</a> : "—"}</td><td>{teacher.teacherCode ? <div className="admin-teacher-code"><code dir="ltr">{teacher.teacherCode}</code><button aria-label={`نسخ كود ${teacher.name}`} title={copiedId === teacher.id ? "تم النسخ" : "نسخ الكود"} onClick={() => void copyCode(teacher)}>{copiedId === teacher.id ? <Check size={14} /> : <Copy size={14} />}</button></div> : "—"}</td><td>{formatDate(teacher.created_at)}</td><td>{formatDate(teacher.last_login_at || teacher.last_seen_at)}</td><td><div className="admin-teacher-feature-badges">{teacher.has_bills_feature && <span>فواتير</span>}{teacher.has_attendance_feature !== false && <span>حضور</span>}{teacher.is_center_mode && <span>سنتر</span>}{!teacher.has_bills_feature && teacher.has_attendance_feature === false && !teacher.is_center_mode && "—"}</div></td></>
        <td><div className="admin-teacher-counts"><span><b>{studentCounts ? number(studentCounts[teacher.id] || 0) : "—"}</b> طالب</span><span><b>{groupCounts ? number(groupCounts[teacher.id] || 0) : "—"}</b> مجموعة</span></div></td>
        {canViewFinance && <td><strong className="admin-money">{number(teacher.subscription_price || 0)} <small>ج</small></strong></td>}
        <td><span className="admin-status" data-status={state}>{LABELS[state]}</span>{isSuperAdmin && <button className="admin-text-action" disabled={busy} onClick={() => void onToggleActive(teacher)}>{teacher.is_active ? "تعطيل الحساب" : state === "pending" ? "الموافقة والتفعيل" : "تفعيل الحساب"}</button>}</td>
        {canViewFinance && <td><div className="admin-subscription-dates"><span>من <b>{formatDate(teacher.subscription_started_at)}</b></span><span>إلى <b>{formatDate(teacher.subscription_expires_at)}</b></span></div></td>}
        <td><div className="admin-row-actions"><button className="btn btn-secondary" disabled={busy} onClick={() => onOpenFeatures(teacher)}><Settings size={15} />المميزات</button>{isSuperAdmin && <><button className="btn-icon" title={onEditTeacher ? "تعديل بيانات المدرس" : "تعديل الاشتراك"} aria-label={`${onEditTeacher ? "تعديل بيانات" : "تعديل اشتراك"} ${teacher.name}`} disabled={busy} onClick={() => onEditTeacher ? onEditTeacher(teacher) : edit(teacher)}>{onEditTeacher ? <Edit3 size={17} /> : <Calendar size={17} />}</button><button className="btn-icon" title="تجديد سنة من تاريخ الانتهاء أو اليوم، أيهما أحدث" aria-label={`تجديد سنة للمدرس ${teacher.name}`} disabled={busy} onClick={() => void onRenewYear(teacher)}><RefreshCw size={17} /></button><button className="btn-icon" title={teacher.hidden_from_admin ? "إظهار للأدمنز" : "إخفاء عن الأدمنز"} aria-label={`${teacher.hidden_from_admin ? "إظهار" : "إخفاء"} ${teacher.name} للأدمنز`} disabled={busy} onClick={() => void onToggleVisibility(teacher)}>{teacher.hidden_from_admin ? <Eye size={17} /> : <EyeOff size={17} />}</button><button className="btn-icon admin-danger-action" title="حذف الحساب" aria-label={`حذف حساب ${teacher.name}`} disabled={busy} onClick={() => onDeleteTeacher(teacher)}><Trash2 size={17} /></button></>}</div>{isSuperAdmin && teacher.hidden_from_admin && <small className="admin-hidden-label">مخفي عن الأدمنز</small>}</td>
      </tr>;
    })}</tbody></table></div></>}
    {filtered.length > 0 && <div className="admin-table-pagination"><span>عرض {number((currentPage - 1) * PAGE_SIZE + 1)}–{number(Math.min(currentPage * PAGE_SIZE, filtered.length))} من {number(filtered.length)} مدرس</span><div><button className="btn btn-secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>السابق</button><span>{number(currentPage)} / {number(pages)}</span><button className="btn btn-secondary" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>التالي</button></div></div>}
    {editing && <AdminDialog title="تعديل الاشتراك" subtitle={editing.name} busy={busy} onClose={() => setEditing(null)}><form onSubmit={save} className="admin-subscription-form"><label>قيمة الاشتراك بالجنيه<input type="number" min="0" step="0.01" required value={price} disabled={busy} onChange={event => setPrice(event.target.value)} /></label><label>بداية الاشتراك<input type="date" value={start} disabled={busy} onInput={event => setStart(event.currentTarget.value)} onChange={event => setStart(event.target.value)} /></label><label>انتهاء الاشتراك<input type="date" min={start || undefined} value={expiry} disabled={busy} onInput={event => setExpiry(event.currentTarget.value)} onChange={event => setExpiry(event.target.value)} /></label><p className="admin-muted">يشمل تاريخ الانتهاء اليوم المحدد بالكامل. يمكنك ترك التاريخ فارغًا لإزالته.</p>{formError && <p className="admin-inline-error" role="alert">{formError}</p>}<div className="admin-dialog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setEditing(null)}>إلغاء</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "جاري الحفظ…" : "حفظ الاشتراك"}</button></div></form></AdminDialog>}
  </div>;
}
