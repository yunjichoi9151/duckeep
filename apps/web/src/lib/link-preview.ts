// 상품·안내 링크를 붙여 넣으면 그 페이지의 제목·대표 사진·사이트 이름을 읽어 온다.
// 운영자만 쓰는 기능이지만, 서버가 남의 주소를 대신 여는 일이라 내부망 주소는 막는다.
import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type LinkPreview = { title: string | null; siteName: string | null; imageUrl: string | null; finalUrl: string };

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const MAX_HTML = 2 * 1024 * 1024;
export const MAX_IMAGE = 5 * 1024 * 1024;

function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v);
    return mapped ? isPrivateIp(mapped[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

async function assertPublicUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("http(s) 주소만 열 수 있어요");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("열 수 없는 주소예요");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (addresses.some((a) => isPrivateIp(a.address))) throw new Error("열 수 없는 주소예요");
  return url;
}

/** 내부망으로 넘어가지 않는지 확인하면서 리디렉션을 따라간다 */
export async function safeFetch(raw: string, accept: string, timeoutMs = 8000): Promise<Response> {
  let url = await assertPublicUrl(raw);
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "user-agent": UA, accept, "accept-language": "ko-KR,ko;q=0.9,ja;q=0.8,en;q=0.7" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = await assertPublicUrl(new URL(location, url).toString());
      continue;
    }
    return res;
  }
  throw new Error("리디렉션이 너무 많아요");
}

async function readLimited(res: Response, limit: number): Promise<Uint8Array> {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  const out = new Uint8Array(Math.min(size, limit));
  let offset = 0;
  for (const c of chunks) {
    const part = c.subarray(0, Math.min(c.byteLength, out.byteLength - offset));
    out.set(part, offset);
    offset += part.byteLength;
    if (offset >= out.byteLength) break;
  }
  return out;
}

function decodeHtml(bytes: Uint8Array, contentType: string | null): string {
  const fromHeader = /charset=([\w-]+)/i.exec(contentType ?? "")?.[1];
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  const charset = (fromHeader ?? fromMeta ?? "utf-8").toLowerCase();
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function meta(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const tags = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "gi")) ?? [];
    for (const tag of tags) {
      const content = /content=["']([^"']*)["']/i.exec(tag)?.[1];
      if (content?.trim()) return decodeEntities(content);
    }
  }
  return null;
}

export async function fetchLinkPreview(raw: string): Promise<LinkPreview> {
  const res = await safeFetch(raw, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5");
  if (res.status === 401 || res.status === 403 || res.status === 429)
    throw new Error(`이 사이트는 자동 불러오기를 막아 두었어요 (${res.status})`);
  if (!res.ok) throw new Error(`페이지를 열지 못했어요 (${res.status})`);
  const html = decodeHtml(await readLimited(res, MAX_HTML), res.headers.get("content-type"));
  const finalUrl = res.url || raw;

  const title = meta(html, ["og:title", "twitter:title"]) ?? decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "") ?? null;
  const image = meta(html, ["og:image:secure_url", "og:image", "twitter:image"]);
  let imageUrl: string | null = null;
  if (image) {
    try {
      imageUrl = new URL(image, finalUrl).toString();
    } catch {
      imageUrl = null;
    }
  }
  return {
    title: title ? title.slice(0, 80) : null,
    siteName: meta(html, ["og:site_name", "application-name"])?.slice(0, 40) ?? null,
    imageUrl,
    finalUrl,
  };
}

/** 사진 주소를 내려받는다. 사진이 아니거나 5MB를 넘으면 null */
export async function downloadImage(url: string): Promise<{ bytes: Uint8Array; contentType: string; ext: string } | null> {
  const res = await safeFetch(url, "image/avif,image/webp,image/png,image/jpeg,image/gif;q=0.9,*/*;q=0.5");
  const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[contentType];
  if (!res.ok || !ext) return null;
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > MAX_IMAGE) return null;
  const bytes = await readLimited(res, MAX_IMAGE + 1);
  if (bytes.byteLength > MAX_IMAGE) return null;
  return { bytes, contentType, ext };
}
