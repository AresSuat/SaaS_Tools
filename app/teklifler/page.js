import Link from "next/link";
import { StatusBadge } from "../../components/StatusBadge.js";
import { formatMoney } from "../../lib/format.js";
import { listQuotes } from "../../lib/store.js";
import { getViewer, ownerId } from "../../lib/session.js";

export default async function QuotesPage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const quotes = await listQuotes(ownerId(viewer));
  return (
    <>
      <div className="toolbar">
        <div>
          <h1>Teklifler</h1>
          <p className="lead">Kalem, miktar, birim fiyat ve TRY veya USD.</p>
        </div>
        <Link className="btn" href="/teklifler/yeni">
          Yeni teklif
        </Link>
      </div>
      <section className="card">
        {quotes.length === 0 ? (
          <p className="empty">Henüz teklif yok.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Müşteri</th>
                  <th>Durum</th>
                  <th>Tutar</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id}>
                    <td>
                      <Link href={`/teklifler/${quote.id}`}>{quote.number}</Link>
                    </td>
                    <td>{quote.client_name}</td>
                    <td>
                      <StatusBadge status={quote.status} />
                    </td>
                    <td>{formatMoney(quote.total_cents, quote.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
