"use client";

import { useMemo, useState } from "react";
import { saveQuoteAction } from "../app/actions.js";
import { formatMoney } from "../lib/format.js";
import { parseCurrency, parseItems } from "../lib/validate.js";

const emptyItem = () => ({ description: "", quantity: "1", unitPrice: "" });

export function QuoteForm({ clients, quote }) {
  const [currency, setCurrency] = useState(quote?.currency || "TRY");
  const [items, setItems] = useState(
    quote?.items?.length
      ? quote.items.map((item) => ({
          description: item.description,
          quantity: String(item.quantity),
          unitPrice: String(Number(item.unit_price_cents) / 100),
        }))
      : [emptyItem()],
  );
  const [error, setError] = useState("");

  const totalCents = useMemo(
    () =>
      items.reduce((sum, item) => {
        const quantity = Number(String(item.quantity).replace(",", "."));
        const price = Number(String(item.unitPrice).replace(",", "."));
        if (!Number.isFinite(quantity) || !Number.isFinite(price)) return sum;
        return sum + Math.round(quantity * Math.round(price * 100));
      }, 0),
    [items],
  );

  return (
    <form
      className="card form"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const clientId = String(formData.get("clientId") || "");
        if (!clientId) {
          setError("Müşteri seçin.");
          return;
        }
        if (!parseCurrency(currency)) {
          setError("Para birimi TRY veya USD olmalı.");
          return;
        }
        const parsedItems = parseItems(items);
        if (parsedItems.error) {
          setError(parsedItems.error);
          return;
        }
        formData.set("items", JSON.stringify(items));
        formData.set("currency", currency);
        const result = await saveQuoteAction(formData);
        if (result?.error) setError(result.error);
      }}
    >
      {quote ? <input type="hidden" name="id" value={quote.id} /> : null}
      <label>
        Müşteri
        <select name="clientId" defaultValue={quote?.client_id || ""}>
          <option value="">Müşteri seçin</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
              {client.company ? ` · ${client.company}` : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        Para birimi
        <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
          <option value="TRY">TRY</option>
          <option value="USD">USD</option>
        </select>
      </label>
      <div className="items">
        {items.map((item, index) => (
          <div className="item" key={index}>
            <label>
              Açıklama
              <input
                value={item.description}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = { ...item, description: event.target.value };
                  setItems(next);
                }}
              />
            </label>
            <label>
              Miktar
              <input
                inputMode="decimal"
                value={item.quantity}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = { ...item, quantity: event.target.value };
                  setItems(next);
                }}
              />
            </label>
            <label>
              Birim fiyat
              <input
                inputMode="decimal"
                value={item.unitPrice}
                onChange={(event) => {
                  const next = [...items];
                  next[index] = { ...item, unitPrice: event.target.value };
                  setItems(next);
                }}
              />
            </label>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}
              disabled={items.length === 1}
            >
              Sil
            </button>
          </div>
        ))}
      </div>
      <div className="toolbar">
        <button type="button" className="btn secondary" onClick={() => setItems([...items, emptyItem()])}>
          Kalem ekle
        </button>
        <strong>Toplam: {formatMoney(totalCents, currency)}</strong>
      </div>
      <label>
        Notlar
        <textarea name="notes" defaultValue={quote?.notes || ""} />
      </label>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit">
        {quote ? "Teklifi kaydet" : "Teklif oluştur"}
      </button>
    </form>
  );
}
