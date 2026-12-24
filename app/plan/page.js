import { ActionForm } from "../../components/ActionForm.js";
import { upgradePlanAction } from "../actions.js";
import { ensureAccount } from "../../lib/store.js";
import { getViewer, ownerId } from "../../lib/session.js";

export default async function PlanPage() {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const account = await ensureAccount(ownerId(viewer));
  const requested = account.upgrade_status === "requested";

  return (
    <div className="stack">
      <div>
        <h1>Plan</h1>
        <p className="lead">Teklif Defteri ajans planı aylık 29 USD.</p>
      </div>
      <section className="card stack">
        <p>
          Şu anki durum: <strong>{requested ? "Yükseltme bekleniyor" : "Başlangıç"}</strong>
        </p>
        <p className="muted">
          İlk sürümde gerçek ödeme alınmaz. Yükseltme, hesabınızda açık bir talep olarak görünür.
        </p>
        <div className="card" style={{ boxShadow: "none" }}>
          <div className="label">Ajans</div>
          <div className="value" style={{ fontSize: "2rem", fontWeight: 700 }}>
            29 USD / ay
          </div>
          <p className="muted">Sınırsız müşteri, teklif, fatura ve vade hatırlatması.</p>
        </div>
        {requested ? (
          <p className="okbox">
            Yükseltme talebiniz alındı. Ödeme bu sürümde henüz bağlanmadı; plan fiyatı 29 USD / ay olarak
            gösterilir.
          </p>
        ) : (
          <ActionForm action={upgradePlanAction}>
            <button className="btn" type="submit">
              29 USD / ay plana yükselt
            </button>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
