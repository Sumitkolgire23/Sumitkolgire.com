import "server-only";
import dns from "node:dns";
import type { LookupAddress, LookupOptions } from "node:dns";
import ipaddr from "ipaddr.js";
import { Agent, fetch as undiciFetch } from "undici";

const MAX_REDIRECTS = 3;
const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 5_000;
const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa"];

export class UnsafeUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsafeUrlError";
  }
}

export function isPublicIp(address: string): boolean {
  if (!ipaddr.isValid(address)) return false;
  let addr = ipaddr.parse(address);
  if (addr.kind() === "ipv6" && (addr as ipaddr.IPv6).isIPv4MappedAddress()) {
    addr = (addr as ipaddr.IPv6).toIPv4Address();
  }
  return addr.range() === "unicast";
}

export function assertSafeUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("Invalid URL");
  }

  if (url.protocol !== "https:") {
    throw new UnsafeUrlError("Only https URLs are allowed");
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError("Credentials in URL not allowed");
  }
  if (url.port && url.port !== "443") {
    throw new UnsafeUrlError("Non-standard port not allowed");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) {
    throw new UnsafeUrlError("Blocked host");
  }
  if (ipaddr.isValid(host) && !isPublicIp(host)) {
    throw new UnsafeUrlError("Blocked IP");
  }
  return url;
}

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | LookupAddress[],
  family?: number
) => void;

const safeAgent = new Agent({
  headersTimeout: TIMEOUT_MS,
  bodyTimeout: TIMEOUT_MS,
  connect: {
    timeout: TIMEOUT_MS,
    lookup(hostname: string, options: LookupOptions, callback: LookupCallback) {
      dns.lookup(hostname, { all: true }, (err, addresses) => {
        if (err) {
          callback(err, "", 4);
          return;
        }
        if (addresses.length === 0 || addresses.some((a) => !isPublicIp(a.address))) {
          callback(new UnsafeUrlError(`Blocked address for ${hostname}`), "", 4);
          return;
        }
        if (options.all) {
          callback(null, addresses);
          return;
        }
        callback(null, addresses[0].address, addresses[0].family);
      });
    },
  },
});

/** Fetches an HTML page safely. Returns null on any non-HTML / failed response. */
export async function safeFetchHtml(
  raw: string
): Promise<{ finalUrl: string; html: string } | null> {
  let url = assertSafeUrl(raw);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await undiciFetch(url, {
      dispatcher: safeAgent,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "User-Agent": "SumitKolgireBot/1.0 (+https://sumitkolgire.com)",
        Accept: "text/html",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel();
      if (!loc) return null;
      url = assertSafeUrl(new URL(loc, url).toString());
      continue;
    }

    if (!res.ok) {
      await res.body?.cancel();
      return null;
    }

    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html")) {
      await res.body?.cancel();
      return null;
    }

    if (!res.body) return null;

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }

    return {
      finalUrl: url.toString(),
      html: Buffer.concat(chunks).toString("utf8"),
    };
  }

  return null;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rsquo;/g, "’")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”");
}

/** Extracts title and meta description from fetched HTML. */
export function extractHtmlMetadata(html: string): { title: string; description: string } {
  let title = "";
  let description = "";

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    title = decodeHtmlEntities(titleMatch[1].trim());
  }

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i) ||
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+property=["']og:description["']/i);

  if (descMatch) {
    description = decodeHtmlEntities(descMatch[1].trim());
  }

  return { title, description };
}
