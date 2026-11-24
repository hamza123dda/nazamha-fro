import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Teacher } from "../types";
import { dateInput, isExpiringSoon, matchesTeacherFilter, normalizeAdminTeacher, subscriptionDateIso, teacherStatus } from "../adminDashboard";
import TeachersTable from "../../app/admin/_components/TeachersTable";

const now = Date.parse("2026-11-22T12:00:00Z");
const makeTeacher = (overrides: Partial<Teacher> = {}): Teacher => ({ id: "teacher-1", name: "أحمد", email: "teacher@example.test", is_admin: false, is_active: true, has_bills_feature: false, has_attendance_feature: true, is_center_mode: false, created_at: "2026-11-01T00:00:00Z", ...overrides });

test("active accounts without an expiry agree between the KPI and filter", () => {
  const teacher = makeTeacher();
  expect(teacherStatus(teacher, now)).toBe("active");
  expect(matchesTeacherFilter(teacher, "active", now)).toBe(true);
  expect(isExpiringSoon(teacher, now)).toBe(false);
});
test("pending, expired and disabled are exclusive, including a pending account with an old expiry", () => {
  const samples = [makeTeacher(), makeTeacher({ is_active: false }), makeTeacher({ subscription_expires_at: "2026-11-01" }), makeTeacher({ is_active: false, subscription_started_at: "2026-11-01" }), makeTeacher({ is_active: false, subscription_expires_at: "2026-11-01" })];
  expect(samples.map(teacher => teacherStatus(teacher, now))).toEqual(["active", "pending", "expired", "disabled", "pending"]);
  for (const teacher of samples) expect(["active", "pending", "expired", "disabled"].filter(state => teacherStatus(teacher, now) === state)).toHaveLength(1);
});
test("renewal alerts only include active subscriptions expiring within thirty days", () => {
  expect(isExpiringSoon(makeTeacher({ subscription_expires_at: new Date(now + 30 * 86400000).toISOString() }), now)).toBe(true);
  expect(isExpiringSoon(makeTeacher({ subscription_expires_at: new Date(now + 31 * 86400000).toISOString() }), now)).toBe(false);
  expect(isExpiringSoon(makeTeacher({ is_active: false, subscription_expires_at: "2026-12-01" }), now)).toBe(false);
  expect(isExpiringSoon(makeTeacher({ subscription_expires_at: "2026-11-01" }), now)).toBe(false);
});
test("malformed or absent dates do not crash rendering", () => {
  expect(dateInput("invalid-date")).toBe("");
  expect(dateInput(null)).toBe("");
  expect(dateInput("2026-11-22T23:59:59.999Z")).toBe("2026-11-23");
});
test.each(["2026-11-22", "2026-07-01", "2026-04-24", "2026-10-29"])("subscription boundaries cover exactly the chosen Cairo day (%s)", day => {
  const start = subscriptionDateIso(day), end = subscriptionDateIso(day, true);
  expect(dateInput(start)).toBe(day);
  expect(dateInput(end)).toBe(day);
  expect(dateInput(new Date(Date.parse(start) - 1).toISOString())).not.toBe(day);
  expect(dateInput(new Date(Date.parse(end) + 1).toISOString())).not.toBe(day);
});
test("the persisted centers feature is reflected after reload", () => {
  expect(normalizeAdminTeacher({ ...makeTeacher(), features: { centers: true } }).has_centers_feature).toBe(true);
  expect(normalizeAdminTeacher({ ...makeTeacher(), has_centers_feature: true, features: { centers: false } }).has_centers_feature).toBe(false);
});

const renderTable = (superAdmin: boolean, finance: boolean, teachers = [makeTeacher()], management = false) => renderToStaticMarkup(createElement(TeachersTable, {
  teachers, studentCounts: null, groupCounts: null, isSuperAdmin: superAdmin, canViewFinance: finance, busy: false, updatingId: null, now, filter: "all", onFilterChange: jest.fn(), onToggleActive: jest.fn(), onToggleVisibility: jest.fn(), onDeleteTeacher: jest.fn(), onUpdateTeacher: jest.fn(), onRenewYear: jest.fn(), onOpenFeatures: jest.fn(), onEditTeacher: management ? jest.fn() : undefined,
}));
test("teacher management keeps name, email, phone and code in separate columns", () => {
  const html = renderTable(true, true, [makeTeacher()], true);
  expect(html).toContain("<th>البريد الإلكتروني</th>");
  expect(html).toContain("<th>الهاتف</th>");
  expect(html).toContain("<th>كود المعلم</th>");
  expect(html).toContain('<td dir="ltr">teacher@example.test</td>');
  expect(html).not.toContain('class="admin-teacher-identity"');
  expect(html).toContain("تعديل بيانات أحمد");
});
test("ordinary admins see neither finance nor super-admin write controls", () => {
  const html = renderTable(false, false);
  expect(html).not.toContain("قيمة الاشتراك");
  expect(html).not.toContain("تعديل اشتراك");
  expect(html).not.toContain("حذف حساب");
  expect(html).not.toContain("تعطيل الحساب");
  expect(html).toContain("المميزات");
});
test("financial read permission does not grant subscription write controls", () => {
  const html = renderTable(false, true);
  expect(html).toContain("قيمة الاشتراك");
  expect(html).not.toContain("تعديل اشتراك");
});
test("super admins retain subscription management and delete actions", () => {
  const html = renderTable(true, true);
  expect(html).toContain("تعديل اشتراك أحمد");
  expect(html).toContain("حذف حساب أحمد");
});
test("an unassigned admin gets a precise empty state", () => {
  expect(renderTable(false, false, [])).toContain("لم يتم تخصيص مدرسين لحسابك بعد");
});
test("large lists are paginated instead of rendering every row", () => {
  const teachers = Array.from({ length: 16 }, (_, i) => makeTeacher({ id: `id-${i}`, email: `row-${i}@example.test` }));
  const html = renderTable(true, true, teachers);
  expect(html).toContain("row-14@example.test");
  expect(html).not.toContain("row-15@example.test");
  expect(html).toContain("التالي");
});
