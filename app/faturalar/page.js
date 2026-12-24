import Link from "next/link";
import { StatusBadge } from "../../components/StatusBadge.js";
import { formatDate, formatMoney } from "../../lib/format.js";
import { listInvoices } from "../../lib/store.js";
import { getViewer, ownerId } from "../../lib/session.js";

export default async function InvoicesPage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const invoices = await listInvoices(ownerId(viewer));
  return (
    <>
      <h1>Faturalar</h1>
      <p className="lead">Kabul edilen tekliflerden oluşur. Vade geçince durum otomatik güncellenir.</p>
      <section className="card">
        {invoices.length === 0 ? (
          <p className="empty">Henüz fatura yok. Bir teklifi kabul ederek başlayın.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Müşteri</th>
                  <th>Vade</th>
                  <th>Durum</th>
                  <th>Tutar</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <Link href={`/faturalar/${invoice.id}`}>{invoice.number}</Link>
                    </td>
                    <td>{invoice.client_name}</td>
                    <td>{formatDate(invoice.due_date)}</td>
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
