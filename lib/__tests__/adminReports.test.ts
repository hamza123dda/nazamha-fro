import { allMatchingSubscriptions, EMPTY_SUBSCRIPTION_FILTERS, subscriptionAccountLabel, subscriptionQuery, type AdminSubscription } from "../adminSubscriptions";
import { buildDashboardReport, buildSubscriptionsReport, buildTeachersReport } from "../adminReports";
import type { Teacher } from "../types";
const teacher: Teacher = { id: "teacher", name: "تجريبي", email: "demo@example.test", subscription_price: 250, monthly_price: 50, is_admin: false, is_active: true, has_bills_feature: false, has_attendance_feature: true, is_center_mode: false, created_at: "2026-11-22" };
const sub = (id: string, overrides: Partial<AdminSubscription> = {}): AdminSubscription => ({ _id: id, userId: null, customerEmail: "demo@example.test", status: "active", billingInterval: "month", currency: "USD", amount: 10, polarSubscriptionId: id, polarCustomerId: "customer", polarProductId: "product", isDemo: false, createdAt: "2026-11-22", cancelAtPeriodEnd: false, ...overrides });
test("teacher exports respect financial view permission", () => {
  const report = buildTeachersReport([teacher], false);
  expect(report.columns).not.toContain("قيمة الاشتراك");
  expect(report.rows.flat().join(" ")).not.toContain("250");
  expect(buildTeachersReport([teacher], true).rows.flat().join(" ")).toContain("250");
});
test("the report describes its current search and status scope", () => {
  expect(buildTeachersReport([teacher], true, "demo", "expired").subtitle).toContain("منتهي الاشتراك");
  expect(buildTeachersReport([teacher], true, "demo", "expired").subtitle).toContain("demo");
});
test("the teacher report is a complete data table without summary cards", () => {
  const report = buildTeachersReport([teacher, { ...teacher, id: "two", name: "مدرس ثان" }], true, "", "all", { students: { teacher: 12 }, groups: { teacher: 3 } });
  expect(report.summary).toEqual([]);
  expect(report.rows).toHaveLength(2);
  expect(report.columns).toEqual(expect.arrayContaining(["التسجيل", "آخر دخول", "المميزات", "الطلاب / المجموعات", "الظهور للأدمن"]));
  expect(report.rows[0]).toContain("12 / 3");
  expect(report.rows.every(row => row.length === report.columns.length)).toBe(true);
});
test("unavailable counts remain unavailable in dashboard PDFs", () => {
  const report = buildDashboardReport([teacher], null, true);
  expect(report.summary.find(metric => metric.label === "الطلاب")?.value).toBe("غير متاح");
});
test("different currencies, periods and demo sources never become one monetary total", () => {
  const report = buildSubscriptionsReport([sub("real-month"), sub("real-year", { billingInterval: "year", amount: 100 }), sub("egp", { currency: "EGP", amount: 250 }), sub("demo", { isDemo: true, amount: 20 })], EMPTY_SUBSCRIPTION_FILTERS);
  expect(report.notes).toHaveLength(6);
  expect(report.summary.find(metric => metric.label === "تجريبية")?.value).toBe("1");
  expect(report.rows.find(row => row[0] === "demo")?.at(-1)).toBe("تجريبي");
});
test("export loads every matching page and deduplicates records", async () => {
  const load = jest.fn().mockResolvedValueOnce({ subscriptions: [sub("a")], pages: 3 }).mockResolvedValueOnce({ subscriptions: [sub("b")], pages: 3 }).mockResolvedValueOnce({ subscriptions: [sub("b"), sub("c")], pages: 3 });
  const result = await allMatchingSubscriptions({ ...EMPTY_SUBSCRIPTION_FILTERS, source: "demo", search: "teacher" }, load);
  expect(result.map(row => row._id)).toEqual(["a", "b", "c"]);
  expect(load).toHaveBeenCalledTimes(3);
  expect(load.mock.calls[2][0]).toContain("page=3");
  expect(load.mock.calls[0][0]).toContain("source=demo");
});
test("query values are escaped as URL text", () => {
  expect(subscriptionQuery({ ...EMPTY_SUBSCRIPTION_FILTERS, search: "a&b" })).toContain("search=a%26b");
});
test("an inactive linked account is not mislabeled as awaiting activation", () => {
  expect(subscriptionAccountLabel(sub("x", { userId: { _id: "t", name: "test", email: "demo@example.test", is_active: false, provisioning_status: "active" } }))).toBe("حساب معطل");
});
