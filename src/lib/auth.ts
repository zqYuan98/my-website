import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";

const cookieName = "admin_session";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function getAdminPassword() {
  return process.env.ADMIN_PASSWORD ?? "change-me";
}

function getSessionSecret() {
  return process.env.SESSION_SECRET ?? "lobster-nav-session-secret";
}

function buildSessionToken() {
  return digest(`${getAdminPassword()}::${getSessionSecret()}`);
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (!token) {
    return false;
  }

  const expected = buildSessionToken();
  return expected.length === token.length && timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

export async function createAdminSession() {
  const store = await cookies();
  store.set(cookieName, buildSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearAdminSession() {
  const store = await cookies();
  store.delete(cookieName);
}
