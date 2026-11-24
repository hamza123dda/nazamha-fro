import type { Teacher } from "../types";
import { teacherForm, teacherFormPayload, validateTeacherForm } from "../teacherManagement";
import { dateInput } from "../adminDashboard";
const now = new Date("2026-11-22T12:00:00Z");
const teacher: Teacher = { id: "one", name: "أحمد", email: "ahmed@example.test", is_admin: false, is_active: true, has_bills_feature: true, has_attendance_feature: false, is_center_mode: false, subscription_price: 99.5, subscription_started_at: "2026-01-01T00:00:00Z", subscription_expires_at: "2026-02-01T10:30:00Z", created_at: "2026-01-01" };
const valid = () => ({ ...teacherForm(undefined, now), name: "  مدرس تجريبي  ", email: " DEMO@EXAMPLE.TEST ", password: "123456" });
test("new forms calculate fresh defaults whenever they open", () => {
  expect(teacherForm(undefined, now).subscription_expires_at).toBe("2027-11-22");
  expect(teacherForm(undefined, new Date("2026-12-10")).subscription_expires_at).toBe("2027-12-10");
});
test("saving unrelated edits on an expired account is allowed and preserves its precise timestamp", () => {
  const form = teacherForm(teacher, now);
  expect(validateTeacherForm(form, [teacher], teacher, now)).toEqual({});
  expect(teacherFormPayload(form, teacher)).not.toHaveProperty("subscription_expires_at");
  expect(teacherFormPayload(form, teacher)).not.toHaveProperty("password");
});
test("accounts without an expiry keep it absent instead of gaining a default year", () => {
  const row = { ...teacher, subscription_expires_at: null };
  const form = teacherForm(row, now);
  expect(form.subscription_expires_at).toBe("");
  expect(teacherFormPayload(form, row)).not.toHaveProperty("subscription_expires_at");
});
test("names, emails and phone clearing use the values the server actually stores", () => {
  const form = valid();
  expect(teacherFormPayload(form)).toMatchObject({ name: "مدرس تجريبي", email: "demo@example.test", phone: "", password: "123456", subscription_price: 0 });
});
test.each(["", "-1", "Infinity", "NaN", "abc"])("invalid prices cannot become zero silently (%s)", price => {
  expect(validateTeacherForm({ ...valid(), subscription_price: price }, [], undefined, now)).toHaveProperty("subscription_price");
});
test("duplicate email checks ignore case and surrounding spaces", () => {
  expect(validateTeacherForm({ ...valid(), email: " AHMED@EXAMPLE.TEST " }, [teacher], undefined, now)).toHaveProperty("email");
});
test("creating an already expired account is rejected, but expiring today covers the whole Cairo day", () => {
  expect(validateTeacherForm({ ...valid(), subscription_expires_at: "2026-11-21" }, [], undefined, now)).toHaveProperty("subscription_expires_at");
  const form = { ...valid(), subscription_expires_at: "2026-11-22" };
  expect(validateTeacherForm(form, [], undefined, now)).toEqual({});
  const expiry = teacherFormPayload(form).subscription_expires_at as string;
  expect(expiry).toBe("2026-11-22T21:59:59.999Z");
  expect(dateInput(expiry)).toBe("2026-11-22");
});
test("features selected in the form are submitted explicitly", () => {
  expect(teacherFormPayload({ ...valid(), has_bills_feature: true, has_attendance_feature: false, is_center_mode: true })).toMatchObject({ has_bills_feature: true, has_attendance_feature: false, is_center_mode: true });
});
test("an unchanged legacy plan does not block an unrelated edit", () => {
  const row = { ...teacher, plan_id: "111111111111111111111111" };
  expect(teacherFormPayload(teacherForm(row), row)).not.toHaveProperty("plan_id");
});
