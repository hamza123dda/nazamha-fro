import type { Teacher } from "@/lib/types";

export type TeacherStatus = "active" | "pending" | "expired" | "disabled";
export type TeacherFilter = "all" | TeacherStatus | "expiring";

export function teacherStatus(teacher: Teacher, now = Date.now()): TeacherStatus {
  if (!teacher.is_active && !teacher.subscription_started_at) return "pending";
  const expiry = Date.parse(teacher.subscription_expires_at || "");
  if (Number.isFinite(expiry) && expiry < now) return "expired";
  return teacher.is_active ? "active" : "disabled";
}

export function isExpiringSoon(teacher: Teacher, now = Date.now()): boolean {
  const expiry = Date.parse(teacher.subscription_expires_at || "");
  return teacherStatus(teacher, now) === "active" && expiry >= now && expiry <= now + 30 * 86400000;
}

export function normalizeAdminTeacher(teacher: Teacher & { _id?: string; features?: { centers?: boolean } }): Teacher {
  return { ...teacher, id: teacher.id || String(teacher._id || ""), has_centers_feature: teacher.features?.centers ?? teacher.has_centers_feature ?? false };
}

const cairoDateFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" });
export function dateInput(value?: string | null): string {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return "";
  const parts = cairoDateFormatter.formatToParts(date);
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)!.value).join("-");
}

/** First/last instant of a Cairo calendar day, including daylight-saving changes. */
export function subscriptionDateIso(day: string, endOfDay = false): string {
  const utc = Date.parse(day + "T00:00:00.000Z");
  if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 10) !== day) throw new Error("تاريخ غير صالح");
  const target = endOfDay ? new Date(utc + 86400000).toISOString().slice(0, 10) : day;
  let low = utc - 86400000, high = utc + 2 * 86400000;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (dateInput(new Date(middle).toISOString()) < target) low = middle + 1;
    else high = middle;
  }
  return new Date(low - (endOfDay ? 1 : 0)).toISOString();
}

export function formatDate(value?: string | null): string {
  return dateInput(value) ? new Date(value!).toLocaleDateString("ar-EG", { timeZone: "Africa/Cairo", year: "numeric", month: "short", day: "numeric" }) : "—";
}

export function matchesTeacherFilter(teacher: Teacher, filter: TeacherFilter, now = Date.now()): boolean {
  return filter === "all" || (filter === "expiring" ? isExpiringSoon(teacher, now) : teacherStatus(teacher, now) === filter);
}
