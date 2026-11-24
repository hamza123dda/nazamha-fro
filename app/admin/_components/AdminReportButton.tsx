"use client";
import { useRef, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { exportAdminReportPDF, type AdminReport } from "@/lib/adminReportPdf";

export default function AdminReportButton({ getReport, disabled = false, label = "تقرير PDF" }: {
  getReport: () => AdminReport | Promise<AdminReport>; disabled?: boolean; label?: string;
}) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const running = useRef(false);
  return <div className="admin-report-control"><button className="btn btn-secondary" disabled={disabled || busy} onClick={async () => {
    if (running.current) return;
    running.current = true; setBusy(true); setError("");
    try { await exportAdminReportPDF(await getReport()); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "تعذر إنشاء التقرير. حاول مجددًا."); }
    finally { running.current = false; setBusy(false); }
  }}>{busy ? <RefreshCw size={15} className="admin-spinning" /> : <Download size={15} />}{busy ? "جاري تجهيز PDF…" : label}</button>{error && <p className="admin-inline-error" role="alert">{error}</p>}</div>;
}
