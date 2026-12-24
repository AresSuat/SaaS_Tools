import { planState, stripeConfigured } from "../../lib/billing.js";
import { ensureAccount } from "../../lib/store.js";
import { getViewer, ownerId } from "../../lib/session.js";

export default async function PlanPage({ searchParams }) {
  const viewer = await getViewer();
  if (!viewer.verified) return <p>Oturum doğrulanamadı.</p>;
  const account = await ensureAccount(ownerId(viewer));
  const state = planState(account);
  const params = await searchParams;
  const configured = stripeConfigured();
  const active = state.key === "active";

  return (
    <div className="stack">
      <div>
        <h1>Plan</h1>
        <p className="lead">Teklif Defteri ajans planı aylık 29 USD.</p>
      </div>
      <section className="card stack">
        <p>
          Şu anki plan: <strong>{state.label}</strong>
        </p>
        <p className="muted">{state.detail}</p>
        {params?.iptal ? <p className="notice">Ödeme iptal edildi. Abonelik başlatılmadı.</p> : null}
        {params?.hata === "yapilandirma" ? (
          <p className="notice">
            Ödeme henüz açılamıyor. Stripe anahtarları eklenince 29 USD / ay abonelik başlatılabilir.
          </p>
        ) : null}
        {params?.hata === "odeme" || params?.hata === "oturum" ? (
          <p className="error">Ödeme oturumu başlatılamadı. Lütfen yeniden deneyin.</p>
        ) : null}
        <div className="card" style={{ boxShadow: "none" }}>
          <div className="label">Ajans</div>
          <div className="value" style={{ fontSize: "2rem", fontWeight: 700 }}>
            29 USD / ay
          </div>
          <p className="muted">Sınırsız müşteri, teklif, fatura ve vade hatırlatması.</p>
        </div>
        {active ? (
          <p className="okbox">Ödeme alındı. Ajans planınız aktif.</p>
        ) : (
          <form action="/api/billing/checkout" method="post">
            <button className="btn" type="submit" disabled={!configured}>
              29 USD / ay aboneliği başlat
            </button>
          </form>
        )}
        {!configured && !active ? (
          <p className="notice">
            Stripe anahtarları henüz eklenmedi. Abonelik akışı hazır; gerçek ödeme anahtarlar gelince alınır.
          </p>
        ) : null}
      </section>
    </div>
  );
}
