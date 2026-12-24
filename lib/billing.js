export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function webhookConfigured() {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim());
}

export function planState(account) {
  const status = account?.subscription_status || "none";
  if (status === "active" || status === "trialing") {
    return {
      key: "active",
      label: "Ajans",
      detail: "29 USD / ay aboneliğiniz aktif.",
    };
  }
  if (status === "past_due") {
    return {
      key: "past_due",
      label: "Ödeme gecikti",
      detail: "Son ödeme alınamadı. Stripe üzerinden kartınızı güncelleyin.",
    };
  }
  if (status === "canceled") {
    return {
      key: "canceled",
      label: "İptal edildi",
      detail: "Abonelik iptal edildi. Yeniden başlatabilirsiniz.",
    };
  }
  if (status === "incomplete" || status === "unpaid") {
    return {
      key: "pending",
      label: "Ödeme tamamlanmadı",
      detail: "Abonelik henüz aktif değil. Ödemeyi tamamlayın.",
    };
  }
  return {
    key: "starter",
    label: "Başlangıç",
    detail: "Ücretsiz başlangıç planındasınız.",
  };
}

export function checkoutOrigin(request) {
  const origin = request.headers.get("origin")?.trim();
  if (origin) return origin.replace(/\/$/, "");
  const referer = request.headers.get("referer")?.trim();
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      // Fall through to the local default.
    }
  }
  return "http://127.0.0.1:3000";
}
