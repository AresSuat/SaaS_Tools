const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanText(value, max) {
  return String(value ?? "")
    .trim()
    .slice(0, max);
}

export function parseClient(input) {
  const name = cleanText(input.name, 120);
  const email = cleanText(input.email, 180).toLowerCase();
  const company = cleanText(input.company, 160);
  const notes = cleanText(input.notes, 2000);
  if (!name) return { error: "Müşteri adı gerekli." };
  if (!email) return { error: "E-posta gerekli." };
  if (!EMAIL.test(email)) return { error: "Geçerli bir e-posta girin." };
  return { value: { name, email, company, notes } };
}

export function parseItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: "En az bir kalem ekleyin." };
  }
  if (rawItems.length > 40) return { error: "En fazla 40 kalem ekleyebilirsiniz." };
  const items = [];
  for (const raw of rawItems) {
    const description = cleanText(raw.description, 200);
    const quantityText = String(raw.quantity ?? "").trim();
    const priceText = String(raw.unitPrice ?? raw.unit_price ?? "").trim();
    const quantity = Number(quantityText.replace(",", "."));
    const unitPrice = Number(priceText.replace(",", "."));
    if (!description) return { error: "Her kalemin açıklaması olmalı." };
    if (!quantityText) return { error: "Miktar gerekli." };
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 100000) {
      return { error: "Miktar 0'dan büyük olmalı." };
    }
    if (!priceText) return { error: "Birim fiyat gerekli." };
    if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 100000000) {
      return { error: "Birim fiyat geçersiz." };
    }
    items.push({
      description,
      quantity: Math.round(quantity * 100) / 100,
      unit_price_cents: Math.round(unitPrice * 100),
    });
  }
  return { value: items };
}

export function parseCurrency(value) {
  return value === "USD" ? "USD" : value === "TRY" ? "TRY" : null;
}

export function parseDate(value) {
  const text = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return text;
}
