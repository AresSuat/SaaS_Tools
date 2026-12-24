import { applySubscription, findOwnerByStripe } from "../../../../lib/store.js";
import { getStripe } from "../../../../lib/stripe.js";

export const runtime = "nodejs";

function periodEnd(subscription) {
  const seconds = subscription?.current_period_end;
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

async function syncSubscription(stripe, subscription, ownerHint) {
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id;
  const owner =
    ownerHint ||
    subscription.metadata?.owner ||
    (await findOwnerByStripe({ customerId, subscriptionId: subscription.id }));
  await applySubscription({
    owner,
    customerId,
    subscriptionId: subscription.id,
    status: subscription.status,
    periodEnd: periodEnd(subscription),
  });
}

export async function POST(request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
  if (!stripe || !secret) {
    return Response.json({ error: "webhook_unconfigured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "missing_signature" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const owner = session.client_reference_id || session.metadata?.owner || null;
      if (session.subscription) {
        const subscription = await stripe.subscriptions.retrieve(String(session.subscription));
        await syncSubscription(stripe, subscription, owner);
      } else if (owner) {
        await applySubscription({
          owner,
          customerId: session.customer ? String(session.customer) : null,
          subscriptionId: null,
          status: "incomplete",
          periodEnd: null,
        });
      }
    }

    if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted" ||
      event.type === "customer.subscription.created"
    ) {
      await syncSubscription(stripe, event.data.object, event.data.object.metadata?.owner || null);
    }
  } catch {
    return Response.json({ error: "webhook_failed" }, { status: 500 });
  }

  return Response.json({ received: true });
}
