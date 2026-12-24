"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "../lib/session.js";
import { parseClient, parseCurrency, parseDate, parseItems, cleanText } from "../lib/validate.js";
import {
  acceptQuote,
  createClient,
  createQuote,
  deleteClient,
  markInvoicePaid,
  markReminderSent,
  requestUpgrade,
  setQuoteStatus,
  updateClient,
  updateInvoiceDueDate,
  updateQuote,
} from "../lib/store.js";

function fail(error) {
  return { error: error || "İşlem tamamlanamadı." };
}

export async function saveClientAction(formData) {
  const { owner } = await requireOwner();
  const parsed = parseClient({
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company"),
    notes: formData.get("notes"),
  });
  if (parsed.error) return fail(parsed.error);
  const clientId = String(formData.get("id") || "");
  if (clientId) {
    const updated = await updateClient(owner, clientId, parsed.value);
    if (!updated) return fail("Müşteri bulunamadı.");
    revalidatePath("/musteriler");
    revalidatePath(`/musteriler/${clientId}`);
    redirect(`/musteriler/${clientId}`);
  }
  const created = await createClient(owner, parsed.value);
  revalidatePath("/musteriler");
  redirect(`/musteriler/${created.id}`);
}

export async function deleteClientAction(formData) {
  const { owner } = await requireOwner();
  const clientId = String(formData.get("id") || "");
  const result = await deleteClient(owner, clientId);
  if (result.error) return fail(result.error);
  revalidatePath("/musteriler");
  redirect("/musteriler");
}

function readQuotePayload(formData) {
  const currency = parseCurrency(formData.get("currency"));
  if (!currency) return { error: "Para birimi TRY veya USD olmalı." };
  const items = parseItems(JSON.parse(String(formData.get("items") || "[]")));
  if (items.error) return items;
  const clientId = String(formData.get("clientId") || "");
  if (!clientId) return { error: "Müşteri seçin." };
  return {
    value: {
      clientId,
      currency,
      notes: cleanText(formData.get("notes"), 2000),
      items: items.value,
    },
  };
}

export async function saveQuoteAction(formData) {
  const { owner } = await requireOwner();
  let payload;
  try {
    payload = readQuotePayload(formData);
  } catch {
    return fail("Kalemler okunamadı.");
  }
  if (payload.error) return fail(payload.error);
  const quoteId = String(formData.get("id") || "");
  const result = quoteId
    ? await updateQuote(owner, quoteId, payload.value)
    : await createQuote(owner, payload.value);
  if (result.error) return fail(result.error);
  revalidatePath("/teklifler");
  revalidatePath("/");
  redirect(`/teklifler/${result.id}`);
}

export async function sendQuoteAction(formData) {
  const { owner } = await requireOwner();
  const quoteId = String(formData.get("id") || "");
  const result = await setQuoteStatus(owner, quoteId, "sent");
  if (result.error) return fail(result.error);
  revalidatePath(`/teklifler/${quoteId}`);
  revalidatePath("/teklifler");
  revalidatePath("/");
}

export async function rejectQuoteAction(formData) {
  const { owner } = await requireOwner();
  const quoteId = String(formData.get("id") || "");
  const result = await setQuoteStatus(owner, quoteId, "rejected");
  if (result.error) return fail(result.error);
  revalidatePath(`/teklifler/${quoteId}`);
  revalidatePath("/teklifler");
  revalidatePath("/");
}

export async function acceptQuoteAction(formData) {
  const { owner } = await requireOwner();
  const quoteId = String(formData.get("id") || "");
  const dueDate = parseDate(formData.get("dueDate"));
  if (!dueDate) return fail("Geçerli bir vade tarihi seçin.");
  const result = await acceptQuote(owner, quoteId, dueDate);
  if (result.error) return fail(result.error);
  revalidatePath("/teklifler");
  revalidatePath("/faturalar");
  revalidatePath("/");
  redirect(`/faturalar/${result.id}`);
}

export async function payInvoiceAction(formData) {
  const { owner } = await requireOwner();
  const invoiceId = String(formData.get("id") || "");
  const result = await markInvoicePaid(owner, invoiceId);
  if (result.error) return fail(result.error);
  revalidatePath(`/faturalar/${invoiceId}`);
  revalidatePath("/faturalar");
  revalidatePath("/");
}

export async function updateDueDateAction(formData) {
  const { owner } = await requireOwner();
  const invoiceId = String(formData.get("id") || "");
  const dueDate = parseDate(formData.get("dueDate"));
  if (!dueDate) return fail("Geçerli bir vade tarihi seçin.");
  const result = await updateInvoiceDueDate(owner, invoiceId, dueDate);
  if (result.error) return fail(result.error);
  revalidatePath(`/faturalar/${invoiceId}`);
  revalidatePath("/faturalar");
  revalidatePath("/");
}

export async function markReminderSentAction(formData) {
  const { owner } = await requireOwner();
  const invoiceId = String(formData.get("id") || "");
  const result = await markReminderSent(owner, invoiceId);
  if (result.error) return fail(result.error);
  revalidatePath(`/faturalar/${invoiceId}`);
  return { ok: true };
}

export async function upgradePlanAction() {
  const { owner } = await requireOwner();
  await requestUpgrade(owner);
  revalidatePath("/plan");
  revalidatePath("/");
}
