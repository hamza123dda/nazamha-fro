"use client";

import { useState } from "react";
import { Check, ToggleLeft, ToggleRight } from "lucide-react";
import type { Teacher } from "@/lib/types";
import AdminDialog from "./AdminDialog";

interface Props {
  teacher: Teacher;
  isSuperAdmin: boolean;
  busy: boolean;
  onClose: () => void;
  onUpdate: (id: string, values: Record<string, unknown>, message: string) => Promise<boolean>;
  onApprove: () => Promise<boolean>;
}
const FEATURES = [
  { key: "has_bills_feature", field: "has_bills_feature", label: "الفواتير المالية", description: "إدارة الحسابات وإصدار فواتير الطلاب" },
  { key: "has_attendance_feature", field: "has_attendance_feature", label: "الحضور والغياب", description: "تسجيل الحصص ومسح أكواد الطلاب" },
  { key: "is_center_mode", field: "is_center_mode", label: "نظام السنتر", description: "إتاحة إدارة الحسابات الفرعية" },
  { key: "has_centers_feature", field: "features.centers", label: "إدارة السناتر", description: "إتاحة إدارة السناتر في حساب المعلم", superOnly: true },
] as const;

export default function FeaturesModal({ teacher, isSuperAdmin, busy, onClose, onUpdate, onApprove }: Props) {
  const [message, setMessage] = useState(teacher.banner?.message || "");
  const [type, setType] = useState<"info" | "warning" | "success" | "danger">(teacher.banner?.type || "info");
  const [enabled, setEnabled] = useState(!!teacher.banner?.enabled);
  return <AdminDialog title="المميزات والإشعارات" subtitle={teacher.name} busy={busy} onClose={onClose}>
    <div className="admin-modal-features">{FEATURES.filter(feature => !("superOnly" in feature) || isSuperAdmin).map(feature => {
      const active = feature.key === "has_attendance_feature" ? teacher[feature.key] !== false : !!teacher[feature.key];
      return <div className="admin-feature-setting" key={feature.key}><div><strong>{feature.label}</strong><p>{feature.description}</p></div><button type="button" role="switch" aria-label={feature.label} aria-checked={active} className={`admin-feature-switch ${active ? "enabled" : ""}`} disabled={busy} onClick={() => void onUpdate(teacher.id, { [feature.field]: !active }, "تم حفظ الميزة.")}>{active ? <ToggleRight size={38} /> : <ToggleLeft size={38} />}</button></div>;
    })}</div>
    <form className="admin-subscription-form admin-banner-form" onSubmit={async event => {
      event.preventDefault();
      await onUpdate(teacher.id, { banner: { enabled, message, type } }, "تم حفظ إشعار المعلم.");
    }}>
      <h3>إشعار يظهر للمعلم</h3>
      <label className="admin-banner-checkbox"><input type="checkbox" checked={enabled} disabled={busy} onChange={event => setEnabled(event.target.checked)} />إظهار الإشعار في لوحة المعلم</label>
      <label>نوع الإشعار<select value={type} disabled={busy} onChange={event => setType(event.target.value as typeof type)}><option value="info">معلومة</option><option value="warning">تحذير</option><option value="success">نجاح</option><option value="danger">تنبيه مهم</option></select></label>
      <label>نص الإشعار<textarea placeholder="اكتب رسالة للمعلم…" value={message} maxLength={500} disabled={busy} onChange={event => setMessage(event.target.value)} /></label>
      <p className="admin-muted">تغييرات الإشعار تُطبق بعد الضغط على حفظ.</p>
      <button className="btn btn-primary" type="submit" disabled={busy || (enabled && !message.trim())}>{busy ? "جاري الحفظ…" : "حفظ الإشعار"}</button>
    </form>
    {isSuperAdmin && !teacher.is_active && !teacher.subscription_started_at && <div className="admin-approval-footer"><p>هذا الحساب بانتظار موافقتك. التفعيل يسجل بداية الاشتراك في نفس العملية.</p><button className="btn btn-primary" disabled={busy} onClick={() => void onApprove()}><Check size={17} />موافقة وتفعيل الحساب</button></div>}
  </AdminDialog>;
}
