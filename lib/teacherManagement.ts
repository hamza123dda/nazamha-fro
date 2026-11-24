import type { Teacher } from "./types";
import { dateInput, subscriptionDateIso } from "./adminDashboard";

export interface AdminPlan { id: string; name: string; price_egp: number; features: string[]; }
export interface TeacherForm {
  name: string; email: string; password: string; phone: string;
  subscription_price: string; plan_id: string; subscription_expires_at: string;
  has_bills_feature: boolean; has_attendance_feature: boolean; is_center_mode: boolean;
}
export function teacherForm(teacher?: Teacher, now = new Date()): TeacherForm {
  const nextYear = new Date(now); nextYear.setUTCFullYear(nextYear.getUTCFullYear() + 1);
  return {
    name: teacher?.name || "", email: teacher?.email || "", password: "", phone: teacher?.phone || "",
    subscription_price: String(teacher?.subscription_price ?? 0), plan_id: teacher?.plan_id || "",
    subscription_expires_at: teacher ? dateInput(teacher.subscription_expires_at) : dateInput(nextYear.toISOString()),
    has_bills_feature: teacher?.has_bills_feature ?? false,
    has_attendance_feature: teacher?.has_attendance_feature ?? true, is_center_mode: teacher?.is_center_mode ?? false,
  };
}
export function validateTeacherForm(form: TeacherForm, teachers: Teacher[], editing?: Teacher, now = new Date()): Partial<Record<keyof TeacherForm, string>> {
  const errors: Partial<Record<keyof TeacherForm, string>> = {};
  if (form.name.trim().length < 2) errors.name = "الاسم يجب أن يكون حرفين على الأقل";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "أدخل بريدًا إلكترونيًا صحيحًا";
  else if (teachers.some(teacher => teacher.id !== editing?.id && teacher.email?.toLowerCase() === form.email.trim().toLowerCase())) errors.email = "هذا البريد الإلكتروني مستخدم بالفعل";
  if ((!editing || form.password) && form.password.length < 6) errors.password = "كلمة المرور يجب أن تكون 6 أحرف على الأقل";
  if (form.phone.trim() && !/^[+\d\s()\-]{7,20}$/.test(form.phone.trim())) errors.phone = "رقم الهاتف غير صالح";
  if (!form.subscription_price.trim() || !Number.isFinite(Number(form.subscription_price)) || Number(form.subscription_price) < 0) errors.subscription_price = "أدخل سعرًا يساوي صفرًا أو أكبر";
  if (form.subscription_expires_at) {
    try {
      const expiry = subscriptionDateIso(form.subscription_expires_at, true);
      if (!editing && form.subscription_expires_at < dateInput(now.toISOString())) errors.subscription_expires_at = "تاريخ الانتهاء لا يمكن أن يكون في الماضي";
      if (editing?.subscription_started_at && Date.parse(expiry) < Date.parse(editing.subscription_started_at)) errors.subscription_expires_at = "تاريخ الانتهاء يجب ألا يسبق بداية الاشتراك";
    } catch { errors.subscription_expires_at = "تاريخ الاشتراك غير صالح"; }
  }
  return errors;
}
export function teacherFormPayload(form: TeacherForm, editing?: Teacher): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    name: form.name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim(),
    subscription_price: Number(form.subscription_price),
    has_bills_feature: form.has_bills_feature, has_attendance_feature: form.has_attendance_feature, is_center_mode: form.is_center_mode,
  };
  if (form.password) payload.password = form.password;
  if (!editing || form.plan_id !== (editing.plan_id || "")) payload.plan_id = form.plan_id || null;
  if (!editing || form.subscription_expires_at !== dateInput(editing.subscription_expires_at)) payload.subscription_expires_at = form.subscription_expires_at ? subscriptionDateIso(form.subscription_expires_at, true) : null;
  return payload;
}
