import Link from "next/link";
import { QuoteForm } from "../../../components/QuoteForm.js";
import { listClients } from "../../../lib/store.js";
import { getViewer, ownerId } from "../../../lib/session.js";

export default async function NewQuotePage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const clients = await listClients(ownerId(viewer));
  return (
    <>
      <h1>Yeni teklif</h1>
      <p className="lead">Taslak olarak kaydedilir. Sonra gönderebilir veya kabul edebilirsiniz.</p>
      {clients.length === 0 ? (
        <p className="notice">
          Önce bir müşteri ekleyin. <Link href="/musteriler/yeni">Müşteri ekle</Link>
        </p>
      ) : (
        <QuoteForm clients={clients} />
      )}
    </>
  );
}
