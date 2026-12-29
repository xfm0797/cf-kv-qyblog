var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/utils.ts
var memory = /* @__PURE__ */ new Map();
var MEMO_MAX_KEYS = 300;
function trimMemo() {
  if (memory.size < MEMO_MAX_KEYS) return;
  const now = Date.now();
  for (const [key, entry] of memory) {
    if (!entry.promise && entry.expires <= now) memory.delete(key);
  }
  if (memory.size < MEMO_MAX_KEYS) return;
  for (const [key, entry] of memory) {
    if (!entry.promise) memory.delete(key);
    if (memory.size < MEMO_MAX_KEYS) return;
  }
}
__name(trimMemo, "trimMemo");
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
__name(escapeHtml, "escapeHtml");
function escapeXml(value) {
  return escapeHtml(value);
}
__name(escapeXml, "escapeXml");
function slugify(input) {
  return String(input ?? "").trim().toLowerCase().replace(/[^\p{L}\p{N}-]+/gu, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
__name(slugify, "slugify");
var MAX_SLUG_LENGTH = 60;
function normalizeSlug(input, fallback) {
  const raw = slugify(input) || slugify(fallback) || `item-${Date.now().toString(36)}`;
  return raw.slice(0, MAX_SLUG_LENGTH).replace(/-+$/, "") || `item-${Date.now().toString(36)}`;
}
__name(normalizeSlug, "normalizeSlug");
function uid(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}
__name(uid, "uid");
function nowISO() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
__name(nowISO, "nowISO");
var DISPLAY_TZ = "Asia/Shanghai";
var DATE_FORMAT = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: DISPLAY_TZ
});
var DATE_TIME_FORMAT = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: DISPLAY_TZ
});
var PARTS_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: DISPLAY_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false
});
function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "\u2014";
  return DATE_FORMAT.format(date);
}
__name(formatDate, "formatDate");
function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "\u2014";
  return DATE_TIME_FORMAT.format(date);
}
__name(formatDateTime, "formatDateTime");
function cnParts(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const result = {};
  for (const part of PARTS_FORMAT.formatToParts(date)) result[part.type] = part.value;
  return result;
}
__name(cnParts, "cnParts");
function localMonthKey(iso) {
  const parts = cnParts(iso);
  return parts ? `${parts.year}-${parts.month}` : "";
}
__name(localMonthKey, "localMonthKey");
function datetimeLocalValue(iso) {
  const parts = cnParts(iso);
  if (!parts) return "";
  const hour = parts.hour === "24" ? "00" : parts.hour;
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}`;
}
__name(datetimeLocalValue, "datetimeLocalValue");
function safeUrl(raw) {
  const value = String(raw ?? "").trim();
  if (!value) return "#";
  if (/^\/\//.test(value)) return "#";
  if (/^(https?:\/\/|mailto:|\/|\.\/|#)/i.test(value)) return escapeHtml(value);
  return "#";
}
__name(safeUrl, "safeUrl");
function sanitizeHref(escaped) {
  const value = String(escaped ?? "").trim();
  if (!value || /^\/\//.test(value)) return "#";
  return /^(https?:\/\/|mailto:|\/|\.\/|#)/i.test(value) ? value : "#";
}
__name(sanitizeHref, "sanitizeHref");
function splitTags(input) {
  return String(input ?? "").split(/[,，、]/).map((tag) => tag.trim()).filter(Boolean).slice(0, 12);
}
__name(splitTags, "splitTags");
function truncate(input, length = 120) {
  const text = String(input ?? "").trim();
  return text.length > length ? `${text.slice(0, length)}\u2026` : text;
}
__name(truncate, "truncate");
function markdownToPlainText(markdown, maxLength = 1e3) {
  return String(markdown ?? "").replace(/```[\s\S]*?(?:```|$)/g, " ").replace(/`([^`]*)`/g, "$1").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^#{1,6}\s+/gm, "").replace(/^\s*>\s?/gm, "").replace(/^(\s*)(?:[-*+]|\d+\.)\s+/gm, "$1").replace(/<[^>]+>/g, " ").replace(/[*_~]+/g, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}
__name(markdownToPlainText, "markdownToPlainText");
function isPubliclyVisible(item, now = Date.now()) {
  if (item.status !== "published") return false;
  if (!item.publishedAt) return true;
  const published = new Date(item.publishedAt).getTime();
  return Number.isNaN(published) || published <= now;
}
__name(isPubliclyVisible, "isPubliclyVisible");
function highlight(text, query) {
  const raw = String(text ?? "");
  const needle = query.trim().toLowerCase();
  if (!needle) return escapeHtml(raw);
  const pieces = [];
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
  return pieces.join("");
}
__name(highlight, "highlight");
function htmlResponse(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      ...headers
    }
  });
}
__name(htmlResponse, "htmlResponse");
function textResponse(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      ...headers
    }
  });
}
__name(textResponse, "textResponse");
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
__name(jsonResponse, "jsonResponse");
function redirect(location, status = 302) {
  return new Response(null, {
    status,
    headers: { Location: location, "Cache-Control": "no-store" }
  });
}
__name(redirect, "redirect");
async function memo(key, ttlMs, loader) {
  const cached = memory.get(key);
  if (cached) {
    if (cached.promise) return cached.promise;
    if (cached.expires > Date.now()) return cached.value;
  }
  const entry = { expires: Date.now() + ttlMs };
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
__name(memo, "memo");
function invalidateMemo(key) {
  memory.delete(key);
}
__name(invalidateMemo, "invalidateMemo");
function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(bytesToBase64Url, "bytesToBase64Url");
function b64urlEncode(value) {
  return bytesToBase64Url(new TextEncoder().encode(value));
}
__name(b64urlEncode, "b64urlEncode");
function b64urlDecode(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
__name(b64urlDecode, "b64urlDecode");
function getSecret(env) {
  return String(env.SESSION_SECRET || "").trim();
}
__name(getSecret, "getSecret");
function hasSecret(env) {
  return getSecret(env).length > 0;
}
__name(hasSecret, "hasSecret");
function requireSecret(env) {
  const secret = getSecret(env);
  if (!secret) {
    throw new Error("\u672A\u914D\u7F6E SESSION_SECRET\uFF0C\u540E\u53F0\u5DF2\u7981\u7528\u3002");
  }
  return secret;
}
__name(requireSecret, "requireSecret");
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
async function hmacHex(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(hmacHex, "hmacHex");
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
__name(timingSafeEqual, "timingSafeEqual");
async function adminFingerprint(env) {
  const credential = String(env.ADMIN_PASSWORD_HASH || env.ADMIN_PASSWORD || "").trim();
  return (await sha256Hex(`${getSecret(env)}:${credential}`)).slice(0, 16);
}
__name(adminFingerprint, "adminFingerprint");
async function createSessionCookie(env, days = 7) {
  const secret = requireSecret(env);
  const payload = {
    exp: Date.now() + days * 24 * 60 * 60 * 1e3,
    u: "admin",
    p: await adminFingerprint(env)
  };
  const raw = JSON.stringify(payload);
  const signature = await hmacHex(secret, raw);
  return `${b64urlEncode(raw)}.${signature}`;
}
__name(createSessionCookie, "createSessionCookie");
async function readSession(request, env) {
  if (!hasSecret(env)) return null;
  const cookieHeader2 = request.headers.get("Cookie") || "";
  const match = cookieHeader2.match(/(?:^|;\s*)blog_session=([^;]+)/);
  if (!match) return null;
  try {
    const [encoded, signature] = decodeURIComponent(match[1]).split(".");
    if (!encoded || !signature) return null;
    const decoded = b64urlDecode(encoded);
    const expected = await hmacHex(getSecret(env), decoded);
    if (!timingSafeEqual(signature, expected)) return null;
    const payload = JSON.parse(decoded);
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    if (payload.p !== await adminFingerprint(env)) return null;
    return payload;
  } catch {
    return null;
  }
}
__name(readSession, "readSession");
async function csrfToken(env, session) {
  return hmacHex(requireSecret(env), `csrf:${session.exp}:${session.u}`);
}
__name(csrfToken, "csrfToken");
function siteBaseUrl(value, fallback = "https://example.com") {
  return String(value || fallback).replace(/\/+$/g, "");
}
__name(siteBaseUrl, "siteBaseUrl");

// src/store.ts
var INDEX_TTL = 2e4;
var OBJECT_TTL = 3e4;
var localLocks = /* @__PURE__ */ new Map();
async function withMutationLock(_env, key, task) {
  const previous = localLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  localLocks.set(key, chained);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (localLocks.get(key) === chained) localLocks.delete(key);
  }
}
__name(withMutationLock, "withMutationLock");
var KEYS = {
  settings: "meta:site",
  posts: "meta:post_index",
  pages: "meta:page_index",
  categories: "meta:category_index",
  links: "meta:link_index",
  media: "meta:media_index"
};
var DEFAULT_COMMENTS = {
  provider: "none",
  giscusRepo: "",
  giscusRepoId: "",
  giscusCategory: "Announcements",
  giscusCategoryId: "",
  twikooUrl: "",
  walineUrl: "",
  customHtml: ""
};
var DEFAULT_IMAGE_BED = {
  provider: "none",
  token: "",
  apiUrl: "",
  fileField: "file"
};
var DEFAULT_SHARE = {
  enabled: true
};
var DEFAULT_SETTINGS = {
  name: "\u9752\u5C7F\u672D\u8BB0",
  description: "\u8BB0\u5F55\u6280\u672F\u3001\u751F\u6D3B\u4E0E\u7075\u611F\u7684\u4E00\u7247\u6E05\u65B0\u5C0F\u5C9B\u3002",
  url: "",
  footer: "\u57FA\u4E8E Cloudflare Workers + KV \u6784\u5EFA \xB7 \u8F7B\u91CF\u3001\u5FEB\u901F\u3001\u81EA\u7531\u3002",
  nav: [],
  comments: DEFAULT_COMMENTS,
  imageBed: DEFAULT_IMAGE_BED,
  favicon: "",
  ogImage: "",
  share: DEFAULT_SHARE,
  version: 1
};
async function getIndex(env, key, force = false) {
  if (force) invalidateMemo(key);
  return memo(key, INDEX_TTL, async () => {
    const value = await env.BLOG_KV.get(key, "json");
    return Array.isArray(value) ? value : [];
  });
}
__name(getIndex, "getIndex");
async function setIndex(env, key, value) {
  await env.BLOG_KV.put(key, JSON.stringify(value));
  invalidateMemo(key);
}
__name(setIndex, "setIndex");
async function mutateIndex(env, key, mutator) {
  await withMutationLock(env, key, async () => {
    const current = await getIndex(env, key, true);
    await setIndex(env, key, mutator(current));
  });
}
__name(mutateIndex, "mutateIndex");
async function getSettings(env, force = false) {
  if (force) invalidateMemo(KEYS.settings);
  return memo(KEYS.settings, 6e4, async () => {
    const saved = await env.BLOG_KV.get(KEYS.settings, "json");
    const base = {
      ...DEFAULT_SETTINGS,
      name: env.SITE_NAME || DEFAULT_SETTINGS.name,
      description: env.SITE_DESCRIPTION || DEFAULT_SETTINGS.description,
      url: env.SITE_URL || ""
    };
    return {
      ...base,
      ...saved || {},
      nav: Array.isArray(saved?.nav) ? saved.nav : base.nav,
      comments: { ...DEFAULT_COMMENTS, ...saved?.comments || {} },
      imageBed: { ...DEFAULT_IMAGE_BED, ...saved?.imageBed || {} },
      share: { ...DEFAULT_SHARE, ...saved?.share || {} },
      version: saved?.version && saved.version > 0 ? saved.version : base.version
    };
  });
}
__name(getSettings, "getSettings");
async function saveSettings(env, settings) {
  await env.BLOG_KV.put(KEYS.settings, JSON.stringify(settings));
  invalidateMemo(KEYS.settings);
}
__name(saveSettings, "saveSettings");
async function updateSettings(env, updater) {
  return withMutationLock(env, KEYS.settings, async () => {
    const current = await getSettings(env, true);
    const next = updater(current);
    await saveSettings(env, next);
    return next;
  });
}
__name(updateSettings, "updateSettings");
async function bumpVersion(env) {
  await updateSettings(env, (current) => ({ ...current, version: current.version + 1 }));
}
__name(bumpVersion, "bumpVersion");
async function getPostIndex(env, force = false) {
  return getIndex(env, KEYS.posts, force);
}
__name(getPostIndex, "getPostIndex");
async function getPageIndex(env, force = false) {
  return getIndex(env, KEYS.pages, force);
}
__name(getPageIndex, "getPageIndex");
async function getCategoryIndex(env, force = false) {
  return getIndex(env, KEYS.categories, force);
}
__name(getCategoryIndex, "getCategoryIndex");
async function getLinkIndex(env, force = false) {
  return getIndex(env, KEYS.links, force);
}
__name(getLinkIndex, "getLinkIndex");
function postSummary(post) {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    categoryId: post.categoryId,
    tags: post.tags,
    status: post.status,
    cover: post.cover,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    featured: post.featured,
    searchText: markdownToPlainText(post.content, 1e3)
  };
}
__name(postSummary, "postSummary");
function pageSummary(page2) {
  return {
    id: page2.id,
    slug: page2.slug,
    title: page2.title,
    status: page2.status,
    updatedAt: page2.updatedAt
  };
}
__name(pageSummary, "pageSummary");
function categorySummary(category) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    color: category.color
  };
}
__name(categorySummary, "categorySummary");
async function getPost(env, slug, force = false) {
  const key = `post:${slug}`;
  if (force) invalidateMemo(key);
  return memo(key, OBJECT_TTL, () => env.BLOG_KV.get(key, "json"));
}
__name(getPost, "getPost");
async function savePost(env, post, oldSlug) {
  await env.BLOG_KV.put(`post:${post.slug}`, JSON.stringify(post));
  invalidateMemo(`post:${post.slug}`);
  if (oldSlug && oldSlug !== post.slug) {
    await env.BLOG_KV.delete(`post:${oldSlug}`);
    invalidateMemo(`post:${oldSlug}`);
  }
  await mutateIndex(env, KEYS.posts, (index) => [
    postSummary(post),
    ...index.filter((item) => item.slug !== post.slug && item.slug !== oldSlug)
  ]);
}
__name(savePost, "savePost");
async function deletePost(env, slug) {
  await env.BLOG_KV.delete(`post:${slug}`);
  invalidateMemo(`post:${slug}`);
  await mutateIndex(
    env,
    KEYS.posts,
    (index) => index.filter((item) => item.slug !== slug)
  );
}
__name(deletePost, "deletePost");
async function getPage(env, slug, force = false) {
  const key = `page:${slug}`;
  if (force) invalidateMemo(key);
  return memo(key, OBJECT_TTL, () => env.BLOG_KV.get(key, "json"));
}
__name(getPage, "getPage");
async function savePage(env, page2, oldSlug) {
  await env.BLOG_KV.put(`page:${page2.slug}`, JSON.stringify(page2));
  invalidateMemo(`page:${page2.slug}`);
  if (oldSlug && oldSlug !== page2.slug) {
    await env.BLOG_KV.delete(`page:${oldSlug}`);
    invalidateMemo(`page:${oldSlug}`);
  }
  await mutateIndex(env, KEYS.pages, (index) => [
    pageSummary(page2),
    ...index.filter((item) => item.slug !== page2.slug && item.slug !== oldSlug)
  ]);
}
__name(savePage, "savePage");
async function deletePage(env, slug) {
  await env.BLOG_KV.delete(`page:${slug}`);
  invalidateMemo(`page:${slug}`);
  await mutateIndex(
    env,
    KEYS.pages,
    (index) => index.filter((item) => item.slug !== slug)
  );
}
__name(deletePage, "deletePage");
async function getCategory(env, slug, force = false) {
  const key = `category:${slug}`;
  if (force) invalidateMemo(key);
  return memo(key, OBJECT_TTL, () => env.BLOG_KV.get(key, "json"));
}
__name(getCategory, "getCategory");
async function saveCategory(env, category, oldSlug) {
  await env.BLOG_KV.put(`category:${category.slug}`, JSON.stringify(category));
  invalidateMemo(`category:${category.slug}`);
  if (oldSlug && oldSlug !== category.slug) {
    await env.BLOG_KV.delete(`category:${oldSlug}`);
    invalidateMemo(`category:${oldSlug}`);
  }
  await mutateIndex(env, KEYS.categories, (index) => [
    categorySummary(category),
    ...index.filter((item) => item.slug !== category.slug && item.slug !== oldSlug)
  ]);
}
__name(saveCategory, "saveCategory");
async function deleteCategory(env, slug) {
  const category = await getCategory(env, slug, true);
  const affectedIds = new Set([slug, category?.id].filter(Boolean));
  const now = nowISO();
  await withMutationLock(env, KEYS.posts, async () => {
    const index = await getIndex(env, KEYS.posts, true);
    const nextIndex = [];
    for (const item of index) {
      if (!affectedIds.has(item.categoryId)) {
        nextIndex.push(item);
        continue;
      }
      const post = await getPost(env, item.slug, true);
      if (post) {
        const changed = { ...post, categoryId: "", updatedAt: now };
        await env.BLOG_KV.put(`post:${post.slug}`, JSON.stringify(changed));
        invalidateMemo(`post:${post.slug}`);
        nextIndex.push(postSummary(changed));
      } else {
        nextIndex.push({ ...item, categoryId: "" });
      }
    }
    await setIndex(env, KEYS.posts, nextIndex);
  });
  await env.BLOG_KV.delete(`category:${slug}`);
  invalidateMemo(`category:${slug}`);
  await mutateIndex(
    env,
    KEYS.categories,
    (index) => index.filter((item) => item.slug !== slug)
  );
}
__name(deleteCategory, "deleteCategory");
async function saveLink(env, link) {
  await env.BLOG_KV.put(`link:${link.id}`, JSON.stringify(link));
  invalidateMemo(`link:${link.id}`);
  await mutateIndex(env, KEYS.links, (index) => [
    link,
    ...index.filter((item) => item.id !== link.id)
  ]);
}
__name(saveLink, "saveLink");
async function deleteLink(env, id) {
  await env.BLOG_KV.delete(`link:${id}`);
  invalidateMemo(`link:${id}`);
  await mutateIndex(
    env,
    KEYS.links,
    (index) => index.filter((item) => item.id !== id)
  );
}
__name(deleteLink, "deleteLink");
async function getMediaIndex(env, force = false) {
  return getIndex(env, KEYS.media, force);
}
__name(getMediaIndex, "getMediaIndex");
async function saveMediaRecord(env, record) {
  await mutateIndex(env, KEYS.media, (index) => [
    record,
    ...index.filter((item) => item.id !== record.id)
  ]);
}
__name(saveMediaRecord, "saveMediaRecord");
async function deleteMediaRecord(env, id) {
  await mutateIndex(
    env,
    KEYS.media,
    (index) => index.filter((item) => item.id !== id)
  );
}
__name(deleteMediaRecord, "deleteMediaRecord");
function sortPosts(posts) {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
__name(sortPosts, "sortPosts");
function sortLinks(links) {
  return [...links].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
__name(sortLinks, "sortLinks");
async function getStats(env) {
  const [posts, pages, categories, links] = await Promise.all([
    getPostIndex(env),
    getPageIndex(env),
    getCategoryIndex(env),
    getLinkIndex(env)
  ]);
  return {
    posts: posts.filter((item) => item.status === "published").length,
    drafts: posts.filter((item) => item.status === "draft").length,
    pages: pages.length,
    categories: categories.length,
    links: links.length
  };
}
__name(getStats, "getStats");
async function seedDemoContent(env) {
  const createdAt = nowISO();
  const categories = [
    {
      id: "cat-tech",
      name: "\u6280\u672F\u624B\u8BB0",
      slug: "tech",
      description: "\u5173\u4E8E\u4EE3\u7801\u3001\u67B6\u6784\u4E0E\u5DE5\u5177\u7684\u5B9E\u8DF5\u8BB0\u5F55\u3002",
      color: "#12b8a6",
      createdAt
    },
    {
      id: "cat-life",
      name: "\u751F\u6D3B\u788E\u7247",
      slug: "life",
      description: "\u65E5\u5E38\u91CC\u503C\u5F97\u88AB\u8BB0\u4F4F\u7684\u5C0F\u4E8B\u3002",
      color: "#ff8a5b",
      createdAt
    },
    {
      id: "cat-notes",
      name: "\u7075\u611F\u7B14\u8BB0",
      slug: "notes",
      description: "\u8BFB\u4E66\u3001\u601D\u8003\u4E0E\u7A81\u7136\u5192\u51FA\u6765\u7684\u5FF5\u5934\u3002",
      color: "#5b8cff",
      createdAt
    }
  ];
  for (const category of categories) await saveCategory(env, category, category.slug);
  const posts = [
    {
      id: "post-hello",
      slug: "hello-qingyu",
      title: "\u4F60\u597D\uFF0C\u9752\u5C7F\u672D\u8BB0",
      excerpt: "\u4E00\u4E2A\u8F7B\u91CF\u3001\u6E05\u65B0\u3001\u5B8C\u5168\u8FD0\u884C\u5728 Cloudflare \u514D\u8D39\u8BA1\u5212\u4E0A\u7684\u52A8\u6001\u535A\u5BA2\u3002",
      content: `## \u4E3A\u4EC0\u4E48\u505A\u8FD9\u4E2A\u5C0F\u7AD9

\u6211\u60F3\u8981\u4E00\u4E2A\u8DB3\u591F\u8F7B\u7684\u5730\u65B9\uFF0C\u968F\u65F6\u5199\u4E0B\u60F3\u6CD5\u3002\u4E0D\u60F3\u88AB\u590D\u6742\u7684\u6570\u636E\u5E93\u7ED1\u5B9A\uFF0C\u4E5F\u4E0D\u60F3\u4E3A\u6D41\u91CF\u7126\u8651\u3002Cloudflare Workers \u52A0\u4E0A KV\uFF0C\u521A\u597D\u591F\u7528\u3002

> \u5199\u4F5C\u5E94\u8BE5\u50CF\u547C\u5438\u4E00\u6837\u81EA\u7136\uFF0C\u53D1\u5E03\u5E94\u8BE5\u50CF\u6309\u4E0B\u5F00\u5173\u4E00\u6837\u7B80\u5355\u3002

### \u5B83\u652F\u6301\u4EC0\u4E48

- \u5728\u7EBF\u5199\u6587\u7AE0\uFF0C\u652F\u6301 Markdown
- \u5206\u7C7B\u3001\u72EC\u7ACB\u9875\u9762\u3001\u53CB\u94FE\u7BA1\u7406
- RSS\u3001\u7AD9\u70B9\u5730\u56FE\u4E0E\u641C\u7D22
- \u54CD\u5E94\u5F0F\u6E05\u65B0\u4E3B\u9898

\u5982\u679C\u4F60\u60F3\u4FEE\u6539\u5185\u5BB9\uFF0C\u8FDB\u5165 \`/admin\` \u767B\u5F55\u540E\u5373\u53EF\u3002`,
      categoryId: "cat-notes",
      tags: ["\u5F00\u59CB", "\u535A\u5BA2"],
      status: "published",
      cover: "",
      publishedAt: "2026-12-02T09:30:00.000Z",
      updatedAt: createdAt
    },
    {
      id: "post-workers-kv",
      slug: "workers-kv-guide",
      title: "\u7528 Workers + KV \u6491\u8D77\u4E00\u4E2A\u535A\u5BA2",
      excerpt: "\u628A\u7D22\u5F15\u548C\u6B63\u6587\u5206\u5F00\u5B58\u50A8\uFF0C\u51CF\u5C11 KV \u8BFB\u53D6\u6B21\u6570\uFF0C\u8BA9\u514D\u8D39\u8BA1\u5212\u4E5F\u80FD\u8DD1\u5F97\u987A\u7545\u3002",
      content: `## \u5B58\u50A8\u8BBE\u8BA1

\u628A\u6587\u7AE0\u5217\u8868\u9700\u8981\u7684\u6458\u8981\u5B57\u6BB5\u5355\u72EC\u653E\u8FDB\u4E00\u4E2A\u7D22\u5F15 Key\uFF0C\u8BE6\u60C5\u518D\u6309 slug \u8BFB\u53D6\u6B63\u6587\u3002\u8FD9\u6837\u5217\u8868\u9875\u4E00\u6B21 KV \u8BFB\u53D6\u5C31\u591F\u4E86\u3002

\`\`\`ts
const posts = await BLOG_KV.get('meta:post_index', 'json');
const post = await BLOG_KV.get('post:hello-qingyu', 'json');
\`\`\`

## \u7F13\u5B58\u7B56\u7565

\u516C\u5F00\u9875\u9762\u4F7F\u7528 Cache API \u7F13\u5B58\uFF0C\u540E\u53F0\u6BCF\u6B21\u4FEE\u6539\u90FD\u4F1A\u9012\u589E\u7248\u672C\u53F7\uFF0C\u7F13\u5B58 Key \u968F\u4E4B\u53D8\u5316\uFF0C\u907F\u514D\u624B\u52A8\u6E05\u7406\u591A\u4E2A\u9875\u9762\u3002

---

\u8FD9\u5C31\u662F\u5728\u514D\u8D39\u8BA1\u5212\u4E0A\u4FDD\u6301\u6D41\u7545\u7684\u5173\u952E\u3002`,
      categoryId: "cat-tech",
      tags: ["Cloudflare", "KV", "\u6027\u80FD"],
      status: "published",
      cover: "",
      publishedAt: "2026-12-01T08:00:00.000Z",
      updatedAt: createdAt
    },
    {
      id: "post-slow-life",
      slug: "a-slow-afternoon",
      title: "\u628A\u4E00\u4E2A\u4E0B\u5348\u7559\u7ED9\u81EA\u5DF1",
      excerpt: "\u5173\u6389\u901A\u77E5\uFF0C\u6CE1\u4E00\u676F\u8336\uFF0C\u5141\u8BB8\u81EA\u5DF1\u4EC0\u4E48\u90FD\u4E0D\u505A\u3002",
      content: `\u5348\u540E\u7684\u5149\u843D\u5728\u7A97\u8FB9\uFF0C\u98CE\u628A\u6811\u53F6\u5439\u5F97\u5F88\u8F7B\u3002

\u6709\u65F6\u5019\uFF0C\u6162\u4E0B\u6765\u4E0D\u662F\u6D6A\u8D39\u65F6\u95F4\uFF0C\u800C\u662F\u5728\u627E\u56DE\u81EA\u5DF1\u7684\u8282\u594F\u3002

1. \u5173\u6389\u6D88\u606F\u63D0\u9192
2. \u6CE1\u4E00\u676F\u70ED\u8336
3. \u5199\u4E0B\u4E09\u4EF6\u5F00\u5FC3\u7684\u5C0F\u4E8B

\u751F\u6D3B\u4E0D\u5FC5\u603B\u662F\u6EE1\u683C\u3002`,
      categoryId: "cat-life",
      tags: ["\u65E5\u5E38", "\u968F\u7B14"],
      status: "published",
      cover: "",
      publishedAt: "2026-11-28T04:20:00.000Z",
      updatedAt: createdAt
    },
    {
      id: "post-draft",
      slug: "draft-idea",
      title: "\u672A\u5B8C\u6210\u7684\u7075\u611F\u6E05\u5355",
      excerpt: "\u8FD9\u91CC\u653E\u4E00\u4E9B\u8FD8\u6CA1\u5199\u5B8C\u7684\u60F3\u6CD5\u3002",
      content: `## \u5F85\u6574\u7406

- \u505A\u4E00\u4E2A\u9605\u8BFB\u8FDB\u5EA6\u6761
- \u589E\u52A0\u6587\u7AE0\u70B9\u8D5E
- \u8BD5\u8BD5\u4E0D\u540C\u7684\u914D\u8272`,
      categoryId: "cat-notes",
      tags: ["\u8349\u7A3F"],
      status: "draft",
      cover: "",
      publishedAt: createdAt,
      updatedAt: createdAt
    }
  ];
  for (const post of posts) await savePost(env, post, post.slug);
  const pages = [
    {
      id: "page-about",
      slug: "about",
      title: "\u5173\u4E8E\u672C\u7AD9",
      content: `## \u5173\u4E8E

\u8FD9\u91CC\u662F\u9752\u5C7F\u672D\u8BB0\uFF0C\u4E00\u4E2A\u7528 Cloudflare Workers + KV \u642D\u5EFA\u7684\u8F7B\u91CF\u535A\u5BA2\u3002

### \u8054\u7CFB\u65B9\u5F0F

\u4F60\u53EF\u4EE5\u901A\u8FC7\u53CB\u94FE\u9875\u9762\u627E\u5230\u6211\uFF0C\u4E5F\u53EF\u4EE5\u5728\u8BC4\u8BBA\u533A\u7559\u4E0B\u60F3\u6CD5\u3002`,
      status: "published",
      updatedAt: createdAt
    }
  ];
  for (const page2 of pages) await savePage(env, page2, page2.slug);
  const links = [
    {
      id: "link-1",
      name: "Cloudflare Workers",
      url: "https://workers.cloudflare.com/",
      description: "\u5728\u8FB9\u7F18\u8FD0\u884C JavaScript \u7684\u5F00\u53D1\u5E73\u53F0\u3002",
      avatar: "",
      category: "\u5DE5\u5177",
      order: 1,
      status: "published",
      createdAt
    },
    {
      id: "link-2",
      name: "MDN Web Docs",
      url: "https://developer.mozilla.org/",
      description: "Web \u6280\u672F\u6587\u6863\u4E0E\u5F00\u53D1\u8005\u6307\u5357\u3002",
      avatar: "",
      category: "\u5B66\u4E60",
      order: 2,
      status: "published",
      createdAt
    },
    {
      id: "link-3",
      name: "GitHub",
      url: "https://github.com/",
      description: "\u4EE3\u7801\u6258\u7BA1\u4E0E\u534F\u4F5C\u5E73\u53F0\u3002",
      avatar: "",
      category: "\u5DE5\u5177",
      order: 3,
      status: "published",
      createdAt
    },
    {
      id: "link-4",
      name: "V2EX",
      url: "https://www.v2ex.com/",
      description: "\u521B\u610F\u5DE5\u4F5C\u8005\u793E\u533A\u3002",
      avatar: "",
      category: "\u793E\u533A",
      order: 4,
      status: "published",
      createdAt
    }
  ];
  for (const link of links) await saveLink(env, link);
  await bumpVersion(env);
}
__name(seedDemoContent, "seedDemoContent");

// src/imagebed.ts
var MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
var IMAGE_TYPES = /^image\/(jpeg|png|gif|webp|avif|svg\+xml|bmp)$/i;
function imageBedStatus(config) {
  const provider = config.provider || "none";
  if (provider === "none") {
    return { ready: false, label: "\u672A\u542F\u7528", hint: "\u5728\u7AD9\u70B9\u8BBE\u7F6E\u4E2D\u9009\u62E9\u56FE\u5E8A\u670D\u52A1\u5546\u5E76\u586B\u5199\u51ED\u8BC1\u3002" };
  }
  if (provider === "smms") {
    return {
      ready: Boolean(config.token.trim()),
      label: "SM.MS",
      hint: config.token.trim() ? "" : "\u8BF7\u586B\u5199 SM.MS API Token\uFF08\u5728 https://sm.ms/home/apitoken \u83B7\u53D6\uFF09\u3002"
    };
  }
  if (provider === "telegraph") {
    return { ready: true, label: "Telegraph", hint: "" };
  }
  return {
    ready: isAllowedUploadApiUrl(config.apiUrl),
    label: "\u81EA\u5B9A\u4E49 API",
    hint: isAllowedUploadApiUrl(config.apiUrl) ? "" : "\u8BF7\u586B\u5199\u6709\u6548\u7684\u4E0A\u4F20 API \u5730\u5740\uFF08\u751F\u4EA7\u73AF\u5883\u5FC5\u987B\u4E3A HTTPS\uFF0C\u672C\u5730\u5F00\u53D1\u53EF\u7528 http://localhost\uFF09\u3002"
  };
}
__name(imageBedStatus, "imageBedStatus");
function providerLabel(provider) {
  if (provider === "smms") return "SM.MS";
  if (provider === "telegraph") return "Telegraph";
  if (provider === "custom") return "\u81EA\u5B9A\u4E49";
  return "\u672A\u914D\u7F6E";
}
__name(providerLabel, "providerLabel");
function looksLikeImageUrl(value) {
  return /^https?:\/\/\S+$/i.test(value) && /\.(jpe?g|png|gif|webp|avif|svg|bmp)(\?|#|$)/i.test(value);
}
__name(looksLikeImageUrl, "looksLikeImageUrl");
function extractImageUrl(input, depth = 0) {
  if (depth > 5 || input == null) return null;
  if (typeof input === "string") {
    const value = input.trim();
    if (/^https?:\/\/\S+$/i.test(value) && (looksLikeImageUrl(value) || /\/(upload|file|image|img)/i.test(value))) {
      return value;
    }
    return null;
  }
  if (Array.isArray(input)) {
    for (const item of input) {
      const found = extractImageUrl(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof input === "object") {
    const record = input;
    for (const key of ["url", "link", "src", "target", "path"]) {
      const value = record[key];
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (/^https?:\/\/\S+$/i.test(trimmed) && (looksLikeImageUrl(trimmed) || key === "url" || key === "link")) {
          return trimmed;
        }
        if (key === "src" || key === "path") {
          if (/^\/\S+\.(jpe?g|png|gif|webp)$/i.test(trimmed)) return `https://telegra.ph${trimmed}`;
        }
      }
    }
    for (const value of Object.values(record)) {
      const found = extractImageUrl(value, depth + 1);
      if (found) return found;
    }
  }
  return null;
}
__name(extractImageUrl, "extractImageUrl");
function isAllowedUploadApiUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return false;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return true;
    if (url.protocol !== "http:") return false;
    return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}
__name(isAllowedUploadApiUrl, "isAllowedUploadApiUrl");
async function readLimitedText(response, maxBytes = 1024 * 1024) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("\u56FE\u5E8A\u54CD\u5E94\u8FC7\u5927\uFF08\u4E0A\u9650 1MB\uFF09\u3002");
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}
__name(readLimitedText, "readLimitedText");
async function requestUpload(url, init) {
  let response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(15e3) });
  } catch {
    return { code: "upstream", message: "\u65E0\u6CD5\u8FDE\u63A5\u56FE\u5E8A\u670D\u52A1\uFF08\u6216\u8BF7\u6C42\u8D85\u65F6\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" };
  }
  let text;
  try {
    text = await readLimitedText(response);
  } catch (error) {
    return { code: "upstream", message: error instanceof Error ? error.message : "\u8BFB\u53D6\u56FE\u5E8A\u54CD\u5E94\u5931\u8D25\u3002" };
  }
  if (!response.ok) {
    return {
      code: "upstream",
      message: `\u56FE\u5E8A\u670D\u52A1\u8FD4\u56DE ${response.status}\uFF1A${text.slice(0, 160) || "\u65E0\u54CD\u5E94\u5185\u5BB9"}`
    };
  }
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  const fromJson = extractImageUrl(parsed);
  if (fromJson) return { url: fromJson, json: parsed };
  const trimmed = text.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return { url: trimmed, json: null };
  return { code: "parse", message: "\u65E0\u6CD5\u4ECE\u56FE\u5E8A\u54CD\u5E94\u4E2D\u89E3\u6790\u56FE\u7247\u5730\u5740\u3002" };
}
__name(requestUpload, "requestUpload");
async function uploadToImageBed(config, file) {
  const provider = config.provider || "none";
  if (provider === "none") {
    return { code: "not_configured", message: "\u5C1A\u672A\u914D\u7F6E\u56FE\u5E8A\u3002" };
  }
  const type = (file.type || "").toLowerCase();
  if (!IMAGE_TYPES.test(type)) {
    return { code: "bad_type", message: "\u4EC5\u652F\u6301 jpg / png / gif / webp / avif / svg / bmp \u56FE\u7247\u3002" };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { code: "too_large", message: "\u56FE\u7247\u5927\u5C0F\u8D85\u8FC7 10MB \u9650\u5236\u3002" };
  }
  if (provider === "smms") {
    const token = config.token.trim();
    if (!token) return { code: "not_configured", message: "\u672A\u914D\u7F6E SM.MS Token\u3002" };
    const form2 = new FormData();
    form2.append("smfile", file, file.name || "image");
    const result2 = await requestUpload("https://sm.ms/api/v2/upload", {
      method: "POST",
      headers: { Authorization: token },
      body: form2
    });
    if ("message" in result2) return result2;
    const data = result2.json?.data;
    const deleteHash = data && typeof data.hash === "string" ? data.hash : void 0;
    return { url: result2.url, deleteHash };
  }
  if (provider === "telegraph") {
    const form2 = new FormData();
    form2.append("file", file, file.name || "image");
    const result2 = await requestUpload("https://telegra.ph/upload", {
      method: "POST",
      body: form2
    });
    if ("message" in result2) return result2;
    return { url: result2.url };
  }
  const apiUrl = config.apiUrl.trim();
  if (!isAllowedUploadApiUrl(apiUrl)) {
    return { code: "not_configured", message: "\u81EA\u5B9A\u4E49\u4E0A\u4F20 API \u5730\u5740\u65E0\u6548\uFF08\u751F\u4EA7\u73AF\u5883\u5FC5\u987B\u4E3A HTTPS\uFF09\u3002" };
  }
  const form = new FormData();
  form.append(config.fileField.trim() || "file", file, file.name || "image");
  const headers = {};
  if (config.token.trim()) headers.Authorization = `Bearer ${config.token.trim()}`;
  const result = await requestUpload(apiUrl, { method: "POST", headers, body: form });
  if ("message" in result) return result;
  return { url: result.url };
}
__name(uploadToImageBed, "uploadToImageBed");
async function deleteRemoteImage(provider, config, deleteHash) {
  if (provider !== "smms" || !deleteHash) return false;
  try {
    const response = await fetch(`https://sm.ms/api/v2/delete/${encodeURIComponent(deleteHash)}`, {
      method: "GET",
      headers: { Authorization: config.token.trim() },
      signal: AbortSignal.timeout(1e4)
    });
    return response.ok;
  } catch {
    return false;
  }
}
__name(deleteRemoteImage, "deleteRemoteImage");

// node_modules/qrcode-generator/dist/qrcode.mjs
var qrcode = /* @__PURE__ */ __name(function(typeNumber, errorCorrectionLevel) {
  const PAD0 = 236;
  const PAD1 = 17;
  let _typeNumber = typeNumber;
  const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
  let _modules = null;
  let _moduleCount = 0;
  let _dataCache = null;
  const _dataList = [];
  const _this = {};
  const makeImpl = /* @__PURE__ */ __name(function(test, maskPattern) {
    _moduleCount = _typeNumber * 4 + 17;
    _modules = (function(moduleCount) {
      const modules = new Array(moduleCount);
      for (let row = 0; row < moduleCount; row += 1) {
        modules[row] = new Array(moduleCount);
        for (let col = 0; col < moduleCount; col += 1) {
          modules[row][col] = null;
        }
      }
      return modules;
    })(_moduleCount);
    setupPositionProbePattern(0, 0);
    setupPositionProbePattern(_moduleCount - 7, 0);
    setupPositionProbePattern(0, _moduleCount - 7);
    setupPositionAdjustPattern();
    setupTimingPattern();
    setupTypeInfo(test, maskPattern);
    if (_typeNumber >= 7) {
      setupTypeNumber(test);
    }
    if (_dataCache == null) {
      _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
    }
    mapData(_dataCache, maskPattern);
  }, "makeImpl");
  const setupPositionProbePattern = /* @__PURE__ */ __name(function(row, col) {
    for (let r = -1; r <= 7; r += 1) {
      if (row + r <= -1 || _moduleCount <= row + r) continue;
      for (let c = -1; c <= 7; c += 1) {
        if (col + c <= -1 || _moduleCount <= col + c) continue;
        if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
          _modules[row + r][col + c] = true;
        } else {
          _modules[row + r][col + c] = false;
        }
      }
    }
  }, "setupPositionProbePattern");
  const getBestMaskPattern = /* @__PURE__ */ __name(function() {
    let minLostPoint = 0;
    let pattern = 0;
    for (let i = 0; i < 8; i += 1) {
      makeImpl(true, i);
      const lostPoint = QRUtil.getLostPoint(_this);
      if (i == 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        pattern = i;
      }
    }
    return pattern;
  }, "getBestMaskPattern");
  const setupTimingPattern = /* @__PURE__ */ __name(function() {
    for (let r = 8; r < _moduleCount - 8; r += 1) {
      if (_modules[r][6] != null) {
        continue;
      }
      _modules[r][6] = r % 2 == 0;
    }
    for (let c = 8; c < _moduleCount - 8; c += 1) {
      if (_modules[6][c] != null) {
        continue;
      }
      _modules[6][c] = c % 2 == 0;
    }
  }, "setupTimingPattern");
  const setupPositionAdjustPattern = /* @__PURE__ */ __name(function() {
    const pos = QRUtil.getPatternPosition(_typeNumber);
    for (let i = 0; i < pos.length; i += 1) {
      for (let j = 0; j < pos.length; j += 1) {
        const row = pos[i];
        const col = pos[j];
        if (_modules[row][col] != null) {
          continue;
        }
        for (let r = -2; r <= 2; r += 1) {
          for (let c = -2; c <= 2; c += 1) {
            if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      }
    }
  }, "setupPositionAdjustPattern");
  const setupTypeNumber = /* @__PURE__ */ __name(function(test) {
    const bits = QRUtil.getBCHTypeNumber(_typeNumber);
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
    }
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
    }
  }, "setupTypeNumber");
  const setupTypeInfo = /* @__PURE__ */ __name(function(test, maskPattern) {
    const data = _errorCorrectionLevel << 3 | maskPattern;
    const bits = QRUtil.getBCHTypeInfo(data);
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      if (i < 6) {
        _modules[i][8] = mod;
      } else if (i < 8) {
        _modules[i + 1][8] = mod;
      } else {
        _modules[_moduleCount - 15 + i][8] = mod;
      }
    }
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      if (i < 8) {
        _modules[8][_moduleCount - i - 1] = mod;
      } else if (i < 9) {
        _modules[8][15 - i - 1 + 1] = mod;
      } else {
        _modules[8][15 - i - 1] = mod;
      }
    }
    _modules[_moduleCount - 8][8] = !test;
  }, "setupTypeInfo");
  const mapData = /* @__PURE__ */ __name(function(data, maskPattern) {
    let inc = -1;
    let row = _moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;
    const maskFunc = QRUtil.getMaskFunction(maskPattern);
    for (let col = _moduleCount - 1; col > 0; col -= 2) {
      if (col == 6) col -= 1;
      while (true) {
        for (let c = 0; c < 2; c += 1) {
          if (_modules[row][col - c] == null) {
            let dark = false;
            if (byteIndex < data.length) {
              dark = (data[byteIndex] >>> bitIndex & 1) == 1;
            }
            const mask = maskFunc(row, col - c);
            if (mask) {
              dark = !dark;
            }
            _modules[row][col - c] = dark;
            bitIndex -= 1;
            if (bitIndex == -1) {
              byteIndex += 1;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || _moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  }, "mapData");
  const createBytes = /* @__PURE__ */ __name(function(buffer, rsBlocks) {
    let offset = 0;
    let maxDcCount = 0;
    let maxEcCount = 0;
    const dcdata = new Array(rsBlocks.length);
    const ecdata = new Array(rsBlocks.length);
    for (let r = 0; r < rsBlocks.length; r += 1) {
      const dcCount = rsBlocks[r].dataCount;
      const ecCount = rsBlocks[r].totalCount - dcCount;
      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);
      dcdata[r] = new Array(dcCount);
      for (let i = 0; i < dcdata[r].length; i += 1) {
        dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
      }
      offset += dcCount;
      const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
      const rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
      const modPoly = rawPoly.mod(rsPoly);
      ecdata[r] = new Array(rsPoly.getLength() - 1);
      for (let i = 0; i < ecdata[r].length; i += 1) {
        const modIndex = i + modPoly.getLength() - ecdata[r].length;
        ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
      }
    }
    let totalCodeCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalCodeCount += rsBlocks[i].totalCount;
    }
    const data = new Array(totalCodeCount);
    let index = 0;
    for (let i = 0; i < maxDcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < dcdata[r].length) {
          data[index] = dcdata[r][i];
          index += 1;
        }
      }
    }
    for (let i = 0; i < maxEcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < ecdata[r].length) {
          data[index] = ecdata[r][i];
          index += 1;
        }
      }
    }
    return data;
  }, "createBytes");
  const createData = /* @__PURE__ */ __name(function(typeNumber2, errorCorrectionLevel2, dataList) {
    const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
    const buffer = qrBitBuffer();
    for (let i = 0; i < dataList.length; i += 1) {
      const data = dataList[i];
      buffer.put(data.getMode(), 4);
      buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
      data.write(buffer);
    }
    let totalDataCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalDataCount += rsBlocks[i].dataCount;
    }
    if (buffer.getLengthInBits() > totalDataCount * 8) {
      throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
    }
    if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
      buffer.put(0, 4);
    }
    while (buffer.getLengthInBits() % 8 != 0) {
      buffer.putBit(false);
    }
    while (true) {
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD0, 8);
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD1, 8);
    }
    return createBytes(buffer, rsBlocks);
  }, "createData");
  _this.addData = function(data, mode) {
    mode = mode || "Byte";
    let newData = null;
    switch (mode) {
      case "Numeric":
        newData = qrNumber(data);
        break;
      case "Alphanumeric":
        newData = qrAlphaNum(data);
        break;
      case "Byte":
        newData = qr8BitByte(data);
        break;
      case "Kanji":
        newData = qrKanji(data);
        break;
      default:
        throw "mode:" + mode;
    }
    _dataList.push(newData);
    _dataCache = null;
  };
  _this.isDark = function(row, col) {
    if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
      throw row + "," + col;
    }
    return _modules[row][col];
  };
  _this.getModuleCount = function() {
    return _moduleCount;
  };
  _this.make = function() {
    if (_typeNumber < 1) {
      let typeNumber2 = 1;
      for (; typeNumber2 < 40; typeNumber2++) {
        const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
        const buffer = qrBitBuffer();
        for (let i = 0; i < _dataList.length; i++) {
          const data = _dataList[i];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
          data.write(buffer);
        }
        let totalDataCount = 0;
        for (let i = 0; i < rsBlocks.length; i++) {
          totalDataCount += rsBlocks[i].dataCount;
        }
        if (buffer.getLengthInBits() <= totalDataCount * 8) {
          break;
        }
      }
      _typeNumber = typeNumber2;
    }
    makeImpl(false, getBestMaskPattern());
  };
  _this.createTableTag = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    let qrHtml = "";
    qrHtml += '<table style="';
    qrHtml += " border-width: 0px; border-style: none;";
    qrHtml += " border-collapse: collapse;";
    qrHtml += " padding: 0px; margin: " + margin + "px;";
    qrHtml += '">';
    qrHtml += "<tbody>";
    for (let r = 0; r < _this.getModuleCount(); r += 1) {
      qrHtml += "<tr>";
      for (let c = 0; c < _this.getModuleCount(); c += 1) {
        qrHtml += '<td style="';
        qrHtml += " border-width: 0px; border-style: none;";
        qrHtml += " border-collapse: collapse;";
        qrHtml += " padding: 0px; margin: 0px;";
        qrHtml += " width: " + cellSize + "px;";
        qrHtml += " height: " + cellSize + "px;";
        qrHtml += " background-color: ";
        qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
        qrHtml += ";";
        qrHtml += '"/>';
      }
      qrHtml += "</tr>";
    }
    qrHtml += "</tbody>";
    qrHtml += "</table>";
    return qrHtml;
  };
  _this.createSvgTag = function(cellSize, margin, alt, title) {
    let opts = {};
    if (typeof arguments[0] == "object") {
      opts = arguments[0];
      cellSize = opts.cellSize;
      margin = opts.margin;
      alt = opts.alt;
      title = opts.title;
    }
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    alt = typeof alt === "string" ? { text: alt } : alt || {};
    alt.text = alt.text || null;
    alt.id = alt.text ? alt.id || "qrcode-description" : null;
    title = typeof title === "string" ? { text: title } : title || {};
    title.text = title.text || null;
    title.id = title.text ? title.id || "qrcode-title" : null;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    let c, mc, r, mr, qrSvg = "", rect;
    rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
    qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
    qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
    qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
    qrSvg += ' preserveAspectRatio="xMinYMin meet"';
    qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml2([title.id, alt.id].join(" ").trim()) + '"' : "";
    qrSvg += ">";
    qrSvg += title.text ? '<title id="' + escapeXml2(title.id) + '">' + escapeXml2(title.text) + "</title>" : "";
    qrSvg += alt.text ? '<description id="' + escapeXml2(alt.id) + '">' + escapeXml2(alt.text) + "</description>" : "";
    qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
    qrSvg += '<path d="';
    for (r = 0; r < _this.getModuleCount(); r += 1) {
      mr = r * cellSize + margin;
      for (c = 0; c < _this.getModuleCount(); c += 1) {
        if (_this.isDark(r, c)) {
          mc = c * cellSize + margin;
          qrSvg += "M" + mc + "," + mr + rect;
        }
      }
    }
    qrSvg += '" stroke="transparent" fill="black"/>';
    qrSvg += "</svg>";
    return qrSvg;
  };
  _this.createDataURL = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    return createDataURL(size, size, function(x, y) {
      if (min <= x && x < max && min <= y && y < max) {
        const c = Math.floor((x - min) / cellSize);
        const r = Math.floor((y - min) / cellSize);
        return _this.isDark(r, c) ? 0 : 1;
      } else {
        return 1;
      }
    });
  };
  _this.createImgTag = function(cellSize, margin, alt) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    let img = "";
    img += "<img";
    img += ' src="';
    img += _this.createDataURL(cellSize, margin);
    img += '"';
    img += ' width="';
    img += size;
    img += '"';
    img += ' height="';
    img += size;
    img += '"';
    if (alt) {
      img += ' alt="';
      img += escapeXml2(alt);
      img += '"';
    }
    img += "/>";
    return img;
  };
  const escapeXml2 = /* @__PURE__ */ __name(function(s) {
    let escaped = "";
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charAt(i);
      switch (c) {
        case "<":
          escaped += "&lt;";
          break;
        case ">":
          escaped += "&gt;";
          break;
        case "&":
          escaped += "&amp;";
          break;
        case '"':
          escaped += "&quot;";
          break;
        default:
          escaped += c;
          break;
      }
    }
    return escaped;
  }, "escapeXml");
  const _createHalfASCII = /* @__PURE__ */ __name(function(margin) {
    const cellSize = 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    let y, x, r1, r2, p;
    const blocks = {
      "\u2588\u2588": "\u2588",
      "\u2588 ": "\u2580",
      " \u2588": "\u2584",
      "  ": " "
    };
    const blocksLastLineNoMargin = {
      "\u2588\u2588": "\u2580",
      "\u2588 ": "\u2580",
      " \u2588": " ",
      "  ": " "
    };
    let ascii = "";
    for (y = 0; y < size; y += 2) {
      r1 = Math.floor((y - min) / cellSize);
      r2 = Math.floor((y + 1 - min) / cellSize);
      for (x = 0; x < size; x += 1) {
        p = "\u2588";
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
          p = " ";
        }
        if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
          p += " ";
        } else {
          p += "\u2588";
        }
        ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
      }
      ascii += "\n";
    }
    if (size % 2 && margin > 0) {
      return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("\u2580");
    }
    return ascii.substring(0, ascii.length - 1);
  }, "_createHalfASCII");
  _this.createASCII = function(cellSize, margin) {
    cellSize = cellSize || 1;
    if (cellSize < 2) {
      return _createHalfASCII(margin);
    }
    cellSize -= 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    let y, x, r, p;
    const white = Array(cellSize + 1).join("\u2588\u2588");
    const black = Array(cellSize + 1).join("  ");
    let ascii = "";
    let line = "";
    for (y = 0; y < size; y += 1) {
      r = Math.floor((y - min) / cellSize);
      line = "";
      for (x = 0; x < size; x += 1) {
        p = 1;
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
          p = 0;
        }
        line += p ? white : black;
      }
      for (r = 0; r < cellSize; r += 1) {
        ascii += line + "\n";
      }
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.renderTo2dContext = function(context, cellSize) {
    cellSize = cellSize || 2;
    const length = _this.getModuleCount();
    for (let row = 0; row < length; row++) {
      for (let col = 0; col < length; col++) {
        context.fillStyle = _this.isDark(row, col) ? "black" : "white";
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
      }
    }
  };
  return _this;
}, "qrcode");
qrcode.stringToBytes = function(s) {
  const bytes = [];
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    bytes.push(c & 255);
  }
  return bytes;
};
qrcode.createStringToBytes = function(unicodeData, numChars) {
  const unicodeMap = (function() {
    const bin = base64DecodeInputStream(unicodeData);
    const read = /* @__PURE__ */ __name(function() {
      const b = bin.read();
      if (b == -1) throw "eof";
      return b;
    }, "read");
    let count = 0;
    const unicodeMap2 = {};
    while (true) {
      const b0 = bin.read();
      if (b0 == -1) break;
      const b1 = read();
      const b2 = read();
      const b3 = read();
      const k = String.fromCharCode(b0 << 8 | b1);
      const v = b2 << 8 | b3;
      unicodeMap2[k] = v;
      count += 1;
    }
    if (count != numChars) {
      throw count + " != " + numChars;
    }
    return unicodeMap2;
  })();
  const unknownChar = "?".charCodeAt(0);
  return function(s) {
    const bytes = [];
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (c < 128) {
        bytes.push(c);
      } else {
        const b = unicodeMap[s.charAt(i)];
        if (typeof b == "number") {
          if ((b & 255) == b) {
            bytes.push(b);
          } else {
            bytes.push(b >>> 8);
            bytes.push(b & 255);
          }
        } else {
          bytes.push(unknownChar);
        }
      }
    }
    return bytes;
  };
};
var QRMode = {
  MODE_NUMBER: 1 << 0,
  MODE_ALPHA_NUM: 1 << 1,
  MODE_8BIT_BYTE: 1 << 2,
  MODE_KANJI: 1 << 3
};
var QRErrorCorrectionLevel = {
  L: 1,
  M: 0,
  Q: 3,
  H: 2
};
var QRMaskPattern = {
  PATTERN000: 0,
  PATTERN001: 1,
  PATTERN010: 2,
  PATTERN011: 3,
  PATTERN100: 4,
  PATTERN101: 5,
  PATTERN110: 6,
  PATTERN111: 7
};
var QRUtil = (function() {
  const PATTERN_POSITION_TABLE = [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];
  const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
  const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
  const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
  const _this = {};
  const getBCHDigit = /* @__PURE__ */ __name(function(data) {
    let digit = 0;
    while (data != 0) {
      digit += 1;
      data >>>= 1;
    }
    return digit;
  }, "getBCHDigit");
  _this.getBCHTypeInfo = function(data) {
    let d = data << 10;
    while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
      d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
    }
    return (data << 10 | d) ^ G15_MASK;
  };
  _this.getBCHTypeNumber = function(data) {
    let d = data << 12;
    while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
      d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
    }
    return data << 12 | d;
  };
  _this.getPatternPosition = function(typeNumber) {
    return PATTERN_POSITION_TABLE[typeNumber - 1];
  };
  _this.getMaskFunction = function(maskPattern) {
    switch (maskPattern) {
      case QRMaskPattern.PATTERN000:
        return function(i, j) {
          return (i + j) % 2 == 0;
        };
      case QRMaskPattern.PATTERN001:
        return function(i, j) {
          return i % 2 == 0;
        };
      case QRMaskPattern.PATTERN010:
        return function(i, j) {
          return j % 3 == 0;
        };
      case QRMaskPattern.PATTERN011:
        return function(i, j) {
          return (i + j) % 3 == 0;
        };
      case QRMaskPattern.PATTERN100:
        return function(i, j) {
          return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
        };
      case QRMaskPattern.PATTERN101:
        return function(i, j) {
          return i * j % 2 + i * j % 3 == 0;
        };
      case QRMaskPattern.PATTERN110:
        return function(i, j) {
          return (i * j % 2 + i * j % 3) % 2 == 0;
        };
      case QRMaskPattern.PATTERN111:
        return function(i, j) {
          return (i * j % 3 + (i + j) % 2) % 2 == 0;
        };
      default:
        throw "bad maskPattern:" + maskPattern;
    }
  };
  _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
    let a = qrPolynomial([1], 0);
    for (let i = 0; i < errorCorrectLength; i += 1) {
      a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
    }
    return a;
  };
  _this.getLengthInBits = function(mode, type) {
    if (1 <= type && type < 10) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 10;
        case QRMode.MODE_ALPHA_NUM:
          return 9;
        case QRMode.MODE_8BIT_BYTE:
          return 8;
        case QRMode.MODE_KANJI:
          return 8;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 27) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 12;
        case QRMode.MODE_ALPHA_NUM:
          return 11;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 10;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 41) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 14;
        case QRMode.MODE_ALPHA_NUM:
          return 13;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 12;
        default:
          throw "mode:" + mode;
      }
    } else {
      throw "type:" + type;
    }
  };
  _this.getLostPoint = function(qrcode2) {
    const moduleCount = qrcode2.getModuleCount();
    let lostPoint = 0;
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {
        let sameCount = 0;
        const dark = qrcode2.isDark(row, col);
        for (let r = -1; r <= 1; r += 1) {
          if (row + r < 0 || moduleCount <= row + r) {
            continue;
          }
          for (let c = -1; c <= 1; c += 1) {
            if (col + c < 0 || moduleCount <= col + c) {
              continue;
            }
            if (r == 0 && c == 0) {
              continue;
            }
            if (dark == qrcode2.isDark(row + r, col + c)) {
              sameCount += 1;
            }
          }
        }
        if (sameCount > 5) {
          lostPoint += 3 + sameCount - 5;
        }
      }
    }
    ;
    for (let row = 0; row < moduleCount - 1; row += 1) {
      for (let col = 0; col < moduleCount - 1; col += 1) {
        let count = 0;
        if (qrcode2.isDark(row, col)) count += 1;
        if (qrcode2.isDark(row + 1, col)) count += 1;
        if (qrcode2.isDark(row, col + 1)) count += 1;
        if (qrcode2.isDark(row + 1, col + 1)) count += 1;
        if (count == 0 || count == 4) {
          lostPoint += 3;
        }
      }
    }
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount - 6; col += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row, col + 1) && qrcode2.isDark(row, col + 2) && qrcode2.isDark(row, col + 3) && qrcode2.isDark(row, col + 4) && !qrcode2.isDark(row, col + 5) && qrcode2.isDark(row, col + 6)) {
          lostPoint += 40;
        }
      }
    }
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount - 6; row += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row + 1, col) && qrcode2.isDark(row + 2, col) && qrcode2.isDark(row + 3, col) && qrcode2.isDark(row + 4, col) && !qrcode2.isDark(row + 5, col) && qrcode2.isDark(row + 6, col)) {
          lostPoint += 40;
        }
      }
    }
    let darkCount = 0;
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount; row += 1) {
        if (qrcode2.isDark(row, col)) {
          darkCount += 1;
        }
      }
    }
    const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
    lostPoint += ratio * 10;
    return lostPoint;
  };
  return _this;
})();
var QRMath = (function() {
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i = 0; i < 8; i += 1) {
    EXP_TABLE[i] = 1 << i;
  }
  for (let i = 8; i < 256; i += 1) {
    EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i += 1) {
    LOG_TABLE[EXP_TABLE[i]] = i;
  }
  const _this = {};
  _this.glog = function(n) {
    if (n < 1) {
      throw "glog(" + n + ")";
    }
    return LOG_TABLE[n];
  };
  _this.gexp = function(n) {
    while (n < 0) {
      n += 255;
    }
    while (n >= 256) {
      n -= 255;
    }
    return EXP_TABLE[n];
  };
  return _this;
})();
var qrPolynomial = /* @__PURE__ */ __name(function(num, shift) {
  if (typeof num.length == "undefined") {
    throw num.length + "/" + shift;
  }
  const _num = (function() {
    let offset = 0;
    while (offset < num.length && num[offset] == 0) {
      offset += 1;
    }
    const _num2 = new Array(num.length - offset + shift);
    for (let i = 0; i < num.length - offset; i += 1) {
      _num2[i] = num[i + offset];
    }
    return _num2;
  })();
  const _this = {};
  _this.getAt = function(index) {
    return _num[index];
  };
  _this.getLength = function() {
    return _num.length;
  };
  _this.multiply = function(e) {
    const num2 = new Array(_this.getLength() + e.getLength() - 1);
    for (let i = 0; i < _this.getLength(); i += 1) {
      for (let j = 0; j < e.getLength(); j += 1) {
        num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
      }
    }
    return qrPolynomial(num2, 0);
  };
  _this.mod = function(e) {
    if (_this.getLength() - e.getLength() < 0) {
      return _this;
    }
    const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
    const num2 = new Array(_this.getLength());
    for (let i = 0; i < _this.getLength(); i += 1) {
      num2[i] = _this.getAt(i);
    }
    for (let i = 0; i < e.getLength(); i += 1) {
      num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
    }
    return qrPolynomial(num2, 0).mod(e);
  };
  return _this;
}, "qrPolynomial");
var QRRSBlock = (function() {
  const RS_BLOCK_TABLE = [
    // L
    // M
    // Q
    // H
    // 1
    [1, 26, 19],
    [1, 26, 16],
    [1, 26, 13],
    [1, 26, 9],
    // 2
    [1, 44, 34],
    [1, 44, 28],
    [1, 44, 22],
    [1, 44, 16],
    // 3
    [1, 70, 55],
    [1, 70, 44],
    [2, 35, 17],
    [2, 35, 13],
    // 4
    [1, 100, 80],
    [2, 50, 32],
    [2, 50, 24],
    [4, 25, 9],
    // 5
    [1, 134, 108],
    [2, 67, 43],
    [2, 33, 15, 2, 34, 16],
    [2, 33, 11, 2, 34, 12],
    // 6
    [2, 86, 68],
    [4, 43, 27],
    [4, 43, 19],
    [4, 43, 15],
    // 7
    [2, 98, 78],
    [4, 49, 31],
    [2, 32, 14, 4, 33, 15],
    [4, 39, 13, 1, 40, 14],
    // 8
    [2, 121, 97],
    [2, 60, 38, 2, 61, 39],
    [4, 40, 18, 2, 41, 19],
    [4, 40, 14, 2, 41, 15],
    // 9
    [2, 146, 116],
    [3, 58, 36, 2, 59, 37],
    [4, 36, 16, 4, 37, 17],
    [4, 36, 12, 4, 37, 13],
    // 10
    [2, 86, 68, 2, 87, 69],
    [4, 69, 43, 1, 70, 44],
    [6, 43, 19, 2, 44, 20],
    [6, 43, 15, 2, 44, 16],
    // 11
    [4, 101, 81],
    [1, 80, 50, 4, 81, 51],
    [4, 50, 22, 4, 51, 23],
    [3, 36, 12, 8, 37, 13],
    // 12
    [2, 116, 92, 2, 117, 93],
    [6, 58, 36, 2, 59, 37],
    [4, 46, 20, 6, 47, 21],
    [7, 42, 14, 4, 43, 15],
    // 13
    [4, 133, 107],
    [8, 59, 37, 1, 60, 38],
    [8, 44, 20, 4, 45, 21],
    [12, 33, 11, 4, 34, 12],
    // 14
    [3, 145, 115, 1, 146, 116],
    [4, 64, 40, 5, 65, 41],
    [11, 36, 16, 5, 37, 17],
    [11, 36, 12, 5, 37, 13],
    // 15
    [5, 109, 87, 1, 110, 88],
    [5, 65, 41, 5, 66, 42],
    [5, 54, 24, 7, 55, 25],
    [11, 36, 12, 7, 37, 13],
    // 16
    [5, 122, 98, 1, 123, 99],
    [7, 73, 45, 3, 74, 46],
    [15, 43, 19, 2, 44, 20],
    [3, 45, 15, 13, 46, 16],
    // 17
    [1, 135, 107, 5, 136, 108],
    [10, 74, 46, 1, 75, 47],
    [1, 50, 22, 15, 51, 23],
    [2, 42, 14, 17, 43, 15],
    // 18
    [5, 150, 120, 1, 151, 121],
    [9, 69, 43, 4, 70, 44],
    [17, 50, 22, 1, 51, 23],
    [2, 42, 14, 19, 43, 15],
    // 19
    [3, 141, 113, 4, 142, 114],
    [3, 70, 44, 11, 71, 45],
    [17, 47, 21, 4, 48, 22],
    [9, 39, 13, 16, 40, 14],
    // 20
    [3, 135, 107, 5, 136, 108],
    [3, 67, 41, 13, 68, 42],
    [15, 54, 24, 5, 55, 25],
    [15, 43, 15, 10, 44, 16],
    // 21
    [4, 144, 116, 4, 145, 117],
    [17, 68, 42],
    [17, 50, 22, 6, 51, 23],
    [19, 46, 16, 6, 47, 17],
    // 22
    [2, 139, 111, 7, 140, 112],
    [17, 74, 46],
    [7, 54, 24, 16, 55, 25],
    [34, 37, 13],
    // 23
    [4, 151, 121, 5, 152, 122],
    [4, 75, 47, 14, 76, 48],
    [11, 54, 24, 14, 55, 25],
    [16, 45, 15, 14, 46, 16],
    // 24
    [6, 147, 117, 4, 148, 118],
    [6, 73, 45, 14, 74, 46],
    [11, 54, 24, 16, 55, 25],
    [30, 46, 16, 2, 47, 17],
    // 25
    [8, 132, 106, 4, 133, 107],
    [8, 75, 47, 13, 76, 48],
    [7, 54, 24, 22, 55, 25],
    [22, 45, 15, 13, 46, 16],
    // 26
    [10, 142, 114, 2, 143, 115],
    [19, 74, 46, 4, 75, 47],
    [28, 50, 22, 6, 51, 23],
    [33, 46, 16, 4, 47, 17],
    // 27
    [8, 152, 122, 4, 153, 123],
    [22, 73, 45, 3, 74, 46],
    [8, 53, 23, 26, 54, 24],
    [12, 45, 15, 28, 46, 16],
    // 28
    [3, 147, 117, 10, 148, 118],
    [3, 73, 45, 23, 74, 46],
    [4, 54, 24, 31, 55, 25],
    [11, 45, 15, 31, 46, 16],
    // 29
    [7, 146, 116, 7, 147, 117],
    [21, 73, 45, 7, 74, 46],
    [1, 53, 23, 37, 54, 24],
    [19, 45, 15, 26, 46, 16],
    // 30
    [5, 145, 115, 10, 146, 116],
    [19, 75, 47, 10, 76, 48],
    [15, 54, 24, 25, 55, 25],
    [23, 45, 15, 25, 46, 16],
    // 31
    [13, 145, 115, 3, 146, 116],
    [2, 74, 46, 29, 75, 47],
    [42, 54, 24, 1, 55, 25],
    [23, 45, 15, 28, 46, 16],
    // 32
    [17, 145, 115],
    [10, 74, 46, 23, 75, 47],
    [10, 54, 24, 35, 55, 25],
    [19, 45, 15, 35, 46, 16],
    // 33
    [17, 145, 115, 1, 146, 116],
    [14, 74, 46, 21, 75, 47],
    [29, 54, 24, 19, 55, 25],
    [11, 45, 15, 46, 46, 16],
    // 34
    [13, 145, 115, 6, 146, 116],
    [14, 74, 46, 23, 75, 47],
    [44, 54, 24, 7, 55, 25],
    [59, 46, 16, 1, 47, 17],
    // 35
    [12, 151, 121, 7, 152, 122],
    [12, 75, 47, 26, 76, 48],
    [39, 54, 24, 14, 55, 25],
    [22, 45, 15, 41, 46, 16],
    // 36
    [6, 151, 121, 14, 152, 122],
    [6, 75, 47, 34, 76, 48],
    [46, 54, 24, 10, 55, 25],
    [2, 45, 15, 64, 46, 16],
    // 37
    [17, 152, 122, 4, 153, 123],
    [29, 74, 46, 14, 75, 47],
    [49, 54, 24, 10, 55, 25],
    [24, 45, 15, 46, 46, 16],
    // 38
    [4, 152, 122, 18, 153, 123],
    [13, 74, 46, 32, 75, 47],
    [48, 54, 24, 14, 55, 25],
    [42, 45, 15, 32, 46, 16],
    // 39
    [20, 147, 117, 4, 148, 118],
    [40, 75, 47, 7, 76, 48],
    [43, 54, 24, 22, 55, 25],
    [10, 45, 15, 67, 46, 16],
    // 40
    [19, 148, 118, 6, 149, 119],
    [18, 75, 47, 31, 76, 48],
    [34, 54, 24, 34, 55, 25],
    [20, 45, 15, 61, 46, 16]
  ];
  const qrRSBlock = /* @__PURE__ */ __name(function(totalCount, dataCount) {
    const _this2 = {};
    _this2.totalCount = totalCount;
    _this2.dataCount = dataCount;
    return _this2;
  }, "qrRSBlock");
  const _this = {};
  const getRsBlockTable = /* @__PURE__ */ __name(function(typeNumber, errorCorrectionLevel) {
    switch (errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default:
        return void 0;
    }
  }, "getRsBlockTable");
  _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
    const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
    if (typeof rsBlock == "undefined") {
      throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
    }
    const length = rsBlock.length / 3;
    const list = [];
    for (let i = 0; i < length; i += 1) {
      const count = rsBlock[i * 3 + 0];
      const totalCount = rsBlock[i * 3 + 1];
      const dataCount = rsBlock[i * 3 + 2];
      for (let j = 0; j < count; j += 1) {
        list.push(qrRSBlock(totalCount, dataCount));
      }
    }
    return list;
  };
  return _this;
})();
var qrBitBuffer = /* @__PURE__ */ __name(function() {
  const _buffer = [];
  let _length = 0;
  const _this = {};
  _this.getBuffer = function() {
    return _buffer;
  };
  _this.getAt = function(index) {
    const bufIndex = Math.floor(index / 8);
    return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
  };
  _this.put = function(num, length) {
    for (let i = 0; i < length; i += 1) {
      _this.putBit((num >>> length - i - 1 & 1) == 1);
    }
  };
  _this.getLengthInBits = function() {
    return _length;
  };
  _this.putBit = function(bit) {
    const bufIndex = Math.floor(_length / 8);
    if (_buffer.length <= bufIndex) {
      _buffer.push(0);
    }
    if (bit) {
      _buffer[bufIndex] |= 128 >>> _length % 8;
    }
    _length += 1;
  };
  return _this;
}, "qrBitBuffer");
var qrNumber = /* @__PURE__ */ __name(function(data) {
  const _mode = QRMode.MODE_NUMBER;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const data2 = _data;
    let i = 0;
    while (i + 2 < data2.length) {
      buffer.put(strToNum(data2.substring(i, i + 3)), 10);
      i += 3;
    }
    if (i < data2.length) {
      if (data2.length - i == 1) {
        buffer.put(strToNum(data2.substring(i, i + 1)), 4);
      } else if (data2.length - i == 2) {
        buffer.put(strToNum(data2.substring(i, i + 2)), 7);
      }
    }
  };
  const strToNum = /* @__PURE__ */ __name(function(s) {
    let num = 0;
    for (let i = 0; i < s.length; i += 1) {
      num = num * 10 + chatToNum(s.charAt(i));
    }
    return num;
  }, "strToNum");
  const chatToNum = /* @__PURE__ */ __name(function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    }
    throw "illegal char :" + c;
  }, "chatToNum");
  return _this;
}, "qrNumber");
var qrAlphaNum = /* @__PURE__ */ __name(function(data) {
  const _mode = QRMode.MODE_ALPHA_NUM;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const s = _data;
    let i = 0;
    while (i + 1 < s.length) {
      buffer.put(
        getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
        11
      );
      i += 2;
    }
    if (i < s.length) {
      buffer.put(getCode(s.charAt(i)), 6);
    }
  };
  const getCode = /* @__PURE__ */ __name(function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    } else if ("A" <= c && c <= "Z") {
      return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
    } else {
      switch (c) {
        case " ":
          return 36;
        case "$":
          return 37;
        case "%":
          return 38;
        case "*":
          return 39;
        case "+":
          return 40;
        case "-":
          return 41;
        case ".":
          return 42;
        case "/":
          return 43;
        case ":":
          return 44;
        default:
          throw "illegal char :" + c;
      }
    }
  }, "getCode");
  return _this;
}, "qrAlphaNum");
var qr8BitByte = /* @__PURE__ */ __name(function(data) {
  const _mode = QRMode.MODE_8BIT_BYTE;
  const _data = data;
  const _bytes = qrcode.stringToBytes(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _bytes.length;
  };
  _this.write = function(buffer) {
    for (let i = 0; i < _bytes.length; i += 1) {
      buffer.put(_bytes[i], 8);
    }
  };
  return _this;
}, "qr8BitByte");
var qrKanji = /* @__PURE__ */ __name(function(data) {
  const _mode = QRMode.MODE_KANJI;
  const _data = data;
  const stringToBytes2 = qrcode.stringToBytes;
  !(function(c, code) {
    const test = stringToBytes2(c);
    if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
      throw "sjis not supported.";
    }
  })("\u53CB", 38726);
  const _bytes = stringToBytes2(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return ~~(_bytes.length / 2);
  };
  _this.write = function(buffer) {
    const data2 = _bytes;
    let i = 0;
    while (i + 1 < data2.length) {
      let c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
      if (33088 <= c && c <= 40956) {
        c -= 33088;
      } else if (57408 <= c && c <= 60351) {
        c -= 49472;
      } else {
        throw "illegal char at " + (i + 1) + "/" + c;
      }
      c = (c >>> 8 & 255) * 192 + (c & 255);
      buffer.put(c, 13);
      i += 2;
    }
    if (i < data2.length) {
      throw "illegal char at " + (i + 1);
    }
  };
  return _this;
}, "qrKanji");
var byteArrayOutputStream = /* @__PURE__ */ __name(function() {
  const _bytes = [];
  const _this = {};
  _this.writeByte = function(b) {
    _bytes.push(b & 255);
  };
  _this.writeShort = function(i) {
    _this.writeByte(i);
    _this.writeByte(i >>> 8);
  };
  _this.writeBytes = function(b, off, len) {
    off = off || 0;
    len = len || b.length;
    for (let i = 0; i < len; i += 1) {
      _this.writeByte(b[i + off]);
    }
  };
  _this.writeString = function(s) {
    for (let i = 0; i < s.length; i += 1) {
      _this.writeByte(s.charCodeAt(i));
    }
  };
  _this.toByteArray = function() {
    return _bytes;
  };
  _this.toString = function() {
    let s = "";
    s += "[";
    for (let i = 0; i < _bytes.length; i += 1) {
      if (i > 0) {
        s += ",";
      }
      s += _bytes[i];
    }
    s += "]";
    return s;
  };
  return _this;
}, "byteArrayOutputStream");
var base64EncodeOutputStream = /* @__PURE__ */ __name(function() {
  let _buffer = 0;
  let _buflen = 0;
  let _length = 0;
  let _base64 = "";
  const _this = {};
  const writeEncoded = /* @__PURE__ */ __name(function(b) {
    _base64 += String.fromCharCode(encode(b & 63));
  }, "writeEncoded");
  const encode = /* @__PURE__ */ __name(function(n) {
    if (n < 0) {
      throw "n:" + n;
    } else if (n < 26) {
      return 65 + n;
    } else if (n < 52) {
      return 97 + (n - 26);
    } else if (n < 62) {
      return 48 + (n - 52);
    } else if (n == 62) {
      return 43;
    } else if (n == 63) {
      return 47;
    } else {
      throw "n:" + n;
    }
  }, "encode");
  _this.writeByte = function(n) {
    _buffer = _buffer << 8 | n & 255;
    _buflen += 8;
    _length += 1;
    while (_buflen >= 6) {
      writeEncoded(_buffer >>> _buflen - 6);
      _buflen -= 6;
    }
  };
  _this.flush = function() {
    if (_buflen > 0) {
      writeEncoded(_buffer << 6 - _buflen);
      _buffer = 0;
      _buflen = 0;
    }
    if (_length % 3 != 0) {
      const padlen = 3 - _length % 3;
      for (let i = 0; i < padlen; i += 1) {
        _base64 += "=";
      }
    }
  };
  _this.toString = function() {
    return _base64;
  };
  return _this;
}, "base64EncodeOutputStream");
var base64DecodeInputStream = /* @__PURE__ */ __name(function(str) {
  const _str = str;
  let _pos = 0;
  let _buffer = 0;
  let _buflen = 0;
  const _this = {};
  _this.read = function() {
    while (_buflen < 8) {
      if (_pos >= _str.length) {
        if (_buflen == 0) {
          return -1;
        }
        throw "unexpected end of file./" + _buflen;
      }
      const c = _str.charAt(_pos);
      _pos += 1;
      if (c == "=") {
        _buflen = 0;
        return -1;
      } else if (c.match(/^\s$/)) {
        continue;
      }
      _buffer = _buffer << 6 | decode(c.charCodeAt(0));
      _buflen += 6;
    }
    const n = _buffer >>> _buflen - 8 & 255;
    _buflen -= 8;
    return n;
  };
  const decode = /* @__PURE__ */ __name(function(c) {
    if (65 <= c && c <= 90) {
      return c - 65;
    } else if (97 <= c && c <= 122) {
      return c - 97 + 26;
    } else if (48 <= c && c <= 57) {
      return c - 48 + 52;
    } else if (c == 43) {
      return 62;
    } else if (c == 47) {
      return 63;
    } else {
      throw "c:" + c;
    }
  }, "decode");
  return _this;
}, "base64DecodeInputStream");
var gifImage = /* @__PURE__ */ __name(function(width, height) {
  const _width = width;
  const _height = height;
  const _data = new Array(width * height);
  const _this = {};
  _this.setPixel = function(x, y, pixel) {
    _data[y * _width + x] = pixel;
  };
  _this.write = function(out) {
    out.writeString("GIF87a");
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(128);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(255);
    out.writeByte(255);
    out.writeByte(255);
    out.writeString(",");
    out.writeShort(0);
    out.writeShort(0);
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(0);
    const lzwMinCodeSize = 2;
    const raster = getLZWRaster(lzwMinCodeSize);
    out.writeByte(lzwMinCodeSize);
    let offset = 0;
    while (raster.length - offset > 255) {
      out.writeByte(255);
      out.writeBytes(raster, offset, 255);
      offset += 255;
    }
    out.writeByte(raster.length - offset);
    out.writeBytes(raster, offset, raster.length - offset);
    out.writeByte(0);
    out.writeString(";");
  };
  const bitOutputStream = /* @__PURE__ */ __name(function(out) {
    const _out = out;
    let _bitLength = 0;
    let _bitBuffer = 0;
    const _this2 = {};
    _this2.write = function(data, length) {
      if (data >>> length != 0) {
        throw "length over";
      }
      while (_bitLength + length >= 8) {
        _out.writeByte(255 & (data << _bitLength | _bitBuffer));
        length -= 8 - _bitLength;
        data >>>= 8 - _bitLength;
        _bitBuffer = 0;
        _bitLength = 0;
      }
      _bitBuffer = data << _bitLength | _bitBuffer;
      _bitLength = _bitLength + length;
    };
    _this2.flush = function() {
      if (_bitLength > 0) {
        _out.writeByte(_bitBuffer);
      }
    };
    return _this2;
  }, "bitOutputStream");
  const getLZWRaster = /* @__PURE__ */ __name(function(lzwMinCodeSize) {
    const clearCode = 1 << lzwMinCodeSize;
    const endCode = (1 << lzwMinCodeSize) + 1;
    let bitLength = lzwMinCodeSize + 1;
    const table = lzwTable();
    for (let i = 0; i < clearCode; i += 1) {
      table.add(String.fromCharCode(i));
    }
    table.add(String.fromCharCode(clearCode));
    table.add(String.fromCharCode(endCode));
    const byteOut = byteArrayOutputStream();
    const bitOut = bitOutputStream(byteOut);
    bitOut.write(clearCode, bitLength);
    let dataIndex = 0;
    let s = String.fromCharCode(_data[dataIndex]);
    dataIndex += 1;
    while (dataIndex < _data.length) {
      const c = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      if (table.contains(s + c)) {
        s = s + c;
      } else {
        bitOut.write(table.indexOf(s), bitLength);
        if (table.size() < 4095) {
          if (table.size() == 1 << bitLength) {
            bitLength += 1;
          }
          table.add(s + c);
        }
        s = c;
      }
    }
    bitOut.write(table.indexOf(s), bitLength);
    bitOut.write(endCode, bitLength);
    bitOut.flush();
    return byteOut.toByteArray();
  }, "getLZWRaster");
  const lzwTable = /* @__PURE__ */ __name(function() {
    const _map = {};
    let _size = 0;
    const _this2 = {};
    _this2.add = function(key) {
      if (_this2.contains(key)) {
        throw "dup key:" + key;
      }
      _map[key] = _size;
      _size += 1;
    };
    _this2.size = function() {
      return _size;
    };
    _this2.indexOf = function(key) {
      return _map[key];
    };
    _this2.contains = function(key) {
      return typeof _map[key] != "undefined";
    };
    return _this2;
  }, "lzwTable");
  return _this;
}, "gifImage");
var createDataURL = /* @__PURE__ */ __name(function(width, height, getPixel) {
  const gif = gifImage(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      gif.setPixel(x, y, getPixel(x, y));
    }
  }
  const b = byteArrayOutputStream();
  gif.write(b);
  const base64 = base64EncodeOutputStream();
  const bytes = b.toByteArray();
  for (let i = 0; i < bytes.length; i += 1) {
    base64.writeByte(bytes[i]);
  }
  base64.flush();
  return "data:image/gif;base64," + base64;
}, "createDataURL");
var qrcode_default = qrcode;
var stringToBytes = qrcode.stringToBytes;

// src/theme.ts
var CSS = `
:root{
  --bg:#f8fbfa;--surface:#ffffff;--surface-soft:#f1f7f5;--ink:#22383b;--muted:#6d858a;
  --brand:#6fb3a8;--brand-dark:#4d9086;--brand-soft:#e6f2ef;--blue:#9db9cf;--orange:#e3b49e;
  --line:#e5eeeb;--shadow:0 20px 48px rgba(34,56,59,.07);--shadow-sm:0 8px 22px rgba(34,56,59,.05);
  --radius:18px;--radius-sm:12px;--max:1080px;
  --serif:"Songti SC","Noto Serif CJK SC","Source Han Serif SC",Georgia,"Times New Roman",serif;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;min-height:100vh;color:var(--ink);background:var(--bg);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  line-height:1.75;-webkit-font-smoothing:antialiased;
}
body::before,body::after{content:"";position:fixed;z-index:-1;pointer-events:none}
body::before{width:560px;height:560px;top:-260px;left:-200px;border-radius:50%;background:radial-gradient(circle,#e6f4f0,transparent 70%)}
body::after{width:480px;height:480px;right:-220px;top:240px;border-radius:50%;background:radial-gradient(circle,#eef2f7,transparent 70%)}
a{color:inherit;text-decoration:none}
img{max-width:100%;height:auto;display:block}
button,input,select,textarea{font:inherit}
.wrap{width:min(var(--max),calc(100% - 48px));margin:0 auto}
.site-header{position:sticky;top:0;z-index:50;background:rgba(248,251,250,.84);backdrop-filter:blur(18px);border-bottom:1px solid var(--line)}
.header-inner{height:66px;display:flex;align-items:center;justify-content:space-between;gap:20px}
.brand{display:flex;align-items:center;gap:10px;font-family:var(--serif);font-weight:600;font-size:1.06rem;letter-spacing:.02em}
.brand-mark{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#a7d8ce,#6fb3a8 62%,#4d9086);box-shadow:inset 0 0 0 3px rgba(255,255,255,.5)}
.nav{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
.nav a{padding:7px 13px;border-radius:8px;color:var(--muted);font-size:.9rem;font-weight:500;transition:.18s ease}
.nav a:hover,.nav a.active{color:var(--brand-dark);background:var(--brand-soft)}
.nav-admin{display:inline-flex!important;margin-left:8px;padding:7px 16px!important;border-radius:999px!important;background:var(--ink)!important;color:#fff!important;font-weight:500!important}
.nav-admin:hover{background:var(--brand-dark)!important;color:#fff!important}
.menu-toggle{display:none;border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:8px;padding:7px 12px;cursor:pointer}
.hero{position:relative;padding:84px 0 64px;overflow:hidden}
.hero-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:56px;align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:8px;padding:5px 13px;border-radius:999px;background:var(--surface);border:1px solid var(--line);color:var(--brand-dark);font-size:.78rem;font-weight:600;letter-spacing:.08em}
.eyebrow::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--brand)}
.hero h1{font-family:var(--serif);font-size:clamp(2.3rem,5.2vw,3.7rem);line-height:1.18;margin:22px 0 18px;letter-spacing:.01em;font-weight:600}
.hero h1 span{position:relative;color:var(--brand-dark);z-index:0}
.hero h1 span::after{content:"";position:absolute;left:0;right:0;bottom:.06em;height:.34em;background:var(--brand-soft);z-index:-1;border-radius:3px}
.hero p.lead{font-size:1.05rem;color:var(--muted);max-width:520px;margin:0 0 32px}
.hero-actions{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 22px;border-radius:999px;font-weight:600;font-size:.93rem;border:1px solid transparent;transition:background .18s ease,border-color .18s ease,color .18s ease,transform .18s ease;cursor:pointer}
.btn:hover{transform:translateY(-1px)}
.btn-primary{color:#fff;background:var(--brand);box-shadow:0 10px 22px rgba(111,179,168,.22)}
.btn-primary:hover{background:var(--brand-dark)}
.btn-ghost{background:var(--surface);border-color:var(--line);color:var(--ink)}
.btn-ghost:hover{border-color:#cfe3dd;color:var(--brand-dark)}
.btn-danger{background:#fdf3f0;color:#b9573f;border-color:#f3ddd5}
.btn-small{padding:6px 13px;font-size:.82rem}
.hero-art{position:relative;min-height:300px;display:grid;place-items:center}
.hero-art::before{content:"";position:absolute;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#dff1ec,#eef4f8 68%,transparent 70%)}
.art-orb{position:absolute;width:74px;height:74px;border-radius:50%;background:linear-gradient(135deg,#cfe8e2,#a9d3cb);top:6px;right:24px;opacity:.5}
.art-orb.small{width:38px;height:38px;bottom:34px;left:14px;background:linear-gradient(135deg,#f2e2d8,#e3b49e);opacity:.55}
.art-note{position:relative;background:rgba(255,255,255,.94);border:1px solid var(--line);border-radius:20px;padding:28px 32px 30px;max-width:320px;box-shadow:var(--shadow)}
.art-quote{display:block;height:26px;font-family:var(--serif);font-size:2.6rem;line-height:1;color:var(--brand-soft)}
.art-note p{font-family:var(--serif);font-size:1.04rem;line-height:1.95;color:#3d5a5d;margin:0 0 14px;letter-spacing:.03em}
.art-sign{font-size:.78rem;color:var(--muted);letter-spacing:.12em}
.section{padding:38px 0}
.section-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:24px;padding-bottom:14px;border-bottom:1px solid var(--line)}
.section-head h2{font-family:var(--serif);font-size:1.42rem;font-weight:600;margin:0;letter-spacing:.01em}
.section-head p{margin:6px 0 0;color:var(--muted);font-size:.88rem}
.section-head a{color:var(--brand-dark);font-weight:500;font-size:.86rem}
.grid{display:grid;gap:18px}
.grid-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.grid-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);transition:border-color .2s ease,box-shadow .2s ease,transform .2s ease}
.card:hover{border-color:#cfe3dd;box-shadow:var(--shadow-sm);transform:translateY(-2px)}
.post-card{padding:24px 22px;display:flex;flex-direction:column;min-height:210px}
.post-card a{display:flex;flex-direction:column;height:100%}
.card-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;font-size:.78rem;color:var(--muted)}
.pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:var(--brand-soft);color:var(--brand-dark);font-weight:600;font-size:.74rem;letter-spacing:.02em}
.pill::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor}
.post-card h3{font-family:var(--serif);font-size:1.14rem;margin:0 0 10px;line-height:1.55;letter-spacing:.01em;font-weight:600}
.post-card p{color:var(--muted);margin:0 0 18px;font-size:.9rem;line-height:1.8}
.read-more{margin-top:auto;color:var(--brand-dark);font-weight:500;font-size:.84rem}
.tags{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:16px}
.tag{padding:2px 9px;border-radius:6px;background:var(--surface-soft);color:#7b9397;font-size:.72rem}
.featured{display:grid;grid-template-columns:1.05fr .95fr;gap:34px;padding:34px;background:linear-gradient(120deg,#ffffff,#f4faf8);align-items:center}
.featured h3{font-family:var(--serif);font-size:1.7rem;line-height:1.45;margin:12px 0;letter-spacing:.01em;font-weight:600}
.featured-visual{min-height:220px;border-radius:14px;background:linear-gradient(135deg,#e9f4f1,#eef3f8);display:grid;place-items:center;position:relative;overflow:hidden}
.featured-visual span{font-family:var(--serif);font-size:4.4rem;color:#bcd9d2;line-height:1}
.category-strip{display:flex;gap:10px;flex-wrap:wrap}
.category-chip{padding:10px 16px;border-radius:10px;background:var(--surface);border:1px solid var(--line);min-width:150px;transition:.18s ease}
.category-chip:hover{border-color:#cfe3dd;background:var(--surface-soft)}
.category-chip strong{display:block;font-size:.95rem;font-weight:600}
.category-chip span{font-size:.78rem;color:var(--muted)}
.link-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.link-card{padding:18px;display:flex;gap:13px;align-items:flex-start}
.link-avatar{flex:0 0 40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#bfe0d9,#9dc6d9);color:#fff;display:grid;place-items:center;font-weight:700;font-size:.9rem;overflow:hidden}
.link-avatar img{width:100%;height:100%;object-fit:cover}
.link-card h3{margin:0 0 4px;font-size:1rem;font-weight:600}
.link-card p{margin:0;color:var(--muted);font-size:.86rem;line-height:1.7}
.link-meta{font-size:.74rem;color:var(--brand-dark);font-weight:600;margin-top:8px;display:inline-block}
.article{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:clamp(24px,5vw,56px);margin-top:36px}
.article-header{border-bottom:1px solid var(--line);padding-bottom:26px;margin-bottom:30px;text-align:left}
.article-header h1{font-family:var(--serif);font-size:clamp(1.9rem,4.4vw,2.7rem);line-height:1.35;margin:16px 0 14px;letter-spacing:.01em;font-weight:600}
.article-meta{display:flex;gap:16px;flex-wrap:wrap;color:var(--muted);font-size:.84rem}
.markdown{font-size:1.04rem;color:#2c484c;line-height:1.95;max-width:760px}
.markdown h1,.markdown h2,.markdown h3,.markdown h4{font-family:var(--serif);margin:2em 0 .8em;line-height:1.45;letter-spacing:.01em;font-weight:600}
.markdown h1{font-size:1.75rem}.markdown h2{font-size:1.42rem}.markdown h3{font-size:1.18rem}
.markdown p{margin:0 0 1.2em}
.markdown ul,.markdown ol{padding-left:1.4em;margin:0 0 1.3em}
.markdown li{margin:.4em 0}
.markdown blockquote{margin:1.6em 0;padding:16px 22px;border-left:3px solid var(--brand);background:var(--surface-soft);border-radius:0 12px 12px 0;color:#4a666a}
.markdown a{color:var(--brand-dark);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.markdown img{border-radius:12px;margin:20px 0;box-shadow:var(--shadow-sm)}
.markdown hr{border:0;border-top:1px solid var(--line);margin:2.2em 0}
mark{background:linear-gradient(transparent 58%,#f6e7c8 58%);color:inherit;padding:0 2px;border-radius:2px}
.toc{background:var(--surface-soft);border:1px solid var(--line);border-radius:12px;padding:16px 22px 18px;margin:0 0 30px;max-width:760px}
.toc h2{font-size:.78rem;margin:0 0 10px;letter-spacing:.14em;color:var(--muted);text-transform:uppercase;font-weight:600}
.toc ol{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.toc li{font-size:.9rem;line-height:1.6}
.toc li.toc-l3{padding-left:16px;font-size:.86rem}
.toc a{color:#4a666a;font-weight:500}
.toc a:hover{color:var(--brand-dark);text-decoration:underline;text-underline-offset:3px}
.status.scheduled{background:#e8f0ff;color:#3a63b8}
.comments{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:clamp(24px,5vw,44px);margin-top:24px}
.comments h2{font-family:var(--serif);margin:0 0 18px;font-size:1.2rem;letter-spacing:.01em;font-weight:600}
.comments .giscus-wrap{display:flex;justify-content:center}
.share-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:30px;padding:14px 18px;background:var(--surface-soft);border:1px solid var(--line);border-radius:14px}
.share-label{font-size:.82rem;font-weight:600;color:var(--muted);margin-right:6px;display:inline-flex;align-items:center;gap:6px}
.share-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:.8rem;font-weight:500;cursor:pointer;transition:.18s ease;text-decoration:none}
.share-btn:hover{color:var(--brand-dark);border-color:#cfe3dd;background:var(--brand-soft)}
.share-toast{position:fixed;left:50%;bottom:36px;transform:translate(-50%,16px);background:var(--ink);color:#fff;padding:10px 20px;border-radius:999px;font-size:.88rem;font-weight:500;box-shadow:var(--shadow);opacity:0;transition:.25s ease;z-index:300;pointer-events:none}
.share-toast.show{opacity:1;transform:translate(-50%,0)}
.qr-modal{position:fixed;inset:0;display:none;place-items:center;background:rgba(34,56,59,.42);backdrop-filter:blur(6px);z-index:220;padding:20px}
.qr-modal.open{display:grid}
.qr-card{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:28px 30px;text-align:center;max-width:320px;width:100%;box-shadow:var(--shadow);position:relative}
.qr-card img{width:210px;height:210px;margin:14px auto;border-radius:10px;border:1px solid var(--line)}
.qr-card h3{margin:0;font-size:1rem;font-family:var(--serif)}
.qr-card p{color:var(--muted);font-size:.8rem;margin:6px 0 0}
.qr-close{position:absolute;top:12px;right:14px;border:1px solid var(--line);background:var(--surface-soft);border-radius:8px;padding:4px 9px;cursor:pointer;color:var(--muted)}
.nav-search{font-size:1rem!important;padding:7px 10px!important}
.md-toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}
.md-btn{padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:#43595d;font-weight:500;font-size:.8rem;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.md-btn:hover{background:var(--brand-soft);color:var(--brand-dark);border-color:#cfe3dd}
.md-btn-upload{margin-left:auto;background:var(--brand-soft);color:var(--brand-dark);border-color:#cfe3dd}
.md-status{min-height:20px;font-size:.78rem;color:var(--brand-dark);font-weight:500;margin-top:8px}
.md-status.error{color:#b9573f}
#md-content{min-height:320px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;font-size:.9rem;line-height:1.8}
#md-content.md-dropping{border-color:var(--brand);box-shadow:0 0 0 4px rgba(111,179,168,.14);background:var(--brand-soft)}
.inline-code{background:#f2f7f8;padding:2px 7px;border-radius:5px;font-size:.88em;color:#b0546b}
.code-block{background:#20363a;color:#dbeceb;border-radius:12px;padding:18px 20px;overflow:auto;margin:1.5em 0;font-size:.88rem;line-height:1.7}
.code-block[data-lang]::before{content:attr(data-lang);display:block;font-size:.7rem;color:#9fc9c1;margin-bottom:8px;text-transform:uppercase;letter-spacing:.1em}
.empty{padding:64px 24px;text-align:center;color:var(--muted)}
.empty h2{font-family:var(--serif);color:var(--ink);margin:0 0 8px;font-weight:600}
.pagination{display:flex;gap:8px;justify-content:center;margin-top:36px;align-items:center}
.pagination a,.pagination span{padding:8px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);font-size:.86rem;font-weight:500;color:var(--muted)}
.pagination a:hover{border-color:#cfe3dd;color:var(--brand-dark)}
.pagination .current{background:var(--brand-soft);color:var(--brand-dark);border-color:#cfe3dd}
.site-footer{margin-top:64px;border-top:1px solid var(--line);background:rgba(255,255,255,.6);padding:32px 0 38px;color:var(--muted);font-size:.86rem}
.footer-inner{display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap;align-items:center}
.footer-links{display:flex;gap:18px;flex-wrap:wrap}
.notice{padding:11px 16px;border-radius:10px;background:var(--brand-soft);color:var(--brand-dark);font-weight:500;margin-bottom:20px;font-size:.9rem}
.archive-group{margin-bottom:26px}
.archive-year{font-family:var(--serif);font-size:1.2rem;font-weight:600;margin:0 0 12px;color:#3d5a5d}
.archive-list{list-style:none;padding:0;margin:0;display:grid;gap:6px}
.archive-list li{display:flex;justify-content:space-between;gap:14px;padding:11px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px}
.archive-list li:hover{border-color:#cfe3dd;background:var(--surface-soft)}
.archive-list time{color:var(--muted);font-size:.8rem;white-space:nowrap}
.search-box{display:flex;gap:10px;max-width:720px;margin:0 0 18px}
.search-box{align-items:center}
.search-box input{flex:1;padding:12px 18px;border-radius:999px;border:1px solid var(--line);background:var(--surface);outline:none;font-size:.94rem}
.search-box input:focus{border-color:var(--brand);box-shadow:0 0 0 4px rgba(111,179,168,.14)}
.search-select{padding:12px 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);outline:none;cursor:pointer;font-size:.9rem}
.search-select:focus{border-color:var(--brand);box-shadow:0 0 0 4px rgba(111,179,168,.14)}
.search-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 26px}
.search-chip{padding:5px 13px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--muted);font-size:.82rem;font-weight:500;transition:.18s ease}
.search-chip:hover{border-color:#cfe3dd;color:var(--brand-dark)}
.search-chip.active{background:var(--brand-soft);border-color:#cfe3dd;color:var(--brand-dark)}
.theme-toggle{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;font-size:.95rem;line-height:1;transition:.18s ease}
.theme-toggle:hover{background:var(--brand-soft);border-color:#cfe3dd}
/* \u540E\u53F0\uFF1A\u5DE6\u4FA7\u8F7B\u5BFC\u822A + \u53F3\u4FA7\u5185\u5BB9\uFF0C\u6574\u4F53\u53BB\u6389\u91CD\u9634\u5F71 */
.admin-shell{display:grid;grid-template-columns:216px 1fr;gap:32px;margin-top:34px;align-items:start}
.admin-sidebar{background:transparent;border:0;border-right:1px solid var(--line);border-radius:0;box-shadow:none;padding:4px 20px 0 0;position:sticky;top:92px}
.admin-brand{font-family:var(--serif);font-size:.98rem;font-weight:600;color:var(--ink);margin:0 8px 18px;letter-spacing:.02em}
.admin-sidebar h3{font-size:.7rem;letter-spacing:.16em;color:var(--muted);text-transform:uppercase;margin:18px 8px 8px;font-weight:600}
.admin-sidebar h3:first-child{margin-top:0}
.admin-sidebar a{display:flex;align-items:center;justify-content:space-between;padding:9px 10px;border-radius:8px;color:var(--muted);font-weight:500;font-size:.9rem;transition:.16s ease}
.admin-sidebar a:hover,.admin-sidebar a.active{background:var(--brand-soft);color:var(--brand-dark)}
.admin-sidebar a span{opacity:.45;font-size:.8rem}
.admin-main{min-width:0}
.admin-bar{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 18px}
.admin-bar span{font-size:.78rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.admin-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:26px;margin-bottom:18px}
.admin-card h2{font-family:var(--serif);margin:0 0 18px;font-size:1.2rem;font-weight:600;letter-spacing:.01em}
.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}
.stat{padding:18px 20px;border-radius:14px;background:var(--surface);border:1px solid var(--line)}
.stat strong{display:block;font-family:var(--serif);font-size:1.9rem;line-height:1.1;font-weight:600;color:#33565a}
.stat span{color:var(--muted);font-size:.8rem}
.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.field{display:flex;flex-direction:column;gap:7px}
.field.full{grid-column:1/-1}
.field label{font-size:.82rem;font-weight:600;color:#43595d}
.field input,.field select,.field textarea{width:100%;padding:10px 13px;border:1px solid var(--line);border-radius:9px;background:var(--surface);outline:none;color:var(--ink);font-size:.92rem}
.field textarea{min-height:180px;resize:vertical;line-height:1.7;font-family:inherit}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--brand);box-shadow:0 0 0 3px rgba(111,179,168,.14)}
.hint{font-size:.76rem;color:var(--muted)}
.table-wrap{overflow:auto}
table{width:100%;border-collapse:collapse;font-size:.89rem}
th,td{text-align:left;padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
th{font-size:.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;font-weight:600}
tbody tr:hover{background:var(--surface-soft)}
.row-actions{display:flex;gap:8px;white-space:nowrap}
.status{font-size:.72rem;padding:3px 9px;border-radius:999px;font-weight:500}
.status.published{background:var(--brand-soft);color:var(--brand-dark)}
.status.draft{background:#fdf1e6;color:#a9662a}
.login-page{min-height:70vh;display:grid;place-items:center;padding:40px 0}
.login-card{width:min(400px,100%);background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:36px}
.login-card h1{font-family:var(--serif);margin:0 0 6px;font-size:1.5rem;font-weight:600;letter-spacing:.01em}
.login-card p{color:var(--muted);margin:0 0 24px;font-size:.9rem}
.error{background:#fdf1ed;color:#b9573f;padding:10px 14px;border-radius:8px;margin-bottom:16px;font-size:.86rem}
@media(max-width:900px){
  .grid-3,.link-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .hero-grid{grid-template-columns:1fr}
  .hero-art{min-height:260px}
  .featured{grid-template-columns:1fr}
}
@media(max-width:720px){
  .wrap{width:min(100% - 28px,var(--max))}
  .header-inner{height:auto;padding:14px 0;flex-wrap:wrap}
  .menu-toggle{display:inline-flex}
  .nav{display:none;width:100%;padding-bottom:12px}
  .nav.open{display:flex}
  .hero{padding:48px 0 30px}
  .grid-3,.grid-2,.link-grid,.form-grid{grid-template-columns:1fr}
  .admin-shell{grid-template-columns:1fr}
  .search-select{width:100%}
  .admin-sidebar{position:static}
  .article{padding:22px;border-radius:20px}
  .search-box{flex-direction:column}
  .search-box .btn{width:100%}
}
/* \u6DF1\u8272\u6A21\u5F0F\uFF1A\u53EA\u8986\u76D6\u53D8\u91CF\u4E0E\u4ECD\u5728\u7528\u56FA\u5B9A\u6D45\u8272\u7684\u7EC4\u4EF6\uFF0C\u4FDD\u6301\u4E3B\u9898\u4E00\u81F4 */
[data-theme=dark]{--bg:#101c1e;--surface:#172629;--surface-soft:#1c2f32;--ink:#dceae8;--muted:#93aeb2;--brand:#6fb3a8;--brand-dark:#9bd6cb;--brand-soft:#1d3a3b;--line:#283f43;--shadow:0 20px 48px rgba(0,0,0,.38);--shadow-sm:0 8px 22px rgba(0,0,0,.3)}
[data-theme=dark] body::before,[data-theme=dark] body::after{opacity:.16}
[data-theme=dark] .site-header{background:rgba(16,28,30,.84)}
[data-theme=dark] .site-footer{background:rgba(16,28,30,.7)}
[data-theme=dark] .hero-art::before{background:radial-gradient(circle at 35% 30%,#1b3437,#1a2b30 68%,transparent 70%);opacity:.85}
[data-theme=dark] .art-note{background:rgba(23,38,41,.94);border-color:var(--line)}
[data-theme=dark] .art-note p{color:#c9dcda}
[data-theme=dark] .art-orb{opacity:.22}
[data-theme=dark] .art-orb.small{opacity:.3}
[data-theme=dark] .featured{background:linear-gradient(120deg,#16282c,#172a29)}
[data-theme=dark] .featured-visual{background:linear-gradient(135deg,#1b3537,#1b2a33)}
[data-theme=dark] .featured-visual span{color:#3d5f5c}
[data-theme=dark] .btn-ghost,[data-theme=dark] .category-chip,[data-theme=dark] .pagination a,[data-theme=dark] .pagination span,[data-theme=dark] .archive-list li,[data-theme=dark] .field input,[data-theme=dark] .field select,[data-theme=dark] .field textarea,[data-theme=dark] .search-box input,[data-theme=dark] .search-select,[data-theme=dark] .search-chip,[data-theme=dark] .md-btn,[data-theme=dark] .share-btn,[data-theme=dark] .qr-card,[data-theme=dark] .login-card,[data-theme=dark] .theme-toggle{background:var(--surface);border-color:var(--line);color:var(--ink)}
[data-theme=dark] .stat{background:var(--surface)}
[data-theme=dark] .stat strong{color:#cfe4e1}
[data-theme=dark] .nav-admin{background:var(--brand-soft)!important;color:var(--brand-dark)!important}
[data-theme=dark] .nav-admin:hover{background:var(--brand)!important;color:#101c1e!important}
[data-theme=dark] .pagination .current{background:var(--brand-soft);color:var(--brand-dark);border-color:var(--line)}
[data-theme=dark] .markdown{color:#c8dbd9}
[data-theme=dark] .markdown blockquote{color:#a9c3c6}
[data-theme=dark] .article-header h1{color:#e4f2f0}
[data-theme=dark] .code-block{background:#0c191c;color:#cdeee9}
[data-theme=dark] .inline-code{background:#21383c;color:#f0b9c6}
[data-theme=dark] .tag{background:#1f3337;color:#a8c0c4}
[data-theme=dark] .field label{color:#b9d2d5}
[data-theme=dark] .status.draft{background:#3a2c1c;color:#f0c396}
[data-theme=dark] .status.scheduled{background:#1f2c46;color:#a9c6ff}
[data-theme=dark] .error{background:#3a231e;color:#ffb4a2}
[data-theme=dark] .md-status.error{color:#ff9d84}
[data-theme=dark] mark{color:#17343b}
[data-theme=dark] .qr-close,[data-theme=dark] .menu-toggle{background:var(--surface-soft);color:var(--muted)}
[data-theme=dark] .eyebrow{background:var(--surface)}
`;
var ICON_MOON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.9A8.6 8.6 0 1 1 11.1 3a6.8 6.8 0 0 0 9.9 9.9z"/></svg>';
var ICON_SUN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6"/></svg>';
var ADMIN_JS = `
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-confirm]');
  if(t && !window.confirm(t.getAttribute('data-confirm')||'\u786E\u5B9A\u8981\u6267\u884C\u5417\uFF1F')) e.preventDefault();
  var c=e.target.closest('[data-copy]');
  if(c){
    var text=c.getAttribute('data-copy')||'';
    (navigator.clipboard&&navigator.clipboard.writeText(text)||Promise.reject()).then(function(){
      var old=c.textContent;c.textContent='\u5DF2\u590D\u5236 \u2713';
      setTimeout(function(){c.textContent=old;},1200);
    }).catch(function(){window.prompt('\u624B\u52A8\u590D\u5236\u94FE\u63A5\uFF1A',text);});
  }
});
var toggle=document.querySelector('.menu-toggle');
if(toggle) toggle.addEventListener('click',function(){
  document.querySelector('.nav').classList.toggle('open');
});
/* \u6DF1\u8272\u6A21\u5F0F\u5207\u6362\uFF1A\u4E3B\u9898\u5728 <head> \u5185\u8054\u811A\u672C\u4E2D\u5148\u884C\u786E\u5B9A\uFF0C\u8FD9\u91CC\u53EA\u8D1F\u8D23\u6309\u94AE\u72B6\u6001\u4E0E\u5207\u6362\u3002 */
(function(){
  var btn=document.querySelector('[data-theme-toggle]');
  if(!btn) return;
  function sync(){
    var dark=document.documentElement.dataset.theme==='dark';
    btn.innerHTML=dark?${JSON.stringify(ICON_SUN)}:${JSON.stringify(ICON_MOON)};
    btn.setAttribute('aria-label',dark?'\u5207\u6362\u5230\u6D45\u8272\u6A21\u5F0F':'\u5207\u6362\u5230\u6DF1\u8272\u6A21\u5F0F');
    btn.title=btn.getAttribute('aria-label');
  }
  sync();
  btn.addEventListener('click',function(){
    var dark=document.documentElement.dataset.theme==='dark';
    if(dark) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme='dark';
    try{localStorage.setItem('qy-theme',dark?'light':'dark');}catch(e){}
    sync();
  });
})();
`;
var EDITOR_JS = `
(function(){
  var ta=document.getElementById('md-content');
  if(!ta) return;
  var statusEl=document.getElementById('md-status');
  var toolbar=document.getElementById('md-toolbar');
  var csrfInput=document.querySelector('form input[name="_csrf"]');
  var busy=false;

  function setStatus(msg,isError){
    if(statusEl){statusEl.textContent=msg||'';statusEl.classList.toggle('error',Boolean(isError));}
  }
  function insertText(text){
    var s=ta.selectionStart||0,e=ta.selectionEnd||0;
    ta.setRangeText(text,s,e,'end');
    ta.focus();
  }
  function wrap(before,after,placeholder){
    var s=ta.selectionStart||0,e=ta.selectionEnd||0;
    var selected=ta.value.slice(s,e)||placeholder||'\u6587\u672C';
    var hadSelection=Boolean(ta.value.slice(s,e));
    ta.setRangeText(before+selected+after,s,e,'select');
    if(!hadSelection){
      ta.selectionStart=s+before.length;
      ta.selectionEnd=s+before.length+selected.length;
    }
    ta.focus();
  }
  function linePrefix(prefix){
    var s=ta.selectionStart||0,e=ta.selectionEnd||0;
    var start=ta.value.lastIndexOf('\\n',s-1)+1;
    var endIdx=ta.value.indexOf('\\n',e);
    if(endIdx<0) endIdx=ta.value.length;
    var block=ta.value.slice(start,endIdx);
    var lines=block.split('\\n').map(function(l){return prefix+l.replace(/^(\\s*)([-*+>]+|\\d+\\.)\\s+/,'$1');});
    ta.setRangeText(lines.join('\\n'),start,endIdx,'select');
    ta.focus();
  }
  var actions={
    h2:function(){linePrefix('## ');},
    h3:function(){linePrefix('### ');},
    bold:function(){wrap('**','**','\u7C97\u4F53');},
    italic:function(){wrap('*','*','\u659C\u4F53');},
    strike:function(){wrap('~~','~~','\u5220\u9664\u7EBF');},
    quote:function(){linePrefix('> ');},
    ul:function(){linePrefix('- ');},
    ol:function(){linePrefix('1. ');},
    code:function(){wrap('\\u0060','\\u0060','\u4EE3\u7801');},
    codeblock:function(){wrap('\\n\\u0060\\u0060\\u0060\\n','\\n\\u0060\\u0060\\u0060\\n','// \u4EE3\u7801');},
    link:function(){
      var url=window.prompt('\u94FE\u63A5\u5730\u5740\uFF1A','https://');
      if(url!==null) wrap('[',']('+url+')','\u94FE\u63A5\u6587\u5B57');
    },
    image:function(){
      var url=window.prompt('\u56FE\u7247\u5730\u5740\uFF08\u4E5F\u53EF\u7528\u300C\u4E0A\u4F20\u5230\u56FE\u5E8A\u300D\u6309\u94AE\uFF09\uFF1A','https://');
      if(url!==null) insertText('![\u56FE\u7247\u63CF\u8FF0]('+url+')');
    },
    hr:function(){insertText('\\n\\n---\\n\\n');},
    table:function(){insertText('\\n| \u5217\u4E00 | \u5217\u4E8C | \u5217\u4E09 |\\n| --- | --- | --- |\\n| \u5185\u5BB9 | \u5185\u5BB9 | \u5185\u5BB9 |\\n');}
  };
  var buttons=[
    ['h2','H2','\u4E8C\u7EA7\u6807\u9898'],['h3','H3','\u4E09\u7EA7\u6807\u9898'],['bold','B','\u7C97\u4F53 (Ctrl+B)'],['italic','I','\u659C\u4F53 (Ctrl+I)'],
    ['strike','S','\u5220\u9664\u7EBF'],['quote','\u5F15\u7528','\u5F15\u7528'],['ul','\u2022 \u5217\u8868','\u65E0\u5E8F\u5217\u8868'],['ol','1. \u5217\u8868','\u6709\u5E8F\u5217\u8868'],
    ['code','\u884C\u5185\u4EE3\u7801','\u884C\u5185\u4EE3\u7801'],['codeblock','\u4EE3\u7801\u5757','\u4EE3\u7801\u5757'],['link','\u94FE\u63A5','\u63D2\u5165\u94FE\u63A5'],
    ['image','\u56FE\u7247','\u63D2\u5165\u56FE\u7247'],['hr','\u2014 \u5206\u9694\u7EBF','\u63D2\u5165\u5206\u9694\u7EBF'],['table','\u25A6 \u8868\u683C','\u63D2\u5165\u8868\u683C']
  ];
  if(toolbar){
    toolbar.innerHTML=buttons.map(function(b){
      return '<button type="button" class="md-btn" data-md="'+b[0]+'" title="'+b[2]+'">'+b[1]+'</button>';
    }).join('');
    toolbar.addEventListener('click',function(ev){
      var btn=ev.target.closest('[data-md]');
      if(btn){
        ev.preventDefault();
        var fn=actions[btn.getAttribute('data-md')];
        if(fn) fn();
      }
    });
  }
  ta.addEventListener('keydown',function(e){
    if((e.ctrlKey||e.metaKey)&&!e.shiftKey){
      var k=e.key.toLowerCase();
      if(k==='b'){e.preventDefault();actions.bold();}
      if(k==='i'){e.preventDefault();actions.italic();}
    }
  });

  var canUpload=function(){return ta.getAttribute('data-bed')==='1';};
  /* \u4E0A\u4F20\u524D\u538B\u7F29\uFF1A\u4F53\u79EF\u8F83\u5927\u7684\u4F4D\u56FE\u5148\u7528 canvas \u7F29\u5230\u957F\u8FB9 1600 \u518D\u8F6C webp\uFF0CGIF/SVG \u4FDD\u6301\u539F\u6837\u3002 */
  var MAX_EDGE=1600,COMPRESS_BYTES=600*1024;
  function loadLocalImage(file){
    return new Promise(function(resolve,reject){
      var objectUrl=URL.createObjectURL(file);
      var img=new Image();
      img.onload=function(){URL.revokeObjectURL(objectUrl);resolve(img);};
      img.onerror=function(){URL.revokeObjectURL(objectUrl);reject(new Error('\u56FE\u7247\u89E3\u7801\u5931\u8D25'));};
      img.src=objectUrl;
    });
  }
  async function compressImage(file){
    if(!/^image\\/(jpeg|png|webp|bmp)$/i.test(file.type||'')) return file;
    if(file.size<=COMPRESS_BYTES) return file;
    try{
      var img=await loadLocalImage(file);
      var width=img.naturalWidth||img.width,height=img.naturalHeight||img.height;
      if(!width||!height) return file;
      var scale=Math.min(1,MAX_EDGE/Math.max(width,height));
      var canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(width*scale));
      canvas.height=Math.max(1,Math.round(height*scale));
      var ctx=canvas.getContext('2d');
      if(!ctx) return file;
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      var blob=await new Promise(function(resolve){canvas.toBlob(function(bitmap){resolve(bitmap);},'image/webp',0.86);});
      if(!blob||blob.size>=file.size) return file;
      var name=file.name||'image';
      var dot=name.lastIndexOf('.');
      if(dot>0) name=name.slice(0,dot);
      return new File([blob],name+'.webp',{type:'image/webp'});
    }catch(err){return file;}
  }
  async function uploadFile(file){
    if(!csrfInput||!csrfInput.value) throw new Error('\u7F3A\u5C11 CSRF \u51ED\u8BC1\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5');
    var fd=new FormData();
    fd.append('_csrf',csrfInput.value);
    fd.append('file',file,file.name||'image');
    var res=await fetch('/admin/media/upload?json=1',{method:'POST',body:fd});
    var data=await res.json().catch(function(){return {ok:false,message:'\u670D\u52A1\u54CD\u5E94\u5F02\u5E38'};});
    if(!data.ok) throw new Error(data.message||'\u4E0A\u4F20\u5931\u8D25');
    return data.url;
  }
  async function handleFiles(files){
    if(!files.length) return;
    if(!canUpload()){setStatus('\u5C1A\u672A\u914D\u7F6E\u56FE\u5E8A\uFF1A\u8BF7\u5148\u5230\u300C\u7AD9\u70B9\u8BBE\u7F6E\u300D\u542F\u7528\u5916\u90E8\u56FE\u5E8A\u3002',true);return;}
    if(busy) return;
    busy=true;
    for(var i=0;i<files.length;i++){
      var f=files[i];
      setStatus('\u6B63\u5728\u5904\u7406 '+(f.name||'\u56FE\u7247')+' \u2026\uFF08'+(i+1)+'/'+files.length+'\uFF09');
      try{
        var upload=f;
        if(f.size>COMPRESS_BYTES){
          var shrunk=await compressImage(f);
          if(shrunk!==f){
            upload=shrunk;
            setStatus('\u5DF2\u538B\u7F29 '+(f.name||'\u56FE\u7247')+'\uFF1A'+Math.round(f.size/1024)+'KB \u2192 '+Math.round(shrunk.size/1024)+'KB\uFF0C\u6B63\u5728\u4E0A\u4F20\u2026');
          }
        }
        var url;
        try{
          url=await uploadFile(upload);
        }catch(uploadError){
          // \u56FE\u5E8A\u4E0D\u63A5\u53D7 webp \u65F6\u56DE\u9000\u539F\u56FE\u518D\u8BD5\u4E00\u6B21
          if(upload!==f) url=await uploadFile(f); else throw uploadError;
        }
        var alt=(f.name||'\u56FE\u7247').replace(/[\\[\\]]/g,'').replace(/\\.[a-z0-9]+$/i,'')||'\u56FE\u7247';
        insertText('!['+alt+']('+url+')\\n');
        setStatus('\u5DF2\u4E0A\u4F20\uFF1A'+(f.name||'\u56FE\u7247'));
      }catch(err){
        setStatus('\u4E0A\u4F20\u5931\u8D25\uFF1A'+(err&&err.message||err),true);
      }
    }
    busy=false;
    setTimeout(function(){setStatus('');},3000);
  }
  ['dragover','dragenter'].forEach(function(ev){
    ta.addEventListener(ev,function(e){e.preventDefault();ta.classList.add('md-dropping');});
  });
  ta.addEventListener('dragleave',function(){ta.classList.remove('md-dropping');});
  ta.addEventListener('drop',function(e){
    e.preventDefault();
    ta.classList.remove('md-dropping');
    var files=[].slice.call((e.dataTransfer&&e.dataTransfer.files)||[]).filter(function(f){return /^image\\//.test(f.type);});
    handleFiles(files);
  });
  ta.addEventListener('paste',function(e){
    var files=[].slice.call((e.clipboardData&&e.clipboardData.files)||[]).filter(function(f){return /^image\\//.test(f.type);});
    if(files.length){e.preventDefault();handleFiles(files);}
  });
  if(toolbar){
    var upBtn=document.createElement('button');
    upBtn.type='button';
    upBtn.className='md-btn md-btn-upload';
    upBtn.textContent='\u4E0A\u4F20\u5230\u56FE\u5E8A';
    upBtn.title='\u9009\u62E9\u56FE\u7247\u4E0A\u4F20\u5E76\u63D2\u5165 Markdown\uFF08\u4E5F\u53EF\u4EE5\u76F4\u63A5\u628A\u56FE\u7247\u62D6\u8FDB\u7F16\u8F91\u5668\u6216\u622A\u56FE\u540E\u7C98\u8D34\uFF09';
    upBtn.addEventListener('click',function(){fileInput.click();});
    toolbar.appendChild(upBtn);
    var fileInput=document.createElement('input');
    fileInput.type='file';
    fileInput.accept='image/*';
    fileInput.style.display='none';
    fileInput.addEventListener('change',function(){
      handleFiles([].slice.call(fileInput.files||[]));
      fileInput.value='';
    });
    document.body.appendChild(fileInput);
  }
})();
`;
var SHARE_JS = `
(function(){
  var bar=document.querySelector('.share-bar');
  if(!bar) return;
  var pageUrl=bar.getAttribute('data-url')||location.href;
  var pageTitle=bar.getAttribute('data-title')||document.title;

  function toast(msg){
    var el=document.createElement('div');
    el.className='share-toast';
    el.textContent=msg;
    document.body.appendChild(el);
    setTimeout(function(){el.classList.add('show');},10);
    setTimeout(function(){el.classList.remove('show');setTimeout(function(){el.remove();},300);},1600);
  }
  function copy(text,done){
    (navigator.clipboard&&navigator.clipboard.writeText(text)||Promise.reject()).then(done,function(){
      var ta=document.createElement('textarea');
      ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
      document.body.appendChild(ta);ta.select();
      try{document.execCommand('copy');done();}catch(e){window.prompt('\u624B\u52A8\u590D\u5236\u94FE\u63A5\uFF1A',text);}
      ta.remove();
    });
  }
  function openPopup(url,name){
    window.open(url,name||'share','width=680,height=560,menubar=no,toolbar=no');
  }
  bar.addEventListener('click',function(e){
    var t=e.target.closest('[data-share]');
    if(!t) return;
    e.preventDefault();
    var kind=t.getAttribute('data-share');
    var encUrl=encodeURIComponent(pageUrl);
    var encTitle=encodeURIComponent(pageTitle);
    if(kind==='copy'){
      copy(pageUrl,function(){toast('\u94FE\u63A5\u5DF2\u590D\u5236 \u2713');});
    }else if(kind==='wechat'){
      var modal=document.querySelector('.qr-modal');
      if(!modal) return;
      modal.classList.add('open');
    }else if(kind==='native'){
      if(navigator.share){
        navigator.share({title:pageTitle,url:pageUrl}).catch(function(){});
      }else{
        copy(pageUrl,function(){toast('\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u7CFB\u7EDF\u5206\u4EAB\uFF0C\u94FE\u63A5\u5DF2\u590D\u5236 \u2713');});
      }
    }else if(kind==='weibo'){
      openPopup('https://service.weibo.com/share/share.php?url='+encUrl+'&title='+encTitle,'weibo');
    }else if(kind==='qq'){
      openPopup('https://connect.qq.com/widget/shareqq/index.html?url='+encUrl+'&title='+encTitle+'&summary='+encTitle,'qq');
    }else if(kind==='twitter'){
      openPopup('https://twitter.com/intent/tweet?url='+encUrl+'&text='+encTitle,'twitter');
    }else if(kind==='telegram'){
      openPopup('https://t.me/share/url?url='+encUrl+'&text='+encTitle,'telegram');
    }
  });
  var modal=document.querySelector('.qr-modal');
  if(modal){
    modal.addEventListener('click',function(e){
      if(e.target===modal||e.target.closest('[data-qr-close]')) modal.classList.remove('open');
    });
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape') modal.classList.remove('open');
    });
  }
})();
`;
function scriptsFor(adminPage) {
  return adminPage ? `${ADMIN_JS}${SHARE_JS}${EDITOR_JS}` : `${ADMIN_JS}${SHARE_JS}`;
}
__name(scriptsFor, "scriptsFor");
function layout(settings, title, body, options = {}) {
  const base = siteBaseUrl(settings.url, options.origin);
  const canonical = options.canonicalPath ? `${base}${options.canonicalPath.startsWith("/") ? options.canonicalPath : `/${options.canonicalPath}`}` : base;
  const description = options.description || settings.description;
  const og = options.og || {};
  const ogType = og.type || "website";
  const ogUrl = og.url || canonical;
  const ogImage = og.image || settings.ogImage || `${base}/og-default.png`;
  const ogImageAbsolute = /^(https?:\/\/)/i.test(ogImage) ? ogImage : `${base}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`;
  const isBuiltinOg = !og.image && !settings.ogImage;
  const faviconUrl = settings.favicon || "/favicon.svg";
  const faviconAbsolute = /^(https?:\/\/|\/)/i.test(faviconUrl) ? faviconUrl : `/${faviconUrl}`;
  const appleIconUrl = settings.favicon || "/apple-touch-icon.png";
  const navItems = [
    { label: "\u9996\u9875", href: "/", key: "home" },
    { label: "\u6587\u7AE0", href: "/posts", key: "posts" },
    { label: "\u5206\u7C7B", href: "/categories", key: "categories" },
    { label: "\u9875\u9762", href: "/pages", key: "pages" },
    { label: "\u53CB\u94FE", href: "/links", key: "links" },
    ...settings.nav.map((item) => ({ label: item.label, href: item.href, key: item.href })),
    { label: "\u641C\u7D22", href: "/search", key: "search", title: "\u641C\u7D22\u6587\u7AE0" }
  ];
  const navHtml = navItems.map((item) => {
    const active = options.active === item.key || item.key === "posts" && options.active === "post";
    const cls = `${active ? "active" : ""}${item.key === "search" ? " nav-search" : ""}`.trim();
    return `<a href="${escapeHtml(item.href)}"${cls ? ` class="${cls}"` : ""}${item.title ? ` title="${escapeHtml(item.title)}" aria-label="${escapeHtml(item.title)}"` : ""}>${escapeHtml(item.label)}</a>`;
  }).join("");
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)} \xB7 ${escapeHtml(settings.name)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="#0fb6a4">
  <link rel="icon" href="${escapeHtml(faviconAbsolute)}"${/\.svg$/i.test(faviconAbsolute) ? ' type="image/svg+xml"' : ""}>
  <link rel="apple-touch-icon" href="${escapeHtml(appleIconUrl)}">
  <meta property="og:site_name" content="${escapeHtml(settings.name)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="${ogType === "article" ? "article" : "website"}">
  <meta property="og:url" content="${escapeHtml(ogUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImageAbsolute)}">
  ${isBuiltinOg ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ""}
  <meta property="og:locale" content="zh_CN">
  ${ogType === "article" && og.publishedTime ? `<meta property="article:published_time" content="${escapeHtml(og.publishedTime)}">` : ""}
  ${(og.tags || []).slice(0, 8).map((tag) => `<meta property="article:tag" content="${escapeHtml(tag)}">`).join("\n  ")}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImageAbsolute)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(settings.name)} RSS" href="/rss.xml">
  <style>${CSS}</style>
  <script>try{var t=localStorage.getItem('qy-theme');if(t?t==='dark':window.matchMedia('(prefers-color-scheme:dark)').matches)document.documentElement.dataset.theme='dark';}catch(e){}<\/script>
  ${options.head || ""}
</head>
<body class="${escapeHtml(options.bodyClass || "")}">
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/"><span class="brand-mark"></span><span>${escapeHtml(settings.name)}</span></a>
      <button class="menu-toggle" type="button" aria-label="\u5C55\u5F00\u5BFC\u822A">\u83DC\u5355</button>
      <nav class="nav">${navHtml}<button class="theme-toggle" type="button" data-theme-toggle aria-label="\u5207\u6362\u6DF1\u8272\u6A21\u5F0F" title="\u5207\u6362\u6DF1\u8272\u6A21\u5F0F">${ICON_MOON}</button><a class="nav-admin" href="/admin">\u7BA1\u7406</a></nav>
    </div>
  </header>
  <main class="wrap ${options.bodyClass === "admin-page" ? "admin-wrap" : ""}">${body}</main>
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <span>${escapeHtml(settings.footer)}</span>
      <span class="footer-links"><a href="/rss.xml">RSS</a><a href="/sitemap.xml">\u7AD9\u70B9\u5730\u56FE</a><a href="/admin">\u540E\u53F0</a></span>
    </div>
  </footer>
  <script>${scriptsFor(options.bodyClass === "admin-page")}<\/script>
</body>
</html>`;
}
__name(layout, "layout");
function qrDataUri(text) {
  const qr = qrcode_default(0, "M");
  qr.addData(text);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
__name(qrDataUri, "qrDataUri");
function shareBar(postUrl, title) {
  const url = escapeHtml(postUrl);
  const encTitle = escapeHtml(title);
  return `<div class="share-bar" data-url="${url}" data-title="${encTitle}">
    <span class="share-label">\u{1F517} \u5206\u4EAB</span>
    <button class="share-btn" type="button" data-share="copy" title="\u590D\u5236\u6587\u7AE0\u94FE\u63A5">\u29C9 \u590D\u5236\u94FE\u63A5</button>
    <button class="share-btn" type="button" data-share="wechat" title="\u5FAE\u4FE1\u626B\u7801\u5206\u4EAB">\u{1F4AC} \u5FAE\u4FE1</button>
    <button class="share-btn" type="button" data-share="weibo" title="\u5206\u4EAB\u5230\u5FAE\u535A">\u{1F4D6} \u5FAE\u535A</button>
    <button class="share-btn" type="button" data-share="qq" title="\u5206\u4EAB\u5230 QQ \u597D\u53CB">\u{1F427} QQ</button>
    <button class="share-btn" type="button" data-share="twitter" title="Share on X / Twitter">\u{1D54F} \u5206\u4EAB</button>
    <button class="share-btn" type="button" data-share="telegram" title="\u5206\u4EAB\u5230 Telegram">\u2708\uFE0F Telegram</button>
    <button class="share-btn" type="button" data-share="native" title="\u8C03\u7528\u7CFB\u7EDF\u5206\u4EAB">\u22EF \u66F4\u591A</button>
  </div>
  <div class="qr-modal" role="dialog" aria-modal="true" aria-label="\u5FAE\u4FE1\u626B\u7801\u5206\u4EAB">
    <div class="qr-card">
      <button class="qr-close" type="button" data-qr-close aria-label="\u5173\u95ED">\u2715</button>
      <h3>\u5FAE\u4FE1\u626B\u7801\u5206\u4EAB</h3>
      <img alt="\u6587\u7AE0\u4E8C\u7EF4\u7801" src="${escapeHtml(qrDataUri(postUrl))}">
      <p>\u7528\u5FAE\u4FE1\u300C\u626B\u4E00\u626B\u300D\u8BC6\u522B\u4E8C\u7EF4\u7801\uFF0C\u5728\u624B\u673A\u4E0A\u7EE7\u7EED\u9605\u8BFB\u3002</p>
    </div>
  </div>`;
}
__name(shareBar, "shareBar");
function articleToc(headings) {
  const items = headings.filter((item) => item.level === 2 || item.level === 3);
  if (items.length < 2) return "";
  const links = items.map(
    (item) => `<li class="toc-l${item.level}"><a href="#${encodeURIComponent(item.id)}">${escapeHtml(item.text)}</a></li>`
  ).join("");
  return `<nav class="toc" aria-label="\u6587\u7AE0\u76EE\u5F55"><h2>\u76EE\u5F55</h2><ol>${links}</ol></nav>`;
}
__name(articleToc, "articleToc");
function postCard(post, categories) {
  const category = categories.find((item) => item.id === post.categoryId);
  const color = category?.color || "#0fb6a4";
  const tags = post.tags.slice(0, 3).map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`).join("");
  return `<article class="card post-card">
    <a href="/posts/${encodeURIComponent(post.slug)}">
      <div class="card-top">
        <span class="pill" style="background:${escapeHtml(color)}1a;color:${escapeHtml(color)}">${escapeHtml(category?.name || "\u672A\u5206\u7C7B")}</span>
        <time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time>
      </div>
      <h3>${escapeHtml(post.title)}</h3>
      <p>${escapeHtml(truncate(post.excerpt, 92))}</p>
      <div class="tags">${tags}</div>
      <span class="read-more">\u9605\u8BFB\u5168\u6587 \u2192</span>
    </a>
  </article>`;
}
__name(postCard, "postCard");
function sectionHead(title, subtitle, href, linkLabel = "\u67E5\u770B\u5168\u90E8") {
  return `<div class="section-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div>${href ? `<a href="${escapeHtml(href)}">${escapeHtml(linkLabel)} \u2192</a>` : ""}</div>`;
}
__name(sectionHead, "sectionHead");
function pagination(page2, totalPages, basePath, params = {}) {
  if (totalPages <= 1) return "";
  const extra = new URLSearchParams(params).toString();
  const link = /* @__PURE__ */ __name((target, label) => target === page2 ? `<span class="current">${label}</span>` : `<a href="${escapeHtml(basePath)}?${extra ? `${escapeHtml(extra)}&` : ""}page=${target}">${label}</a>`, "link");
  const items = [];
  if (page2 > 1) items.push(link(page2 - 1, "\u4E0A\u4E00\u9875"));
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - page2) <= 1) items.push(link(i, String(i)));
    else if (items[items.length - 1] !== "<span>\u2026</span>") items.push("<span>\u2026</span>");
  }
  if (page2 < totalPages) items.push(link(page2 + 1, "\u4E0B\u4E00\u9875"));
  return `<nav class="pagination" aria-label="\u5206\u9875">${items.join("")}</nav>`;
}
__name(pagination, "pagination");
function safeLinkCard(input) {
  const href = safeUrl(input.url);
  const initial = escapeHtml(input.name.trim().slice(0, 1).toUpperCase() || "#");
  const avatar = input.avatar ? `<img src="${safeUrl(input.avatar)}" alt="${escapeHtml(input.name)}" loading="lazy">` : initial;
  return `<a class="card link-card" href="${href}" target="_blank" rel="noopener noreferrer">
    <span class="link-avatar">${avatar}</span>
    <span><h3>${escapeHtml(input.name)}</h3><p>${escapeHtml(input.description)}</p><span class="link-meta">${escapeHtml(input.category || "\u53CB\u94FE")}</span></span>
  </a>`;
}
__name(safeLinkCard, "safeLinkCard");
function notFoundPage(settings, origin) {
  return layout(
    settings,
    "\u9875\u9762\u672A\u627E\u5230",
    `<div class="empty"><h2>\u8FD9\u91CC\u597D\u50CF\u6CA1\u6709\u5185\u5BB9</h2><p>\u94FE\u63A5\u53EF\u80FD\u5DF2\u7ECF\u642C\u5BB6\u4E86\uFF0C\u56DE\u5230\u9996\u9875\u7EE7\u7EED\u901B\u901B\u5427\u3002</p><p style="margin-top:22px"><a class="btn btn-primary" href="/">\u8FD4\u56DE\u9996\u9875</a></p></div>`,
    { origin }
  );
}
__name(notFoundPage, "notFoundPage");

// src/markdown.ts
function inline(raw) {
  let text = escapeHtml(raw);
  const tokens = [];
  const hold = /* @__PURE__ */ __name((html) => `${tokens.push(html) - 1}`, "hold");
  text = text.replace(
    /`([^`]+)`/g,
    (_match, code) => hold(`<code class="inline-code">${code}</code>`)
  );
  text = text.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_match, alt, url) => hold(`<img src="${sanitizeHref(url)}" alt="${alt}" loading="lazy" decoding="async">`)
  );
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, url) => {
    const href = sanitizeHref(url);
    const external = /^https?:\/\//i.test(href);
    return hold(`<a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`);
  });
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  text = text.replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");
  text = text.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  return text.replace(/\u0001(\d+)\u0001/g, (_match, index) => tokens[Number(index)] || "");
}
__name(inline, "inline");
function plainText(raw) {
  return escapeHtml(raw).replace(/[`*_~\[\]()#!>]/g, "").trim();
}
__name(plainText, "plainText");
function renderArticle(markdown) {
  const lines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  const output = [];
  const headings = [];
  const usedIds = /* @__PURE__ */ new Set();
  let paragraph = [];
  let listItems = [];
  let listTag = null;
  let quote = [];
  let inCode = false;
  let codeLang = "";
  let codeLines = [];
  const flushParagraph = /* @__PURE__ */ __name(() => {
    if (!paragraph.length) return;
    output.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  }, "flushParagraph");
  const flushList = /* @__PURE__ */ __name(() => {
    if (!listTag || !listItems.length) return;
    output.push(`<${listTag}>${listItems.map((item) => `<li>${inline(item)}</li>`).join("")}</${listTag}>`);
    listItems = [];
    listTag = null;
  }, "flushList");
  const flushQuote = /* @__PURE__ */ __name(() => {
    if (!quote.length) return;
    output.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`);
    quote = [];
  }, "flushQuote");
  const flushAll = /* @__PURE__ */ __name(() => {
    flushParagraph();
    flushList();
    flushQuote();
  }, "flushAll");
  for (const line of lines) {
    if (inCode) {
      if (/^\s*```/.test(line)) {
        output.push(
          `<pre class="code-block"${codeLang ? ` data-lang="${escapeHtml(codeLang)}"` : ""}><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`
        );
        inCode = false;
        codeLang = "";
        codeLines = [];
      } else {
        codeLines.push(line);
      }
      continue;
    }
    const fence = line.match(/^\s*```([\w+-]*)\s*$/);
    if (fence) {
      flushAll();
      inCode = true;
      codeLang = fence[1] || "";
      codeLines = [];
      continue;
    }
    if (!line.trim()) {
      flushAll();
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushAll();
      const level = heading[1].length;
      const text = plainText(heading[2]);
      const baseId = slugify(text).slice(0, 48) || `section-${output.length}`;
      let id = baseId;
      for (let index = 2; usedIds.has(id); index += 1) id = `${baseId}-${index}`;
      usedIds.add(id);
      headings.push({ level, id, text });
      output.push(`<h${level} id="${escapeHtml(id)}">${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) {
      flushAll();
      output.push("<hr>");
      continue;
    }
    const quoted = line.match(/^\s*>\s?(.*)$/);
    if (quoted) {
      flushParagraph();
      flushList();
      quote.push(quoted[1]);
      continue;
    }
    if (quote.length) flushQuote();
    const unordered = line.match(/^\s*[-*+]\s+(.*)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (unordered || ordered) {
      flushParagraph();
      const tag = unordered ? "ul" : "ol";
      if (listTag !== tag) flushList();
      listTag = tag;
      listItems.push((unordered || ordered)[1]);
      continue;
    }
    if (listTag) flushList();
    paragraph.push(line.trim());
  }
  if (inCode && codeLines.length) {
    output.push(`<pre class="code-block"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }
  flushAll();
  return { html: output.join("\n"), headings };
}
__name(renderArticle, "renderArticle");

// src/views.ts
function categoryPill(category) {
  const style = category?.color ? ` style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}"` : "";
  return `<span class="pill"${style}>${escapeHtml(category?.name || "\u672A\u5206\u7C7B")}</span>`;
}
__name(categoryPill, "categoryPill");
function postArticleHtml(input) {
  const { post, category, share = "" } = input;
  const { html, headings } = renderArticle(post.content);
  const tags = post.tags.map((tag) => `#${escapeHtml(tag)}`).join("  ");
  return `<article class="article">
    <header class="article-header">
      <div class="card-top">${categoryPill(category)}<time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time></div>
      <h1>${escapeHtml(post.title)}</h1>
      <div class="article-meta"><span>\u53D1\u5E03\u4E8E ${formatDate(post.publishedAt)}</span><span>\u66F4\u65B0\u4E8E ${formatDate(post.updatedAt)}</span><span>${tags}</span></div>
    </header>
    ${articleToc(headings)}
    <div class="markdown">${html}</div>
    ${share}
  </article>`;
}
__name(postArticleHtml, "postArticleHtml");
function pageArticleHtml(page2) {
  const { html, headings } = renderArticle(page2.content);
  return `<article class="article"><header class="article-header"><div class="card-top"><span class="pill">\u72EC\u7ACB\u9875\u9762</span><time>${formatDate(page2.updatedAt)}</time></div><h1>${escapeHtml(page2.title)}</h1></header>${articleToc(headings)}<div class="markdown">${html}</div></article>`;
}
__name(pageArticleHtml, "pageArticleHtml");

// src/admin.ts
var loginAttempts = /* @__PURE__ */ new Map();
var LOGIN_WINDOW_MS = 10 * 60 * 1e3;
var LOGIN_MAX_ATTEMPTS = 5;
var LOGIN_MAX_KEYS = 2e3;
function loginIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0].trim() || "local";
}
__name(loginIp, "loginIp");
function pruneLoginAttempts(now = Date.now()) {
  for (const [key, record] of loginAttempts) {
    if (record.resetAt < now) loginAttempts.delete(key);
  }
  while (loginAttempts.size > LOGIN_MAX_KEYS) {
    const oldest = loginAttempts.keys().next().value;
    if (oldest === void 0) break;
    loginAttempts.delete(oldest);
  }
}
__name(pruneLoginAttempts, "pruneLoginAttempts");
function loginBlocked(ip) {
  pruneLoginAttempts();
  const record = loginAttempts.get(ip);
  if (!record) return false;
  return record.count >= LOGIN_MAX_ATTEMPTS;
}
__name(loginBlocked, "loginBlocked");
function recordLoginFailure(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || record.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return;
  }
  record.count += 1;
}
__name(recordLoginFailure, "recordLoginFailure");
function clearLoginFailures(ip) {
  loginAttempts.delete(ip);
}
__name(clearLoginFailures, "clearLoginFailures");
var LOGIN_CSRF_WINDOW_MS = 2 * 60 * 60 * 1e3;
var LOGIN_BODY_LIMIT = 64 * 1024;
function loginCsrfBucket(now = Date.now()) {
  return Math.floor(now / LOGIN_CSRF_WINDOW_MS);
}
__name(loginCsrfBucket, "loginCsrfBucket");
function loginCsrfToken(env, bucket = loginCsrfBucket()) {
  return hmacHex(getSecret(env), `login-csrf:${bucket}`);
}
__name(loginCsrfToken, "loginCsrfToken");
function field(label, name, value, type = "text", attrs = "") {
  return `<div class="field"><label for="f-${name}">${escapeHtml(label)}</label><input id="f-${name}" name="${name}" type="${type}" value="${escapeHtml(value ?? "")}" ${attrs}></div>`;
}
__name(field, "field");
function textarea(label, name, value, rows = 10) {
  return `<div class="field full"><label for="f-${name}">${escapeHtml(label)}</label><textarea id="f-${name}" name="${name}" rows="${rows}">${escapeHtml(value ?? "")}</textarea></div>`;
}
__name(textarea, "textarea");
function mdEditor(label, name, value, rows, bedReady) {
  return `<div class="field full md-field">
    <label for="md-content">${escapeHtml(label)}</label>
    <div class="md-toolbar" id="md-toolbar"></div>
    <textarea id="md-content" name="${name}" rows="${rows}" data-bed="${bedReady ? "1" : "0"}">${escapeHtml(value ?? "")}</textarea>
    <div class="md-status" id="md-status" aria-live="polite"></div>
  </div>`;
}
__name(mdEditor, "mdEditor");
function select(label, name, options, selected) {
  const html = options.map(
    (item) => `<option value="${escapeHtml(item.value)}"${item.value === selected ? " selected" : ""}>${escapeHtml(item.label)}</option>`
  ).join("");
  return `<div class="field"><label for="f-${name}">${escapeHtml(label)}</label><select id="f-${name}" name="${name}">${html}</select></div>`;
}
__name(select, "select");
function hidden(name, value, csrf) {
  return `<input type="hidden" name="${name}" value="${escapeHtml(value ?? "")}"><input type="hidden" name="_csrf" value="${escapeHtml(csrf)}">`;
}
__name(hidden, "hidden");
function statusOptions() {
  return [
    { value: "published", label: "\u5DF2\u53D1\u5E03" },
    { value: "draft", label: "\u8349\u7A3F" }
  ];
}
__name(statusOptions, "statusOptions");
function toISO(input, fallback = nowISO()) {
  const value = String(input || "").trim();
  if (!value) return fallback;
  const candidate = value.length === 16 ? `${value}:00+08:00` : value;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}
__name(toISO, "toISO");
function normalizeColor(input) {
  const value = String(input || "").trim();
  return /^#[0-9a-f]{6}$/i.test(value) ? value : "#0fb6a4";
}
__name(normalizeColor, "normalizeColor");
function parseNav(input) {
  return String(input || "").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [label, href] = line.split("|").map((part) => part.trim());
    if (!label || !href) return null;
    if (href.startsWith("//")) return null;
    if (!href.startsWith("/") && !/^https?:\/\//i.test(href)) return null;
    return { label, href };
  }).filter((item) => Boolean(item)).slice(0, 10);
}
__name(parseNav, "parseNav");
function safeNext(input) {
  if (!input || !/^\/admin(?:\/|$|\?)/.test(input) || /[\\\r\n]/.test(input) || input.startsWith("/admin/login")) return "/admin";
  return input;
}
__name(safeNext, "safeNext");
var COMMENT_PROVIDERS = ["none", "giscus", "twikoo", "waline", "custom"];
var IMAGE_BED_PROVIDERS = ["none", "smms", "telegraph", "custom"];
function parseComments(form) {
  const provider = String(form.get("commentsProvider") || "none");
  const twikooUrl = String(form.get("twikooUrl") || "").trim();
  const walineUrl = String(form.get("walineUrl") || "").trim();
  if (provider === "twikoo" && twikooUrl && !/^https?:\/\//i.test(twikooUrl) || provider === "waline" && walineUrl && !/^https?:\/\//i.test(walineUrl)) {
    return { error: "comment_url" };
  }
  return {
    provider: COMMENT_PROVIDERS.includes(provider) ? provider : "none",
    giscusRepo: String(form.get("giscusRepo") || "").trim(),
    giscusRepoId: String(form.get("giscusRepoId") || "").trim(),
    giscusCategory: String(form.get("giscusCategory") || "").trim() || "Announcements",
    giscusCategoryId: String(form.get("giscusCategoryId") || "").trim(),
    twikooUrl,
    walineUrl,
    customHtml: String(form.get("customCommentsHtml") || "")
  };
}
__name(parseComments, "parseComments");
function parseImageBed(form, current) {
  const provider = String(form.get("imageBedProvider") || "none");
  const apiUrl = String(form.get("imageBedApiUrl") || "").trim();
  if (provider === "custom" && apiUrl && !isAllowedUploadApiUrl(apiUrl)) {
    return { error: "api_url" };
  }
  return {
    provider: IMAGE_BED_PROVIDERS.includes(provider) ? provider : "none",
    token: String(form.get("imageBedToken") || "").trim(),
    apiUrl,
    fileField: String(form.get("imageBedFileField") || "").trim() || current.fileField || "file"
  };
}
__name(parseImageBed, "parseImageBed");
async function verifyPassword(env, password) {
  const submittedHash = await sha256Hex(password);
  const hash = String(env.ADMIN_PASSWORD_HASH || "").trim().toLowerCase();
  if (hash) return timingSafeEqual(submittedHash, hash);
  if (!env.ADMIN_PASSWORD) return false;
  return timingSafeEqual(submittedHash, await sha256Hex(env.ADMIN_PASSWORD));
}
__name(verifyPassword, "verifyPassword");
function cookieHeader(cookie, request, days = 7) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const maxAge = days * 24 * 60 * 60;
  return `blog_session=${encodeURIComponent(cookie)}; Path=/admin; HttpOnly; SameSite=Lax${secure}; Max-Age=${maxAge}`;
}
__name(cookieHeader, "cookieHeader");
function expiredCookieHeader(request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `blog_session=; Path=/admin; HttpOnly; SameSite=Lax${secure}; Max-Age=0`;
}
__name(expiredCookieHeader, "expiredCookieHeader");
function renderLogin(settings, next, loginCsrf, error = "", hint = "") {
  const body = `<div class="login-page"><div class="login-card">
    <h1>\u6B22\u8FCE\u56DE\u6765</h1>
    <p>\u767B\u5F55\u540E\u5373\u53EF\u5728\u7EBF\u7BA1\u7406\u6587\u7AE0\u3001\u5206\u7C7B\u3001\u9875\u9762\u548C\u53CB\u94FE\u3002</p>
    ${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
    ${hint ? `<div class="error">${escapeHtml(hint)}</div>` : ""}
    <form method="post" action="/admin/login">
      <input type="hidden" name="next" value="${escapeHtml(next)}">
      <input type="hidden" name="_csrf" value="${escapeHtml(loginCsrf)}">
      ${field("\u7BA1\u7406\u5458\u5BC6\u7801", "password", "", "password", 'autocomplete="current-password" required')}
      <p style="margin:18px 0 0"><button class="btn btn-primary" type="submit">\u767B\u5F55\u540E\u53F0</button></p>
    </form>
  </div></div>`;
  return htmlResponse(layout(settings, "\u540E\u53F0\u767B\u5F55", body), 200, { "Cache-Control": "no-store" });
}
__name(renderLogin, "renderLogin");
function setupHint(env) {
  const missing = [];
  if (!env.ADMIN_PASSWORD && !env.ADMIN_PASSWORD_HASH) missing.push("ADMIN_PASSWORD \u6216 ADMIN_PASSWORD_HASH");
  if (!hasSecret(env)) missing.push("SESSION_SECRET");
  return missing.length ? `\u540E\u53F0\u5C1A\u672A\u914D\u7F6E\u5B8C\u6210\uFF0C\u8BF7\u5728\u73AF\u5883\u53D8\u91CF\u4E2D\u8BBE\u7F6E\uFF1A${missing.join("\u3001")}\u3002` : "";
}
__name(setupHint, "setupHint");
async function loginRoute(request, env, url, settings) {
  const next = safeNext(url.searchParams.get("next"));
  const hint = setupHint(env);
  const loginCsrf = hasSecret(env) ? await loginCsrfToken(env) : "";
  const ip = loginIp(request);
  if (request.method === "GET") return renderLogin(settings, next, loginCsrf, "", hint);
  if (request.method !== "POST") return textResponse("Method Not Allowed", 405);
  if (hint) {
    return renderLogin(settings, next, loginCsrf, "\u540E\u53F0\u5C1A\u672A\u914D\u7F6E\u5B8C\u6210\uFF0C\u65E0\u6CD5\u767B\u5F55\u3002", hint);
  }
  if (loginBlocked(ip)) {
    return textResponse("\u767B\u5F55\u5C1D\u8BD5\u6B21\u6570\u8FC7\u591A\uFF0C\u8BF7 10 \u5206\u949F\u540E\u518D\u8BD5\u3002", 429);
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > LOGIN_BODY_LIMIT) {
    return textResponse("\u8BF7\u6C42\u4F53\u8FC7\u5927\u3002", 413);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return textResponse("\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5\u3002", 400);
  }
  const submittedCsrf = String(form.get("_csrf") || "");
  const expectedCsrf = await loginCsrfToken(env);
  const previousCsrf = await loginCsrfToken(env, loginCsrfBucket() - 1);
  if (!timingSafeEqual(submittedCsrf, expectedCsrf) && !timingSafeEqual(submittedCsrf, previousCsrf)) {
    return textResponse("CSRF \u9A8C\u8BC1\u5931\u8D25\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5\u3002", 403);
  }
  const password = String(form.get("password") || "");
  if (!await verifyPassword(env, password)) {
    recordLoginFailure(ip);
    await new Promise((resolve) => setTimeout(resolve, 350));
    return renderLogin(
      settings,
      safeNext(String(form.get("next") || "")),
      loginCsrf,
      "\u5BC6\u7801\u4E0D\u6B63\u786E\u3002",
      hint
    );
  }
  clearLoginFailures(ip);
  const cookie = await createSessionCookie(env);
  return new Response(null, {
    status: 302,
    headers: {
      Location: next,
      "Set-Cookie": cookieHeader(cookie, request),
      "Cache-Control": "no-store"
    }
  });
}
__name(loginRoute, "loginRoute");
function adminLayout(settings, title, content, active, csrf, notice = "") {
  const links = [
    { href: "/admin", label: "\u6982\u89C8", key: "overview" },
    { href: "/admin/posts", label: "\u6587\u7AE0", key: "posts" },
    { href: "/admin/categories", label: "\u5206\u7C7B", key: "categories" },
    { href: "/admin/pages", label: "\u9875\u9762", key: "pages" },
    { href: "/admin/links", label: "\u53CB\u94FE", key: "links" },
    { href: "/admin/media", label: "\u56FE\u5E8A", key: "media" },
    { href: "/admin/settings", label: "\u7AD9\u70B9\u8BBE\u7F6E", key: "settings" }
  ];
  const sidebar = `<aside class="admin-sidebar">
    <div class="admin-brand">${escapeHtml(settings.name)}</div>
    <h3>\u5185\u5BB9\u7BA1\u7406</h3>
    ${links.map(
    (item) => `<a href="${item.href}"${active === item.key ? ' class="active"' : ""}>${item.label}<span>\u203A</span></a>`
  ).join("")}
    <h3>\u7AD9\u70B9</h3>
    <a href="/" target="_blank" rel="noopener">\u67E5\u770B\u524D\u53F0<span>\u2197</span></a>
    <form method="post" action="/admin/logout" style="margin-top:14px">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrf)}">
      <button class="btn btn-ghost btn-small" type="submit" style="width:100%">\u9000\u51FA\u767B\u5F55</button>
    </form>
  </aside>`;
  const body = `<div class="admin-shell">${sidebar}<section class="admin-main"><div class="admin-bar"><span>\u540E\u53F0 \xB7 ${escapeHtml(title)}</span></div>${notice}${content}</section></div>`;
  return htmlResponse(layout(settings, title, body, { active: "admin", bodyClass: "admin-page" }), 200, {
    "Cache-Control": "no-store"
  });
}
__name(adminLayout, "adminLayout");
function noticeFrom(url) {
  const error = url.searchParams.get("error");
  if (error === "slug") return '<div class="error">Slug \u5DF2\u5B58\u5728\uFF0C\u8BF7\u6362\u4E00\u4E2A\u540E\u91CD\u8BD5\u3002</div>';
  if (error === "url") return '<div class="error">\u7AD9\u70B9 URL \u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002</div>';
  if (error === "comment_url") return '<div class="error">\u8BC4\u8BBA\u670D\u52A1\u5730\u5740\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002</div>';
  if (error === "api_url") return '<div class="error">\u56FE\u5E8A API \u5730\u5740\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002</div>';
  if (error === "icon_url") return '<div class="error">\u56FE\u6807 / \u5206\u4EAB\u56FE\u5730\u5740\u9700\u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934\uFF0C\u6216\u7559\u7A7A\u4F7F\u7528\u5185\u7F6E\u9ED8\u8BA4\u3002</div>';
  if (error === "upload") return '<div class="error">\u56FE\u7247\u4E0A\u4F20\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u56FE\u5E8A\u914D\u7F6E\u540E\u91CD\u8BD5\u3002</div>';
  if (error === "toobig") return '<div class="error">\u56FE\u7247\u5927\u5C0F\u8D85\u8FC7 10MB \u9650\u5236\u3002</div>';
  if (error === "badtype") return '<div class="error">\u4EC5\u652F\u6301\u4E0A\u4F20\u5E38\u89C1\u683C\u5F0F\u7684\u56FE\u7247\u6587\u4EF6\u3002</div>';
  if (url.searchParams.has("uploaded")) return '<div class="notice">\u56FE\u7247\u5DF2\u4E0A\u4F20\uFF0C\u94FE\u63A5\u53EF\u76F4\u63A5\u7C98\u8D34\u5230\u6587\u7AE0\u91CC\u3002</div>';
  if (url.searchParams.has("saved")) return '<div class="notice">\u5DF2\u4FDD\u5B58\uFF0C\u524D\u53F0\u7F13\u5B58\u5DF2\u5237\u65B0\u3002</div>';
  if (url.searchParams.has("deleted")) return '<div class="notice">\u5DF2\u5220\u9664\u3002</div>';
  if (url.searchParams.has("seeded")) return '<div class="notice">\u793A\u4F8B\u5185\u5BB9\u5DF2\u5199\u5165 KV\u3002</div>';
  return "";
}
__name(noticeFrom, "noticeFrom");
async function dashboard(env, csrf, notice) {
  const settings = await getSettings(env);
  const [stats, posts] = await Promise.all([getStats(env), getPostIndex(env, true)]);
  const recent = sortPosts(posts).slice(0, 5).map(
    (post) => `<li><a href="/admin/posts/${encodeURIComponent(post.slug)}/edit">${escapeHtml(post.title)}</a> \xB7 <span class="status ${post.status}">${post.status === "published" ? "\u5DF2\u53D1\u5E03" : "\u8349\u7A3F"}</span></li>`
  ).join("") || '<li class="hint">\u8FD8\u6CA1\u6709\u6587\u7AE0\uFF0C\u5148\u5199\u4E00\u7BC7\u6216\u521D\u59CB\u5316\u793A\u4F8B\u5185\u5BB9\u3002</li>';
  const content = `<div class="stat-grid">
      <div class="stat"><strong>${stats.posts}</strong><span>\u5DF2\u53D1\u5E03\u6587\u7AE0</span></div>
      <div class="stat"><strong>${stats.drafts}</strong><span>\u8349\u7A3F</span></div>
      <div class="stat"><strong>${stats.categories}</strong><span>\u5206\u7C7B</span></div>
      <div class="stat"><strong>${stats.links}</strong><span>\u53CB\u94FE</span></div>
    </div>
    <div class="admin-card"><h2>\u5FEB\u901F\u5F00\u59CB</h2>
      <p><a class="btn btn-primary btn-small" href="/admin/posts/new">\u5199\u65B0\u6587\u7AE0</a>
      <a class="btn btn-ghost btn-small" href="/admin/categories/new">\u65B0\u589E\u5206\u7C7B</a>
      <a class="btn btn-ghost btn-small" href="/admin/links/new">\u6DFB\u52A0\u53CB\u94FE</a></p>
      <form method="post" action="/admin/seed" style="margin-top:18px">
        ${hidden("_dummy", "", csrf)}
        <button class="btn btn-ghost btn-small" type="submit" data-confirm="\u5199\u5165\u793A\u4F8B\u5185\u5BB9\u4F1A\u8986\u76D6\u540C\u540D\u793A\u4F8B\u6761\u76EE\uFF0C\u786E\u5B9A\u7EE7\u7EED\u5417\uFF1F">\u521D\u59CB\u5316\u793A\u4F8B\u5185\u5BB9</button>
      </form>
      <form method="post" action="/admin/export" style="margin-top:12px">
        ${hidden("_dummy", "", csrf)}
        <button class="btn btn-ghost btn-small" type="submit">\u5BFC\u51FA\u6570\u636E\u5907\u4EFD\uFF08JSON\uFF09</button>
      </form>
    </div>
    <div class="admin-card"><h2>\u6700\u8FD1\u6587\u7AE0</h2><ul>${recent}</ul></div>`;
  return adminLayout(settings, "\u7BA1\u7406\u6982\u89C8", content, "overview", csrf, notice);
}
__name(dashboard, "dashboard");
var EXPORT_MAX_KEYS = 500;
async function exportRoute(env) {
  const keys = [];
  let cursor;
  for (; ; ) {
    const page2 = await env.BLOG_KV.list({ cursor });
    for (const key of page2.keys) keys.push(key.name);
    if (page2.list_complete || keys.length >= EXPORT_MAX_KEYS) break;
    cursor = page2.cursor;
  }
  const data = {};
  const batchSize = 40;
  for (let i = 0; i < keys.length; i += batchSize) {
    const batch = keys.slice(i, i + batchSize);
    const values = await Promise.all(batch.map((key) => env.BLOG_KV.get(key)));
    batch.forEach((key, index) => {
      data[key] = values[index];
    });
  }
  const settings = await getSettings(env);
  const payload = {
    exportedAt: nowISO(),
    site: settings.name,
    count: keys.length,
    truncated: keys.length >= EXPORT_MAX_KEYS,
    // key -> 原始存储值（JSON 字符串）：恢复时按 key 原样写回即可
    data
  };
  const filename = `qingyu-backup-${nowISO().slice(0, 10)}.json`;
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store"
    }
  });
}
__name(exportRoute, "exportRoute");
async function postsList(env, csrf, notice) {
  const settings = await getSettings(env);
  const [posts, categories] = await Promise.all([getPostIndex(env, true), getCategoryIndex(env, true)]);
  const rows = sortPosts(posts).map((post) => {
    const category = categories.find((item) => item.id === post.categoryId);
    const scheduled = post.status === "published" && !isPubliclyVisible(post);
    const statusLabel = scheduled ? "\u5B9A\u65F6\u53D1\u5E03" : post.status === "published" ? "\u5DF2\u53D1\u5E03" : "\u8349\u7A3F";
    const statusClass = scheduled ? "scheduled" : post.status;
    return `<tr>
        <td><strong>${escapeHtml(post.title)}</strong>${post.featured ? ' <span class="pill">\u7CBE\u9009</span>' : ""}<br><span class="hint">/${escapeHtml(post.slug)}</span></td>
        <td>${escapeHtml(category?.name || "\u672A\u5206\u7C7B")}</td>
        <td><span class="status ${statusClass}">${statusLabel}</span></td>
        <td>${formatDateTime(post.publishedAt)}</td>
        <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/posts/${encodeURIComponent(post.slug)}/edit">\u7F16\u8F91</a>
          <form method="post" action="/admin/posts/${encodeURIComponent(post.slug)}/delete">${hidden("_dummy", "", csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="\u786E\u5B9A\u5220\u9664\u8FD9\u7BC7\u6587\u7AE0\u5417\uFF1F">\u5220\u9664</button></form></div></td>
      </tr>`;
  }).join("");
  const content = `<div class="admin-card"><div class="section-head"><h2>\u6587\u7AE0\u7BA1\u7406</h2><a href="/admin/posts/new">\u5199\u65B0\u6587\u7AE0 \u2192</a></div>
    <div class="table-wrap"><table><thead><tr><th>\u6807\u9898</th><th>\u5206\u7C7B</th><th>\u72B6\u6001</th><th>\u53D1\u5E03\u65F6\u95F4</th><th>\u64CD\u4F5C</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="hint">\u6682\u65E0\u6587\u7AE0</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, "\u6587\u7AE0\u7BA1\u7406", content, "posts", csrf, notice);
}
__name(postsList, "postsList");
async function postEditor(env, slug, csrf) {
  const settings = await getSettings(env);
  const [post, categories] = await Promise.all([
    slug ? getPost(env, slug, true) : Promise.resolve(null),
    getCategoryIndex(env, true)
  ]);
  if (slug && !post) return adminLayout(settings, "\u6587\u7AE0\u4E0D\u5B58\u5728", '<div class="admin-card"><h2>\u6587\u7AE0\u4E0D\u5B58\u5728</h2><p><a href="/admin/posts">\u8FD4\u56DE\u6587\u7AE0\u5217\u8868</a></p></div>', "posts", csrf);
  const bedReady = imageBedStatus(settings.imageBed).ready;
  const current = post || {
    id: uid("post"),
    slug: "",
    title: "",
    excerpt: "",
    content: "",
    categoryId: categories[0]?.id || "",
    tags: [],
    status: "published",
    cover: "",
    publishedAt: nowISO(),
    updatedAt: nowISO()
  };
  const categoryOptions = [
    { value: "", label: "\u672A\u5206\u7C7B" },
    ...categories.map((item) => ({ value: item.id, label: item.name }))
  ];
  const content = `<div class="admin-card"><div class="section-head"><h2>${slug ? "\u7F16\u8F91\u6587\u7AE0" : "\u5199\u65B0\u6587\u7AE0"}</h2>${slug ? `<a href="/admin/preview/post/${encodeURIComponent(slug)}" target="_blank" rel="noopener">\u9884\u89C8 \u2192</a>` : ""}</div>
    <form method="post" action="/admin/posts">
      ${hidden("id", slug || "", csrf)}
      <input type="hidden" name="postId" value="${escapeHtml(current.id)}">
      <div class="form-grid">
        ${field("\u6807\u9898", "title", current.title, "text", "required")}
        ${field("Slug\uFF08\u7559\u7A7A\u81EA\u52A8\u751F\u6210\uFF09", "slug", current.slug, "text", 'placeholder="my-first-post"')}
        ${field("\u6458\u8981", "excerpt", current.excerpt, "text", 'class="span-2"')}
        ${select("\u5206\u7C7B", "categoryId", categoryOptions, current.categoryId)}
        ${field("\u6807\u7B7E\uFF08\u9017\u53F7\u5206\u9694\uFF09", "tags", current.tags.join(", "))}
        ${select("\u72B6\u6001", "status", statusOptions(), current.status)}
        <div class="field full"><label style="display:flex;gap:9px;align-items:center;font-weight:700;color:#3c5a62">
          <input type="checkbox" name="featured" style="width:auto" ${current.featured ? "checked" : ""}>
          \u5728\u9996\u9875\u300C\u7F16\u8F91\u7CBE\u9009\u300D\u63A8\u8350\u8FD9\u7BC7\u6587\u7AE0
        </label></div>
        ${field("\u53D1\u5E03\u65F6\u95F4\uFF08\u5317\u4EAC\u65F6\u95F4\uFF09", "publishedAt", datetimeLocalValue(current.publishedAt), "datetime-local")}
        ${field("\u5C01\u9762\u56FE URL\uFF08\u53EF\u9009\uFF09", "cover", current.cover, "url", 'placeholder="https://..."')}
        <p class="hint" style="grid-column:1/-1;margin:-6px 0 0">\u63D0\u793A\uFF1A\u53EF\u5728\u540E\u53F0\u300C\u56FE\u5E8A\u300D\u9875\u9762\u4E0A\u4F20\u56FE\u7247\u540E\u590D\u5236\u94FE\u63A5\u7C98\u8D34\u5230\u8FD9\u91CC\u3002</p>
        ${mdEditor("\u6B63\u6587\uFF08Markdown\uFF09", "content", current.content, 18, bedReady)}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">\u4FDD\u5B58\u6587\u7AE0</button>
      <a class="btn btn-ghost" href="/admin/posts">\u53D6\u6D88</a></p>
    </form></div>`;
  return adminLayout(settings, slug ? "\u7F16\u8F91\u6587\u7AE0" : "\u5199\u65B0\u6587\u7AE0", content, "posts", csrf);
}
__name(postEditor, "postEditor");
async function savePostRoute(form, env) {
  const oldSlug = String(form.get("id") || "").trim();
  const title = String(form.get("title") || "").trim() || "\u672A\u547D\u540D\u6587\u7AE0";
  const slug = normalizeSlug(String(form.get("slug") || ""), title);
  const postIndex = await getPostIndex(env, true);
  if (postIndex.some((item) => item.slug === slug && item.slug !== oldSlug)) {
    return redirect("/admin/posts?error=slug");
  }
  const post = {
    // 稳定 ID：改 slug 不漂移；旧表单未带 postId 时回退到原 slug。
    id: String(form.get("postId") || "").trim() || oldSlug || uid("post"),
    slug,
    title,
    excerpt: String(form.get("excerpt") || "").trim(),
    content: String(form.get("content") || ""),
    categoryId: String(form.get("categoryId") || ""),
    tags: splitTags(String(form.get("tags") || "")),
    status: form.get("status") === "draft" ? "draft" : "published",
    cover: String(form.get("cover") || "").trim(),
    publishedAt: toISO(String(form.get("publishedAt") || "")),
    updatedAt: nowISO(),
    featured: form.get("featured") === "on"
  };
  await savePost(env, post, oldSlug || void 0);
  await bumpVersion(env);
  return redirect("/admin/posts?saved=1");
}
__name(savePostRoute, "savePostRoute");
async function categoriesList(env, csrf, notice) {
  const settings = await getSettings(env);
  const [categories, posts] = await Promise.all([getCategoryIndex(env, true), getPostIndex(env, true)]);
  const rows = categories.map((category) => {
    const count = posts.filter((item) => item.categoryId === category.id).length;
    return `<tr><td><span class="pill" style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}">${escapeHtml(category.name)}</span><br><span class="hint">/${escapeHtml(category.slug)}</span></td>
        <td>${escapeHtml(category.description)}</td><td>${count} \u7BC7</td>
        <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/categories/${encodeURIComponent(category.slug)}/edit">\u7F16\u8F91</a>
        <form method="post" action="/admin/categories/${encodeURIComponent(category.slug)}/delete">${hidden("_dummy", "", csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="\u786E\u5B9A\u5220\u9664\u8FD9\u4E2A\u5206\u7C7B\u5417\uFF1F">\u5220\u9664</button></form></div></td></tr>`;
  }).join("");
  const content = `<div class="admin-card"><div class="section-head"><h2>\u5206\u7C7B\u7BA1\u7406</h2><a href="/admin/categories/new">\u65B0\u589E\u5206\u7C7B \u2192</a></div>
    <div class="table-wrap"><table><thead><tr><th>\u540D\u79F0</th><th>\u63CF\u8FF0</th><th>\u6587\u7AE0\u6570</th><th>\u64CD\u4F5C</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="hint">\u6682\u65E0\u5206\u7C7B</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, "\u5206\u7C7B\u7BA1\u7406", content, "categories", csrf, notice);
}
__name(categoriesList, "categoriesList");
async function categoryEditor(env, slug, csrf) {
  const settings = await getSettings(env);
  const category = slug ? await getCategory(env, slug, true) : null;
  if (slug && !category) return adminLayout(settings, "\u5206\u7C7B\u4E0D\u5B58\u5728", '<div class="admin-card"><h2>\u5206\u7C7B\u4E0D\u5B58\u5728</h2><p><a href="/admin/categories">\u8FD4\u56DE\u5206\u7C7B\u5217\u8868</a></p></div>', "categories", csrf);
  const current = category || {
    id: uid("cat"),
    name: "",
    slug: "",
    description: "",
    color: "#0fb6a4",
    createdAt: nowISO()
  };
  const content = `<div class="admin-card"><h2>${slug ? "\u7F16\u8F91\u5206\u7C7B" : "\u65B0\u589E\u5206\u7C7B"}</h2>
    <form method="post" action="/admin/categories">
      ${hidden("id", slug || "", csrf)}
      <input type="hidden" name="categoryId" value="${escapeHtml(current.id)}">
      <div class="form-grid">
        ${field("\u540D\u79F0", "name", current.name, "text", "required")}
        ${field("Slug\uFF08\u7559\u7A7A\u81EA\u52A8\u751F\u6210\uFF09", "slug", current.slug, "text", 'placeholder="tech"')}
        ${field("\u4E3B\u9898\u8272", "color", current.color, "text", 'placeholder="#0fb6a4"')}
        ${field("\u63CF\u8FF0", "description", current.description)}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">\u4FDD\u5B58\u5206\u7C7B</button><a class="btn btn-ghost" href="/admin/categories">\u53D6\u6D88</a></p>
    </form></div>`;
  return adminLayout(settings, slug ? "\u7F16\u8F91\u5206\u7C7B" : "\u65B0\u589E\u5206\u7C7B", content, "categories", csrf);
}
__name(categoryEditor, "categoryEditor");
async function saveCategoryRoute(form, env) {
  const oldSlug = String(form.get("id") || "").trim();
  const name = String(form.get("name") || "").trim() || "\u672A\u547D\u540D\u5206\u7C7B";
  const stableId = String(form.get("categoryId") || "").trim() || oldSlug || uid("cat");
  const slug = normalizeSlug(String(form.get("slug") || ""), name);
  const categoryIndex = await getCategoryIndex(env, true);
  if (categoryIndex.some((item) => item.slug === slug && item.slug !== oldSlug)) {
    return redirect("/admin/categories?error=slug");
  }
  const existing = oldSlug ? await getCategory(env, oldSlug, true) : null;
  const category = {
    id: stableId,
    name,
    slug,
    description: String(form.get("description") || "").trim(),
    color: normalizeColor(String(form.get("color") || "")),
    createdAt: existing?.createdAt || nowISO()
  };
  await saveCategory(env, category, oldSlug || void 0);
  await bumpVersion(env);
  return redirect("/admin/categories?saved=1");
}
__name(saveCategoryRoute, "saveCategoryRoute");
async function pagesList(env, csrf, notice) {
  const settings = await getSettings(env);
  const pages = await getPageIndex(env, true);
  const rows = pages.map(
    (page2) => `<tr><td><strong>${escapeHtml(page2.title)}</strong><br><span class="hint">/${escapeHtml(page2.slug)}</span></td>
      <td><span class="status ${page2.status}">${page2.status === "published" ? "\u5DF2\u53D1\u5E03" : "\u8349\u7A3F"}</span></td><td>${formatDateTime(page2.updatedAt)}</td>
      <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/pages/${encodeURIComponent(page2.slug)}/edit">\u7F16\u8F91</a>
      <form method="post" action="/admin/pages/${encodeURIComponent(page2.slug)}/delete">${hidden("_dummy", "", csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="\u786E\u5B9A\u5220\u9664\u8FD9\u4E2A\u9875\u9762\u5417\uFF1F">\u5220\u9664</button></form></div></td></tr>`
  ).join("");
  const content = `<div class="admin-card"><div class="section-head"><h2>\u9875\u9762\u7BA1\u7406</h2><a href="/admin/pages/new">\u65B0\u589E\u9875\u9762 \u2192</a></div>
    <div class="table-wrap"><table><thead><tr><th>\u6807\u9898</th><th>\u72B6\u6001</th><th>\u66F4\u65B0\u65F6\u95F4</th><th>\u64CD\u4F5C</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="hint">\u6682\u65E0\u9875\u9762</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, "\u9875\u9762\u7BA1\u7406", content, "pages", csrf, notice);
}
__name(pagesList, "pagesList");
async function pageEditor(env, slug, csrf) {
  const settings = await getSettings(env);
  const page2 = slug ? await getPage(env, slug, true) : null;
  if (slug && !page2) return adminLayout(settings, "\u9875\u9762\u4E0D\u5B58\u5728", '<div class="admin-card"><h2>\u9875\u9762\u4E0D\u5B58\u5728</h2><p><a href="/admin/pages">\u8FD4\u56DE\u9875\u9762\u5217\u8868</a></p></div>', "pages", csrf);
  const bedReady = imageBedStatus(settings.imageBed).ready;
  const current = page2 || {
    id: uid("page"),
    slug: "",
    title: "",
    content: "",
    status: "published",
    updatedAt: nowISO()
  };
  const content = `<div class="admin-card"><div class="section-head"><h2>${slug ? "\u7F16\u8F91\u9875\u9762" : "\u65B0\u589E\u9875\u9762"}</h2>${slug ? `<a href="/admin/preview/page/${encodeURIComponent(slug)}" target="_blank" rel="noopener">\u9884\u89C8 \u2192</a>` : ""}</div>
    <form method="post" action="/admin/pages">
      ${hidden("id", slug || "", csrf)}
      <input type="hidden" name="pageId" value="${escapeHtml(current.id)}">
      <div class="form-grid">
        ${field("\u6807\u9898", "title", current.title, "text", "required")}
        ${field("Slug\uFF08\u7559\u7A7A\u81EA\u52A8\u751F\u6210\uFF09", "slug", current.slug, "text", 'placeholder="about"')}
        ${select("\u72B6\u6001", "status", statusOptions(), current.status)}
      </div>
      ${mdEditor("\u6B63\u6587\uFF08Markdown\uFF09", "content", current.content, 16, bedReady)}
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">\u4FDD\u5B58\u9875\u9762</button><a class="btn btn-ghost" href="/admin/pages">\u53D6\u6D88</a></p>
    </form></div>`;
  return adminLayout(settings, slug ? "\u7F16\u8F91\u9875\u9762" : "\u65B0\u589E\u9875\u9762", content, "pages", csrf);
}
__name(pageEditor, "pageEditor");
async function savePageRoute(form, env) {
  const oldSlug = String(form.get("id") || "").trim();
  const title = String(form.get("title") || "").trim() || "\u672A\u547D\u540D\u9875\u9762";
  const slug = normalizeSlug(String(form.get("slug") || ""), title);
  const pageIndex = await getPageIndex(env, true);
  if (pageIndex.some((item) => item.slug === slug && item.slug !== oldSlug)) {
    return redirect("/admin/pages?error=slug");
  }
  const page2 = {
    // 稳定 ID：改 slug 不漂移；旧表单未带 pageId 时回退到原 slug。
    id: String(form.get("pageId") || "").trim() || oldSlug || uid("page"),
    slug,
    title,
    content: String(form.get("content") || ""),
    status: form.get("status") === "draft" ? "draft" : "published",
    updatedAt: nowISO()
  };
  await savePage(env, page2, oldSlug || void 0);
  await bumpVersion(env);
  return redirect("/admin/pages?saved=1");
}
__name(savePageRoute, "savePageRoute");
async function previewRoute(env, slug, kind, csrf) {
  const settings = await getSettings(env);
  const banner = '<div class="notice">\u9884\u89C8\u6A21\u5F0F\uFF1A\u8BFB\u53D6\u6700\u8FD1\u4E00\u6B21\u4FDD\u5B58\u7684\u5185\u5BB9\uFF0C\u8BBF\u5BA2\u770B\u4E0D\u5230\u8FD9\u4E2A\u9875\u9762\u3002</div>';
  if (kind === "post") {
    const [post, categories] = await Promise.all([getPost(env, slug, true), getCategoryIndex(env)]);
    if (!post) {
      return adminLayout(
        settings,
        "\u9884\u89C8\u5931\u8D25",
        '<div class="admin-card"><h2>\u6587\u7AE0\u4E0D\u5B58\u5728</h2><p><a href="/admin/posts">\u8FD4\u56DE\u6587\u7AE0\u5217\u8868</a></p></div>',
        "posts",
        csrf
      );
    }
    const category = categories.find((item) => item.id === post.categoryId);
    const hint = isPubliclyVisible(post) ? "" : '<p class="hint">\u8FD9\u7BC7\u6587\u7AE0\u5C1A\u672A\u516C\u5F00\uFF08\u8349\u7A3F\u6216\u5B9A\u65F6\u672A\u5230\uFF09\uFF0C\u524D\u53F0\u8BBF\u5BA2\u4E0D\u53EF\u89C1\u3002</p>';
    return adminLayout(
      settings,
      `\u9884\u89C8 \xB7 ${post.title}`,
      `${banner}${postArticleHtml({ post, category })}${hint}`,
      "posts",
      csrf
    );
  }
  const page2 = await getPage(env, slug, true);
  if (!page2) {
    return adminLayout(
      settings,
      "\u9884\u89C8\u5931\u8D25",
      '<div class="admin-card"><h2>\u9875\u9762\u4E0D\u5B58\u5728</h2><p><a href="/admin/pages">\u8FD4\u56DE\u9875\u9762\u5217\u8868</a></p></div>',
      "pages",
      csrf
    );
  }
  return adminLayout(settings, `\u9884\u89C8 \xB7 ${page2.title}`, `${banner}${pageArticleHtml(page2)}`, "pages", csrf);
}
__name(previewRoute, "previewRoute");
async function linksList(env, csrf, notice) {
  const settings = await getSettings(env);
  const links = sortLinks(await getLinkIndex(env, true));
  const rows = links.map(
    (link) => `<tr><td><strong>${escapeHtml(link.name)}</strong><br><span class="hint">${escapeHtml(link.url)}</span></td>
      <td>${escapeHtml(link.category || "\u53CB\u94FE")}</td><td>${link.order}</td>
      <td><span class="status ${link.status}">${link.status === "published" ? "\u5C55\u793A\u4E2D" : "\u9690\u85CF"}</span></td>
      <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/links/${encodeURIComponent(link.id)}/edit">\u7F16\u8F91</a>
      <form method="post" action="/admin/links/${encodeURIComponent(link.id)}/delete">${hidden("_dummy", "", csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="\u786E\u5B9A\u5220\u9664\u8FD9\u4E2A\u53CB\u94FE\u5417\uFF1F">\u5220\u9664</button></form></div></td></tr>`
  ).join("");
  const content = `<div class="admin-card"><div class="section-head"><h2>\u53CB\u94FE\u7BA1\u7406</h2><a href="/admin/links/new">\u6DFB\u52A0\u53CB\u94FE \u2192</a></div>
    <div class="table-wrap"><table><thead><tr><th>\u7AD9\u70B9</th><th>\u5206\u7EC4</th><th>\u6392\u5E8F</th><th>\u72B6\u6001</th><th>\u64CD\u4F5C</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="hint">\u6682\u65E0\u53CB\u94FE</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, "\u53CB\u94FE\u7BA1\u7406", content, "links", csrf, notice);
}
__name(linksList, "linksList");
async function linkEditor(env, id, csrf) {
  const settings = await getSettings(env);
  const links = await getLinkIndex(env, true);
  const existing = id ? links.find((item) => item.id === id) || null : null;
  if (id && !existing) return adminLayout(settings, "\u53CB\u94FE\u4E0D\u5B58\u5728", '<div class="admin-card"><h2>\u53CB\u94FE\u4E0D\u5B58\u5728</h2><p><a href="/admin/links">\u8FD4\u56DE\u53CB\u94FE\u5217\u8868</a></p></div>', "links", csrf);
  const current = existing || {
    id: uid("link"),
    name: "",
    url: "",
    description: "",
    avatar: "",
    category: "",
    order: links.length + 1,
    status: "published",
    createdAt: nowISO()
  };
  const content = `<div class="admin-card"><h2>${id ? "\u7F16\u8F91\u53CB\u94FE" : "\u6DFB\u52A0\u53CB\u94FE"}</h2>
    <form method="post" action="/admin/links">
      ${hidden("id", id || "", csrf)}
      <div class="form-grid">
        ${field("\u7AD9\u70B9\u540D\u79F0", "name", current.name, "text", "required")}
        ${field("\u7AD9\u70B9 URL", "url", current.url, "url", 'placeholder="https://..." required')}
        ${field("\u5934\u50CF URL\uFF08\u53EF\u9009\uFF09", "avatar", current.avatar, "url", 'placeholder="https://..."')}
        ${field("\u5206\u7EC4", "category", current.category, "text", 'placeholder="\u5DE5\u5177 / \u5B66\u4E60 / \u793E\u533A"')}
        ${field("\u6392\u5E8F\uFF08\u8D8A\u5C0F\u8D8A\u9760\u524D\uFF09", "order", current.order, "number", 'min="0"')}
        ${select("\u72B6\u6001", "status", statusOptions(), current.status)}
        ${field("\u63CF\u8FF0", "description", current.description)}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">\u4FDD\u5B58\u53CB\u94FE</button><a class="btn btn-ghost" href="/admin/links">\u53D6\u6D88</a></p>
    </form></div>`;
  return adminLayout(settings, id ? "\u7F16\u8F91\u53CB\u94FE" : "\u6DFB\u52A0\u53CB\u94FE", content, "links", csrf);
}
__name(linkEditor, "linkEditor");
async function saveLinkRoute(form, env) {
  const id = String(form.get("id") || "").trim() || uid("link");
  const existing = (await getLinkIndex(env)).find((item) => item.id === id) || null;
  const link = {
    id,
    name: String(form.get("name") || "").trim() || "\u672A\u547D\u540D\u53CB\u94FE",
    url: String(form.get("url") || "").trim(),
    description: String(form.get("description") || "").trim(),
    avatar: String(form.get("avatar") || "").trim(),
    category: String(form.get("category") || "").trim(),
    order: Number(form.get("order") || 0) || 0,
    status: form.get("status") === "draft" ? "draft" : "published",
    createdAt: existing?.createdAt || nowISO()
  };
  await saveLink(env, link);
  await bumpVersion(env);
  return redirect("/admin/links?saved=1");
}
__name(saveLinkRoute, "saveLinkRoute");
async function settingsPage(env, csrf, notice) {
  const settings = await getSettings(env, true);
  const navText = settings.nav.map((item) => `${item.label}|${item.href}`).join("\n");
  const comments = settings.comments;
  const bed = settings.imageBed;
  const content = `<div class="admin-card"><h2>\u7AD9\u70B9\u8BBE\u7F6E</h2>
    <form method="post" action="/admin/settings">
      ${hidden("_dummy", "", csrf)}
      <div class="form-grid">
        ${field("\u7AD9\u70B9\u540D\u79F0", "name", settings.name, "text", "required")}
        ${field("\u7AD9\u70B9 URL", "url", settings.url, "url", 'placeholder="https://blog.example.com"')}
        ${field("\u7AD9\u70B9\u63CF\u8FF0", "description", settings.description)}
      </div>
      ${textarea("\u81EA\u5B9A\u4E49\u5BFC\u822A\uFF08\u6BCF\u884C\u4E00\u6761\uFF1A\u540D\u79F0|\u94FE\u63A5\uFF09", "nav", navText, 6)}
      ${textarea("\u9875\u811A\u6587\u5B57", "footer", settings.footer, 3)}

      <h2 style="margin-top:28px">\u56FE\u6807 \xB7 \u5206\u4EAB\u56FE \xB7 \u5206\u4EAB\u6309\u94AE</h2>
      <p class="hint" style="margin-bottom:14px">\u7559\u7A7A\u65F6\u4F7F\u7528\u5185\u7F6E\u9ED8\u8BA4\uFF1ASVG \u7AD9\u70B9\u56FE\u6807 / \u81EA\u52A8\u751F\u6210\u7684\u9ED8\u8BA4\u5206\u4EAB\u56FE\u3002\u81EA\u5B9A\u4E49\u5730\u5740\u8BF7\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002</p>
      <div class="form-grid">
        ${field("Favicon \u56FE\u6807 URL\uFF08\u53EF\u9009\uFF09", "favicon", settings.favicon, "url", 'placeholder="\u7559\u7A7A\u4F7F\u7528\u5185\u7F6E /favicon.svg"')}
        ${field("\u9ED8\u8BA4 OG \u5206\u4EAB\u56FE URL\uFF08\u53EF\u9009\uFF09", "ogImage", settings.ogImage, "url", 'placeholder="\u7559\u7A7A\u4F7F\u7528\u5185\u7F6E /og-default.png\uFF081200x630\uFF09"')}
      </div>
      <div class="field full" style="margin-top:6px">
        <label style="display:flex;gap:9px;align-items:center;font-weight:700;color:#3c5a62">
          <input type="checkbox" name="shareEnabled" style="width:auto" ${settings.share.enabled ? "checked" : ""}>
          \u5728\u6587\u7AE0\u8BE6\u60C5\u9875\u663E\u793A\u5206\u4EAB\u6309\u94AE
        </label>
        <span class="hint">\u5305\u542B\u590D\u5236\u94FE\u63A5\u3001\u5FAE\u4FE1\u626B\u7801\u3001\u5FAE\u535A\u3001QQ\u3001X / Twitter\u3001Telegram \u4E0E\u7CFB\u7EDF\u5206\u4EAB\u3002\u4E8C\u7EF4\u7801\u7531 Worker \u670D\u52A1\u7AEF\u672C\u5730\u751F\u6210\uFF0C\u4E0D\u4F9D\u8D56\u7B2C\u4E09\u65B9\u670D\u52A1\u3002</span>
      </div>

      <h2 style="margin-top:28px">\u8BC4\u8BBA\u96C6\u6210</h2>
      <p class="hint" style="margin-bottom:14px">\u9009\u62E9\u8BC4\u8BBA\u670D\u52A1\u5546\u5E76\u586B\u5199\u914D\u7F6E\uFF0C\u6587\u7AE0\u8BE6\u60C5\u9875\u4F1A\u81EA\u52A8\u6E32\u67D3\u8BC4\u8BBA\u533A\u3002</p>
      <div class="form-grid">
        ${select("\u8BC4\u8BBA\u670D\u52A1\u5546", "commentsProvider", [
    { value: "none", label: "\u4E0D\u542F\u7528" },
    { value: "giscus", label: "Giscus\uFF08GitHub Discussions\uFF09" },
    { value: "twikoo", label: "Twikoo" },
    { value: "waline", label: "Waline" },
    { value: "custom", label: "\u81EA\u5B9A\u4E49\u5D4C\u5165\u4EE3\u7801" }
  ], comments.provider)}
        ${field("Giscus \u4ED3\u5E93\uFF08owner/repo\uFF09", "giscusRepo", comments.giscusRepo, "text", 'placeholder="owner/repo"')}
        ${field("Giscus Repo ID", "giscusRepoId", comments.giscusRepoId, "text")}
        ${field("Giscus \u5206\u7C7B ID", "giscusCategoryId", comments.giscusCategoryId, "text")}
        ${field("Giscus \u5206\u7C7B\u540D", "giscusCategory", comments.giscusCategory, "text")}
        ${field("Twikoo \u670D\u52A1\u7AEF\u5730\u5740", "twikooUrl", comments.twikooUrl, "url", 'placeholder="https://twikoo.example.com"')}
        ${field("Waline \u670D\u52A1\u7AEF\u5730\u5740", "walineUrl", comments.walineUrl, "url", 'placeholder="https://waline.example.com"')}
      </div>
      ${textarea("\u81EA\u5B9A\u4E49\u8BC4\u8BBA\u5D4C\u5165\u4EE3\u7801", "customCommentsHtml", comments.customHtml, 5)}

      <h2 style="margin-top:28px">\u5916\u90E8\u56FE\u5E8A</h2>
      <p class="hint" style="margin-bottom:14px">\u914D\u7F6E\u540E\u53EF\u5728\u300C\u56FE\u5E8A\u300D\u9875\u9762\u5728\u7EBF\u4E0A\u4F20\u56FE\u7247\uFF0C\u94FE\u63A5\u81EA\u52A8\u8BB0\u5F55\uFF0C\u53EF\u76F4\u63A5\u7C98\u8D34\u5230\u6587\u7AE0\u3002</p>
      <div class="form-grid">
        ${select("\u56FE\u5E8A\u670D\u52A1\u5546", "imageBedProvider", [
    { value: "none", label: "\u4E0D\u542F\u7528" },
    { value: "smms", label: "SM.MS" },
    { value: "telegraph", label: "Telegraph" },
    { value: "custom", label: "\u81EA\u5B9A\u4E49\u4E0A\u4F20 API" }
  ], bed.provider)}
        ${field("API Token / \u51ED\u8BC1", "imageBedToken", bed.token, "password", 'placeholder="\u5728\u56FE\u5E8A\u670D\u52A1\u5546\u540E\u53F0\u83B7\u53D6"')}
        ${field("\u81EA\u5B9A\u4E49\u4E0A\u4F20 API \u5730\u5740", "imageBedApiUrl", bed.apiUrl, "url", 'placeholder="https://api.example.com/upload"')}
        ${field("\u81EA\u5B9A\u4E49 API \u6587\u4EF6\u5B57\u6BB5\u540D", "imageBedFileField", bed.fileField, "text", 'placeholder="file"')}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">\u4FDD\u5B58\u8BBE\u7F6E</button></p>
    </form></div>`;
  return adminLayout(settings, "\u7AD9\u70B9\u8BBE\u7F6E", content, "settings", csrf, notice);
}
__name(settingsPage, "settingsPage");
async function mediaPage(env, csrf, notice) {
  const settings = await getSettings(env, true);
  const bed = settings.imageBed;
  const records = await getMediaIndex(env, true);
  const status = imageBedStatus(bed);
  const configCard = `<div class="admin-card"><h2>\u5916\u90E8\u56FE\u5E8A</h2>
    <p>\u5F53\u524D\u670D\u52A1\u5546\uFF1A<strong>${escapeHtml(status.label)}</strong>${status.ready ? '<span class="status published">\u53EF\u7528</span>' : '<span class="status draft">\u672A\u5C31\u7EEA</span>'}</p>
    ${status.hint ? `<p class="hint">${escapeHtml(status.hint)}</p>` : ""}
    <p><a class="btn btn-ghost btn-small" href="/admin/settings">\u524D\u5F80\u7AD9\u70B9\u8BBE\u7F6E\u914D\u7F6E\u56FE\u5E8A \u2192</a></p></div>`;
  const uploadCard = status.ready ? `<div class="admin-card"><h2>\u4E0A\u4F20\u56FE\u7247</h2>
      <form method="post" action="/admin/media/upload" enctype="multipart/form-data">
        ${hidden("_dummy", "", csrf)}
        <div class="field full"><label for="f-file">\u9009\u62E9\u56FE\u7247\uFF08\u2264 10MB\uFF0Cjpg / png / gif / webp / avif / svg\uFF09</label>
        <input id="f-file" name="file" type="file" accept="image/*" required></div>
        <p style="margin-top:16px"><button class="btn btn-primary" type="submit">\u4E0A\u4F20\u5230 ${escapeHtml(status.label)}</button></p>
      </form>
      <p class="hint" style="margin-top:10px">\u4E0A\u4F20\u7531 Worker \u4EE3\u7406\u5B8C\u6210\uFF0CToken \u4E0D\u4F1A\u66B4\u9732\u7ED9\u6D4F\u89C8\u5668\u3002</p></div>` : "";
  const rows = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(
    (record) => `<tr>
        <td><img src="${escapeHtml(record.url)}" alt="${escapeHtml(record.name)}" loading="lazy" style="width:72px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--line)"></td>
        <td><strong>${escapeHtml(record.name)}</strong><br><span class="hint">${escapeHtml(record.url)}</span></td>
        <td>${escapeHtml(providerLabel(record.provider))}</td>
        <td>${formatDateTime(record.createdAt)}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-small" type="button" data-copy="${escapeHtml(record.url)}">\u590D\u5236\u94FE\u63A5</button>
          <form method="post" action="/admin/media/${encodeURIComponent(record.id)}/delete">${hidden("_dummy", "", csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="${record.deleteHash ? "\u5C06\u540C\u65F6\u4ECE\u56FE\u5E8A\u5220\u9664\u8BE5\u56FE\u7247\uFF0C\u786E\u5B9A\u5417\uFF1F" : "\u4EC5\u5220\u9664\u672C\u5730\u4E0A\u4F20\u8BB0\u5F55\uFF0C\u56FE\u5E8A\u4E0A\u7684\u6587\u4EF6\u4E0D\u4F1A\u88AB\u5220\u9664\uFF0C\u786E\u5B9A\u5417\uFF1F"}">\u5220\u9664</button></form>
        </div></td></tr>`
  ).join("");
  const listCard = `<div class="admin-card"><div class="section-head"><h2>\u4E0A\u4F20\u8BB0\u5F55</h2><span class="hint">\u5171 ${records.length} \u5F20</span></div>
    <div class="table-wrap"><table><thead><tr><th>\u9884\u89C8</th><th>\u6587\u4EF6 / \u94FE\u63A5</th><th>\u6765\u6E90</th><th>\u65F6\u95F4</th><th>\u64CD\u4F5C</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="hint">\u8FD8\u6CA1\u6709\u4E0A\u4F20\u8BB0\u5F55\u3002</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, "\u56FE\u5E8A\u7BA1\u7406", `${configCard}${uploadCard}${listCard}`, "media", csrf, notice);
}
__name(mediaPage, "mediaPage");
async function mediaUploadRoute(form, env, url) {
  const settings = await getSettings(env, true);
  const status = imageBedStatus(settings.imageBed);
  const wantsJson = url.searchParams.has("json");
  const fail = /* @__PURE__ */ __name((code, message) => wantsJson ? jsonResponse({ ok: false, message }, 400) : redirect(`/admin/media?error=${code}`), "fail");
  if (!status.ready) return fail("upload", "\u5C1A\u672A\u914D\u7F6E\u56FE\u5E8A\uFF0C\u8BF7\u5148\u5230\u300C\u7AD9\u70B9\u8BBE\u7F6E\u300D\u542F\u7528\u5916\u90E8\u56FE\u5E8A\u3002");
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return fail("badtype", "\u8BF7\u9009\u62E9\u56FE\u7247\u6587\u4EF6\u3002");
  if (file.size > MAX_UPLOAD_BYTES) return fail("toobig", "\u56FE\u7247\u5927\u5C0F\u8D85\u8FC7 10MB \u9650\u5236\u3002");
  const result = await uploadToImageBed(settings.imageBed, file);
  if ("message" in result) {
    console.error("[qingyu-blog media] upload failed:", result.message);
    return fail(
      result.code === "too_large" ? "toobig" : result.code === "bad_type" ? "badtype" : "upload",
      result.message
    );
  }
  const record = {
    id: uid("media"),
    url: result.url,
    name: file.name || "image",
    provider: settings.imageBed.provider,
    size: file.size,
    deleteHash: result.deleteHash,
    createdAt: nowISO()
  };
  await saveMediaRecord(env, record);
  return wantsJson ? jsonResponse({ ok: true, url: record.url, name: record.name }) : redirect("/admin/media?uploaded=1");
}
__name(mediaUploadRoute, "mediaUploadRoute");
async function mediaDeleteRoute(id, env) {
  const settings = await getSettings(env, true);
  const records = await getMediaIndex(env, true);
  const record = records.find((item) => item.id === id);
  if (!record) return redirect("/admin/media?deleted=1");
  if (record.deleteHash) {
    await deleteRemoteImage(record.provider, settings.imageBed, record.deleteHash);
  }
  await deleteMediaRecord(env, id);
  return redirect("/admin/media?deleted=1");
}
__name(mediaDeleteRoute, "mediaDeleteRoute");
async function routeAdmin(request, env, path, url) {
  const settings = await getSettings(env);
  if (path === "/admin/login") return loginRoute(request, env, url, settings);
  const session = await readSession(request, env);
  if (!session) {
    return redirect(`/admin/login?next=${encodeURIComponent(path + url.search)}`);
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (request.method === "POST" && Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES + 1024 * 1024) {
    return textResponse("\u8BF7\u6C42\u4F53\u8FC7\u5927\uFF08\u4E0A\u9650 11MB\uFF09\u3002", 413);
  }
  const csrf = await csrfToken(env, session);
  let form = null;
  if (request.method === "POST") {
    try {
      form = await request.formData();
    } catch {
      return textResponse("\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5\u3002", 400);
    }
  }
  if (form && !timingSafeEqual(String(form.get("_csrf") || ""), csrf)) {
    return textResponse("CSRF \u9A8C\u8BC1\u5931\u8D25\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5\u3002", 403);
  }
  const notice = noticeFrom(url);
  if (path === "/admin/logout" && request.method === "POST") {
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/admin/login",
        "Set-Cookie": expiredCookieHeader(request),
        "Cache-Control": "no-store"
      }
    });
  }
  if (path === "/admin/seed" && request.method === "POST") {
    await seedDemoContent(env);
    return redirect("/admin?seeded=1");
  }
  if (path === "/admin/export" && request.method === "POST") return exportRoute(env);
  let match = path.match(/^\/admin\/preview\/post\/([^/]+)$/);
  if (match && request.method === "GET") return previewRoute(env, match[1], "post", csrf);
  match = path.match(/^\/admin\/preview\/page\/([^/]+)$/);
  if (match && request.method === "GET") return previewRoute(env, match[1], "page", csrf);
  if (path === "/admin" || path === "/admin/") {
    if (request.method !== "GET") return textResponse("Method Not Allowed", 405);
    return dashboard(env, csrf, notice);
  }
  if (path === "/admin/posts") {
    if (request.method === "GET") return postsList(env, csrf, notice);
    if (request.method === "POST" && form) return savePostRoute(form, env);
  }
  if (path === "/admin/posts/new" && request.method === "GET") return postEditor(env, null, csrf);
  match = path.match(/^\/admin\/posts\/([^/]+)\/edit$/);
  if (match && request.method === "GET") return postEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/posts\/([^/]+)\/delete$/);
  if (match && request.method === "POST") {
    await deletePost(env, match[1]);
    await bumpVersion(env);
    return redirect("/admin/posts?deleted=1");
  }
  if (path === "/admin/categories") {
    if (request.method === "GET") return categoriesList(env, csrf, notice);
    if (request.method === "POST" && form) return saveCategoryRoute(form, env);
  }
  if (path === "/admin/categories/new" && request.method === "GET") return categoryEditor(env, null, csrf);
  match = path.match(/^\/admin\/categories\/([^/]+)\/edit$/);
  if (match && request.method === "GET") return categoryEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/categories\/([^/]+)\/delete$/);
  if (match && request.method === "POST") {
    await deleteCategory(env, match[1]);
    await bumpVersion(env);
    return redirect("/admin/categories?deleted=1");
  }
  if (path === "/admin/pages") {
    if (request.method === "GET") return pagesList(env, csrf, notice);
    if (request.method === "POST" && form) return savePageRoute(form, env);
  }
  if (path === "/admin/pages/new" && request.method === "GET") return pageEditor(env, null, csrf);
  match = path.match(/^\/admin\/pages\/([^/]+)\/edit$/);
  if (match && request.method === "GET") return pageEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/pages\/([^/]+)\/delete$/);
  if (match && request.method === "POST") {
    await deletePage(env, match[1]);
    await bumpVersion(env);
    return redirect("/admin/pages?deleted=1");
  }
  if (path === "/admin/links") {
    if (request.method === "GET") return linksList(env, csrf, notice);
    if (request.method === "POST" && form) return saveLinkRoute(form, env);
  }
  if (path === "/admin/links/new" && request.method === "GET") return linkEditor(env, null, csrf);
  match = path.match(/^\/admin\/links\/([^/]+)\/edit$/);
  if (match && request.method === "GET") return linkEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/links\/([^/]+)\/delete$/);
  if (match && request.method === "POST") {
    await deleteLink(env, match[1]);
    await bumpVersion(env);
    return redirect("/admin/links?deleted=1");
  }
  if (path === "/admin/settings") {
    if (request.method === "GET") return settingsPage(env, csrf, notice);
    if (request.method === "POST" && form) {
      const rawUrl = String(form.get("url") || "").trim().replace(/\/+$/g, "");
      if (rawUrl && !/^https?:\/\//i.test(rawUrl)) {
        return redirect("/admin/settings?error=url");
      }
      const comments = parseComments(form);
      if ("error" in comments) return redirect(`/admin/settings?error=${comments.error}`);
      const imageBed = parseImageBed(form, settings.imageBed);
      if ("error" in imageBed) return redirect(`/admin/settings?error=${imageBed.error}`);
      const favicon = String(form.get("favicon") || "").trim();
      const ogImage = String(form.get("ogImage") || "").trim();
      if (favicon && !/^https?:\/\//i.test(favicon) || ogImage && !/^https?:\/\//i.test(ogImage)) {
        return redirect("/admin/settings?error=icon_url");
      }
      await updateSettings(env, (current) => ({
        ...current,
        name: String(form.get("name") || "").trim() || current.name,
        url: rawUrl,
        description: String(form.get("description") || "").trim(),
        footer: String(form.get("footer") || "").trim(),
        nav: parseNav(String(form.get("nav") || "")),
        favicon,
        ogImage,
        share: { enabled: form.get("shareEnabled") === "on" },
        comments,
        imageBed,
        version: current.version + 1
      }));
      return redirect("/admin/settings?saved=1");
    }
  }
  if (path === "/admin/media" && request.method === "GET") return mediaPage(env, csrf, notice);
  if (path === "/admin/media/upload" && request.method === "POST" && form) {
    return mediaUploadRoute(form, env, url);
  }
  match = path.match(/^\/admin\/media\/([^/]+)\/delete$/);
  if (match && request.method === "POST") return mediaDeleteRoute(match[1], env);
  return htmlResponse(layout(settings, "\u672A\u627E\u5230", '<div class="empty"><h2>\u540E\u53F0\u9875\u9762\u4E0D\u5B58\u5728</h2><p><a href="/admin">\u8FD4\u56DE\u6982\u89C8</a></p></div>'), 404);
}
__name(routeAdmin, "routeAdmin");
async function handleAdmin(request, env, path, url) {
  return routeAdmin(request, env, path, url);
}
__name(handleAdmin, "handleAdmin");

// src/assets.ts
var FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0fb6a4"/><stop offset="1" stop-color="#5b8cff"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><circle cx="24" cy="23" r="10" fill="#fff" opacity=".92"/><rect x="20" y="40" width="30" height="9" rx="4.5" fill="#fff" opacity=".65" transform="rotate(-14 35 44.5)"/></svg>`;
var APPLE_TOUCH_ICON_PNG_BASE64 = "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";
var OG_DEFAULT_PNG_BASE64 = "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";
function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
__name(base64ToBytes, "base64ToBytes");

// src/comments.ts
function inlineJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
__name(inlineJson, "inlineJson");
function renderComments(settings) {
  const config = settings.comments;
  if (!config || config.provider === "none") return "";
  let embed = "";
  if (config.provider === "giscus") {
    if (!config.giscusRepo.trim() || !config.giscusRepoId.trim() || !config.giscusCategoryId.trim()) {
      return "";
    }
    embed = `<div class="giscus-wrap"><script src="https://giscus.app/client.js"
      data-repo="${escapeHtml(config.giscusRepo.trim())}"
      data-repo-id="${escapeHtml(config.giscusRepoId.trim())}"
      data-category="${escapeHtml(config.giscusCategory.trim() || "Announcements")}"
      data-category-id="${escapeHtml(config.giscusCategoryId.trim())}"
      data-mapping="pathname"
      data-strict="0"
      data-reactions-enabled="1"
      data-emit-metadata="0"
      data-input-position="top"
      data-theme="light"
      data-lang="zh-CN"
      data-loading="lazy"
      crossorigin="anonymous"
      async><\/script></div>`;
  } else if (config.provider === "twikoo") {
    const url = config.twikooUrl.trim();
    if (!/^https?:\/\//i.test(url)) return "";
    embed = `<div id="tcomment"></div>
      <script src="https://cdn.jsdelivr.net/npm/twikoo@1.6.39/dist/twikoo.min.js"><\/script>
      <script>twikoo.init({ envId: ${inlineJson(url)}, el: '#tcomment', lang: 'zh-CN' });<\/script>`;
  } else if (config.provider === "waline") {
    const url = config.walineUrl.trim();
    if (!/^https?:\/\//i.test(url)) return "";
    embed = `<div id="waline"></div>
      <link rel="stylesheet" href="https://unpkg.com/@waline/client@3/dist/waline.css">
      <script type="module">
        import { init } from 'https://unpkg.com/@waline/client@3/dist/waline.js';
        init({ el: '#waline', serverURL: ${inlineJson(url)}, lang: 'zh-CN', emoji: false });
      <\/script>`;
  } else if (config.provider === "custom") {
    if (!config.customHtml.trim()) return "";
    embed = config.customHtml;
  }
  return `<section class="comments"><h2>\u8BC4\u8BBA</h2>${embed}</section>`;
}
__name(renderComments, "renderComments");

// src/index.ts
var PUBLIC_CACHE = "public, max-age=60, s-maxage=3600, stale-while-revalidate=300";
var ASSET_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
function pngResponse(base64) {
  return new Response(base64ToBytes(base64), {
    headers: { "Content-Type": "image/png", "Cache-Control": ASSET_CACHE }
  });
}
__name(pngResponse, "pngResponse");
function staticAssetRoute(path) {
  if (path === "/favicon.svg") {
    return new Response(FAVICON_SVG, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": ASSET_CACHE
      }
    });
  }
  if (path === "/favicon.ico") {
    return new Response(null, {
      status: 302,
      headers: { Location: "/favicon.svg", "Cache-Control": ASSET_CACHE }
    });
  }
  if (path === "/og-default.png") return pngResponse(OG_DEFAULT_PNG_BASE64);
  if (path === "/apple-touch-icon.png") return pngResponse(APPLE_TOUCH_ICON_PNG_BASE64);
  return null;
}
__name(staticAssetRoute, "staticAssetRoute");
function page(body, status = 200, headers = {}) {
  return htmlResponse(body, status, { "Cache-Control": PUBLIC_CACHE, ...headers });
}
__name(page, "page");
function notFound(settings, origin) {
  return page(notFoundPage(settings, origin), 404, { "Cache-Control": "no-store" });
}
__name(notFound, "notFound");
function hero(settings) {
  return `<section class="hero"><div class="wrap hero-grid">
    <div>
      <span class="eyebrow">\u6E05\u65B0\u8BB0\u5F55 \xB7 \u968F\u65F6\u53D1\u5E03</span>
      <h1>\u628A\u60F3\u6CD5\u5199\u5728<span>\u9752\u5C7F</span>\u4E0A</h1>
      <p class="lead">${escapeHtml(settings.description)}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/posts">\u5F00\u59CB\u9605\u8BFB</a>
        <a class="btn btn-ghost" href="/admin">\u8FDB\u5165\u540E\u53F0</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <span class="art-orb"></span>
      <span class="art-orb small"></span>
      <div class="art-note">
        <span class="art-quote">\u201C</span>
        <p>\u6162\u4E00\u70B9\uFF0C\u628A\u65E5\u5B50\u8FC7\u6210\u81EA\u5DF1\u559C\u6B22\u7684\u6837\u5B50\u3002\u5199\u5B57\u3001\u8BFB\u4E66\uFF0C\u7559\u4E00\u70B9\u7A7A\u767D\u7ED9\u98CE\u3002</p>
        <span class="art-sign">\u2014 ${escapeHtml(settings.name)}</span>
      </div>
    </div>
  </div></section>`;
}
__name(hero, "hero");
async function homeRoute(env, settings, url) {
  const [postIndex, categories, links] = await Promise.all([
    getPostIndex(env),
    getCategoryIndex(env),
    getLinkIndex(env)
  ]);
  const posts = sortPosts(postIndex.filter((item) => isPubliclyVisible(item)));
  const featured = posts.find((item) => item.featured) || posts[0];
  const rest = posts.filter((item) => item.slug !== featured?.slug).slice(0, 6);
  const categoryCards = categories.slice(0, 8).map((category) => {
    const count = posts.filter((post) => post.categoryId === category.id).length;
    return `<a class="category-chip" href="/categories/${encodeURIComponent(category.slug)}"><strong>${escapeHtml(category.name)}</strong><span>${count} \u7BC7\u6587\u7AE0</span></a>`;
  }).join("");
  const linkCards = sortLinks(links.filter((item) => item.status === "published")).slice(0, 3).map(
    (link) => safeLinkCard({
      name: link.name,
      url: link.url,
      description: link.description,
      avatar: link.avatar,
      category: link.category
    })
  ).join("");
  const featuredHtml = featured ? `<section class="section wrap">${sectionHead("\u6700\u65B0\u6587\u7AE0", "\u6700\u8FD1\u5199\u4E0B\u7684\u4E00\u4E9B\u5185\u5BB9", "/posts")}
        <div class="card featured">
          <div><span class="pill">\u7F16\u8F91\u7CBE\u9009</span><h3>${escapeHtml(featured.title)}</h3><p>${escapeHtml(featured.excerpt)}</p><a class="btn btn-primary btn-small" href="/posts/${encodeURIComponent(featured.slug)}">\u9605\u8BFB\u5168\u6587 \u2192</a></div>
          <div class="featured-visual"><span>\u9752</span></div>
        </div>
        ${rest.length ? `<div class="grid grid-3" style="margin-top:20px">${rest.map((item) => postCard(item, categories)).join("")}</div>` : ""}
      </section>` : `<section class="section wrap"><div class="empty"><h2>\u8FD8\u6CA1\u6709\u6587\u7AE0</h2><p>\u767B\u5F55\u540E\u53F0\u5199\u4E0B\u7B2C\u4E00\u7BC7\uFF0C\u6216\u5728\u6982\u89C8\u9875\u521D\u59CB\u5316\u793A\u4F8B\u5185\u5BB9\u3002</p><a class="btn btn-primary" href="/admin">\u8FDB\u5165\u540E\u53F0</a></div></section>`;
  const body = `${hero(settings)}
    ${featuredHtml}
    <section class="section wrap">${sectionHead("\u6587\u7AE0\u5206\u7C7B", "\u6309\u4E3B\u9898\u5FEB\u901F\u627E\u5230\u60F3\u770B\u7684\u5185\u5BB9", "/categories")}<div class="category-strip">${categoryCards || '<span class="hint">\u6682\u65E0\u5206\u7C7B</span>'}</div></section>
    <section class="section wrap">${sectionHead("\u53CB\u60C5\u94FE\u63A5", "\u4E00\u4E9B\u503C\u5F97\u901B\u901B\u7684\u5730\u65B9", "/links")}<div class="link-grid">${linkCards || '<span class="hint">\u6682\u65E0\u53CB\u94FE</span>'}</div></section>`;
  return page(layout(settings, "\u9996\u9875", body, { description: settings.description, active: "home", origin: url.origin }));
}
__name(homeRoute, "homeRoute");
async function postsRoute(env, settings, url) {
  const [postIndex, categories] = await Promise.all([getPostIndex(env), getCategoryIndex(env)]);
  const posts = sortPosts(postIndex.filter((item) => isPubliclyVisible(item)));
  const perPage = 9;
  const totalPages = Math.max(1, Math.ceil(posts.length / perPage));
  const requested = Number(url.searchParams.get("page") || 1);
  const current = Number.isFinite(requested) ? Math.min(Math.max(1, Math.floor(requested)), totalPages) : 1;
  const slice = posts.slice((current - 1) * perPage, current * perPage);
  const body = `<section class="section wrap">
    ${sectionHead("\u5168\u90E8\u6587\u7AE0", `\u5171 ${posts.length} \u7BC7\uFF0C\u6309\u65F6\u95F4\u5012\u5E8F\u6392\u5217`)}
    <div class="grid grid-3">${slice.map((post) => postCard(post, categories)).join("") || '<div class="empty"><h2>\u8FD8\u6CA1\u6709\u6587\u7AE0</h2></div>'}</div>
    ${pagination(current, totalPages, "/posts")}
  </section>`;
  return page(layout(settings, "\u6587\u7AE0", body, { description: settings.description, active: "posts", origin: url.origin, canonicalPath: "/posts" }));
}
__name(postsRoute, "postsRoute");
async function postDetailRoute(env, settings, slug, url) {
  const [post, postIndex, categories] = await Promise.all([
    getPost(env, slug),
    getPostIndex(env),
    getCategoryIndex(env)
  ]);
  if (!post || !isPubliclyVisible(post)) return notFound(settings, url.origin);
  const category = categories.find((item) => item.id === post.categoryId);
  const related = sortPosts(
    postIndex.filter(
      (item) => isPubliclyVisible(item) && item.categoryId === post.categoryId && item.slug !== slug
    )
  ).slice(0, 3);
  const base = siteBaseUrl(settings.url, url.origin);
  const postUrl = `${base}/posts/${encodeURIComponent(slug)}`;
  const shareHtml = settings.share.enabled ? shareBar(postUrl, `${post.title} \xB7 ${settings.name}`) : "";
  const body = `${postArticleHtml({ post, category, share: shareHtml })}
  ${renderComments(settings)}
  ${related.length ? `<section class="section wrap">${sectionHead("\u76F8\u5173\u6587\u7AE0", "\u7EE7\u7EED\u8BFB\u70B9\u522B\u7684", "/posts")}<div class="grid grid-3">${related.map((item) => postCard(item, categories)).join("")}</div></section>` : ""}`;
  return page(layout(settings, post.title, body, {
    description: post.excerpt || settings.description,
    active: "post",
    origin: url.origin,
    canonicalPath: `/posts/${encodeURIComponent(slug)}`,
    og: {
      type: "article",
      image: post.cover || void 0,
      url: postUrl,
      publishedTime: post.publishedAt,
      tags: post.tags
    }
  }));
}
__name(postDetailRoute, "postDetailRoute");
async function categoriesRoute(env, settings, url) {
  const [categories, posts] = await Promise.all([getCategoryIndex(env), getPostIndex(env)]);
  const body = `<section class="section wrap">
    ${sectionHead("\u6587\u7AE0\u5206\u7C7B", "\u6309\u4E3B\u9898\u6D4F\u89C8\u5168\u90E8\u5185\u5BB9")}
    <div class="grid grid-3">${categories.map((category) => {
    const count = posts.filter((item) => isPubliclyVisible(item) && item.categoryId === category.id).length;
    return `<a class="card post-card" href="/categories/${encodeURIComponent(category.slug)}"><div class="card-top"><span class="pill" style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}">\u5206\u7C7B</span><span>${count} \u7BC7</span></div><h3>${escapeHtml(category.name)}</h3><p>${escapeHtml(category.description || "\u6682\u65E0\u63CF\u8FF0")}</p><span class="read-more">\u67E5\u770B\u6587\u7AE0 \u2192</span></a>`;
  }).join("") || '<div class="empty"><h2>\u6682\u65E0\u5206\u7C7B</h2></div>'}</div>
  </section>`;
  return page(layout(settings, "\u5206\u7C7B", body, { active: "categories", origin: url.origin, canonicalPath: "/categories" }));
}
__name(categoriesRoute, "categoriesRoute");
async function categoryDetailRoute(env, settings, slug, url) {
  const [categories, posts] = await Promise.all([getCategoryIndex(env), getPostIndex(env)]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) return notFound(settings, url.origin);
  const list = sortPosts(posts.filter((item) => isPubliclyVisible(item) && item.categoryId === category.id));
  const body = `<section class="section wrap">
    ${sectionHead(category.name, category.description || "\u8FD9\u4E2A\u5206\u7C7B\u4E0B\u7684\u5168\u90E8\u6587\u7AE0", "/categories", "\u6240\u6709\u5206\u7C7B")}
    <div class="grid grid-3">${list.map((item) => postCard(item, categories)).join("") || '<div class="empty"><h2>\u8FD9\u4E2A\u5206\u7C7B\u8FD8\u6CA1\u6709\u6587\u7AE0</h2></div>'}</div>
  </section>`;
  return page(layout(settings, category.name, body, { description: category.description, active: "categories", origin: url.origin, canonicalPath: `/categories/${encodeURIComponent(slug)}` }));
}
__name(categoryDetailRoute, "categoryDetailRoute");
async function pagesRoute(env, settings, url) {
  const pages = await getPageIndex(env);
  const list = pages.filter((item) => isPubliclyVisible(item));
  const body = `<section class="section wrap">
    ${sectionHead("\u72EC\u7ACB\u9875\u9762", "\u5173\u4E8E\u3001\u9879\u76EE\u4E0E\u66F4\u591A\u5185\u5BB9")}
    <div class="grid grid-3">${list.map((item) => `<a class="card post-card" href="/pages/${encodeURIComponent(item.slug)}"><div class="card-top"><span class="pill">\u9875\u9762</span><span>${formatDate(item.updatedAt)}</span></div><h3>${escapeHtml(item.title)}</h3><span class="read-more">\u67E5\u770B\u9875\u9762 \u2192</span></a>`).join("") || '<div class="empty"><h2>\u6682\u65E0\u9875\u9762</h2></div>'}</div>
  </section>`;
  return page(layout(settings, "\u9875\u9762", body, { active: "pages", origin: url.origin, canonicalPath: "/pages" }));
}
__name(pagesRoute, "pagesRoute");
async function pageDetailRoute(env, settings, slug, url) {
  const pageData = await getPage(env, slug);
  if (!pageData || !isPubliclyVisible(pageData)) return notFound(settings, url.origin);
  const body = pageArticleHtml(pageData);
  return page(layout(settings, pageData.title, body, { active: "pages", origin: url.origin, canonicalPath: `/pages/${encodeURIComponent(slug)}` }));
}
__name(pageDetailRoute, "pageDetailRoute");
async function linksRoute(env, settings, url) {
  const links = sortLinks((await getLinkIndex(env)).filter((item) => item.status === "published"));
  const groups = /* @__PURE__ */ new Map();
  for (const link of links) {
    const key = link.category || "\u53CB\u94FE";
    groups.set(key, [...groups.get(key) || [], link]);
  }
  const body = `<section class="section wrap">
    ${sectionHead("\u53CB\u60C5\u94FE\u63A5", "\u548C\u8FD9\u4E9B\u6709\u8DA3\u7684\u7AD9\u70B9\u4E00\u8D77\u8FDE\u63A5")}
    ${[...groups.entries()].map(
    ([name, items]) => `<div style="margin-bottom:30px"><h2 style="font-size:1.15rem;margin-bottom:14px">${escapeHtml(name)}</h2><div class="link-grid">${items.map((link) => safeLinkCard(link)).join("")}</div></div>`
  ).join("") || '<div class="empty"><h2>\u6682\u65E0\u53CB\u94FE</h2><p>\u53EF\u4EE5\u5728\u540E\u53F0\u6DFB\u52A0\u3002</p></div>'}
  </section>`;
  return page(layout(settings, "\u53CB\u94FE", body, { active: "links", origin: url.origin, canonicalPath: "/links" }));
}
__name(linksRoute, "linksRoute");
async function archiveRoute(env, settings, url) {
  const posts = sortPosts((await getPostIndex(env)).filter((item) => isPubliclyVisible(item)));
  const groups = /* @__PURE__ */ new Map();
  for (const post of posts) {
    const key = localMonthKey(post.publishedAt);
    groups.set(key, [...groups.get(key) || [], post]);
  }
  const body = `<section class="section wrap">${sectionHead("\u6587\u7AE0\u5F52\u6863", "\u6309\u6708\u4EFD\u6574\u7406")}
    ${[...groups.entries()].map(
    ([month, items]) => `<div class="archive-group"><h2 class="archive-year">${escapeHtml(month.replace("-", " \u5E74 "))} \u6708</h2><ul class="archive-list">${items.map((item) => `<li><a href="/posts/${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a><time>${formatDate(item.publishedAt)}</time></li>`).join("")}</ul></div>`
  ).join("") || '<div class="empty"><h2>\u6682\u65E0\u5F52\u6863</h2></div>'}
  </section>`;
  return page(layout(settings, "\u5F52\u6863", body, { active: "posts", origin: url.origin, canonicalPath: "/archive" }));
}
__name(archiveRoute, "archiveRoute");
async function searchRoute(env, settings, url) {
  const query = String(url.searchParams.get("q") || "").trim();
  const [postIndex, categories, pages] = await Promise.all([
    getPostIndex(env),
    getCategoryIndex(env),
    getPageIndex(env)
  ]);
  const published = sortPosts(postIndex.filter((item) => isPubliclyVisible(item)));
  const lower = query.toLowerCase();
  const rawCat = String(url.searchParams.get("cat") || "").trim();
  const category = categories.find((item) => item.id === rawCat || item.slug === rawCat) || null;
  const activeCat = category?.id || "";
  const searching = Boolean(lower || activeCat);
  const matched = searching ? published.filter((post) => {
    if (activeCat && post.categoryId !== activeCat) return false;
    if (!lower) return true;
    return [post.title, post.excerpt, ...post.tags, post.searchText || ""].join(" ").toLowerCase().includes(lower);
  }) : [];
  const pageResults = lower && !activeCat ? pages.filter((item) => isPubliclyVisible(item) && item.title.toLowerCase().includes(lower)) : [];
  const perPage = 9;
  const totalPages = Math.max(1, Math.ceil(matched.length / perPage));
  const requested = Number(url.searchParams.get("page") || 1);
  const current = Number.isFinite(requested) ? Math.min(Math.max(1, Math.floor(requested)), totalPages) : 1;
  const results = matched.slice((current - 1) * perPage, current * perPage);
  const searchHref = /* @__PURE__ */ __name((cat, target) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (cat) params.set("cat", cat);
    if (target && target > 1) params.set("page", String(target));
    const qs = params.toString();
    return `/search${qs ? `?${qs}` : ""}`;
  }, "searchHref");
  const chips = [
    `<a class="search-chip${activeCat ? "" : " active"}" href="${escapeHtml(searchHref(""))}">\u5168\u90E8</a>`,
    ...categories.map(
      (item) => `<a class="search-chip${item.id === activeCat ? " active" : ""}" href="${escapeHtml(searchHref(item.id))}">${escapeHtml(item.name)}</a>`
    )
  ].join("");
  const resultCards = results.map((post) => {
    const postCategory = categories.find((item) => item.id === post.categoryId);
    const color = postCategory?.color || "#0fb6a4";
    const snippetSource = (post.searchText || post.excerpt || "").slice(0, 160);
    let snippet = snippetSource;
    const pos = lower ? snippetSource.toLowerCase().indexOf(lower) : -1;
    if (pos > 60) snippet = `\u2026${snippetSource.slice(pos - 60, pos + 100)}`;
    return `<article class="card post-card">
        <a href="/posts/${encodeURIComponent(post.slug)}">
          <div class="card-top"><span class="pill" style="background:${escapeHtml(color)}1a;color:${escapeHtml(color)}">${escapeHtml(postCategory?.name || "\u672A\u5206\u7C7B")}</span><time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time></div>
          <h3>${highlight(post.title, query)}</h3>
          <p>${highlight(snippet, query)}</p>
          <span class="read-more">\u9605\u8BFB\u5168\u6587 \u2192</span>
        </a>
      </article>`;
  }).join("");
  const pageCards = pageResults.map(
    (item) => `<a class="card post-card" href="/pages/${encodeURIComponent(item.slug)}"><div class="card-top"><span class="pill">\u9875\u9762</span><span>${formatDate(item.updatedAt)}</span></div><h3>${highlight(item.title, query)}</h3><span class="read-more">\u67E5\u770B\u9875\u9762 \u2192</span></a>`
  ).join("");
  const summary = searching ? `\u627E\u5230 ${matched.length} \u7BC7\u6587\u7AE0${category ? `\uFF08${category.name}\uFF09` : ""}${pageResults.length ? `\u3001${pageResults.length} \u4E2A\u9875\u9762` : ""}${lower ? `\u4E0E\u300C${query}\u300D\u76F8\u5173` : ""}` : "\u8F93\u5165\u5173\u952E\u8BCD\u5F00\u59CB\u67E5\u627E";
  const categoryOptions = categories.map(
    (item) => `<option value="${escapeHtml(item.id)}"${item.id === activeCat ? " selected" : ""}>${escapeHtml(item.name)}</option>`
  ).join("");
  const body = `<section class="section wrap">
    ${sectionHead("\u641C\u7D22\u6587\u7AE0", summary)}
    <form class="search-box" method="get" action="/search">
      <input name="q" value="${escapeHtml(query)}" placeholder="\u641C\u7D22\u6807\u9898\u3001\u6B63\u6587\u3001\u6458\u8981\u6216\u6807\u7B7E" aria-label="\u641C\u7D22\u5173\u952E\u8BCD">
      <select name="cat" class="search-select" aria-label="\u6309\u5206\u7C7B\u7B5B\u9009"><option value="">\u5168\u90E8\u5206\u7C7B</option>${categoryOptions}</select>
      <button class="btn btn-primary" type="submit">\u641C\u7D22</button>
    </form>
    <div class="search-chips">${chips}</div>
    ${results.length ? `<div class="grid grid-3">${resultCards}</div>` : ""}
    ${pageResults.length ? `<h2 style="font-size:1.15rem;margin:26px 0 14px">\u72EC\u7ACB\u9875\u9762</h2><div class="grid grid-3">${pageCards}</div>` : ""}
    ${searching && !matched.length && !pageResults.length ? '<div class="empty"><h2>\u6CA1\u6709\u627E\u5230\u76F8\u5173\u5185\u5BB9</h2><p>\u6362\u4E2A\u5173\u952E\u8BCD\u6216\u5206\u7C7B\u8BD5\u8BD5\u3002</p></div>' : ""}
    ${!searching ? '<p class="hint">\u652F\u6301\u641C\u7D22\u6587\u7AE0\u6807\u9898\u3001\u6B63\u6587\u7247\u6BB5\u3001\u6458\u8981\u4E0E\u6807\u7B7E\uFF0C\u4E5F\u53EF\u6309\u5206\u7C7B\u6D4F\u89C8\u3002</p>' : ""}
    ${pagination(current, totalPages, "/search", {
    ...query ? { q: query } : {},
    ...activeCat ? { cat: activeCat } : {}
  })}
  </section>`;
  return page(layout(settings, "\u641C\u7D22", body, {
    active: "search",
    origin: url.origin,
    canonicalPath: "/search"
  }), 200, { "Cache-Control": "no-store" });
}
__name(searchRoute, "searchRoute");
function rssRoute(settings, posts, origin) {
  const base = siteBaseUrl(settings.url, origin);
  const items = posts.slice(0, 20).map((post) => {
    const link = `${base}/posts/${encodeURIComponent(post.slug)}`;
    return `<item><title>${escapeXml(post.title)}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate><description>${escapeXml(post.excerpt)}</description></item>`;
  }).join("");
  const imageUrl = /^https?:\/\//i.test(settings.ogImage) ? settings.ogImage : `${base}/og-default.png`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(settings.name)}</title><link>${escapeXml(base)}</link><description>${escapeXml(settings.description)}</description><language>zh-CN</language><image><url>${escapeXml(imageUrl)}</url><title>${escapeXml(settings.name)}</title><link>${escapeXml(base)}</link></image>${items}</channel></rss>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": PUBLIC_CACHE }
  });
}
__name(rssRoute, "rssRoute");
function latestUpdatedAt(items, fallback) {
  return items.reduce(
    (latest, item) => item.updatedAt && item.updatedAt > latest ? item.updatedAt : latest,
    fallback
  );
}
__name(latestUpdatedAt, "latestUpdatedAt");
function sitemapRoute(settings, posts, categories, pages, origin) {
  const base = siteBaseUrl(settings.url, origin);
  const emptyFallback = "1970-01-01T00:00:00.000Z";
  const siteUpdatedAt = latestUpdatedAt([...posts, ...pages], emptyFallback);
  const locs = [
    { url: `${base}/`, lastmod: siteUpdatedAt },
    { url: `${base}/posts`, lastmod: siteUpdatedAt },
    { url: `${base}/archive`, lastmod: siteUpdatedAt },
    { url: `${base}/categories`, lastmod: siteUpdatedAt },
    { url: `${base}/pages`, lastmod: latestUpdatedAt(pages, siteUpdatedAt) },
    { url: `${base}/links`, lastmod: siteUpdatedAt },
    ...posts.map((post) => ({ url: `${base}/posts/${encodeURIComponent(post.slug)}`, lastmod: post.updatedAt })),
    ...categories.map((category) => ({
      url: `${base}/categories/${encodeURIComponent(category.slug)}`,
      lastmod: latestUpdatedAt(
        posts.filter((post) => post.categoryId === category.id),
        siteUpdatedAt
      )
    })),
    ...pages.map((page2) => ({ url: `${base}/pages/${encodeURIComponent(page2.slug)}`, lastmod: page2.updatedAt }))
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((item) => `<url><loc>${escapeXml(item.url)}</loc><lastmod>${escapeXml(item.lastmod.slice(0, 10))}</lastmod></url>`).join("")}</urlset>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": PUBLIC_CACHE }
  });
}
__name(sitemapRoute, "sitemapRoute");
async function publicRoute(env, settings, path, url) {
  if (path === "/") return homeRoute(env, settings, url);
  if (path === "/posts") return postsRoute(env, settings, url);
  if (path === "/categories") return categoriesRoute(env, settings, url);
  if (path === "/pages") return pagesRoute(env, settings, url);
  if (path === "/links") return linksRoute(env, settings, url);
  if (path === "/archive") return archiveRoute(env, settings, url);
  if (path === "/search") return searchRoute(env, settings, url);
  let match = path.match(/^\/posts\/([^/]+)$/);
  if (match) return postDetailRoute(env, settings, match[1], url);
  match = path.match(/^\/categories\/([^/]+)$/);
  if (match) return categoryDetailRoute(env, settings, match[1], url);
  match = path.match(/^\/pages\/([^/]+)$/);
  if (match) return pageDetailRoute(env, settings, match[1], url);
  if (path === "/rss.xml" || path === "/sitemap.xml" || path === "/robots.txt") {
    const posts = sortPosts((await getPostIndex(env)).filter((item) => isPubliclyVisible(item)));
    if (path === "/rss.xml") return rssRoute(settings, posts, url.origin);
    const base = siteBaseUrl(settings.url, url.origin);
    if (path === "/robots.txt") {
      return textResponse(`User-agent: *
Allow: /
Sitemap: ${base}/sitemap.xml
`, 200, {
        "Cache-Control": PUBLIC_CACHE
      });
    }
    const [categories, pages] = await Promise.all([getCategoryIndex(env), getPageIndex(env)]);
    return sitemapRoute(
      settings,
      posts,
      categories,
      pages.filter((item) => isPubliclyVisible(item)),
      url.origin
    );
  }
  return notFound(settings, url.origin);
}
__name(publicRoute, "publicRoute");
async function withCache(request, ctx, version, path, handler) {
  const cache = caches.default;
  const cacheUrl = new URL(request.url);
  cacheUrl.search = "";
  if (path === "/posts") {
    const rawPage = Number(new URL(request.url).searchParams.get("page") ?? "1");
    const page2 = Number.isFinite(rawPage) && rawPage >= 1 ? String(Math.floor(rawPage)) : "1";
    cacheUrl.searchParams.set("page", page2);
  }
  cacheUrl.searchParams.set("__blog_v", String(version || 1));
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;
  const response = await handler();
  const cacheControl = response.headers.get("Cache-Control") || "";
  if (response.status === 200 && request.method === "GET" && cacheControl.includes("public")) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}
__name(withCache, "withCache");
var index_default = {
  async fetch(request, env, ctx) {
    let requestOrigin;
    try {
      const url = new URL(request.url);
      requestOrigin = url.origin;
      let path;
      try {
        path = decodeURIComponent(url.pathname.replace(/\/+$/, "") || "/");
      } catch {
        path = url.pathname.replace(/\/+$/, "") || "/";
      }
      if (path === "/health") {
        return jsonResponse({ ok: true, service: "qingyu-blog", time: (/* @__PURE__ */ new Date()).toISOString() });
      }
      const asset = staticAssetRoute(path);
      if (asset) return asset;
      if (path === "/admin" || path.startsWith("/admin/")) {
        return handleAdmin(request, env, path, url);
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return textResponse("Method Not Allowed", 405);
      }
      const settings = await getSettings(env);
      return withCache(
        request,
        ctx,
        settings.version,
        path,
        () => publicRoute(env, settings, path, url)
      );
    } catch (error) {
      console.error("[qingyu-blog]", error);
      try {
        const settings = await getSettings(env);
        return htmlResponse(
          layout(
            settings,
            "\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528",
            `<div class="empty"><h2>\u51FA\u4E86\u70B9\u5C0F\u95EE\u9898</h2><p>\u8BF7\u7A0D\u540E\u518D\u8BD5\uFF1B\u5982\u679C\u95EE\u9898\u6301\u7EED\uFF0C\u8BF7\u68C0\u67E5 KV \u7ED1\u5B9A\u4E0E\u73AF\u5883\u53D8\u91CF\u914D\u7F6E\u3002</p></div>`,
            { origin: requestOrigin }
          ),
          500,
          { "Cache-Control": "no-store" }
        );
      } catch {
        return textResponse("Internal Server Error", 500);
      }
    }
  }
};
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
