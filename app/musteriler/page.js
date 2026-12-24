import Link from "next/link";
import { listClients } from "../../lib/store.js";
import { getViewer, ownerId } from "../../lib/session.js";

export default async function ClientsPage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const clients = await listClients(ownerId(viewer));
  return (
    <>
      <div className="toolbar">
        <div>
          <h1>Müşteriler</h1>
          <p className="lead">Ad, e-posta, şirket ve notlar.</p>
        </div>
        <Link className="btn" href="/musteriler/yeni">
          Müşteri ekle
        </Link>
      </div>
      <section className="card">
        {clients.length === 0 ? (
          <p className="empty">Henüz müşteri yok. İlk kaydı ekleyin.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>Şirket</th>
                  <th>E-posta</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <Link href={`/musteriler/${client.id}`}>{client.name}</Link>
                    </td>
                    <td>{client.company || "—"}</td>
                    <td>{client.email}</td>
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
