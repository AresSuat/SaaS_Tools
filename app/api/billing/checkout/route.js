import { requireIdentity } from "../../../../cursor/identity.js";
import { checkoutOrigin } from "../../../../lib/billing.js";
import { ownerId } from "../../../../lib/session.js";
import { ensureAccount, saveStripeCustomer } from "../../../../lib/store.js";
import { checkoutLineItem, getStripe } from "../../../../lib/stripe.js";

export async function POST(request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const stripe = getStripe();
  const origin = checkoutOrigin(request);
  if (!stripe) {
    return Response.redirect(`${origin}/plan?hata=yapilandirma`, 303);
  }

  const owner = ownerId(identity);
  const account = await ensureAccount(owner);
  if (account.subscription_status === "active" || account.subscription_status === "trialing") {
    return Response.redirect(`${origin}/plan`, 303);
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      client_reference_id: owner,
      customer: account.stripe_customer_id || undefined,
      customer_email: account.stripe_customer_id ? undefined : identity.email || undefined,
      line_items: [checkoutLineItem()],
      success_url: `${origin}/plan/basarili?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/plan?iptal=1`,
      metadata: { owner },
      subscription_data: { metadata: { owner } },
    });
    if (session.customer) {
      await saveStripeCustomer(owner, String(session.customer));
    }
    if (!session.url) {
      return Response.redirect(`${origin}/plan?hata=oturum`, 303);
    }
    return Response.redirect(session.url, 303);
  } catch {
    return Response.redirect(`${origin}/plan?hata=odeme`, 303);
  }
}
