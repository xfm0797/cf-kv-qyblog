import type { Env, SessionPayload } from './types';

type MemoEntry = {
  value?: unknown;
  promise?: Promise<unknown>;
  expires: number;
};

const memory = new Map<string, MemoEntry>();
/** isolate 内 memo 条目上限：防止大量不同 slug 的请求把内存撑爆。 */
const MEMO_MAX_KEYS = 300;

function trimMemo(): void {
  if (memory.size < MEMO_MAX_KEYS) return;
  const now = Date.now();
  // 先清过期项；仍超限时淘汰最早插入的非进行中项。
  for (const [key, entry] of memory) {
    if (!entry.promise && entry.expires <= now) memory.delete(key);
  }
  if (memory.size < MEMO_MAX_KEYS) return;
  for (const [key, entry] of memory) {
    if (!entry.promise) memory.delete(key);
    if (memory.size < MEMO_MAX_KEYS) return;
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value: unknown): string {
  return escapeHtml(value);
}

export function slugify(input: string): string {
  return String(input ?? '')
    .trim()
    .toLowerCase()
    // 保留 Unicode 字母/数字（含中文），让中文标题也能生成可读 slug。
    .replace(/[^\p{L}\p{N}-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** KV 键上限 512 字节，slug 过长（尤其中文，每字 3 字节）会让键溢出，这里预留安全余量。 */
const MAX_SLUG_LENGTH = 60;

export function normalizeSlug(input: string, fallback: string): string {
  const raw = slugify(input) || slugify(fallback) || `item-${Date.now().toString(36)}`;
  return raw.slice(0, MAX_SLUG_LENGTH).replace(/-+$/, '') || `item-${Date.now().toString(36)}`;
}

export function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

export const DISPLAY_TZ = 'Asia/Shanghai';

// Intl.DateTimeFormat 构造开销较大，按 isolate 复用实例，避免每次渲染都重新创建。
const DATE_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: DISPLAY_TZ,
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: DISPLAY_TZ,
});

const PARTS_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: DISPLAY_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_FORMAT.format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_TIME_FORMAT.format(date);
}

function cnParts(iso: string): Record<string, string> | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const result: Record<string, string> = {};
  for (const part of PARTS_FORMAT.formatToParts(date)) result[part.type] = part.value;
  return result;
}

/** 按北京时间返回 YYYY-MM，用于归档分组。 */
export function localMonthKey(iso: string): string {
  const parts = cnParts(iso);
  return parts ? `${parts.year}-${parts.month}` : '';
}

/** 按北京时间返回 datetime-local 可编辑值 YYYY-MM-DDTHH:mm，避免编辑时时间漂移。 */
export function datetimeLocalValue(iso: string): string {
  const parts = cnParts(iso);
  if (!parts) return '';
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}`;
}

export function safeUrl(raw: string): string {
  const value = String(raw ?? '').trim();
  if (!value) return '#';
  if (/^\/\//.test(value)) return '#';
  if (/^(https?:\/\/|mailto:|\/|\.\/|#)/i.test(value)) return escapeHtml(value);
  return '#';
}

/** 校验已经过 HTML 转义的 URL 文本（如 Markdown 中），不重复转义。 */
export function sanitizeHref(escaped: string): string {
  const value = String(escaped ?? '').trim();
  if (!value || /^\/\//.test(value)) return '#';
  return /^(https?:\/\/|mailto:|\/|\.\/|#)/i.test(value) ? value : '#';
}

export function splitTags(input: string): string[] {
  return String(input ?? '')
    .split(/[,，、]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export function truncate(input: string, length = 120): string {
  const text = String(input ?? '').trim();
  return text.length > length ? `${text.slice(0, length)}…` : text;
}

/** 把 Markdown 压成纯文本片段，用于全文搜索索引。 */
export function markdownToPlainText(markdown: string, maxLength = 1000): string {
  return String(markdown ?? '')
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^(\s*)(?:[-*+]|\d+\.)\s+/gm, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * 前台可见性：已发布且发布时间已到。
 * 用于「定时发布」——publishedAt 位于未来时对访客不可见，到点自动公开。
 */
export function isPubliclyVisible(
  item: { status: string; publishedAt?: string },
  now = Date.now(),
): boolean {
  if (item.status !== 'published') return false;
  if (!item.publishedAt) return true;
  const published = new Date(item.publishedAt).getTime();
  return Number.isNaN(published) || published <= now;
}

/** 对已匹配到关键词的文本做 HTML 转义并用 <mark> 高亮关键词。 */
export function highlight(text: string, query: string): string {
  const raw = String(text ?? '');
  const needle = query.trim().toLowerCase();
  if (!needle) return escapeHtml(raw);
  const pieces: string[] = [];
  let cursor = 0;
  const lower = raw.toLowerCase();
  while (cursor < raw.length) {
    const found = lower.indexOf(needle, cursor);
    if (found < 0) {
      pieces.push(escapeHtml(raw.slice(cursor)));
      break;
    }
    pieces.push(escapeHtml(raw.slice(cursor, found)));
    pieces.push(`<mark>${escapeHtml(raw.slice(found, found + needle.length))}</mark>`);
    cursor = found + needle.length;
  }
  return pieces.join('');
}

export function htmlResponse(body: string, status = 200, headers: HeadersInit = {}): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      ...headers,
    },
  });
}

export function textResponse(body: string, status = 200, headers: HeadersInit = {}): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function redirect(location: string, status = 302): Response {
  return new Response(null, {
    status,
    headers: { Location: location, 'Cache-Control': 'no-store' },
  });
}

export async function memo<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const cached = memory.get(key);
  if (cached) {
    if (cached.promise) return cached.promise as Promise<T>;
    if (cached.expires > Date.now()) return cached.value as T;
  }

  // 用条目对象本身作为"代际标记"：加载期间若该 key 被 invalidateMemo 删除，
  // 这里的写回会被跳过，避免旧数据覆盖刚写入的新值。
  const entry: MemoEntry = { expires: Date.now() + ttlMs };
  const pending = (async () => {
    try {
      const value = await loader();
      if (memory.get(key) === entry) memory.set(key, { value, expires: Date.now() + ttlMs });
      return value;
    } catch (error) {
      if (memory.get(key) === entry) memory.delete(key);
      throw error;
    }
  })();
  entry.promise = pending;

  trimMemo();
  memory.set(key, entry);
  return pending;
}

export function invalidateMemo(key: string): void {
  memory.delete(key);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function b64urlEncode(value: string): string {
  return bytesToBase64Url(new TextEncoder().encode(value));
}

export function b64urlDecode(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * 会话签名密钥只接受显式配置的 SESSION_SECRET。
 * 绝不回退到硬编码值或管理员密码，否则攻击者可伪造管理员会话。
 */
export function getSecret(env: Env): string {
  return String(env.SESSION_SECRET || '').trim();
}

/** 是否已配置会话密钥；未配置时后台必须拒绝登录。 */
export function hasSecret(env: Env): boolean {
  return getSecret(env).length > 0;
}

/** 需要签名密钥的写操作先校验，缺失时抛错而非降级。 */
export function requireSecret(env: Env): string {
  const secret = getSecret(env);
  if (!secret) {
    throw new Error('未配置 SESSION_SECRET，后台已禁用。');
  }
  return secret;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * 管理员凭证指纹：与会话绑定，修改 ADMIN_PASSWORD(_HASH) 或 SESSION_SECRET 后
 * 已签发的会话立即失效，避免改密后旧 Cookie 仍可登录。
 */
async function adminFingerprint(env: Env): Promise<string> {
  const credential = String(env.ADMIN_PASSWORD_HASH || env.ADMIN_PASSWORD || '').trim();
  return (await sha256Hex(`${getSecret(env)}:${credential}`)).slice(0, 16);
}

export async function createSessionCookie(env: Env, days = 7): Promise<string> {
  const secret = requireSecret(env);
  const payload: SessionPayload = {
    exp: Date.now() + days * 24 * 60 * 60 * 1000,
    u: 'admin',
    p: await adminFingerprint(env),
  };
  const raw = JSON.stringify(payload);
  const signature = await hmacHex(secret, raw);
  return `${b64urlEncode(raw)}.${signature}`;
}

export async function readSession(request: Request, env: Env): Promise<SessionPayload | null> {
  // 未配置会话密钥时一律视为无会话，杜绝伪造。
  if (!hasSecret(env)) return null;
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)blog_session=([^;]+)/);
  if (!match) return null;
  try {
    const [encoded, signature] = decodeURIComponent(match[1]).split('.');
    if (!encoded || !signature) return null;
    const decoded = b64urlDecode(encoded);
    const expected = await hmacHex(getSecret(env), decoded);
    if (!timingSafeEqual(signature, expected)) return null;
    const payload = JSON.parse(decoded) as SessionPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    // 凭证已变更（改密码 / 换密钥）时指纹不匹配，旧会话作废。
    if (payload.p !== (await adminFingerprint(env))) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function csrfToken(env: Env, session: SessionPayload): Promise<string> {
  return hmacHex(requireSecret(env), `csrf:${session.exp}:${session.u}`);
}

export function siteBaseUrl(value: string | undefined, fallback = 'https://example.com'): string {
  return String(value || fallback).replace(/\/+$/g, '');
}
