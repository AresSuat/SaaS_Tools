import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "../../../components/ActionForm.js";
import { QuoteForm } from "../../../components/QuoteForm.js";
import { StatusBadge } from "../../../components/StatusBadge.js";
import { acceptQuoteAction, rejectQuoteAction, sendQuoteAction } from "../../actions.js";
import { addDaysIso, formatMoney, lineTotalCents } from "../../../lib/format.js";
import { getQuote, listClients } from "../../../lib/store.js";
import { getViewer, ownerId } from "../../../lib/session.js";

export default async function QuoteDetailPage({ params }) {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const { id } = await params;
  const owner = ownerId(viewer);
  const quote = await getQuote(owner, id);
  if (!quote) notFound();
  const clients = await listClients(owner);

  return (
    <div className="stack">
      <div className="toolbar">
        <div>
          <h1>{quote.number}</h1>
          <p className="lead">
            {quote.client_name} · <StatusBadge status={quote.status} />
          </p>
        </div>
        <strong>{formatMoney(quote.total_cents, quote.currency)}</strong>
      </div>

      {quote.status === "draft" ? <QuoteForm clients={clients} quote={quote} /> : null}

      {quote.status !== "draft" ? (
        <section className="card">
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
                {quote.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{formatMoney(item.unit_price_cents, quote.currency)}</td>
                    <td>{formatMoney(lineTotalCents(item.quantity, item.unit_price_cents), quote.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {quote.notes ? <p className="muted">{quote.notes}</p> : null}
        </section>
      ) : null}

      {quote.status === "draft" || quote.status === "sent" ? (
        <section className="card stack">
          {quote.status === "draft" ? (
            <ActionForm action={sendQuoteAction}>
              <input type="hidden" name="id" value={quote.id} />
              <button className="btn secondary" type="submit">
                Gönderildi olarak işaretle
              </button>
            </ActionForm>
          ) : null}
          <ActionForm action={acceptQuoteAction} className="form" requireDate="dueDate">
            <input type="hidden" name="id" value={quote.id} />
            <label>
              Fatura vadesi
              <input type="date" name="dueDate" defaultValue={addDaysIso(14)} />
            </label>
            <button className="btn" type="submit">
              Kabul et ve faturaya dönüştür
            </button>
          </ActionForm>
          <ActionForm action={rejectQuoteAction}>
            <input type="hidden" name="id" value={quote.id} />
            <button className="btn danger" type="submit">
              Reddet
            </button>
          </ActionForm>
        </section>
      ) : null}

      {quote.converted_invoice_id ? (
        <p>
          Bu teklif faturaya dönüştü.{" "}
          <Link href={`/faturalar/${quote.converted_invoice_id}`}>Faturayı aç</Link>
        </p>
      ) : null}
    </div>
  );
}
