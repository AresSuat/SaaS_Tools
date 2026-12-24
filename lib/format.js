export const QUOTE_STATUSES = {
  draft: "Taslak",
  sent: "Gönderildi",
  accepted: "Kabul edildi",
  rejected: "Reddedildi",
};

export const INVOICE_STATUSES = {
  unpaid: "Ödenmedi",
  paid: "Ödendi",
  overdue: "Vadesi geçti",
};

export function formatMoney(cents, currency) {
  const amount = Number(cents || 0) / 100;
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: currency === "USD" ? "USD" : "TRY",
  }).format(amount);
}

export function dateOnly(value) {
  if (!value) return "";
  if (value instanceof Date) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(value);
  }
  return String(value).slice(0, 10);
}

export function formatDate(value) {
  const iso = dateOnly(value);
  if (!iso) return "—";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(date);
}

export function todayIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

export function addDaysIso(days) {
  const [year, month, day] = todayIso().split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function lineTotalCents(quantity, unitPriceCents) {
  return Math.round(Number(quantity) * Number(unitPriceCents));
}

export function sumItems(items) {
  return items.reduce((total, item) => total + lineTotalCents(item.quantity, item.unit_price_cents), 0);
}

export function reminderBody({ clientName, invoiceNumber, dueDate, amountLabel }) {
  return [
    `Sayın ${clientName},`,
    "",
    `${invoiceNumber} numaralı faturanızın vadesi ${formatDate(dueDate)} tarihinde dolmuştur.`,
    `Ödenmesi gereken tutar: ${amountLabel}.`,
    "",
    "Ödemeyi en kısa sürede tamamlamanızı rica ederiz.",
    "",
    "İyi çalışmalar.",
  ].join("\n");
}
