import { notFound } from "next/navigation";
import { ActionForm } from "../../../components/ActionForm.js";
import { ClientForm } from "../../../components/ClientForm.js";
import { deleteClientAction } from "../../actions.js";
import { getClient } from "../../../lib/store.js";
import { getViewer, ownerId } from "../../../lib/session.js";

export default async function ClientDetailPage({ params }) {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const { id } = await params;
  const client = await getClient(ownerId(viewer), id);
  if (!client) notFound();
  return (
    <div className="stack">
      <div>
        <h1>{client.name}</h1>
        <p className="lead">{client.company || "Şirket belirtilmedi"}</p>
      </div>
      <ClientForm client={client} />
      <ActionForm action={deleteClientAction}>
        <input type="hidden" name="id" value={client.id} />
        <button className="btn danger" type="submit">
          Müşteriyi sil
        </button>
      </ActionForm>
    </div>
  );
}
