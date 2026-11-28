export const ADMIN_SESSION_COOKIE = "ai_sales_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function getConfiguredSecrets(): string[] {
  return [
    process.env.ADMIN_PASSWORD?.trim() ?? "",
    process.env.ADMIN_API_SECRET?.trim() ?? "",
  ].filter((v) => v.length > 0);
}

export function isAdminAuthConfigured(): boolean {
  return getConfiguredSecrets().length > 0;
}

function getSigningSecret(): string {
  const configured = getConfiguredSecrets();
  if (configured.length === 0) return "";
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    configured[0] ||
    process.env.N8N_CALLBACK_SECRET?.trim() ||
    ""
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") +
      "===".slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return new Uint8Array(sig);
}

async function constantTimeEqualStrings(a: string, b: string): Promise<boolean> {
  if (!a || !b) return false;
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export async function verifyAdminCredential(candidate: string): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  const secrets = getConfiguredSecrets();
  if (secrets.length === 0) return false;
  for (const secret of secrets) {
    if (await constantTimeEqualStrings(trimmed, secret)) {
      return true;
    }
  }
  return false;
}

export async function createAdminSessionToken(): Promise<string | null> {
  const signingSecret = getSigningSecret();
  if (!signingSecret) return null;

  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const payloadJson = JSON.stringify({
    role: "admin",
    exp,
    nonce: toBase64Url(nonceBytes),
  });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payloadJson));
  const sig = await hmacSha256(signingSecret, payloadB64);
  const sigB64 = toBase64Url(sig);
  return `${payloadB64}.${sigB64}`;
}

export async function verifyAdminSessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;
  const signingSecret = getSigningSecret();
  if (!signingSecret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = await hmacSha256(signingSecret, payloadB64);
  const actualSig = fromBase64Url(sigB64);
  if (!actualSig || actualSig.length !== expectedSig.length) return false;

  let diff = 0;
  for (let i = 0; i < expectedSig.length; i++) {
    diff |= expectedSig[i] ^ actualSig[i];
  }
  if (diff !== 0) return false;

  const payloadBytes = fromBase64Url(payloadB64);
  if (!payloadBytes) return false;
  try {
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      role?: string;
      exp?: number;
    };
    if (payload.role !== "admin" || typeof payload.exp !== "number") {
      return false;
    }
    return payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export interface CookieAndHeaderSource {
  headers: { get(name: string): string | null };
  cookies: { get(name: string): { value: string } | undefined };
}

export async function isAdminRequest(req: CookieAndHeaderSource): Promise<boolean> {
  if (!isAdminAuthConfigured()) return false;

  const headerSecret =
    req.headers.get("x-admin-secret")?.trim() ||
    req.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "")
      .trim() ||
    "";
  if (headerSecret && (await verifyAdminCredential(headerSecret))) {
    return true;
  }

  const sessionCookie = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(sessionCookie);
}
