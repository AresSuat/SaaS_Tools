import { headers } from "next/headers";
import { getIdentity } from "../cursor/identity.js";

export async function getViewer() {
  return getIdentity(await headers());
}

export function ownerId(identity) {
  if (!identity?.verified) return null;
  return identity.stage === "preview" ? `preview:${identity.sub}` : identity.sub;
}

export async function requireOwner() {
  const identity = await getViewer();
  if (!identity.verified) {
    const error = new Error("Oturum doğrulanamadı.");
    error.status = 401;
    throw error;
  }
  return { identity, owner: ownerId(identity) };
}
