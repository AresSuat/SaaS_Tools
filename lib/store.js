import { randomUUID } from "node:crypto";
import { sql, withTransaction } from "./db.js";
import { addDaysIso, formatMoney, reminderBody, sumItems, todayIso } from "./format.js";

function id() {
  return randomUUID();
}

export async function ensureAccount(owner) {
  await sql(
    `insert into accounts (owner) values ($1)
     on conflict (owner) do nothing`,
    [owner],
  );
  const rows = await sql(`select * from accounts where owner = $1`, [owner]);
  return rows[0];
}

export async function requestUpgrade(owner) {
  await ensureAccount(owner);
  await sql(
    `update accounts
     set upgrade_status = 'requested',
         upgrade_requested_at = coalesce(upgrade_requested_at, now())
     where owner = $1`,
    [owner],
  );
  return ensureAccount(owner);
}

export async function saveStripeCustomer(owner, customerId) {
  await ensureAccount(owner);
  await sql(`update accounts set stripe_customer_id = $2 where owner = $1`, [owner, customerId]);
}

export async function applySubscription({
  owner,
  customerId,
  subscriptionId,
  status,
  periodEnd,
}) {
  const plan = status === "active" || status === "trialing" ? "agency" : "starter";
  if (owner) {
    await ensureAccount(owner);
    await sql(
      `update accounts
       set stripe_customer_id = coalesce($2, stripe_customer_id),
           stripe_subscription_id = coalesce($3, stripe_subscription_id),
           subscription_status = $4,
           current_period_end = $5,
           plan = $6,
           upgrade_status = case when $4 in ('active', 'trialing') then 'paid' else upgrade_status end
       where owner = $1`,
      [owner, customerId || null, subscriptionId || null, status || "none", periodEnd, plan],
    );
    return;
  }
  if (subscriptionId) {
    await sql(
      `update accounts
       set stripe_customer_id = coalesce($2, stripe_customer_id),
           subscription_status = $3,
           current_period_end = $4,
           plan = $5,
           upgrade_status = case when $3 in ('active', 'trialing') then 'paid' else upgrade_status end
       where stripe_subscription_id = $1`,
      [subscriptionId, customerId || null, status || "none", periodEnd, plan],
    );
    return;
  }
  if (customerId) {
    await sql(
      `update accounts
       set subscription_status = $2,
           current_period_end = $3,
           plan = $4,
           upgrade_status = case when $2 in ('active', 'trialing') then 'paid' else upgrade_status end
       where stripe_customer_id = $1`,
      [customerId, status || "none", periodEnd, plan],
    );
  }
}

export async function findOwnerByStripe({ customerId, subscriptionId }) {
  if (subscriptionId) {
    const rows = await sql(`select owner from accounts where stripe_subscription_id = $1`, [subscriptionId]);
    if (rows[0]?.owner) return rows[0].owner;
  }
  if (customerId) {
    const rows = await sql(`select owner from accounts where stripe_customer_id = $1`, [customerId]);
    if (rows[0]?.owner) return rows[0].owner;
  }
  return null;
}

export async function refreshOverdue(owner) {
  await sql(
    `update invoices
     set status = 'overdue', updated_at = now()
     where owner = $1 and status = 'unpaid' and due_date < $2::date`,
    [owner, todayIso()],
  );
}

export async function listClients(owner) {
  return sql(
    `select * from clients where owner = $1 order by name asc, created_at desc`,
    [owner],
  );
}

export async function getClient(owner, clientId) {
  const rows = await sql(`select * from clients where owner = $1 and id = $2`, [owner, clientId]);
  return rows[0] ?? null;
}

export async function createClient(owner, data) {
  const clientId = id();
  await sql(
    `insert into clients (id, owner, name, email, company, notes)
     values ($1, $2, $3, $4, $5, $6)`,
    [clientId, owner, data.name, data.email, data.company, data.notes],
  );
  return getClient(owner, clientId);
}

export async function updateClient(owner, clientId, data) {
  const existing = await getClient(owner, clientId);
  if (!existing) return null;
  await sql(
    `update clients
     set name = $3, email = $4, company = $5, notes = $6, updated_at = now()
     where owner = $1 and id = $2`,
    [owner, clientId, data.name, data.email, data.company, data.notes],
  );
  return getClient(owner, clientId);
}

export async function deleteClient(owner, clientId) {
  const quotes = await sql(`select id from quotes where owner = $1 and client_id = $2 limit 1`, [
    owner,
    clientId,
  ]);
  const invoices = await sql(`select id from invoices where owner = $1 and client_id = $2 limit 1`, [
    owner,
    clientId,
  ]);
  if (quotes.length || invoices.length) {
    return { error: "Bu müşteriye bağlı teklif veya fatura var. Önce onları silin." };
  }
  await sql(`delete from clients where owner = $1 and id = $2`, [owner, clientId]);
  return { ok: true };
}

async function nextSeq(query, table, owner) {
  const sqlText =
    table === "invoices"
      ? "select coalesce(max(seq), 0) + 1 as seq from invoices where owner = $1"
      : "select coalesce(max(seq), 0) + 1 as seq from quotes where owner = $1";
  const rows = await query(sqlText, [owner]);
  return Number(rows[0].seq);
}

function padNumber(prefix, seq) {
  return `${prefix}-${String(seq).padStart(4, "0")}`;
}

async function withTotals(rows, kind) {
  const result = [];
  for (const row of rows) {
    const items =
      kind === "invoice"
        ? await sql("select quantity, unit_price_cents from invoice_items where invoice_id = $1", [row.id])
        : await sql("select quantity, unit_price_cents from quote_items where quote_id = $1", [row.id]);
    result.push({ ...row, total_cents: sumItems(items) });
  }
  return result;
}

export async function listQuotes(owner) {
  const rows = await sql(
    `select q.*, c.name as client_name, c.company as client_company
     from quotes q
     join clients c on c.id = q.client_id
     where q.owner = $1
     order by q.created_at desc`,
    [owner],
  );
  return withTotals(rows, "quote");
}

export async function getQuote(owner, quoteId) {
  const rows = await sql(
    `select q.*, c.name as client_name, c.email as client_email, c.company as client_company
     from quotes q
     join clients c on c.id = q.client_id
     where q.owner = $1 and q.id = $2`,
    [owner, quoteId],
  );
  const quote = rows[0];
  if (!quote) return null;
  const items = await sql(
    `select * from quote_items where quote_id = $1 order by position asc`,
    [quoteId],
  );
  return { ...quote, items, total_cents: sumItems(items) };
}

export async function createQuote(owner, data) {
  const client = await getClient(owner, data.clientId);
  if (!client) return { error: "Müşteri bulunamadı." };
  return withTransaction(async (query) => {
    const seq = await nextSeq(query, "quotes", owner);
    const quoteId = id();
    await query(
      `insert into quotes (id, owner, client_id, number, seq, currency, status, notes)
       values ($1, $2, $3, $4, $5, $6, 'draft', $7)`,
      [quoteId, owner, data.clientId, padNumber("TEK", seq), seq, data.currency, data.notes],
    );
    for (const [index, item] of data.items.entries()) {
      await query(
        `insert into quote_items (id, quote_id, position, description, quantity, unit_price_cents)
         values ($1, $2, $3, $4, $5, $6)`,
        [id(), quoteId, index + 1, item.description, item.quantity, item.unit_price_cents],
      );
    }
    return { id: quoteId };
  });
}

export async function updateQuote(owner, quoteId, data) {
  const quote = await getQuote(owner, quoteId);
  if (!quote) return { error: "Teklif bulunamadı." };
  if (quote.status !== "draft") return { error: "Yalnızca taslak teklifler düzenlenebilir." };
  const client = await getClient(owner, data.clientId);
  if (!client) return { error: "Müşteri bulunamadı." };
  await withTransaction(async (query) => {
    await query(
      `update quotes
       set client_id = $3, currency = $4, notes = $5, updated_at = now()
       where owner = $1 and id = $2`,
      [owner, quoteId, data.clientId, data.currency, data.notes],
    );
    await query(`delete from quote_items where quote_id = $1`, [quoteId]);
    for (const [index, item] of data.items.entries()) {
      await query(
        `insert into quote_items (id, quote_id, position, description, quantity, unit_price_cents)
         values ($1, $2, $3, $4, $5, $6)`,
        [id(), quoteId, index + 1, item.description, item.quantity, item.unit_price_cents],
      );
    }
  });
  return { id: quoteId };
}

export async function setQuoteStatus(owner, quoteId, status) {
  const quote = await getQuote(owner, quoteId);
  if (!quote) return { error: "Teklif bulunamadı." };
  if (quote.status === "accepted") return { error: "Kabul edilen teklif değiştirilemez." };
  if (status === "sent" && quote.status !== "draft" && quote.status !== "sent") {
    return { error: "Bu teklif gönderilemez." };
  }
  if (status === "rejected" && quote.status === "rejected") return { id: quoteId };
  if (!["sent", "rejected"].includes(status)) return { error: "Geçersiz durum." };
  await sql(`update quotes set status = $3, updated_at = now() where owner = $1 and id = $2`, [
    owner,
    quoteId,
    status,
  ]);
  return { id: quoteId };
}

export async function acceptQuote(owner, quoteId, dueDate) {
  const quote = await getQuote(owner, quoteId);
  if (!quote) return { error: "Teklif bulunamadı." };
  if (quote.status === "accepted" && quote.converted_invoice_id) {
    return { id: quote.converted_invoice_id };
  }
  if (quote.status === "rejected") return { error: "Reddedilen teklif faturaya dönüşmez." };
  if (!quote.items.length) return { error: "Kalemsiz teklif kabul edilemez." };

  return withTransaction(async (query) => {
    const seq = await nextSeq(query, "invoices", owner);
    const invoiceId = id();
    const due = dueDate || addDaysIso(14);
    await query(
      `insert into invoices (id, owner, client_id, quote_id, number, seq, currency, status, due_date, notes)
       values ($1, $2, $3, $4, $5, $6, $7, 'unpaid', $8::date, $9)`,
      [
        invoiceId,
        owner,
        quote.client_id,
        quote.id,
        padNumber("FAT", seq),
        seq,
        quote.currency,
        due,
        quote.notes,
      ],
    );
    for (const item of quote.items) {
      await query(
        `insert into invoice_items (id, invoice_id, position, description, quantity, unit_price_cents)
         values ($1, $2, $3, $4, $5, $6)`,
        [id(), invoiceId, item.position, item.description, item.quantity, item.unit_price_cents],
      );
    }
    await query(
      `update quotes
       set status = 'accepted', converted_invoice_id = $3, updated_at = now()
       where owner = $1 and id = $2`,
      [owner, quoteId, invoiceId],
    );
    return { id: invoiceId };
  });
}

export async function listInvoices(owner) {
  await refreshOverdue(owner);
  const rows = await sql(
    `select i.*, c.name as client_name, c.company as client_company
     from invoices i
     join clients c on c.id = i.client_id
     where i.owner = $1
     order by i.created_at desc`,
    [owner],
  );
  return withTotals(rows, "invoice");
}

export async function getInvoice(owner, invoiceId) {
  await refreshOverdue(owner);
  const rows = await sql(
    `select i.*, c.name as client_name, c.email as client_email, c.company as client_company
     from invoices i
     join clients c on c.id = i.client_id
     where i.owner = $1 and i.id = $2`,
    [owner, invoiceId],
  );
  const invoice = rows[0];
  if (!invoice) return null;
  const items = await sql(
    `select * from invoice_items where invoice_id = $1 order by position asc`,
    [invoiceId],
  );
  const reminders = await sql(
    `select * from reminders where owner = $1 and invoice_id = $2 order by created_at desc`,
    [owner, invoiceId],
  );
  const total_cents = sumItems(items);
  const body = reminderBody({
    clientName: invoice.client_name,
    invoiceNumber: invoice.number,
    dueDate: invoice.due_date,
    amountLabel: formatMoney(total_cents, invoice.currency),
  });
  return { ...invoice, items, reminders, total_cents, reminder_body: body };
}

export async function markInvoicePaid(owner, invoiceId) {
  const invoice = await getInvoice(owner, invoiceId);
  if (!invoice) return { error: "Fatura bulunamadı." };
  await sql(
    `update invoices
     set status = 'paid', paid_at = now(), updated_at = now()
     where owner = $1 and id = $2`,
    [owner, invoiceId],
  );
  return { id: invoiceId };
}

export async function updateInvoiceDueDate(owner, invoiceId, dueDate) {
  const invoice = await getInvoice(owner, invoiceId);
  if (!invoice) return { error: "Fatura bulunamadı." };
  if (invoice.status === "paid") return { error: "Ödenmiş faturanın vadesi değişmez." };
  const status = dueDate < todayIso() ? "overdue" : "unpaid";
  await sql(
    `update invoices set due_date = $3::date, status = $4, updated_at = now()
     where owner = $1 and id = $2`,
    [owner, invoiceId, dueDate, status],
  );
  return { id: invoiceId };
}

export async function markReminderSent(owner, invoiceId) {
  const invoice = await getInvoice(owner, invoiceId);
  if (!invoice) return { error: "Fatura bulunamadı." };
  if (invoice.status !== "overdue") return { error: "Hatırlatma yalnızca vadesi geçmiş faturalar içindir." };
  const reminderId = id();
  await sql(
    `insert into reminders (id, owner, invoice_id, body, marked_sent_at)
     values ($1, $2, $3, $4, now())`,
    [reminderId, owner, invoiceId, invoice.reminder_body],
  );
  return { id: reminderId, body: invoice.reminder_body };
}

export async function dashboard(owner) {
  await refreshOverdue(owner);
  const quotes = await sql(
    `select q.*, c.name as client_name
     from quotes q join clients c on c.id = q.client_id
     where q.owner = $1 and q.status in ('draft', 'sent')
     order by q.created_at desc`,
    [owner],
  );
  const unpaid = await sql(
    `select i.*, c.name as client_name
     from invoices i join clients c on c.id = i.client_id
     where i.owner = $1 and i.status in ('unpaid', 'overdue')
     order by i.due_date asc`,
    [owner],
  );
  const overdue = unpaid.filter((row) => row.status === "overdue");
  const overdueTotals = {};
  for (const invoice of overdue) {
    const items = await sql(`select quantity, unit_price_cents from invoice_items where invoice_id = $1`, [
      invoice.id,
    ]);
    overdueTotals[invoice.currency] = (overdueTotals[invoice.currency] || 0) + sumItems(items);
  }
  const quoteTotals = [];
  for (const quote of quotes) {
    const items = await sql(`select quantity, unit_price_cents from quote_items where quote_id = $1`, [
      quote.id,
    ]);
    quoteTotals.push({ ...quote, total_cents: sumItems(items) });
  }
  const unpaidTotals = [];
  for (const invoice of unpaid) {
    const items = await sql(`select quantity, unit_price_cents from invoice_items where invoice_id = $1`, [
      invoice.id,
    ]);
    unpaidTotals.push({ ...invoice, total_cents: sumItems(items) });
  }
  return {
    openQuotes: quoteTotals,
    unpaidInvoices: unpaidTotals,
    overdueInvoices: unpaidTotals.filter((row) => row.status === "overdue"),
    overdueTotals,
  };
}
