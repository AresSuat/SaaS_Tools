import { INVOICE_STATUSES, QUOTE_STATUSES } from "../lib/format.js";

export function StatusBadge({ kind, status }) {
  const labels = kind === "invoice" ? INVOICE_STATUSES : QUOTE_STATUSES;
  return <span className={`badge ${status}`}>{labels[status] || status}</span>;
}
