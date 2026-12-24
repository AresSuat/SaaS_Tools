import Link from "next/link";
import { StatusBadge } from "../components/StatusBadge.js";
import { formatMoney } from "../lib/format.js";
import { dashboard, ensureAccount } from "../lib/store.js";
import { getViewer, ownerId } from "../lib/session.js";

export default async function DashboardPage() {
  const viewer = await getViewer();
  if (!viewer.verified) {
    return (
      <>
        <h1>Özet</h1>
        <p className="lead">Bu uygulamayı görmek için Grok Build ile oturum açmanız gerekir.</p>
      </>
    );
  }
  const owner = ownerId(viewer);
  const [account, data] = await Promise.all([ensureAccount(owner), dashboard(owner)]);
  const overdueLabels = Object.entries(data.overdueTotals);

  return (
    <>
      <div className="toolbar dashboard-head">
        <div>
          <h1>Özet</h1>
          <p className="lead">Açık teklifler, bekleyen faturalar ve vadesi geçen tutarlar.</p>
        </div>
        <Link className="btn" href="/teklifler/yeni">
          Yeni teklif
        </Link>
      </div>
      {account.upgrade_status === "requested" ? (
        <p className="okbox">Yükseltme talebiniz kayıtlı. Plan: 29 USD / ay. Bu sürümde ödeme alınmıyor.</p>
      ) : (
        <p className="notice">
          Planınız şu an ücretsiz başlangıç. Ajans planı 29 USD / ay.{" "}
          <Link href="/plan">Planı gör</Link>
        </p>
      )}
      <div className="grid stats" style={{ marginTop: 16 }}>
        <section className="card stat">
          <div className="label">Açık teklifler</div>
          <div className="value">{data.openQuotes.length}</div>
          <div className="hint">Taslak ve gönderilmiş teklifler</div>
        </section>
        <section className="card stat">
          <div className="label">Ödenmemiş faturalar</div>
          <div className="value">{data.unpaidInvoices.length}</div>
          <div className="hint">Ödenmedi ve vadesi geçti</div>
        </section>
        <section className="card stat">
          <div className="label">Vadesi geçmiş toplam</div>
          <div className="value">
            {overdueLabels.length
              ? overdueLabels.map(([currency, cents]) => formatMoney(cents, currency)).join(" · ")
              : formatMoney(0, "TRY")}
          </div>
          <div className="hint">{data.overdueInvoices.length} fatura</div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <h2>Açık teklifler</h2>
        </div>
        {data.openQuotes.length === 0 ? (
          <p className="empty">Açık teklif yok.</p>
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
                {data.openQuotes.map((quote) => (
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

      <section className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <h2>Ödenmemiş faturalar</h2>
          <Link className="btn secondary" href="/faturalar">
            Tüm faturalar
          </Link>
        </div>
        {data.unpaidInvoices.length === 0 ? (
          <p className="empty">Ödenmemiş fatura yok.</p>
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
                {data.unpaidInvoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <Link href={`/faturalar/${invoice.id}`}>{invoice.number}</Link>
                    </td>
                    <td>{invoice.client_name}</td>
                    <td>
                      <StatusBadge kind="invoice" status={invoice.status} />
                    </td>
                    <td>{formatMoney(invoice.total_cents, invoice.currency)}</td>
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
