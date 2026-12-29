import { handleAdmin } from './admin';
import {
  APPLE_TOUCH_ICON_PNG_BASE64,
  base64ToBytes,
  FAVICON_SVG,
  OG_DEFAULT_PNG_BASE64,
} from './assets';
import { renderComments } from './comments';
import { renderMarkdown } from './markdown';
import {
  getCategoryIndex,
  getLinkIndex,
  getPage,
  getPageIndex,
  getPost,
  getPostIndex,
  getSettings,
  sortLinks,
  sortPosts,
} from './store';
import {
  layout,
  notFoundPage,
  pagination,
  postCard,
  safeLinkCard,
  sectionHead,
  shareBar,
} from './theme';
import type { Env, PostSummary, SiteSettings } from './types';
import {
  escapeHtml,
  escapeXml,
  formatDate,
  highlight,
  htmlResponse,
  jsonResponse,
  localMonthKey,
  siteBaseUrl,
  textResponse,
} from './utils';

const PUBLIC_CACHE = 'public, max-age=60, s-maxage=3600, stale-while-revalidate=300';
/** 内置静态资源（favicon、默认分享图）：内容随版本固定，可长缓存。 */
const ASSET_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';

function pngResponse(base64: string): Response {
  return new Response(base64ToBytes(base64), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': ASSET_CACHE },
  });
}

/** 内置 favicon / 默认 OG 分享图，管理员未配置自定义 URL 时使用。 */
function staticAssetRoute(path: string): Response | null {
  if (path === '/favicon.svg') {
    return new Response(FAVICON_SVG, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': ASSET_CACHE,
      },
    });
  }
  // 老客户端按惯例请求 /favicon.ico：重定向到 SVG（现代浏览器均支持）。
  if (path === '/favicon.ico') {
    return new Response(null, {
      status: 302,
      headers: { Location: '/favicon.svg', 'Cache-Control': ASSET_CACHE },
    });
  }
  if (path === '/og-default.png') return pngResponse(OG_DEFAULT_PNG_BASE64);
  if (path === '/apple-touch-icon.png') return pngResponse(APPLE_TOUCH_ICON_PNG_BASE64);
  return null;
}

function page(body: string, status = 200, headers: HeadersInit = {}): Response {
  return htmlResponse(body, status, { 'Cache-Control': PUBLIC_CACHE, ...headers });
}

function notFound(settings: SiteSettings, origin?: string): Response {
  return page(notFoundPage(settings, origin), 404, { 'Cache-Control': 'no-store' });
}

function hero(settings: SiteSettings): string {
  return `<section class="hero"><div class="wrap hero-grid">
    <div>
      <span class="eyebrow">清新记录 · 随时发布</span>
      <h1>把想法写在<span>青屿</span>上</h1>
      <p class="lead">${escapeHtml(settings.description)}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/posts">开始阅读</a>
        <a class="btn btn-ghost" href="/admin">进入后台</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="art-card one"><div class="art-dot"></div><div class="art-line"></div><div class="art-line short blue"></div></div>
      <div class="art-card two"><div class="art-dot orange"></div><div class="art-line orange"></div><div class="art-line short"></div></div>
      <div class="art-card three"><div class="art-line blue"></div><div class="art-line"></div><div class="art-line short orange"></div></div>
    </div>
  </div></section>`;
}

async function homeRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const [postIndex, categories, links] = await Promise.all([
    getPostIndex(env),
    getCategoryIndex(env),
    getLinkIndex(env),
  ]);
  const posts = sortPosts(postIndex.filter((item) => item.status === 'published'));
  const featured = posts[0];
  const rest = posts.slice(1, 7);
  const categoryCards = categories
    .slice(0, 8)
    .map((category) => {
      const count = posts.filter((post) => post.categoryId === category.id).length;
      return `<a class="category-chip" href="/categories/${encodeURIComponent(category.slug)}"><strong>${escapeHtml(category.name)}</strong><span>${count} 篇文章</span></a>`;
    })
    .join('');
  const linkCards = sortLinks(links.filter((item) => item.status === 'published'))
    .slice(0, 3)
    .map((link) =>
      safeLinkCard({
        name: link.name,
        url: link.url,
        description: link.description,
        avatar: link.avatar,
        category: link.category,
      }),
    )
    .join('');

  const featuredHtml = featured
    ? `<section class="section wrap">${sectionHead('最新文章', '最近写下的一些内容', '/posts')}
        <div class="card featured">
          <div><span class="pill">编辑精选</span><h3>${escapeHtml(featured.title)}</h3><p>${escapeHtml(featured.excerpt)}</p><a class="btn btn-primary btn-small" href="/posts/${encodeURIComponent(featured.slug)}">阅读全文 →</a></div>
          <div class="featured-visual"><span>青</span></div>
        </div>
        ${rest.length ? `<div class="grid grid-3" style="margin-top:20px">${rest.map((item) => postCard(item, categories)).join('')}</div>` : ''}
      </section>`
    : `<section class="section wrap"><div class="empty"><h2>还没有文章</h2><p>登录后台写下第一篇，或在概览页初始化示例内容。</p><a class="btn btn-primary" href="/admin">进入后台</a></div></section>`;

  const body = `${hero(settings)}
    ${featuredHtml}
    <section class="section wrap">${sectionHead('文章分类', '按主题快速找到想看的内容', '/categories')}<div class="category-strip">${categoryCards || '<span class="hint">暂无分类</span>'}</div></section>
    <section class="section wrap">${sectionHead('友情链接', '一些值得逛逛的地方', '/links')}<div class="link-grid">${linkCards || '<span class="hint">暂无友链</span>'}</div></section>`;

  return page(layout(settings, '首页', body, { description: settings.description, active: 'home', origin: url.origin }));
}

async function postsRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const [postIndex, categories] = await Promise.all([getPostIndex(env), getCategoryIndex(env)]);
  const posts = sortPosts(postIndex.filter((item) => item.status === 'published'));
  const perPage = 9;
  const totalPages = Math.max(1, Math.ceil(posts.length / perPage));
  const requested = Number(url.searchParams.get('page') || 1);
  const current = Number.isFinite(requested) ? Math.min(Math.max(1, Math.floor(requested)), totalPages) : 1;
  const slice = posts.slice((current - 1) * perPage, current * perPage);
  const body = `<section class="section wrap">
    ${sectionHead('全部文章', `共 ${posts.length} 篇，按时间倒序排列`)}
    <div class="grid grid-3">${slice.map((post) => postCard(post, categories)).join('') || '<div class="empty"><h2>还没有文章</h2></div>'}</div>
    ${pagination(current, totalPages, '/posts')}
  </section>`;
  return page(layout(settings, '文章', body, { description: settings.description, active: 'posts', origin: url.origin, canonicalPath: '/posts' }));
}

async function postDetailRoute(env: Env, settings: SiteSettings, slug: string, url: URL): Promise<Response> {
  const [post, postIndex, categories] = await Promise.all([
    getPost(env, slug),
    getPostIndex(env),
    getCategoryIndex(env),
  ]);
  if (!post || post.status !== 'published') return notFound(settings, url.origin);
  const category = categories.find((item) => item.id === post.categoryId);
  const related = sortPosts(
    postIndex.filter((item) => item.status === 'published' && item.categoryId === post.categoryId && item.slug !== slug),
  ).slice(0, 3);

  const base = siteBaseUrl(settings.url, url.origin);
  const postUrl = `${base}/posts/${encodeURIComponent(slug)}`;
  const shareHtml = settings.share.enabled ? shareBar(postUrl, `${post.title} · ${settings.name}`) : '';

  const body = `<article class="article">
    <header class="article-header">
      <div class="card-top"><span class="pill" ${category?.color ? `style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}"` : ''}>${escapeHtml(category?.name || '未分类')}</span><time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time></div>
      <h1>${escapeHtml(post.title)}</h1>
      <div class="article-meta"><span>发布于 ${formatDate(post.publishedAt)}</span><span>更新于 ${formatDate(post.updatedAt)}</span><span>${post.tags.map((tag) => `#${escapeHtml(tag)}`).join('  ')}</span></div>
    </header>
    <div class="markdown">${renderMarkdown(post.content)}</div>
    ${shareHtml}
  </article>
  ${renderComments(settings)}
  ${related.length ? `<section class="section wrap">${sectionHead('相关文章', '继续读点别的', '/posts')}<div class="grid grid-3">${related.map((item) => postCard(item, categories)).join('')}</div></section>` : ''}`;

  return page(layout(settings, post.title, body, {
    description: post.excerpt || settings.description,
    active: 'post',
    origin: url.origin,
    canonicalPath: `/posts/${encodeURIComponent(slug)}`,
    og: {
      type: 'article',
      image: post.cover || undefined,
      url: postUrl,
      publishedTime: post.publishedAt,
      tags: post.tags,
    },
  }));
}

async function categoriesRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const [categories, posts] = await Promise.all([getCategoryIndex(env), getPostIndex(env)]);
  const body = `<section class="section wrap">
    ${sectionHead('文章分类', '按主题浏览全部内容')}
    <div class="grid grid-3">${categories.map((category) => {
      const count = posts.filter((item) => item.status === 'published' && item.categoryId === category.id).length;
      return `<a class="card post-card" href="/categories/${encodeURIComponent(category.slug)}"><div class="card-top"><span class="pill" style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}">分类</span><span>${count} 篇</span></div><h3>${escapeHtml(category.name)}</h3><p>${escapeHtml(category.description || '暂无描述')}</p><span class="read-more">查看文章 →</span></a>`;
    }).join('') || '<div class="empty"><h2>暂无分类</h2></div>'}</div>
  </section>`;
  return page(layout(settings, '分类', body, { active: 'categories', origin: url.origin, canonicalPath: '/categories' }));
}

async function categoryDetailRoute(env: Env, settings: SiteSettings, slug: string, url: URL): Promise<Response> {
  const [categories, posts] = await Promise.all([getCategoryIndex(env), getPostIndex(env)]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) return notFound(settings, url.origin);
  const list = sortPosts(posts.filter((item) => item.status === 'published' && item.categoryId === category.id));
  const body = `<section class="section wrap">
    ${sectionHead(category.name, category.description || '这个分类下的全部文章', '/categories', '所有分类')}
    <div class="grid grid-3">${list.map((item) => postCard(item, categories)).join('') || '<div class="empty"><h2>这个分类还没有文章</h2></div>'}</div>
  </section>`;
  return page(layout(settings, category.name, body, { description: category.description, active: 'categories', origin: url.origin, canonicalPath: `/categories/${encodeURIComponent(slug)}` }));
}

async function pagesRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const pages = await getPageIndex(env);
  const list = pages.filter((item) => item.status === 'published');
  const body = `<section class="section wrap">
    ${sectionHead('独立页面', '关于、项目与更多内容')}
    <div class="grid grid-3">${list.map((item) => `<a class="card post-card" href="/pages/${encodeURIComponent(item.slug)}"><div class="card-top"><span class="pill">页面</span><span>${formatDate(item.updatedAt)}</span></div><h3>${escapeHtml(item.title)}</h3><span class="read-more">查看页面 →</span></a>`).join('') || '<div class="empty"><h2>暂无页面</h2></div>'}</div>
  </section>`;
  return page(layout(settings, '页面', body, { active: 'pages', origin: url.origin, canonicalPath: '/pages' }));
}

async function pageDetailRoute(env: Env, settings: SiteSettings, slug: string, url: URL): Promise<Response> {
  const pageData = await getPage(env, slug);
  if (!pageData || pageData.status !== 'published') return notFound(settings, url.origin);
  const body = `<article class="article"><header class="article-header"><div class="card-top"><span class="pill">独立页面</span><time>${formatDate(pageData.updatedAt)}</time></div><h1>${escapeHtml(pageData.title)}</h1></header><div class="markdown">${renderMarkdown(pageData.content)}</div></article>`;
  return page(layout(settings, pageData.title, body, { active: 'pages', origin: url.origin, canonicalPath: `/pages/${encodeURIComponent(slug)}` }));
}

async function linksRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const links = sortLinks((await getLinkIndex(env)).filter((item) => item.status === 'published'));
  const groups = new Map<string, typeof links>();
  for (const link of links) {
    const key = link.category || '友链';
    groups.set(key, [...(groups.get(key) || []), link]);
  }
  const body = `<section class="section wrap">
    ${sectionHead('友情链接', '和这些有趣的站点一起连接')}
    ${[...groups.entries()]
      .map(
        ([name, items]) => `<div style="margin-bottom:30px"><h2 style="font-size:1.15rem;margin-bottom:14px">${escapeHtml(name)}</h2><div class="link-grid">${items.map((link) => safeLinkCard(link)).join('')}</div></div>`,
      )
      .join('') || '<div class="empty"><h2>暂无友链</h2><p>可以在后台添加。</p></div>'}
  </section>`;
  return page(layout(settings, '友链', body, { active: 'links', origin: url.origin, canonicalPath: '/links' }));
}

async function archiveRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const posts = sortPosts((await getPostIndex(env)).filter((item) => item.status === 'published'));
  const groups = new Map<string, PostSummary[]>();
  for (const post of posts) {
    const key = localMonthKey(post.publishedAt);
    groups.set(key, [...(groups.get(key) || []), post]);
  }
  const body = `<section class="section wrap">${sectionHead('文章归档', '按月份整理')}
    ${[...groups.entries()]
      .map(
        ([month, items]) => `<div class="archive-group"><h2 class="archive-year">${escapeHtml(month.replace('-', ' 年 '))} 月</h2><ul class="archive-list">${items.map((item) => `<li><a href="/posts/${encodeURIComponent(item.slug)}">${escapeHtml(item.title)}</a><time>${formatDate(item.publishedAt)}</time></li>`).join('')}</ul></div>`,
      )
      .join('') || '<div class="empty"><h2>暂无归档</h2></div>'}
  </section>`;
  return page(layout(settings, '归档', body, { active: 'posts', origin: url.origin, canonicalPath: '/archive' }));
}

async function searchRoute(env: Env, settings: SiteSettings, url: URL): Promise<Response> {
  const query = String(url.searchParams.get('q') || '').trim();
  const [postIndex, categories, pages] = await Promise.all([
    getPostIndex(env),
    getCategoryIndex(env),
    getPageIndex(env),
  ]);
  const published = sortPosts(postIndex.filter((item) => item.status === 'published'));
  const lower = query.toLowerCase();
  // 全文搜索：标题、摘要、标签、正文索引片段（savePost 时已生成 searchText）
  const results = lower
    ? published.filter((post) =>
        [post.title, post.excerpt, ...post.tags, post.searchText || '']
          .join(' ')
          .toLowerCase()
          .includes(lower),
      )
    : [];
  const pageResults = lower
    ? pages.filter((item) => item.status === 'published' && item.title.toLowerCase().includes(lower))
    : [];

  const resultCards = results
    .map((post) => {
      const category = categories.find((item) => item.id === post.categoryId);
      const color = category?.color || '#0fb6a4';
      const snippetSource = (post.searchText || post.excerpt || '').slice(0, 160);
      // 正文命中时优先展示关键词附近的上下文
      let snippet = snippetSource;
      const pos = lower ? snippetSource.toLowerCase().indexOf(lower) : -1;
      if (pos > 60) snippet = `…${snippetSource.slice(pos - 60, pos + 100)}`;
      return `<article class="card post-card">
        <a href="/posts/${encodeURIComponent(post.slug)}">
          <div class="card-top"><span class="pill" style="background:${escapeHtml(color)}1a;color:${escapeHtml(color)}">${escapeHtml(category?.name || '未分类')}</span><time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time></div>
          <h3>${highlight(post.title, query)}</h3>
          <p>${highlight(snippet, query)}</p>
          <span class="read-more">阅读全文 →</span>
        </a>
      </article>`;
    })
    .join('');
  const pageCards = pageResults
    .map(
      (item) =>
        `<a class="card post-card" href="/pages/${encodeURIComponent(item.slug)}"><div class="card-top"><span class="pill">页面</span><span>${formatDate(item.updatedAt)}</span></div><h3>${highlight(item.title, query)}</h3><span class="read-more">查看页面 →</span></a>`,
    )
    .join('');

  const body = `<section class="section wrap">
    ${sectionHead('搜索文章', lower ? `找到 ${results.length} 篇文章、${pageResults.length} 个页面与「${query}」相关` : '输入关键词开始查找')}
    <form class="search-box" method="get" action="/search"><input name="q" value="${escapeHtml(query)}" placeholder="搜索标题、正文、摘要或标签" aria-label="搜索关键词"><button class="btn btn-primary" type="submit">搜索</button></form>
    ${lower && results.length ? `<div class="grid grid-3">${resultCards}</div>` : ''}
    ${lower && pageResults.length ? `<h2 style="font-size:1.15rem;margin:26px 0 14px">独立页面</h2><div class="grid grid-3">${pageCards}</div>` : ''}
    ${lower && !results.length && !pageResults.length ? '<div class="empty"><h2>没有找到相关内容</h2><p>换个关键词试试。</p></div>' : ''}
    ${!lower ? '<p class="hint">支持搜索文章标题、正文片段、摘要与标签。</p>' : ''}
  </section>`;
  // 搜索只读取摘要索引，开销低；结果不进缓存，避免任意关键词撑爆 Cache API。
  return page(layout(settings, '搜索', body, {
    active: 'search', origin: url.origin, canonicalPath: '/search',
  }), 200, { 'Cache-Control': 'no-store' });
}

function rssRoute(settings: SiteSettings, posts: PostSummary[], origin: string): Response {
  const base = siteBaseUrl(settings.url, origin);
  const items = posts
    .slice(0, 20)
    .map((post) => {
      const link = `${base}/posts/${encodeURIComponent(post.slug)}`;
      return `<item><title>${escapeXml(post.title)}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate><description>${escapeXml(post.excerpt)}</description></item>`;
    })
    .join('');
  const imageUrl = /^https?:\/\//i.test(settings.ogImage)
    ? settings.ogImage
    : `${base}/og-default.png`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(settings.name)}</title><link>${escapeXml(base)}</link><description>${escapeXml(settings.description)}</description><language>zh-CN</language><image><url>${escapeXml(imageUrl)}</url><title>${escapeXml(settings.name)}</title><link>${escapeXml(base)}</link></image>${items}</channel></rss>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': PUBLIC_CACHE },
  });
}

function sitemapRoute(
  settings: SiteSettings,
  posts: PostSummary[],
  categorySlugs: string[],
  pageSlugs: string[],
  origin: string,
): Response {
  const base = siteBaseUrl(settings.url, origin);
  const locs = [
    { url: `${base}/`, lastmod: new Date().toISOString() },
    { url: `${base}/posts`, lastmod: new Date().toISOString() },
    { url: `${base}/archive`, lastmod: new Date().toISOString() },
    { url: `${base}/categories`, lastmod: new Date().toISOString() },
    { url: `${base}/pages`, lastmod: new Date().toISOString() },
    { url: `${base}/links`, lastmod: new Date().toISOString() },
    ...posts.map((post) => ({ url: `${base}/posts/${encodeURIComponent(post.slug)}`, lastmod: post.updatedAt })),
    ...categorySlugs.map((slug) => ({ url: `${base}/categories/${encodeURIComponent(slug)}`, lastmod: new Date().toISOString() })),
    ...pageSlugs.map((slug) => ({ url: `${base}/pages/${encodeURIComponent(slug)}`, lastmod: new Date().toISOString() })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs
    .map((item) => `<url><loc>${escapeXml(item.url)}</loc><lastmod>${escapeXml(item.lastmod.slice(0, 10))}</lastmod></url>`)
    .join('')}</urlset>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': PUBLIC_CACHE },
  });
}

async function publicRoute(
  env: Env,
  settings: SiteSettings,
  path: string,
  url: URL,
): Promise<Response> {
  if (path === '/' ) return homeRoute(env, settings, url);
  if (path === '/posts') return postsRoute(env, settings, url);
  if (path === '/categories') return categoriesRoute(env, settings, url);
  if (path === '/pages') return pagesRoute(env, settings, url);
  if (path === '/links') return linksRoute(env, settings, url);
  if (path === '/archive') return archiveRoute(env, settings, url);
  if (path === '/search') return searchRoute(env, settings, url);

  // 路径已在入口处整体解码一次，这里的捕获段直接使用，避免二次解码抛 URIError。
  let match = path.match(/^\/posts\/([^/]+)$/);
  if (match) return postDetailRoute(env, settings, match[1], url);
  match = path.match(/^\/categories\/([^/]+)$/);
  if (match) return categoryDetailRoute(env, settings, match[1], url);
  match = path.match(/^\/pages\/([^/]+)$/);
  if (match) return pageDetailRoute(env, settings, match[1], url);

  if (path === '/rss.xml' || path === '/sitemap.xml' || path === '/robots.txt') {
    const posts = sortPosts((await getPostIndex(env)).filter((item) => item.status === 'published'));
    if (path === '/rss.xml') return rssRoute(settings, posts, url.origin);
    const base = siteBaseUrl(settings.url, url.origin);
    if (path === '/robots.txt') {
      return textResponse(`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`, 200, {
        'Cache-Control': PUBLIC_CACHE,
      });
    }
    const [categories, pages] = await Promise.all([getCategoryIndex(env), getPageIndex(env)]);
    return sitemapRoute(
      settings,
      posts,
      categories.map((item) => item.slug),
      pages.filter((item) => item.status === 'published').map((item) => item.slug),
      url.origin,
    );
  }

  return notFound(settings, url.origin);
}

async function withCache(
  request: Request,
  ctx: ExecutionContext,
  version: number,
  path: string,
  handler: () => Promise<Response>,
): Promise<Response> {
  const cache = caches.default;
  const cacheUrl = new URL(request.url);
  cacheUrl.search = '';
  // 只有文章列表页使用 page 参数：先规范化再入键，其余页面的查询串直接丢弃，
  // 避免任意 ?page= / ?utm= 组合生成无限缓存条目把 Cache API 撑爆。
  if (path === '/posts') {
    const rawPage = Number(new URL(request.url).searchParams.get('page') ?? '1');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? String(Math.floor(rawPage)) : '1';
    cacheUrl.searchParams.set('page', page);
  }
  cacheUrl.searchParams.set('__blog_v', String(version || 1));
  const cacheKey = new Request(cacheUrl.toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;
  const response = await handler();
  const cacheControl = response.headers.get('Cache-Control') || '';
  if (
    response.status === 200 &&
    request.method === 'GET' &&
    cacheControl.includes('public')
  ) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    let requestOrigin: string | undefined;
    try {
      const url = new URL(request.url);
      requestOrigin = url.origin;
      // 畸形百分号编码（如 /%ZZ）会让 decodeURIComponent 抛 URIError，
      // 兜底回退到原始路径，交由后续路由返回 404，而不是 500。
      let path: string;
      try {
        path = decodeURIComponent(url.pathname.replace(/\/+$/, '') || '/');
      } catch {
        path = url.pathname.replace(/\/+$/, '') || '/';
      }

      if (path === '/health') {
        return jsonResponse({ ok: true, service: 'qingyu-blog', time: new Date().toISOString() });
      }

      // 内置 favicon / 默认分享图：直接命中，不读 KV，免费计划下最省资源。
      const asset = staticAssetRoute(path);
      if (asset) return asset;

      if (path === '/admin' || path.startsWith('/admin/')) {
        return handleAdmin(request, env, path, url);
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return textResponse('Method Not Allowed', 405);
      }

      const settings = await getSettings(env);
      return withCache(request, ctx, settings.version, path, () =>
        publicRoute(env, settings, path, url),
      );
    } catch (error) {
      console.error('[qingyu-blog]', error);
      try {
        const settings = await getSettings(env);
        return htmlResponse(
          layout(
            settings,
            '服务暂时不可用',
            `<div class="empty"><h2>出了点小问题</h2><p>请稍后再试；如果问题持续，请检查 KV 绑定与环境变量配置。</p></div>`,
            { origin: requestOrigin },
          ),
          500,
          { 'Cache-Control': 'no-store' },
        );
      } catch {
        return textResponse('Internal Server Error', 500);
      }
    }
  },
} satisfies ExportedHandler<Env>;
