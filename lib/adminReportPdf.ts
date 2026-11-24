export interface AdminReport {
  title: string; subtitle: string; fileName: string;
  summary: { label: string; value: string | number }[];
  columns: string[]; rows: (string | number)[][]; notes?: string[];
}

/** Render each measured paper page separately, so Arabic rows never get cut in half. */
export async function exportAdminReportPDF(report: AdminReport): Promise<void> {
  const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas")]);
  const frame = document.createElement("iframe");
  frame.title = "تجهيز تقرير PDF";
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-20000px;top:0;width:1123px;height:794px;border:0;pointer-events:none";
  document.body.appendChild(frame);
  try {
    const doc = frame.contentDocument;
    if (!doc) throw new Error("تعذر تجهيز ملف التقرير.");
    doc.open(); doc.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"></head><body></body></html>'); doc.close();
    const style = doc.createElement("style");
    style.textContent = `*{box-sizing:border-box}body{margin:0;background:#fff;color:#16243b;font-family:Tahoma,Arial,sans-serif}.paper{width:1123px;height:794px;padding:28px 32px;display:flex;flex-direction:column;background:#fff}.report-title{margin:0;font-size:26px;color:#0f766e;line-height:1.5}.subtitle{font-size:14px;line-height:1.6;margin:4px 0 10px;color:#475569}.summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:6px 0 10px}.metric{border:1px solid #d6e3e9;border-radius:7px;padding:8px 10px;background:#f5f8fc}.metric span{display:block;font-size:12px;color:#475569}.metric b{font-size:18px;color:#0f766e;line-height:1.5}.notes{font-size:12px;color:#475569;line-height:1.6;margin:4px 0 10px;white-space:pre-wrap}.content{flex:1;min-height:0;overflow:hidden}table{border-collapse:collapse;width:100%;table-layout:fixed}th{background:#11263b;color:#fff;font-size:13px;line-height:1.5}td{font-size:13px;line-height:1.65;color:#1e293b;white-space:pre-wrap;overflow-wrap:anywhere}td,th{border:1px solid #dce5ed;padding:7px 6px;text-align:right;vertical-align:middle}tbody tr:nth-child(even){background:#f3f7fa}.footer{display:flex;justify-content:space-between;border-top:1px solid #dce5ed;margin-top:10px;padding-top:8px;font-size:11px;color:#64748b;flex-shrink:0}`;
    doc.head.appendChild(style);
    const text = (tag: string, value: string | number, parent: HTMLElement, className?: string) => {
      const element = doc.createElement(tag); element.textContent = String(value); if (className) element.className = className; parent.appendChild(element); return element;
    };
    const generatedAt = new Date().toLocaleString("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" });
    const pages: { paper: HTMLElement; content: HTMLElement; body: HTMLElement; counter: HTMLElement }[] = [];
    const makePage = (first: boolean) => {
      const paper = doc.createElement("section"); paper.className = "paper"; doc.body.appendChild(paper);
      text("h1", report.title, paper, "report-title"); text("p", report.subtitle, paper, "subtitle");
      if (first && report.summary.length) {
        const summary = doc.createElement("div"); summary.className = "summary"; paper.appendChild(summary);
        for (const metric of report.summary) { const cell = doc.createElement("div"); cell.className = "metric"; summary.appendChild(cell); text("span", metric.label, cell); text("b", metric.value, cell); }
      }
      if (first && report.notes?.length) text("p", report.notes.join("\n"), paper, "notes");
      const content = doc.createElement("div"); content.className = "content"; paper.appendChild(content);
      const table = doc.createElement("table"); content.appendChild(table);
      const head = doc.createElement("thead"), header = doc.createElement("tr"); head.appendChild(header); table.appendChild(head);
      for (const title of report.columns) text("th", title, header);
      const body = doc.createElement("tbody"); table.appendChild(body);
      const footer = doc.createElement("div"); footer.className = "footer"; paper.appendChild(footer);
      text("span", "نظامها | " + generatedAt + " بتوقيت القاهرة", footer);
      const counter = text("span", "", footer);
      const page = { paper, content, body, counter }; pages.push(page); return page;
    };
    await doc.fonts.ready;
    let current = makePage(true);
    const rows = report.rows.length ? report.rows : [report.columns.map((_, i) => i === 0 ? "لا توجد بيانات في نطاق التقرير" : "-")];
    for (const values of rows) {
      const row = doc.createElement("tr");
      for (let i = 0; i < report.columns.length; i++) { const cell = text("td", values[i] ?? "-", row); cell.dir = "auto"; }
      current.body.appendChild(row);
      if (current.content.scrollHeight > current.content.clientHeight + 1) {
        current.body.removeChild(row);
        if (!current.body.children.length) throw new Error("أحد صفوف التقرير طويل جدًا. اختصر الحقول الطويلة ثم أعد التصدير.");
        current = makePage(false); current.body.appendChild(row);
        if (current.content.scrollHeight > current.content.clientHeight + 1) throw new Error("تعذر احتواء أحد صفوف التقرير داخل الصفحة.");
      }
    }
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
    pdf.setProperties({ title: report.title, subject: report.subtitle, creator: "Nazamha" });
    for (let index = 0; index < pages.length; index++) {
      pages[index].counter.textContent = `صفحة ${index + 1} من ${pages.length}`;
      const canvas = await html2canvas(pages[index].paper, { scale: 2, backgroundColor: "#ffffff", width: 1123, height: 794, logging: false, windowWidth: 1123, windowHeight: 794 });
      if (index) pdf.addPage();
      pdf.addImage(canvas.toDataURL("image/jpeg", .94), "JPEG", 0, 0, 297, 210);
    }
    pdf.save(report.fileName);
  } finally { frame.remove(); }
}
