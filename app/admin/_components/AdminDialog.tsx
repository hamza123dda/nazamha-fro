"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export default function AdminDialog({ title, subtitle, busy = false, onClose, children }: {
  title: string; subtitle?: string; busy?: boolean; onClose: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <div className="modal-overlay admin-dialog-overlay" onClick={event => { if (!busy && event.target === event.currentTarget) onClose(); }}>
    <div ref={ref} className="glass-panel panel-content admin-dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
      onKeyDown={event => {
        if (event.key === "Escape" && !busy) onClose();
        if (event.key !== "Tab") return;
        const nodes = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href]') || []).filter(node => node.getClientRects().length);
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (!first) { event.preventDefault(); return; }
        if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === ref.current)) { event.preventDefault(); first.focus(); }
      }}>
      <header className="admin-dialog-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="btn-icon" aria-label="إغلاق النافذة" onClick={onClose} disabled={busy}><X size={20} /></button></header>
      {children}
    </div>
  </div>;
}
