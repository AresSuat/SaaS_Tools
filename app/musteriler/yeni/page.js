import { ClientForm } from "../../../components/ClientForm.js";
import { getViewer } from "../../../lib/session.js";

export default async function NewClientPage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  return (
    <>
      <h1>Yeni müşteri</h1>
      <p className="lead">Teklif ve faturalar bu kayda bağlanır.</p>
      <ClientForm />
    </>
  );
}
