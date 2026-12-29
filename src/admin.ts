import {
  bumpVersion,
  deleteCategory,
  deleteLink,
  deleteMediaRecord,
  deletePage,
  deletePost,
  getMediaIndex,
  getCategory,
  getCategoryIndex,
  getLinkIndex,
  getPage,
  getPageIndex,
  getPost,
  getPostIndex,
  getSettings,
  getStats,
  saveCategory,
  saveLink,
  saveMediaRecord,
  savePage,
  savePost,
  seedDemoContent,
  sortLinks,
  sortPosts,
  updateSettings,
} from './store';
import { deleteRemoteImage, imageBedStatus, isAllowedUploadApiUrl, MAX_UPLOAD_BYTES, providerLabel, uploadToImageBed } from './imagebed';
import { layout } from './theme';
import type { Category, CommentProvider, CommentsConfig, Env, ImageBedConfig, ImageBedProvider, LinkItem, MediaRecord, Page, Post, SessionPayload, SiteSettings } from './types';
import {
  csrfToken,
  createSessionCookie,
  datetimeLocalValue,
  escapeHtml,
  formatDateTime,
  getSecret,
  hasSecret,
  hmacHex,
  htmlResponse,
  isPubliclyVisible,
  jsonResponse,
  normalizeSlug,
  nowISO,
  readSession,
  redirect,
  sha256Hex,
  splitTags,
  textResponse,
  timingSafeEqual,
  uid,
} from './utils';
import { pageArticleHtml, postArticleHtml } from './views';

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_MAX_KEYS = 2000;

function loginIp(request: Request): string {
  // CF-Connecting-IP 由 Cloudflare 注入、不可伪造；X-Forwarded-For 仅在本地开发兜底。
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0].trim() ||
    'local'
  );
}

/** 清理过期记录并限制条目数，避免攻击者用大量伪造 IP 撑爆 isolate 内存。 */
function pruneLoginAttempts(now = Date.now()): void {
  for (const [key, record] of loginAttempts) {
    if (record.resetAt < now) loginAttempts.delete(key);
  }
  while (loginAttempts.size > LOGIN_MAX_KEYS) {
    const oldest = loginAttempts.keys().next().value;
    if (oldest === undefined) break;
    loginAttempts.delete(oldest);
  }
}

function loginBlocked(ip: string): boolean {
  pruneLoginAttempts();
  const record = loginAttempts.get(ip);
  if (!record) return false;
  return record.count >= LOGIN_MAX_ATTEMPTS;
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || record.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return;
  }
  record.count += 1;
}

function clearLoginFailures(ip: string): void {
  loginAttempts.delete(ip);
}

/** 登录表单 CSRF 的时间窗：窗口内可复用，跨窗口时兼容上一窗口，避免长时间停留后表单失效。 */
const LOGIN_CSRF_WINDOW_MS = 2 * 60 * 60 * 1000;
const LOGIN_BODY_LIMIT = 64 * 1024;

function loginCsrfBucket(now = Date.now()): number {
  return Math.floor(now / LOGIN_CSRF_WINDOW_MS);
}

function loginCsrfToken(env: Env, bucket = loginCsrfBucket()): Promise<string> {
  return hmacHex(getSecret(env), `login-csrf:${bucket}`);
}

function field(label: string, name: string, value: unknown, type = 'text', attrs = ''): string {
  return `<div class="field"><label for="f-${name}">${escapeHtml(label)}</label><input id="f-${name}" name="${name}" type="${type}" value="${escapeHtml(value ?? '')}" ${attrs}></div>`;
}

function textarea(label: string, name: string, value: unknown, rows = 10): string {
  return `<div class="field full"><label for="f-${name}">${escapeHtml(label)}</label><textarea id="f-${name}" name="${name}" rows="${rows}">${escapeHtml(value ?? '')}</textarea></div>`;
}

/** Markdown 编辑器：带工具栏占位与图床上传标记，行为由主题脚本注入。 */
function mdEditor(label: string, name: string, value: unknown, rows: number, bedReady: boolean): string {
  return `<div class="field full md-field">
    <label for="md-content">${escapeHtml(label)}</label>
    <div class="md-toolbar" id="md-toolbar"></div>
    <textarea id="md-content" name="${name}" rows="${rows}" data-bed="${bedReady ? '1' : '0'}">${escapeHtml(value ?? '')}</textarea>
    <div class="md-status" id="md-status" aria-live="polite"></div>
  </div>`;
}

function select(
  label: string,
  name: string,
  options: Array<{ value: string; label: string }>,
  selected: string,
): string {
  const html = options
    .map(
      (item) =>
        `<option value="${escapeHtml(item.value)}"${item.value === selected ? ' selected' : ''}>${escapeHtml(item.label)}</option>`,
    )
    .join('');
  return `<div class="field"><label for="f-${name}">${escapeHtml(label)}</label><select id="f-${name}" name="${name}">${html}</select></div>`;
}

function hidden(name: string, value: unknown, csrf: string): string {
  return `<input type="hidden" name="${name}" value="${escapeHtml(value ?? '')}"><input type="hidden" name="_csrf" value="${escapeHtml(csrf)}">`;
}

function statusOptions(): Array<{ value: string; label: string }> {
  return [
    { value: 'published', label: '已发布' },
    { value: 'draft', label: '草稿' },
  ];
}

function toISO(input: string, fallback = nowISO()): string {
  const value = String(input || '').trim();
  if (!value) return fallback;
  const candidate = value.length === 16 ? `${value}:00+08:00` : value;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function normalizeColor(input: string): string {
  const value = String(input || '').trim();
  return /^#[0-9a-f]{6}$/i.test(value) ? value : '#0fb6a4';
}

function parseNav(input: string): SiteSettings['nav'] {
  return String(input || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, href] = line.split('|').map((part) => part.trim());
      if (!label || !href) return null;
      // 允许站内相对路径与 http(s)，拒绝 //evil.com 这类协议相对 URL。
      if (href.startsWith('//')) return null;
      if (!href.startsWith('/') && !/^https?:\/\//i.test(href)) return null;
      return { label, href };
    })
    .filter((item): item is SiteSettings['nav'][number] => Boolean(item))
    .slice(0, 10);
}

function safeNext(input: string | null): string {
  // 仅接受 /admin 或 /admin/... 站内路径；反斜杠、控制字符一律拒绝。
  if (!input || !/^\/admin(?:\/|$|\?)/.test(input) || /[\\\r\n]/.test(input) || input.startsWith('/admin/login')) return '/admin';
  return input;
}

const COMMENT_PROVIDERS: CommentProvider[] = ['none', 'giscus', 'twikoo', 'waline', 'custom'];
const IMAGE_BED_PROVIDERS: ImageBedProvider[] = ['none', 'smms', 'telegraph', 'custom'];

function parseComments(form: FormData): CommentsConfig | { error: 'comment_url' } {
  const provider = String(form.get('commentsProvider') || 'none') as CommentProvider;
  const twikooUrl = String(form.get('twikooUrl') || '').trim();
  const walineUrl = String(form.get('walineUrl') || '').trim();
  if (
    (provider === 'twikoo' && twikooUrl && !/^https?:\/\//i.test(twikooUrl)) ||
    (provider === 'waline' && walineUrl && !/^https?:\/\//i.test(walineUrl))
  ) {
    return { error: 'comment_url' };
  }
  return {
    provider: COMMENT_PROVIDERS.includes(provider) ? provider : 'none',
    giscusRepo: String(form.get('giscusRepo') || '').trim(),
    giscusRepoId: String(form.get('giscusRepoId') || '').trim(),
    giscusCategory: String(form.get('giscusCategory') || '').trim() || 'Announcements',
    giscusCategoryId: String(form.get('giscusCategoryId') || '').trim(),
    twikooUrl,
    walineUrl,
    customHtml: String(form.get('customCommentsHtml') || ''),
  };
}

function parseImageBed(form: FormData, current: ImageBedConfig): ImageBedConfig | { error: 'api_url' } {
  const provider = String(form.get('imageBedProvider') || 'none') as ImageBedProvider;
  const apiUrl = String(form.get('imageBedApiUrl') || '').trim();
  if (provider === 'custom' && apiUrl && !isAllowedUploadApiUrl(apiUrl)) {
    return { error: 'api_url' };
  }
  return {
    provider: IMAGE_BED_PROVIDERS.includes(provider) ? provider : 'none',
    token: String(form.get('imageBedToken') || '').trim(),
    apiUrl,
    fileField: String(form.get('imageBedFileField') || '').trim() || current.fileField || 'file',
  };
}

async function verifyPassword(env: Env, password: string): Promise<boolean> {
  const submittedHash = await sha256Hex(password);
  const hash = String(env.ADMIN_PASSWORD_HASH || '').trim().toLowerCase();
  if (hash) return timingSafeEqual(submittedHash, hash);
  if (!env.ADMIN_PASSWORD) return false;
  return timingSafeEqual(submittedHash, await sha256Hex(env.ADMIN_PASSWORD));
}

function cookieHeader(cookie: string, request: Request, days = 7): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  const maxAge = days * 24 * 60 * 60;
  return `blog_session=${encodeURIComponent(cookie)}; Path=/admin; HttpOnly; SameSite=Lax${secure}; Max-Age=${maxAge}`;
}

function expiredCookieHeader(request: Request): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `blog_session=; Path=/admin; HttpOnly; SameSite=Lax${secure}; Max-Age=0`;
}

function renderLogin(
  settings: SiteSettings,
  next: string,
  loginCsrf: string,
  error = '',
  hint = '',
): Response {
  const body = `<div class="login-page"><div class="login-card">
    <h1>欢迎回来</h1>
    <p>登录后即可在线管理文章、分类、页面和友链。</p>
    ${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
    ${hint ? `<div class="error">${escapeHtml(hint)}</div>` : ''}
    <form method="post" action="/admin/login">
      <input type="hidden" name="next" value="${escapeHtml(next)}">
      <input type="hidden" name="_csrf" value="${escapeHtml(loginCsrf)}">
      ${field('管理员密码', 'password', '', 'password', 'autocomplete="current-password" required')}
      <p style="margin:18px 0 0"><button class="btn btn-primary" type="submit">登录后台</button></p>
    </form>
  </div></div>`;
  return htmlResponse(layout(settings, '后台登录', body), 200, { 'Cache-Control': 'no-store' });
}

/** 返回后台配置缺失提示；配置完整时返回空字符串。 */
function setupHint(env: Env): string {
  const missing: string[] = [];
  if (!env.ADMIN_PASSWORD && !env.ADMIN_PASSWORD_HASH) missing.push('ADMIN_PASSWORD 或 ADMIN_PASSWORD_HASH');
  if (!hasSecret(env)) missing.push('SESSION_SECRET');
  return missing.length ? `后台尚未配置完成，请在环境变量中设置：${missing.join('、')}。` : '';
}

async function loginRoute(
  request: Request,
  env: Env,
  url: URL,
  settings: SiteSettings,
): Promise<Response> {
  const next = safeNext(url.searchParams.get('next'));
  const hint = setupHint(env);
  // 未配置会话密钥时不生成可用的登录 CSRF，登录表单形同虚设。
  const loginCsrf = hasSecret(env) ? await loginCsrfToken(env) : '';
  const ip = loginIp(request);

  if (request.method === 'GET') return renderLogin(settings, next, loginCsrf, '', hint);
  if (request.method !== 'POST') return textResponse('Method Not Allowed', 405);
  if (hint) {
    return renderLogin(settings, next, loginCsrf, '后台尚未配置完成，无法登录。', hint);
  }
  if (loginBlocked(ip)) {
    return textResponse('登录尝试次数过多，请 10 分钟后再试。', 429);
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > LOGIN_BODY_LIMIT) {
    return textResponse('请求体过大。', 413);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return textResponse('请求格式错误，请刷新页面后重试。', 400);
  }
  const submittedCsrf = String(form.get('_csrf') || '');
  const expectedCsrf = await loginCsrfToken(env);
  const previousCsrf = await loginCsrfToken(env, loginCsrfBucket() - 1);
  if (!timingSafeEqual(submittedCsrf, expectedCsrf) && !timingSafeEqual(submittedCsrf, previousCsrf)) {
    return textResponse('CSRF 验证失败，请刷新页面后重试。', 403);
  }
  const password = String(form.get('password') || '');
  if (!(await verifyPassword(env, password))) {
    recordLoginFailure(ip);
    // 固定延时降低爆破速度：内存限流只在单个 isolate 内生效，不能作为唯一防线。
    await new Promise((resolve) => setTimeout(resolve, 350));
    return renderLogin(
      settings,
      safeNext(String(form.get('next') || '')),
      loginCsrf,
      '密码不正确。',
      hint,
    );
  }
  clearLoginFailures(ip);
  const cookie = await createSessionCookie(env);
  return new Response(null, {
    status: 302,
    headers: {
      Location: next,
      'Set-Cookie': cookieHeader(cookie, request),
      'Cache-Control': 'no-store',
    },
  });
}

function adminLayout(
  settings: SiteSettings,
  title: string,
  content: string,
  active: string,
  csrf: string,
  notice = '',
): Response {
  const links = [
    { href: '/admin', label: '概览', key: 'overview' },
    { href: '/admin/posts', label: '文章', key: 'posts' },
    { href: '/admin/categories', label: '分类', key: 'categories' },
    { href: '/admin/pages', label: '页面', key: 'pages' },
    { href: '/admin/links', label: '友链', key: 'links' },
    { href: '/admin/media', label: '图床', key: 'media' },
    { href: '/admin/settings', label: '站点设置', key: 'settings' },
  ];
  const sidebar = `<aside class="admin-sidebar">
    <div class="admin-brand">${escapeHtml(settings.name)}</div>
    <h3>内容管理</h3>
    ${links
      .map(
        (item) =>
          `<a href="${item.href}"${active === item.key ? ' class="active"' : ''}>${item.label}<span>›</span></a>`,
      )
      .join('')}
    <h3>站点</h3>
    <a href="/" target="_blank" rel="noopener">查看前台<span>↗</span></a>
    <form method="post" action="/admin/logout" style="margin-top:14px">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrf)}">
      <button class="btn btn-ghost btn-small" type="submit" style="width:100%">退出登录</button>
    </form>
  </aside>`;
  const body = `<div class="admin-shell">${sidebar}<section class="admin-main"><div class="admin-bar"><span>后台 · ${escapeHtml(title)}</span></div>${notice}${content}</section></div>`;
  return htmlResponse(layout(settings, title, body, { active: 'admin', bodyClass: 'admin-page' }), 200, {
    'Cache-Control': 'no-store',
  });
}

function noticeFrom(url: URL): string {
  const error = url.searchParams.get('error');
  if (error === 'slug') return '<div class="error">Slug 已存在，请换一个后重试。</div>';
  if (error === 'url') return '<div class="error">站点 URL 需要以 http:// 或 https:// 开头。</div>';
  if (error === 'comment_url') return '<div class="error">评论服务地址需要以 http:// 或 https:// 开头。</div>';
  if (error === 'api_url') return '<div class="error">图床 API 地址需要以 http:// 或 https:// 开头。</div>';
  if (error === 'icon_url') return '<div class="error">图标 / 分享图地址需要以 http:// 或 https:// 开头，或留空使用内置默认。</div>';
  if (error === 'upload') return '<div class="error">图片上传失败，请检查图床配置后重试。</div>';
  if (error === 'toobig') return '<div class="error">图片大小超过 10MB 限制。</div>';
  if (error === 'badtype') return '<div class="error">仅支持上传常见格式的图片文件。</div>';
  if (url.searchParams.has('uploaded')) return '<div class="notice">图片已上传，链接可直接粘贴到文章里。</div>';
  if (url.searchParams.has('saved')) return '<div class="notice">已保存，前台缓存已刷新。</div>';
  if (url.searchParams.has('deleted')) return '<div class="notice">已删除。</div>';
  if (url.searchParams.has('seeded')) return '<div class="notice">示例内容已写入 KV。</div>';
  return '';
}

async function dashboard(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env);
  const [stats, posts] = await Promise.all([getStats(env), getPostIndex(env, true)]);
  const recent = sortPosts(posts)
    .slice(0, 5)
    .map(
      (post) =>
        `<li><a href="/admin/posts/${encodeURIComponent(post.slug)}/edit">${escapeHtml(post.title)}</a> · <span class="status ${post.status}">${post.status === 'published' ? '已发布' : '草稿'}</span></li>`,
    )
    .join('') || '<li class="hint">还没有文章，先写一篇或初始化示例内容。</li>';

  const content = `<div class="stat-grid">
      <div class="stat"><strong>${stats.posts}</strong><span>已发布文章</span></div>
      <div class="stat"><strong>${stats.drafts}</strong><span>草稿</span></div>
      <div class="stat"><strong>${stats.categories}</strong><span>分类</span></div>
      <div class="stat"><strong>${stats.links}</strong><span>友链</span></div>
    </div>
    <div class="admin-card"><h2>快速开始</h2>
      <p><a class="btn btn-primary btn-small" href="/admin/posts/new">写新文章</a>
      <a class="btn btn-ghost btn-small" href="/admin/categories/new">新增分类</a>
      <a class="btn btn-ghost btn-small" href="/admin/links/new">添加友链</a></p>
      <form method="post" action="/admin/seed" style="margin-top:18px">
        ${hidden('_dummy', '', csrf)}
        <button class="btn btn-ghost btn-small" type="submit" data-confirm="写入示例内容会覆盖同名示例条目，确定继续吗？">初始化示例内容</button>
      </form>
      <form method="post" action="/admin/export" style="margin-top:12px">
        ${hidden('_dummy', '', csrf)}
        <button class="btn btn-ghost btn-small" type="submit">导出数据备份（JSON）</button>
      </form>
    </div>
    <div class="admin-card"><h2>最近文章</h2><ul>${recent}</ul></div>`;
  return adminLayout(settings, '管理概览', content, 'overview', csrf, notice);
}

/** 单次导出最多打包的 KV 键数量，超出时在结果里标记 truncated。 */
const EXPORT_MAX_KEYS = 500;

/**
 * 数据导出：把 KV 中的所有键值打包成 JSON 下载，作为异地备份。
 * 键按批读取（每批 40 个并发），避免一次性拉取过多导致请求超时。
 */
async function exportRoute(env: Env): Promise<Response> {
  const keys: string[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await env.BLOG_KV.list({ cursor });
    for (const key of page.keys) keys.push(key.name);
    if (page.list_complete || keys.length >= EXPORT_MAX_KEYS) break;
    cursor = page.cursor;
  }

  const data: Record<string, string | null> = {};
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
    data,
  };
  const filename = `qingyu-backup-${nowISO().slice(0, 10)}.json`;
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

async function postsList(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env);
  const [posts, categories] = await Promise.all([getPostIndex(env, true), getCategoryIndex(env, true)]);
  const rows = sortPosts(posts)
    .map((post) => {
      const category = categories.find((item) => item.id === post.categoryId);
      // 已发布但发布时间在未来：前台不可见，后台标注为「定时发布」。
      const scheduled = post.status === 'published' && !isPubliclyVisible(post);
      const statusLabel = scheduled ? '定时发布' : post.status === 'published' ? '已发布' : '草稿';
      const statusClass = scheduled ? 'scheduled' : post.status;
      return `<tr>
        <td><strong>${escapeHtml(post.title)}</strong>${post.featured ? ' <span class="pill">精选</span>' : ''}<br><span class="hint">/${escapeHtml(post.slug)}</span></td>
        <td>${escapeHtml(category?.name || '未分类')}</td>
        <td><span class="status ${statusClass}">${statusLabel}</span></td>
        <td>${formatDateTime(post.publishedAt)}</td>
        <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/posts/${encodeURIComponent(post.slug)}/edit">编辑</a>
          <form method="post" action="/admin/posts/${encodeURIComponent(post.slug)}/delete">${hidden('_dummy', '', csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="确定删除这篇文章吗？">删除</button></form></div></td>
      </tr>`;
    })
    .join('');
  const content = `<div class="admin-card"><div class="section-head"><h2>文章管理</h2><a href="/admin/posts/new">写新文章 →</a></div>
    <div class="table-wrap"><table><thead><tr><th>标题</th><th>分类</th><th>状态</th><th>发布时间</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="hint">暂无文章</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, '文章管理', content, 'posts', csrf, notice);
}

async function postEditor(env: Env, slug: string | null, csrf: string): Promise<Response> {
  const settings = await getSettings(env);
  const [post, categories] = await Promise.all([
    slug ? getPost(env, slug, true) : Promise.resolve(null),
    getCategoryIndex(env, true),
  ]);
  if (slug && !post) return adminLayout(settings, '文章不存在', '<div class="admin-card"><h2>文章不存在</h2><p><a href="/admin/posts">返回文章列表</a></p></div>', 'posts', csrf);
  const bedReady = imageBedStatus(settings.imageBed).ready;
  const current: Post = post || {
    id: uid('post'),
    slug: '',
    title: '',
    excerpt: '',
    content: '',
    categoryId: categories[0]?.id || '',
    tags: [],
    status: 'published',
    cover: '',
    publishedAt: nowISO(),
    updatedAt: nowISO(),
  };
  const categoryOptions = [
    { value: '', label: '未分类' },
    ...categories.map((item) => ({ value: item.id, label: item.name })),
  ];
  const content = `<div class="admin-card"><div class="section-head"><h2>${slug ? '编辑文章' : '写新文章'}</h2>${slug ? `<a href="/admin/preview/post/${encodeURIComponent(slug)}" target="_blank" rel="noopener">预览 →</a>` : ''}</div>
    <form method="post" action="/admin/posts">
      ${hidden('id', slug || '', csrf)}
      <input type="hidden" name="postId" value="${escapeHtml(current.id)}">
      <div class="form-grid">
        ${field('标题', 'title', current.title, 'text', 'required')}
        ${field('Slug（留空自动生成）', 'slug', current.slug, 'text', 'placeholder="my-first-post"')}
        ${field('摘要', 'excerpt', current.excerpt, 'text', 'class="span-2"')}
        ${select('分类', 'categoryId', categoryOptions, current.categoryId)}
        ${field('标签（逗号分隔）', 'tags', current.tags.join(', '))}
        ${select('状态', 'status', statusOptions(), current.status)}
        <div class="field full"><label style="display:flex;gap:9px;align-items:center;font-weight:700;color:#3c5a62">
          <input type="checkbox" name="featured" style="width:auto" ${current.featured ? 'checked' : ''}>
          在首页「编辑精选」推荐这篇文章
        </label></div>
        ${field('发布时间（北京时间）', 'publishedAt', datetimeLocalValue(current.publishedAt), 'datetime-local')}
        ${field('封面图 URL（可选）', 'cover', current.cover, 'url', 'placeholder="https://..."')}
        <p class="hint" style="grid-column:1/-1;margin:-6px 0 0">提示：可在后台「图床」页面上传图片后复制链接粘贴到这里。</p>
        ${mdEditor('正文（Markdown）', 'content', current.content, 18, bedReady)}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">保存文章</button>
      <a class="btn btn-ghost" href="/admin/posts">取消</a></p>
    </form></div>`;
  return adminLayout(settings, slug ? '编辑文章' : '写新文章', content, 'posts', csrf);
}

async function savePostRoute(form: FormData, env: Env): Promise<Response> {
  const oldSlug = String(form.get('id') || '').trim();
  const title = String(form.get('title') || '').trim() || '未命名文章';
  const slug = normalizeSlug(String(form.get('slug') || ''), title);
  const postIndex = await getPostIndex(env, true);
  if (postIndex.some((item) => item.slug === slug && item.slug !== oldSlug)) {
    return redirect('/admin/posts?error=slug');
  }
  const post: Post = {
    // 稳定 ID：改 slug 不漂移；旧表单未带 postId 时回退到原 slug。
    id: String(form.get('postId') || '').trim() || oldSlug || uid('post'),
    slug,
    title,
    excerpt: String(form.get('excerpt') || '').trim(),
    content: String(form.get('content') || ''),
    categoryId: String(form.get('categoryId') || ''),
    tags: splitTags(String(form.get('tags') || '')),
    status: form.get('status') === 'draft' ? 'draft' : 'published',
    cover: String(form.get('cover') || '').trim(),
    publishedAt: toISO(String(form.get('publishedAt') || '')),
    updatedAt: nowISO(),
    featured: form.get('featured') === 'on',
  };
  await savePost(env, post, oldSlug || undefined);
  await bumpVersion(env);
  return redirect('/admin/posts?saved=1');
}

async function categoriesList(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env);
  const [categories, posts] = await Promise.all([getCategoryIndex(env, true), getPostIndex(env, true)]);
  const rows = categories
    .map((category) => {
      const count = posts.filter((item) => item.categoryId === category.id).length;
      return `<tr><td><span class="pill" style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}">${escapeHtml(category.name)}</span><br><span class="hint">/${escapeHtml(category.slug)}</span></td>
        <td>${escapeHtml(category.description)}</td><td>${count} 篇</td>
        <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/categories/${encodeURIComponent(category.slug)}/edit">编辑</a>
        <form method="post" action="/admin/categories/${encodeURIComponent(category.slug)}/delete">${hidden('_dummy', '', csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="确定删除这个分类吗？">删除</button></form></div></td></tr>`;
    })
    .join('');
  const content = `<div class="admin-card"><div class="section-head"><h2>分类管理</h2><a href="/admin/categories/new">新增分类 →</a></div>
    <div class="table-wrap"><table><thead><tr><th>名称</th><th>描述</th><th>文章数</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="hint">暂无分类</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, '分类管理', content, 'categories', csrf, notice);
}

async function categoryEditor(env: Env, slug: string | null, csrf: string): Promise<Response> {
  const settings = await getSettings(env);
  const category = slug ? await getCategory(env, slug, true) : null;
  if (slug && !category) return adminLayout(settings, '分类不存在', '<div class="admin-card"><h2>分类不存在</h2><p><a href="/admin/categories">返回分类列表</a></p></div>', 'categories', csrf);
  const current: Category = category || {
    id: uid('cat'),
    name: '',
    slug: '',
    description: '',
    color: '#0fb6a4',
    createdAt: nowISO(),
  };
  const content = `<div class="admin-card"><h2>${slug ? '编辑分类' : '新增分类'}</h2>
    <form method="post" action="/admin/categories">
      ${hidden('id', slug || '', csrf)}
      <input type="hidden" name="categoryId" value="${escapeHtml(current.id)}">
      <div class="form-grid">
        ${field('名称', 'name', current.name, 'text', 'required')}
        ${field('Slug（留空自动生成）', 'slug', current.slug, 'text', 'placeholder="tech"')}
        ${field('主题色', 'color', current.color, 'text', 'placeholder="#0fb6a4"')}
        ${field('描述', 'description', current.description)}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">保存分类</button><a class="btn btn-ghost" href="/admin/categories">取消</a></p>
    </form></div>`;
  return adminLayout(settings, slug ? '编辑分类' : '新增分类', content, 'categories', csrf);
}

async function saveCategoryRoute(form: FormData, env: Env): Promise<Response> {
  const oldSlug = String(form.get('id') || '').trim();
  const name = String(form.get('name') || '').trim() || '未命名分类';
  const stableId =
    String(form.get('categoryId') || '').trim() || oldSlug || uid('cat');
  const slug = normalizeSlug(String(form.get('slug') || ''), name);
  const categoryIndex = await getCategoryIndex(env, true);
  if (categoryIndex.some((item) => item.slug === slug && item.slug !== oldSlug)) {
    return redirect('/admin/categories?error=slug');
  }
  // 编辑时保留原创建时间，避免每次保存都被覆盖成当前时间。
  const existing = oldSlug ? await getCategory(env, oldSlug, true) : null;
  const category: Category = {
    id: stableId,
    name,
    slug,
    description: String(form.get('description') || '').trim(),
    color: normalizeColor(String(form.get('color') || '')),
    createdAt: existing?.createdAt || nowISO(),
  };
  await saveCategory(env, category, oldSlug || undefined);
  await bumpVersion(env);
  return redirect('/admin/categories?saved=1');
}

async function pagesList(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env);
  const pages = await getPageIndex(env, true);
  const rows = pages
    .map(
      (page) => `<tr><td><strong>${escapeHtml(page.title)}</strong><br><span class="hint">/${escapeHtml(page.slug)}</span></td>
      <td><span class="status ${page.status}">${page.status === 'published' ? '已发布' : '草稿'}</span></td><td>${formatDateTime(page.updatedAt)}</td>
      <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/pages/${encodeURIComponent(page.slug)}/edit">编辑</a>
      <form method="post" action="/admin/pages/${encodeURIComponent(page.slug)}/delete">${hidden('_dummy', '', csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="确定删除这个页面吗？">删除</button></form></div></td></tr>`,
    )
    .join('');
  const content = `<div class="admin-card"><div class="section-head"><h2>页面管理</h2><a href="/admin/pages/new">新增页面 →</a></div>
    <div class="table-wrap"><table><thead><tr><th>标题</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="hint">暂无页面</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, '页面管理', content, 'pages', csrf, notice);
}

async function pageEditor(env: Env, slug: string | null, csrf: string): Promise<Response> {
  const settings = await getSettings(env);
  const page = slug ? await getPage(env, slug, true) : null;
  if (slug && !page) return adminLayout(settings, '页面不存在', '<div class="admin-card"><h2>页面不存在</h2><p><a href="/admin/pages">返回页面列表</a></p></div>', 'pages', csrf);
  const bedReady = imageBedStatus(settings.imageBed).ready;
  const current: Page = page || {
    id: uid('page'),
    slug: '',
    title: '',
    content: '',
    status: 'published',
    updatedAt: nowISO(),
  };
  const content = `<div class="admin-card"><div class="section-head"><h2>${slug ? '编辑页面' : '新增页面'}</h2>${slug ? `<a href="/admin/preview/page/${encodeURIComponent(slug)}" target="_blank" rel="noopener">预览 →</a>` : ''}</div>
    <form method="post" action="/admin/pages">
      ${hidden('id', slug || '', csrf)}
      <input type="hidden" name="pageId" value="${escapeHtml(current.id)}">
      <div class="form-grid">
        ${field('标题', 'title', current.title, 'text', 'required')}
        ${field('Slug（留空自动生成）', 'slug', current.slug, 'text', 'placeholder="about"')}
        ${select('状态', 'status', statusOptions(), current.status)}
      </div>
      ${mdEditor('正文（Markdown）', 'content', current.content, 16, bedReady)}
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">保存页面</button><a class="btn btn-ghost" href="/admin/pages">取消</a></p>
    </form></div>`;
  return adminLayout(settings, slug ? '编辑页面' : '新增页面', content, 'pages', csrf);
}

async function savePageRoute(form: FormData, env: Env): Promise<Response> {
  const oldSlug = String(form.get('id') || '').trim();
  const title = String(form.get('title') || '').trim() || '未命名页面';
  const slug = normalizeSlug(String(form.get('slug') || ''), title);
  const pageIndex = await getPageIndex(env, true);
  if (pageIndex.some((item) => item.slug === slug && item.slug !== oldSlug)) {
    return redirect('/admin/pages?error=slug');
  }
  const page: Page = {
    // 稳定 ID：改 slug 不漂移；旧表单未带 pageId 时回退到原 slug。
    id: String(form.get('pageId') || '').trim() || oldSlug || uid('page'),
    slug,
    title,
    content: String(form.get('content') || ''),
    status: form.get('status') === 'draft' ? 'draft' : 'published',
    updatedAt: nowISO(),
  };
  await savePage(env, page, oldSlug || undefined);
  await bumpVersion(env);
  return redirect('/admin/pages?saved=1');
}

/** 后台预览：按前台样式渲染已保存内容，草稿与定时未到的文章也能查看。 */
async function previewRoute(
  env: Env,
  slug: string,
  kind: 'post' | 'page',
  csrf: string,
): Promise<Response> {
  const settings = await getSettings(env);
  const banner = '<div class="notice">预览模式：读取最近一次保存的内容，访客看不到这个页面。</div>';
  if (kind === 'post') {
    const [post, categories] = await Promise.all([getPost(env, slug, true), getCategoryIndex(env)]);
    if (!post) {
      return adminLayout(
        settings,
        '预览失败',
        '<div class="admin-card"><h2>文章不存在</h2><p><a href="/admin/posts">返回文章列表</a></p></div>',
        'posts',
        csrf,
      );
    }
    const category = categories.find((item) => item.id === post.categoryId);
    const hint = isPubliclyVisible(post)
      ? ''
      : '<p class="hint">这篇文章尚未公开（草稿或定时未到），前台访客不可见。</p>';
    return adminLayout(
      settings,
      `预览 · ${post.title}`,
      `${banner}${postArticleHtml({ post, category })}${hint}`,
      'posts',
      csrf,
    );
  }
  const page = await getPage(env, slug, true);
  if (!page) {
    return adminLayout(
      settings,
      '预览失败',
      '<div class="admin-card"><h2>页面不存在</h2><p><a href="/admin/pages">返回页面列表</a></p></div>',
      'pages',
      csrf,
    );
  }
  return adminLayout(settings, `预览 · ${page.title}`, `${banner}${pageArticleHtml(page)}`, 'pages', csrf);
}

async function linksList(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env);
  const links = sortLinks(await getLinkIndex(env, true));
  const rows = links
    .map(
      (link) => `<tr><td><strong>${escapeHtml(link.name)}</strong><br><span class="hint">${escapeHtml(link.url)}</span></td>
      <td>${escapeHtml(link.category || '友链')}</td><td>${link.order}</td>
      <td><span class="status ${link.status}">${link.status === 'published' ? '展示中' : '隐藏'}</span></td>
      <td><div class="row-actions"><a class="btn btn-ghost btn-small" href="/admin/links/${encodeURIComponent(link.id)}/edit">编辑</a>
      <form method="post" action="/admin/links/${encodeURIComponent(link.id)}/delete">${hidden('_dummy', '', csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="确定删除这个友链吗？">删除</button></form></div></td></tr>`,
    )
    .join('');
  const content = `<div class="admin-card"><div class="section-head"><h2>友链管理</h2><a href="/admin/links/new">添加友链 →</a></div>
    <div class="table-wrap"><table><thead><tr><th>站点</th><th>分组</th><th>排序</th><th>状态</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="hint">暂无友链</td></tr>'}</tbody></table></div></div>`;
  return adminLayout(settings, '友链管理', content, 'links', csrf, notice);
}

async function linkEditor(env: Env, id: string | null, csrf: string): Promise<Response> {
  const settings = await getSettings(env);
  const links = await getLinkIndex(env, true);
  const existing = id ? links.find((item) => item.id === id) || null : null;
  if (id && !existing) return adminLayout(settings, '友链不存在', '<div class="admin-card"><h2>友链不存在</h2><p><a href="/admin/links">返回友链列表</a></p></div>', 'links', csrf);
  const current: LinkItem = existing || {
    id: uid('link'),
    name: '',
    url: '',
    description: '',
    avatar: '',
    category: '',
    order: links.length + 1,
    status: 'published',
    createdAt: nowISO(),
  };
  const content = `<div class="admin-card"><h2>${id ? '编辑友链' : '添加友链'}</h2>
    <form method="post" action="/admin/links">
      ${hidden('id', id || '', csrf)}
      <div class="form-grid">
        ${field('站点名称', 'name', current.name, 'text', 'required')}
        ${field('站点 URL', 'url', current.url, 'url', 'placeholder="https://..." required')}
        ${field('头像 URL（可选）', 'avatar', current.avatar, 'url', 'placeholder="https://..."')}
        ${field('分组', 'category', current.category, 'text', 'placeholder="工具 / 学习 / 社区"')}
        ${field('排序（越小越靠前）', 'order', current.order, 'number', 'min="0"')}
        ${select('状态', 'status', statusOptions(), current.status)}
        ${field('描述', 'description', current.description)}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">保存友链</button><a class="btn btn-ghost" href="/admin/links">取消</a></p>
    </form></div>`;
  return adminLayout(settings, id ? '编辑友链' : '添加友链', content, 'links', csrf);
}

async function saveLinkRoute(form: FormData, env: Env): Promise<Response> {
  const id = String(form.get('id') || '').trim() || uid('link');
  // 编辑时保留原创建时间，避免每次保存都被覆盖成当前时间。
  const existing = (await getLinkIndex(env)).find((item) => item.id === id) || null;
  const link: LinkItem = {
    id,
    name: String(form.get('name') || '').trim() || '未命名友链',
    url: String(form.get('url') || '').trim(),
    description: String(form.get('description') || '').trim(),
    avatar: String(form.get('avatar') || '').trim(),
    category: String(form.get('category') || '').trim(),
    order: Number(form.get('order') || 0) || 0,
    status: form.get('status') === 'draft' ? 'draft' : 'published',
    createdAt: existing?.createdAt || nowISO(),
  };
  await saveLink(env, link);
  await bumpVersion(env);
  return redirect('/admin/links?saved=1');
}

async function settingsPage(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env, true);
  const navText = settings.nav.map((item) => `${item.label}|${item.href}`).join('\n');
  const comments = settings.comments;
  const bed = settings.imageBed;
  const content = `<div class="admin-card"><h2>站点设置</h2>
    <form method="post" action="/admin/settings">
      ${hidden('_dummy', '', csrf)}
      <div class="form-grid">
        ${field('站点名称', 'name', settings.name, 'text', 'required')}
        ${field('站点 URL', 'url', settings.url, 'url', 'placeholder="https://blog.example.com"')}
        ${field('站点描述', 'description', settings.description)}
      </div>
      ${textarea('自定义导航（每行一条：名称|链接）', 'nav', navText, 6)}
      ${textarea('页脚文字', 'footer', settings.footer, 3)}

      <h2 style="margin-top:28px">图标 · 分享图 · 分享按钮</h2>
      <p class="hint" style="margin-bottom:14px">留空时使用内置默认：SVG 站点图标 / 自动生成的默认分享图。自定义地址请以 http:// 或 https:// 开头。</p>
      <div class="form-grid">
        ${field('Favicon 图标 URL（可选）', 'favicon', settings.favicon, 'url', 'placeholder="留空使用内置 /favicon.svg"')}
        ${field('默认 OG 分享图 URL（可选）', 'ogImage', settings.ogImage, 'url', 'placeholder="留空使用内置 /og-default.png（1200x630）"')}
      </div>
      <div class="field full" style="margin-top:6px">
        <label style="display:flex;gap:9px;align-items:center;font-weight:700;color:#3c5a62">
          <input type="checkbox" name="shareEnabled" style="width:auto" ${settings.share.enabled ? 'checked' : ''}>
          在文章详情页显示分享按钮
        </label>
        <span class="hint">包含复制链接、微信扫码、微博、QQ、X / Twitter、Telegram 与系统分享。二维码由 Worker 服务端本地生成，不依赖第三方服务。</span>
      </div>

      <h2 style="margin-top:28px">评论集成</h2>
      <p class="hint" style="margin-bottom:14px">选择评论服务商并填写配置，文章详情页会自动渲染评论区。</p>
      <div class="form-grid">
        ${select('评论服务商', 'commentsProvider', [
          { value: 'none', label: '不启用' },
          { value: 'giscus', label: 'Giscus（GitHub Discussions）' },
          { value: 'twikoo', label: 'Twikoo' },
          { value: 'waline', label: 'Waline' },
          { value: 'custom', label: '自定义嵌入代码' },
        ], comments.provider)}
        ${field('Giscus 仓库（owner/repo）', 'giscusRepo', comments.giscusRepo, 'text', 'placeholder="owner/repo"')}
        ${field('Giscus Repo ID', 'giscusRepoId', comments.giscusRepoId, 'text')}
        ${field('Giscus 分类 ID', 'giscusCategoryId', comments.giscusCategoryId, 'text')}
        ${field('Giscus 分类名', 'giscusCategory', comments.giscusCategory, 'text')}
        ${field('Twikoo 服务端地址', 'twikooUrl', comments.twikooUrl, 'url', 'placeholder="https://twikoo.example.com"')}
        ${field('Waline 服务端地址', 'walineUrl', comments.walineUrl, 'url', 'placeholder="https://waline.example.com"')}
      </div>
      ${textarea('自定义评论嵌入代码', 'customCommentsHtml', comments.customHtml, 5)}

      <h2 style="margin-top:28px">外部图床</h2>
      <p class="hint" style="margin-bottom:14px">配置后可在「图床」页面在线上传图片，链接自动记录，可直接粘贴到文章。</p>
      <div class="form-grid">
        ${select('图床服务商', 'imageBedProvider', [
          { value: 'none', label: '不启用' },
          { value: 'smms', label: 'SM.MS' },
          { value: 'telegraph', label: 'Telegraph' },
          { value: 'custom', label: '自定义上传 API' },
        ], bed.provider)}
        ${field('API Token / 凭证', 'imageBedToken', bed.token, 'password', 'placeholder="在图床服务商后台获取"')}
        ${field('自定义上传 API 地址', 'imageBedApiUrl', bed.apiUrl, 'url', 'placeholder="https://api.example.com/upload"')}
        ${field('自定义 API 文件字段名', 'imageBedFileField', bed.fileField, 'text', 'placeholder="file"')}
      </div>
      <p style="margin-top:18px"><button class="btn btn-primary" type="submit">保存设置</button></p>
    </form></div>`;
  return adminLayout(settings, '站点设置', content, 'settings', csrf, notice);
}

async function mediaPage(env: Env, csrf: string, notice: string): Promise<Response> {
  const settings = await getSettings(env, true);
  const bed = settings.imageBed;
  const records = await getMediaIndex(env, true);
  const status = imageBedStatus(bed);

  const configCard = `<div class="admin-card"><h2>外部图床</h2>
    <p>当前服务商：<strong>${escapeHtml(status.label)}</strong>${status.ready ? '<span class="status published">可用</span>' : '<span class="status draft">未就绪</span>'}</p>
    ${status.hint ? `<p class="hint">${escapeHtml(status.hint)}</p>` : ''}
    <p><a class="btn btn-ghost btn-small" href="/admin/settings">前往站点设置配置图床 →</a></p></div>`;

  const uploadCard = status.ready
    ? `<div class="admin-card"><h2>上传图片</h2>
      <form method="post" action="/admin/media/upload" enctype="multipart/form-data">
        ${hidden('_dummy', '', csrf)}
        <div class="field full"><label for="f-file">选择图片（≤ 10MB，jpg / png / gif / webp / avif / svg）</label>
        <input id="f-file" name="file" type="file" accept="image/*" required></div>
        <p style="margin-top:16px"><button class="btn btn-primary" type="submit">上传到 ${escapeHtml(status.label)}</button></p>
      </form>
      <p class="hint" style="margin-top:10px">上传由 Worker 代理完成，Token 不会暴露给浏览器。</p></div>`
    : '';

  const rows = [...records]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(
      (record) => `<tr>
        <td><img src="${escapeHtml(record.url)}" alt="${escapeHtml(record.name)}" loading="lazy" style="width:72px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--line)"></td>
        <td><strong>${escapeHtml(record.name)}</strong><br><span class="hint">${escapeHtml(record.url)}</span></td>
        <td>${escapeHtml(providerLabel(record.provider))}</td>
        <td>${formatDateTime(record.createdAt)}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-small" type="button" data-copy="${escapeHtml(record.url)}">复制链接</button>
          <form method="post" action="/admin/media/${encodeURIComponent(record.id)}/delete">${hidden('_dummy', '', csrf)}<button class="btn btn-danger btn-small" type="submit" data-confirm="${record.deleteHash ? '将同时从图床删除该图片，确定吗？' : '仅删除本地上传记录，图床上的文件不会被删除，确定吗？'}">删除</button></form>
        </div></td></tr>`,
    )
    .join('');

  const listCard = `<div class="admin-card"><div class="section-head"><h2>上传记录</h2><span class="hint">共 ${records.length} 张</span></div>
    <div class="table-wrap"><table><thead><tr><th>预览</th><th>文件 / 链接</th><th>来源</th><th>时间</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="hint">还没有上传记录。</td></tr>'}</tbody></table></div></div>`;

  return adminLayout(settings, '图床管理', `${configCard}${uploadCard}${listCard}`, 'media', csrf, notice);
}

async function mediaUploadRoute(form: FormData, env: Env, url: URL): Promise<Response> {
  const settings = await getSettings(env, true);
  const status = imageBedStatus(settings.imageBed);
  // 编辑器拖拽/粘贴上传走 ?json=1，返回 JSON；普通表单上传仍重定向回图床页。
  const wantsJson = url.searchParams.has('json');
  const fail = (code: string, message: string) =>
    wantsJson ? jsonResponse({ ok: false, message }, 400) : redirect(`/admin/media?error=${code}`);

  if (!status.ready) return fail('upload', '尚未配置图床，请先到「站点设置」启用外部图床。');
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) return fail('badtype', '请选择图片文件。');
  if (file.size > MAX_UPLOAD_BYTES) return fail('toobig', '图片大小超过 10MB 限制。');

  const result = await uploadToImageBed(settings.imageBed, file);
  if ('message' in result) {
    console.error('[qingyu-blog media] upload failed:', result.message);
    return fail(
      result.code === 'too_large' ? 'toobig' : result.code === 'bad_type' ? 'badtype' : 'upload',
      result.message,
    );
  }

  const record: MediaRecord = {
    id: uid('media'),
    url: result.url,
    name: file.name || 'image',
    provider: settings.imageBed.provider,
    size: file.size,
    deleteHash: result.deleteHash,
    createdAt: nowISO(),
  };
  await saveMediaRecord(env, record);
  return wantsJson
    ? jsonResponse({ ok: true, url: record.url, name: record.name })
    : redirect('/admin/media?uploaded=1');
}

async function mediaDeleteRoute(id: string, env: Env): Promise<Response> {
  const settings = await getSettings(env, true);
  const records = await getMediaIndex(env, true);
  const record = records.find((item) => item.id === id);
  if (!record) return redirect('/admin/media?deleted=1');
  // 尽力删除远端文件（仅 SM.MS 返回过 deleteHash），失败不影响记录清理。
  if (record.deleteHash) {
    await deleteRemoteImage(record.provider, settings.imageBed, record.deleteHash);
  }
  await deleteMediaRecord(env, id);
  return redirect('/admin/media?deleted=1');
}

async function routeAdmin(
  request: Request,
  env: Env,
  path: string,
  url: URL,
): Promise<Response> {
  const settings = await getSettings(env);

  if (path === '/admin/login') return loginRoute(request, env, url, settings);

  const session = await readSession(request, env);
  if (!session) {
    return redirect(`/admin/login?next=${encodeURIComponent(path + url.search)}`);
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (request.method === 'POST' && Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES + 1024 * 1024) {
    return textResponse('请求体过大（上限 11MB）。', 413);
  }
  const csrf = await csrfToken(env, session as SessionPayload);
  let form: FormData | null = null;
  if (request.method === 'POST') {
    try {
      form = await request.formData();
    } catch {
      return textResponse('请求格式错误，请刷新页面后重试。', 400);
    }
  }
  if (form && !timingSafeEqual(String(form.get('_csrf') || ''), csrf)) {
    return textResponse('CSRF 验证失败，请刷新页面后重试。', 403);
  }
  const notice = noticeFrom(url);

  if (path === '/admin/logout' && request.method === 'POST') {
    return new Response(null, {
      status: 302,
      headers: {
        Location: '/admin/login',
        'Set-Cookie': expiredCookieHeader(request),
        'Cache-Control': 'no-store',
      },
    });
  }

  if (path === '/admin/seed' && request.method === 'POST') {
    await seedDemoContent(env);
    return redirect('/admin?seeded=1');
  }

  if (path === '/admin/export' && request.method === 'POST') return exportRoute(env);

  // 预览：读取已保存内容按前台样式渲染，草稿与定时文章也可查看。
  let match = path.match(/^\/admin\/preview\/post\/([^/]+)$/);
  if (match && request.method === 'GET') return previewRoute(env, match[1], 'post', csrf);
  match = path.match(/^\/admin\/preview\/page\/([^/]+)$/);
  if (match && request.method === 'GET') return previewRoute(env, match[1], 'page', csrf);

  if (path === '/admin' || path === '/admin/') {
    if (request.method !== 'GET') return textResponse('Method Not Allowed', 405);
    return dashboard(env, csrf, notice);
  }

  if (path === '/admin/posts') {
    if (request.method === 'GET') return postsList(env, csrf, notice);
    if (request.method === 'POST' && form) return savePostRoute(form, env);
  }
  if (path === '/admin/posts/new' && request.method === 'GET') return postEditor(env, null, csrf);
  match = path.match(/^\/admin\/posts\/([^/]+)\/edit$/);
  if (match && request.method === 'GET') return postEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/posts\/([^/]+)\/delete$/);
  if (match && request.method === 'POST') {
    await deletePost(env, match[1]);
    await bumpVersion(env);
    return redirect('/admin/posts?deleted=1');
  }

  if (path === '/admin/categories') {
    if (request.method === 'GET') return categoriesList(env, csrf, notice);
    if (request.method === 'POST' && form) return saveCategoryRoute(form, env);
  }
  if (path === '/admin/categories/new' && request.method === 'GET') return categoryEditor(env, null, csrf);
  match = path.match(/^\/admin\/categories\/([^/]+)\/edit$/);
  if (match && request.method === 'GET') return categoryEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/categories\/([^/]+)\/delete$/);
  if (match && request.method === 'POST') {
    await deleteCategory(env, match[1]);
    await bumpVersion(env);
    return redirect('/admin/categories?deleted=1');
  }

  if (path === '/admin/pages') {
    if (request.method === 'GET') return pagesList(env, csrf, notice);
    if (request.method === 'POST' && form) return savePageRoute(form, env);
  }
  if (path === '/admin/pages/new' && request.method === 'GET') return pageEditor(env, null, csrf);
  match = path.match(/^\/admin\/pages\/([^/]+)\/edit$/);
  if (match && request.method === 'GET') return pageEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/pages\/([^/]+)\/delete$/);
  if (match && request.method === 'POST') {
    await deletePage(env, match[1]);
    await bumpVersion(env);
    return redirect('/admin/pages?deleted=1');
  }

  if (path === '/admin/links') {
    if (request.method === 'GET') return linksList(env, csrf, notice);
    if (request.method === 'POST' && form) return saveLinkRoute(form, env);
  }
  if (path === '/admin/links/new' && request.method === 'GET') return linkEditor(env, null, csrf);
  match = path.match(/^\/admin\/links\/([^/]+)\/edit$/);
  if (match && request.method === 'GET') return linkEditor(env, match[1], csrf);
  match = path.match(/^\/admin\/links\/([^/]+)\/delete$/);
  if (match && request.method === 'POST') {
    await deleteLink(env, match[1]);
    await bumpVersion(env);
    return redirect('/admin/links?deleted=1');
  }

  if (path === '/admin/settings') {
    if (request.method === 'GET') return settingsPage(env, csrf, notice);
    if (request.method === 'POST' && form) {
      const rawUrl = String(form.get('url') || '').trim().replace(/\/+$/g, '');
      if (rawUrl && !/^https?:\/\//i.test(rawUrl)) {
        return redirect('/admin/settings?error=url');
      }
      const comments = parseComments(form);
      if ('error' in comments) return redirect(`/admin/settings?error=${comments.error}`);
      const imageBed = parseImageBed(form, settings.imageBed);
      if ('error' in imageBed) return redirect(`/admin/settings?error=${imageBed.error}`);
      const favicon = String(form.get('favicon') || '').trim();
      const ogImage = String(form.get('ogImage') || '').trim();
      if ((favicon && !/^https?:\/\//i.test(favicon)) || (ogImage && !/^https?:\/\//i.test(ogImage))) {
        return redirect('/admin/settings?error=icon_url');
      }
      await updateSettings(env, (current) => ({
        ...current,
        name: String(form.get('name') || '').trim() || current.name,
        url: rawUrl,
        description: String(form.get('description') || '').trim(),
        footer: String(form.get('footer') || '').trim(),
        nav: parseNav(String(form.get('nav') || '')),
        favicon,
        ogImage,
        share: { enabled: form.get('shareEnabled') === 'on' },
        comments,
        imageBed,
        version: current.version + 1,
      }));
      return redirect('/admin/settings?saved=1');
    }
  }

  if (path === '/admin/media' && request.method === 'GET') return mediaPage(env, csrf, notice);
  if (path === '/admin/media/upload' && request.method === 'POST' && form) {
    return mediaUploadRoute(form, env, url);
  }
  match = path.match(/^\/admin\/media\/([^/]+)\/delete$/);
  if (match && request.method === 'POST') return mediaDeleteRoute(match[1], env);

  return htmlResponse(layout(settings, '未找到', '<div class="empty"><h2>后台页面不存在</h2><p><a href="/admin">返回概览</a></p></div>'), 404);
}

export async function handleAdmin(
  request: Request,
  env: Env,
  path: string,
  url: URL,
): Promise<Response> {
  return routeAdmin(request, env, path, url);
}
