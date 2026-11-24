export const SUBSCRIPTION_LABELS: Record<string, string> = {
  active: "نشط", trialing: "فترة تجربة", past_due: "متأخر السداد", canceled: "ملغي", incomplete: "غير مكتمل",
  revoked: "تم إيقافه", unpaid: "غير مدفوع", refunded: "مسترد", disputed: "محل نزاع", pending_verification: "بانتظار التأكيد",
};
export const INTERVAL_LABELS: Record<string, string> = { month: "شهري", year: "سنوي", one_time: "مرة واحدة" };
export interface SubscriptionFilters { search: string; status: string; source: string; from: string; to: string; }
export const EMPTY_SUBSCRIPTION_FILTERS: SubscriptionFilters = { search: "", status: "all", source: "all", from: "", to: "" };
export interface AdminSubscription {
  _id: string; userId: { _id: string; name: string; email: string; teacherCode?: string; is_active: boolean; provisioning_status?: string; is_email_verified?: boolean } | null;
  customerName?: string; customerEmail: string; productName?: string; status: string; billingInterval: string; currency: string; amount: number;
  polarSubscriptionId: string; polarCustomerId: string; polarProductId: string; isDemo: boolean;
  startedAt?: string; currentPeriodStart?: string; currentPeriodEnd?: string; createdAt: string;
  cancelAtPeriodEnd: boolean; canceledAt?: string; lastWebhookEvent?: string; lastWebhookAt?: string;
}
export interface SubscriptionListing {
  subscriptions: AdminSubscription[]; total: number; page: number; pages: number;
  stats: Record<string, { count: number }>;
  amounts: { currency: string; billingInterval: string; isDemo: boolean; count: number; totalAmount: number }[];
  sources: { real: number; demo: number };
}
export function subscriptionQuery(filters: SubscriptionFilters, page = 1, limit = 10): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), source: filters.source });
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  return "/polar/admin/subscriptions?" + params;
}
export function subscriptionAccountLabel(subscription: AdminSubscription): string {
  const teacher = subscription.userId;
  if (!teacher) return "غير مرتبط بحساب";
  if (teacher.provisioning_status === "pending_verification") return "بانتظار تأكيد البريد";
  if (teacher.provisioning_status === "pending_activation") return "بانتظار تفعيل الحساب";
  return teacher.is_active ? "حساب مفعّل" : "حساب معطل";
}
export function subscriptionMoney(amount: number, currency: string): string {
  try { return new Intl.NumberFormat("ar-EG-u-nu-latn", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return amount.toLocaleString("ar-EG-u-nu-latn") + " " + currency; }
}
export async function allMatchingSubscriptions(filters: SubscriptionFilters, load: (path: string) => Promise<SubscriptionListing>): Promise<AdminSubscription[]> {
  const first = await load(subscriptionQuery(filters, 1, 100));
  const rows = new Map(first.subscriptions.map(subscription => [subscription._id, subscription]));
  for (let page = 2; page <= first.pages; page++) {
    const result = await load(subscriptionQuery(filters, page, 100));
    for (const subscription of result.subscriptions) rows.set(subscription._id, subscription);
  }
  return [...rows.values()];
}
