import Link from "next/link";
import { planState } from "../../../lib/billing.js";
import { ensureAccount } from "../../../lib/store.js";
import { getViewer, ownerId } from "../../../lib/session.js";

export default async function CheckoutSuccessPage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const account = await ensureAccount(ownerId(viewer));
  const state = planState(account);

  return (
    <div className="stack">
      <h1>Ödeme sonucu</h1>
      {state.key === "active" ? (
        <p className="okbox">Ödeme alındı. Ajans planınız aktif. Durum: {state.label}.</p>
      ) : (
        <p className="notice">
          Ödeme Stripe tarafında tamamlandıysa abonelik birkaç saniye içinde güncellenir. Şu anki durum:{" "}
          {state.label}.
        </p>
      )}
      <p>
        <Link href="/plan">Plana dön</Link>
      </p>
    </div>
  );
}
