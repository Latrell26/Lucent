import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    num = (num << 8) | octet;
  }
  return num >>> 0;
}

function inCidr4(ipInt: number, base: string, prefixLen: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

/**
 * Returns true for loopback, link-local, RFC1918 private, CGNAT,
 * multicast, or unspecified IPv4/IPv6 addresses.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();

  // Handle IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  if (net.isIPv4(normalized)) {
    const ipInt = ipv4ToInt(normalized);
    if (ipInt === null) return true;
    return (
      inCidr4(ipInt, "0.0.0.0", 8) ||
      inCidr4(ipInt, "10.0.0.0", 8) ||
      inCidr4(ipInt, "100.64.0.0", 10) ||
      inCidr4(ipInt, "127.0.0.0", 8) ||
      inCidr4(ipInt, "169.254.0.0", 16) ||
      inCidr4(ipInt, "172.16.0.0", 12) ||
      inCidr4(ipInt, "192.168.0.0", 16) ||
      inCidr4(ipInt, "224.0.0.0", 4) ||
      inCidr4(ipInt, "240.0.0.0", 4)
    );
  }

  if (net.isIPv6(normalized)) {
    if (normalized === "::" || normalized === "::1") return true;
    // Unique local (fc00::/7) and link-local (fe80::/10)
    if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;
    if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;
    // Multicast (ff00::/8)
    if (normalized.startsWith("ff")) return true;
  }

  return false;
}

/**
 * Validates that a URL uses http(s) and does not point to localhost,
 * internal hostnames, or private/reserved IP addresses (SSRF guard).
 */
export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed.");
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Local or internal network URLs are not allowed.");
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error("Private or reserved IP addresses are not allowed.");
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    for (const record of records) {
      if (isPrivateOrReservedIp(record.address)) {
        throw new Error("URL resolves to a private or internal IP address.");
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("private or internal")) {
      throw err;
    }
    // Ignore transient DNS lookup errors here so fetch() surfaces the real network error.
  }

  return parsed;
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Performs `fetch()` with SSRF validation on the initial URL and every
 * redirect hop (`redirect: "manual"`), blocking redirects to private/local hosts.
 */
export async function safeFetch(
  rawUrl: string,
  init: RequestInit = {},
  maxRedirects = 3
): Promise<Response> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafePublicUrl(currentUrl);
    const res = await fetch(currentUrl, { ...init, redirect: "manual" });
    if (!REDIRECT_STATUSES.has(res.status)) {
      return res;
    }
    const location = res.headers.get("location");
    if (!location) {
      return res;
    }
    if (hop === maxRedirects) {
      throw new Error("Too many redirects.");
    }
    currentUrl = new URL(location, currentUrl).toString();
  }
  throw new Error("Too many redirects.");
}

/**
 * Reads a Response body as UTF-8 text up to `maxBytes`, aborting if
 * `content-length` or streamed chunks exceed the limit (DoS guard).
 */
export async function readTextWithLimit(
  res: Pick<Response, "headers" | "body" | "text">,
  maxBytes = 2 * 1024 * 1024
): Promise<string> {
  const declaredLength = Number(res.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new Error("Response too large.");
  }

  if (!res.body) {
    const text = await res.text();
    if (text.length > maxBytes) throw new Error("Response too large.");
    return text;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error("Response too large.");
      }
      chunks.push(value);
    }
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(combined);
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function getClientIp(req: Request): string {
  // Vercel sets `x-real-ip` to the connecting client and it cannot be
  // spoofed by the request. `x-forwarded-for` is a client-supplied list
  // the platform appends to, so the *first* entry is attacker-controlled;
  // the last hop is the safe fallback when x-real-ip is absent.
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter((hop) => hop.length > 0);
    const lastHop = hops[hops.length - 1];
    if (lastHop) return lastHop;
  }

  return "unknown";
}

/** Chat payloads carry the full audit plus conversation history. */
export const MAX_CHAT_BODY_BYTES = 512 * 1024;

/** Audit payloads are a domain and up to ten URLs — small on purpose. */
export const MAX_AUDIT_BODY_BYTES = 64 * 1024;

/** Thrown by `readJsonWithLimit` so routes can answer 413, not 500. */
export class RequestBodyTooLargeError extends Error {
  readonly maxBytes: number;

  constructor(maxBytes: number) {
    super(`Request body exceeds ${maxBytes} bytes.`);
    this.name = "RequestBodyTooLargeError";
    this.maxBytes = maxBytes;
  }
}

/**
 * Reads and parses a JSON request body with a hard byte cap. Checks the
 * declared `content-length` first, then streams through
 * `readTextWithLimit` so a chunked body cannot bypass the limit.
 */
export async function readJsonWithLimit(
  req: Request,
  maxBytes: number
): Promise<unknown> {
  const declaredLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new RequestBodyTooLargeError(maxBytes);
  }

  let text: string;
  try {
    text = await readTextWithLimit(req, maxBytes);
  } catch (error) {
    if (error instanceof Error && error.message === "Response too large.") {
      throw new RequestBodyTooLargeError(maxBytes);
    }
    throw error;
  }

  return JSON.parse(text);
}

/**
 * Lightweight per-instance fixed-window rate limiter.
 * Prunes expired buckets when the map grows past 500 entries.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  if (rateBuckets.size > 500) {
    for (const [k, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(k);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
