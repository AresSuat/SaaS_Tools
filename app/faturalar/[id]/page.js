import { notFound } from "next/navigation";
import { ActionForm } from "../../../components/ActionForm.js";
import { CopyButton } from "../../../components/CopyButton.js";
import { StatusBadge } from "../../../components/StatusBadge.js";
import { markReminderSentAction, payInvoiceAction, updateDueDateAction } from "../../actions.js";
import { dateOnly, formatDate, formatMoney, lineTotalCents } from "../../../lib/format.js";
import { getInvoice } from "../../../lib/store.js";
import { getViewer, ownerId } from "../../../lib/session.js";

export default async function InvoiceDetailPage({ params }) {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const { id } = await params;
  const invoice = await getInvoice(ownerId(viewer), id);
  if (!invoice) notFound();
  const dueValue = dateOnly(invoice.due_date);

  return (
    <div className="stack">
      <div className="toolbar">
        <div>
          <h1>{invoice.number}</h1>
          <p className="lead">
            {invoice.client_name} · <StatusBadge kind="invoice" status={invoice.status} />
          </p>
        </div>
        <strong>{formatMoney(invoice.total_cents, invoice.currency)}</strong>
      </div>

      <section className="card">
        <p>
          Vade: {formatDate(invoice.due_date)} · Kesim: {formatDate(invoice.issued_at)}
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Açıklama</th>
                <th>Miktar</th>
                <th>Birim fiyat</th>
                <th>Tutar</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>{item.quantity}</td>
                  <td>{formatMoney(item.unit_price_cents, invoice.currency)}</td>
                  <td>{formatMoney(lineTotalCents(item.quantity, item.unit_price_cents), invoice.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {invoice.status !== "paid" ? (
        <section className="card stack">
          <ActionForm action={updateDueDateAction} className="form" requireDate="dueDate">
            <input type="hidden" name="id" value={invoice.id} />
            <label>
              Vade tarihi
              <input type="date" name="dueDate" defaultValue={dueValue} />
            </label>
            <button className="btn secondary" type="submit">
              Vadeyi güncelle
            </button>
          </ActionForm>
          <ActionForm action={payInvoiceAction}>
            <input type="hidden" name="id" value={invoice.id} />
            <button className="btn" type="submit">
              Ödendi olarak işaretle
            </button>
          </ActionForm>
        </section>
      ) : (
        <p className="okbox">Bu fatura ödendi.</p>
      )}

      {invoice.status === "overdue" ? (
        <section className="card stack">
          <h2>Gecikmiş ödeme hatırlatması</h2>
          <p className="notice">
            Bu sürümde e-posta gönderilmez. Hatırlatma uygulama içinde kalır; metni kopyalayıp kendiniz
            iletebilir veya gönderildi olarak işaretleyebilirsiniz.
          </p>
          <pre className="reminder">{invoice.reminder_body}</pre>
          <div className="actions">
            <CopyButton text={invoice.reminder_body} />
            <ActionForm action={markReminderSentAction}>
              <input type="hidden" name="id" value={invoice.id} />
              <button className="btn" type="submit">
                Gönderildi olarak işaretle
              </button>
            </ActionForm>
          </div>
          {invoice.reminders.length ? (
            <p className="muted">
              Son işaret: {formatDate(invoice.reminders[0].marked_sent_at)} · {invoice.reminders.length} kayıt
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
