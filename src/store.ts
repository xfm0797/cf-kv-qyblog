import type {
  Category,
  CategorySummary,
  CommentsConfig,
  Env,
  ImageBedConfig,
  LinkItem,
  MediaRecord,
  Page,
  PageSummary,
  Post,
  PostSummary,
  ShareConfig,
  SiteSettings,
} from './types';
import { invalidateMemo, markdownToPlainText, memo, nowISO, uid } from './utils';

const INDEX_TTL = 20_000;
const OBJECT_TTL = 30_000;

/**
 * 仅保留 isolate 内串行锁。
 *
 * 说明：KV 是最终一致的，用 get/put/delete 实现的"分布式锁"无法真正互斥，
 * 反而增加 4~6 次 KV 读写与 subrequest 开销，对免费计划不划算。
 * 同一 isolate 内的并发用本地锁串行化即可；跨 isolate 的极小概率覆盖
 * 由版本号 + 前台缓存失效兜底，若需强一致索引应改用 D1 / Durable Object。
 */
const localLocks = new Map<string, Promise<void>>();

async function withMutationLock<T>(_env: Env, key: string, task: () => Promise<T>): Promise<T> {
  const previous = localLocks.get(key) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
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

const KEYS = {
  settings: 'meta:site',
  posts: 'meta:post_index',
  pages: 'meta:page_index',
  categories: 'meta:category_index',
  links: 'meta:link_index',
  media: 'meta:media_index',
} as const;

export const DEFAULT_COMMENTS: CommentsConfig = {
  provider: 'none',
  giscusRepo: '',
  giscusRepoId: '',
  giscusCategory: 'Announcements',
  giscusCategoryId: '',
  twikooUrl: '',
  walineUrl: '',
  customHtml: '',
};

export const DEFAULT_IMAGE_BED: ImageBedConfig = {
  provider: 'none',
  token: '',
  apiUrl: '',
  fileField: 'file',
};

export const DEFAULT_SHARE: ShareConfig = {
  enabled: true,
};

const DEFAULT_SETTINGS: SiteSettings = {
  name: '青屿札记',
  description: '记录技术、生活与灵感的一片清新小岛。',
  url: '',
  footer: '基于 Cloudflare Workers + KV 构建 · 轻量、快速、自由。',
  nav: [],
  comments: DEFAULT_COMMENTS,
  imageBed: DEFAULT_IMAGE_BED,
  favicon: '',
  ogImage: '',
  share: DEFAULT_SHARE,
  version: 1,
};

async function getIndex<T>(env: Env, key: string, force = false): Promise<T[]> {
  if (force) invalidateMemo(key);
  return memo(key, INDEX_TTL, async () => {
    const value = await env.BLOG_KV.get<T[]>(key, 'json');
    return Array.isArray(value) ? value : [];
  });
}

async function setIndex<T>(env: Env, key: string, value: T[]): Promise<void> {
  await env.BLOG_KV.put(key, JSON.stringify(value));
  invalidateMemo(key);
}

async function mutateIndex<T>(
  env: Env,
  key: string,
  mutator: (items: T[]) => T[],
): Promise<void> {
  await withMutationLock(env, key, async () => {
    const current = await getIndex<T>(env, key, true);
    await setIndex(env, key, mutator(current));
  });
}

export async function getSettings(env: Env, force = false): Promise<SiteSettings> {
  if (force) invalidateMemo(KEYS.settings);
  return memo(KEYS.settings, 60_000, async () => {
    const saved = await env.BLOG_KV.get<Partial<SiteSettings>>(KEYS.settings, 'json');
    const base: SiteSettings = {
      ...DEFAULT_SETTINGS,
      name: env.SITE_NAME || DEFAULT_SETTINGS.name,
      description: env.SITE_DESCRIPTION || DEFAULT_SETTINGS.description,
      url: env.SITE_URL || '',
    };
    return {
      ...base,
      ...(saved || {}),
      nav: Array.isArray(saved?.nav) ? saved.nav : base.nav,
      comments: { ...DEFAULT_COMMENTS, ...(saved?.comments || {}) },
      imageBed: { ...DEFAULT_IMAGE_BED, ...(saved?.imageBed || {}) },
      share: { ...DEFAULT_SHARE, ...(saved?.share || {}) },
      version: saved?.version && saved.version > 0 ? saved.version : base.version,
    };
  });
}

export async function saveSettings(env: Env, settings: SiteSettings): Promise<void> {
  await env.BLOG_KV.put(KEYS.settings, JSON.stringify(settings));
  invalidateMemo(KEYS.settings);
}

export async function updateSettings(
  env: Env,
  updater: (current: SiteSettings) => SiteSettings,
): Promise<SiteSettings> {
  return withMutationLock(env, KEYS.settings, async () => {
    const current = await getSettings(env, true);
    const next = updater(current);
    await saveSettings(env, next);
    return next;
  });
}

export async function bumpVersion(env: Env): Promise<void> {
  await updateSettings(env, (current) => ({ ...current, version: current.version + 1 }));
}

export async function getPostIndex(env: Env, force = false): Promise<PostSummary[]> {
  return getIndex<PostSummary>(env, KEYS.posts, force);
}

export async function getPageIndex(env: Env, force = false): Promise<PageSummary[]> {
  return getIndex<PageSummary>(env, KEYS.pages, force);
}

export async function getCategoryIndex(env: Env, force = false): Promise<CategorySummary[]> {
  return getIndex<CategorySummary>(env, KEYS.categories, force);
}

export async function getLinkIndex(env: Env, force = false): Promise<LinkItem[]> {
  return getIndex<LinkItem>(env, KEYS.links, force);
}

function postSummary(post: Post): PostSummary {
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
    searchText: markdownToPlainText(post.content, 1000),
  };
}

function pageSummary(page: Page): PageSummary {
  return {
    id: page.id,
    slug: page.slug,
    title: page.title,
    status: page.status,
    updatedAt: page.updatedAt,
  };
}

function categorySummary(category: Category): CategorySummary {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    color: category.color,
  };
}

export async function getPost(env: Env, slug: string, force = false): Promise<Post | null> {
  const key = `post:${slug}`;
  if (force) invalidateMemo(key);
  return memo(key, OBJECT_TTL, () => env.BLOG_KV.get<Post>(key, 'json'));
}

export async function savePost(env: Env, post: Post, oldSlug?: string): Promise<void> {
  // 先写新键再删旧键：写入失败时旧 slug 仍可访问，避免改 slug 时丢内容。
  await env.BLOG_KV.put(`post:${post.slug}`, JSON.stringify(post));
  invalidateMemo(`post:${post.slug}`);
  if (oldSlug && oldSlug !== post.slug) {
    await env.BLOG_KV.delete(`post:${oldSlug}`);
    invalidateMemo(`post:${oldSlug}`);
  }
  await mutateIndex<PostSummary>(env, KEYS.posts, (index) => [
    postSummary(post),
    ...index.filter((item) => item.slug !== post.slug && item.slug !== oldSlug),
  ]);
}

export async function deletePost(env: Env, slug: string): Promise<void> {
  await env.BLOG_KV.delete(`post:${slug}`);
  invalidateMemo(`post:${slug}`);
  await mutateIndex<PostSummary>(env, KEYS.posts, (index) =>
    index.filter((item) => item.slug !== slug),
  );
}

export async function getPage(env: Env, slug: string, force = false): Promise<Page | null> {
  const key = `page:${slug}`;
  if (force) invalidateMemo(key);
  return memo(key, OBJECT_TTL, () => env.BLOG_KV.get<Page>(key, 'json'));
}

export async function savePage(env: Env, page: Page, oldSlug?: string): Promise<void> {
  // 先写新键再删旧键，避免写入失败时页面内容丢失。
  await env.BLOG_KV.put(`page:${page.slug}`, JSON.stringify(page));
  invalidateMemo(`page:${page.slug}`);
  if (oldSlug && oldSlug !== page.slug) {
    await env.BLOG_KV.delete(`page:${oldSlug}`);
    invalidateMemo(`page:${oldSlug}`);
  }
  await mutateIndex<PageSummary>(env, KEYS.pages, (index) => [
    pageSummary(page),
    ...index.filter((item) => item.slug !== page.slug && item.slug !== oldSlug),
  ]);
}

export async function deletePage(env: Env, slug: string): Promise<void> {
  await env.BLOG_KV.delete(`page:${slug}`);
  invalidateMemo(`page:${slug}`);
  await mutateIndex<PageSummary>(env, KEYS.pages, (index) =>
    index.filter((item) => item.slug !== slug),
  );
}

export async function getCategory(env: Env, slug: string, force = false): Promise<Category | null> {
  const key = `category:${slug}`;
  if (force) invalidateMemo(key);
  return memo(key, OBJECT_TTL, () => env.BLOG_KV.get<Category>(key, 'json'));
}

export async function saveCategory(
  env: Env,
  category: Category,
  oldSlug?: string,
): Promise<void> {
  // 先写新键再删旧键，避免写入失败时分类数据丢失。
  await env.BLOG_KV.put(`category:${category.slug}`, JSON.stringify(category));
  invalidateMemo(`category:${category.slug}`);
  if (oldSlug && oldSlug !== category.slug) {
    await env.BLOG_KV.delete(`category:${oldSlug}`);
    invalidateMemo(`category:${oldSlug}`);
  }
  await mutateIndex<CategorySummary>(env, KEYS.categories, (index) => [
    categorySummary(category),
    ...index.filter((item) => item.slug !== category.slug && item.slug !== oldSlug),
  ]);
}

export async function deleteCategory(env: Env, slug: string): Promise<void> {
  const category = await getCategory(env, slug, true);
  const affectedIds = new Set([slug, category?.id].filter(Boolean) as string[]);
  const now = nowISO();

  // 批量解除关联：一次锁、一次索引写入，避免逐篇 savePost 造成的多次读写与 subrequest。
  await withMutationLock(env, KEYS.posts, async () => {
    const index = await getIndex<PostSummary>(env, KEYS.posts, true);
    const nextIndex: PostSummary[] = [];
    for (const item of index) {
      if (!affectedIds.has(item.categoryId)) {
        nextIndex.push(item);
        continue;
      }
      const post = await getPost(env, item.slug, true);
      if (post) {
        const changed: Post = { ...post, categoryId: '', updatedAt: now };
        await env.BLOG_KV.put(`post:${post.slug}`, JSON.stringify(changed));
        invalidateMemo(`post:${post.slug}`);
        nextIndex.push(postSummary(changed));
      } else {
        nextIndex.push({ ...item, categoryId: '' });
      }
    }
    await setIndex(env, KEYS.posts, nextIndex);
  });

  await env.BLOG_KV.delete(`category:${slug}`);
  invalidateMemo(`category:${slug}`);
  await mutateIndex<CategorySummary>(env, KEYS.categories, (index) =>
    index.filter((item) => item.slug !== slug),
  );
}

export async function saveLink(env: Env, link: LinkItem): Promise<void> {
  await env.BLOG_KV.put(`link:${link.id}`, JSON.stringify(link));
  invalidateMemo(`link:${link.id}`);
  await mutateIndex<LinkItem>(env, KEYS.links, (index) => [
    link,
    ...index.filter((item) => item.id !== link.id),
  ]);
}

export async function deleteLink(env: Env, id: string): Promise<void> {
  await env.BLOG_KV.delete(`link:${id}`);
  invalidateMemo(`link:${id}`);
  await mutateIndex<LinkItem>(env, KEYS.links, (index) =>
    index.filter((item) => item.id !== id),
  );
}

export async function getMediaIndex(env: Env, force = false): Promise<MediaRecord[]> {
  return getIndex<MediaRecord>(env, KEYS.media, force);
}

export async function saveMediaRecord(env: Env, record: MediaRecord): Promise<void> {
  await mutateIndex<MediaRecord>(env, KEYS.media, (index) => [
    record,
    ...index.filter((item) => item.id !== record.id),
  ]);
}

export async function deleteMediaRecord(env: Env, id: string): Promise<void> {
  await mutateIndex<MediaRecord>(env, KEYS.media, (index) =>
    index.filter((item) => item.id !== id),
  );
}

export function sortPosts<T extends { publishedAt: string }>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function sortLinks(links: LinkItem[]): LinkItem[] {
  return [...links].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export async function getStats(env: Env): Promise<{
  posts: number;
  drafts: number;
  pages: number;
  categories: number;
  links: number;
}> {
  const [posts, pages, categories, links] = await Promise.all([
    getPostIndex(env),
    getPageIndex(env),
    getCategoryIndex(env),
    getLinkIndex(env),
  ]);
  return {
    posts: posts.filter((item) => item.status === 'published').length,
    drafts: posts.filter((item) => item.status === 'draft').length,
    pages: pages.length,
    categories: categories.length,
    links: links.length,
  };
}

export async function seedDemoContent(env: Env): Promise<void> {
  const createdAt = nowISO();
  const categories: Category[] = [
    {
      id: 'cat-tech',
      name: '技术手记',
      slug: 'tech',
      description: '关于代码、架构与工具的实践记录。',
      color: '#12b8a6',
      createdAt,
    },
    {
      id: 'cat-life',
      name: '生活碎片',
      slug: 'life',
      description: '日常里值得被记住的小事。',
      color: '#ff8a5b',
      createdAt,
    },
    {
      id: 'cat-notes',
      name: '灵感笔记',
      slug: 'notes',
      description: '读书、思考与突然冒出来的念头。',
      color: '#5b8cff',
      createdAt,
    },
  ];
  for (const category of categories) await saveCategory(env, category, category.slug);

  const posts: Post[] = [
    {
      id: 'post-hello',
      slug: 'hello-qingyu',
      title: '你好，青屿札记',
      excerpt: '一个轻量、清新、完全运行在 Cloudflare 免费计划上的动态博客。',
      content: `## 为什么做这个小站\n\n我想要一个足够轻的地方，随时写下想法。不想被复杂的数据库绑定，也不想为流量焦虑。Cloudflare Workers 加上 KV，刚好够用。\n\n> 写作应该像呼吸一样自然，发布应该像按下开关一样简单。\n\n### 它支持什么\n\n- 在线写文章，支持 Markdown\n- 分类、独立页面、友链管理\n- RSS、站点地图与搜索\n- 响应式清新主题\n\n如果你想修改内容，进入 \`/admin\` 登录后即可。`,
      categoryId: 'cat-notes',
      tags: ['开始', '博客'],
      status: 'published',
      cover: '',
      publishedAt: '2026-12-02T09:30:00.000Z',
      updatedAt: createdAt,
    },
    {
      id: 'post-workers-kv',
      slug: 'workers-kv-guide',
      title: '用 Workers + KV 撑起一个博客',
      excerpt: '把索引和正文分开存储，减少 KV 读取次数，让免费计划也能跑得顺畅。',
      content: `## 存储设计\n\n把文章列表需要的摘要字段单独放进一个索引 Key，详情再按 slug 读取正文。这样列表页一次 KV 读取就够了。\n\n\`\`\`ts\nconst posts = await BLOG_KV.get('meta:post_index', 'json');\nconst post = await BLOG_KV.get('post:hello-qingyu', 'json');\n\`\`\`\n\n## 缓存策略\n\n公开页面使用 Cache API 缓存，后台每次修改都会递增版本号，缓存 Key 随之变化，避免手动清理多个页面。\n\n---\n\n这就是在免费计划上保持流畅的关键。`,
      categoryId: 'cat-tech',
      tags: ['Cloudflare', 'KV', '性能'],
      status: 'published',
      cover: '',
      publishedAt: '2026-12-01T08:00:00.000Z',
      updatedAt: createdAt,
    },
    {
      id: 'post-slow-life',
      slug: 'a-slow-afternoon',
      title: '把一个下午留给自己',
      excerpt: '关掉通知，泡一杯茶，允许自己什么都不做。',
      content: `午后的光落在窗边，风把树叶吹得很轻。\n\n有时候，慢下来不是浪费时间，而是在找回自己的节奏。\n\n1. 关掉消息提醒\n2. 泡一杯热茶\n3. 写下三件开心的小事\n\n生活不必总是满格。`,
      categoryId: 'cat-life',
      tags: ['日常', '随笔'],
      status: 'published',
      cover: '',
      publishedAt: '2026-11-28T04:20:00.000Z',
      updatedAt: createdAt,
    },
    {
      id: 'post-draft',
      slug: 'draft-idea',
      title: '未完成的灵感清单',
      excerpt: '这里放一些还没写完的想法。',
      content: `## 待整理\n\n- 做一个阅读进度条\n- 增加文章点赞\n- 试试不同的配色`,
      categoryId: 'cat-notes',
      tags: ['草稿'],
      status: 'draft',
      cover: '',
      publishedAt: createdAt,
      updatedAt: createdAt,
    },
  ];
  for (const post of posts) await savePost(env, post, post.slug);

  const pages: Page[] = [
    {
      id: 'page-about',
      slug: 'about',
      title: '关于本站',
      content: `## 关于\n\n这里是青屿札记，一个用 Cloudflare Workers + KV 搭建的轻量博客。\n\n### 联系方式\n\n你可以通过友链页面找到我，也可以在评论区留下想法。`,
      status: 'published',
      updatedAt: createdAt,
    },
  ];
  for (const page of pages) await savePage(env, page, page.slug);

  const links: LinkItem[] = [
    {
      id: 'link-1',
      name: 'Cloudflare Workers',
      url: 'https://workers.cloudflare.com/',
      description: '在边缘运行 JavaScript 的开发平台。',
      avatar: '',
      category: '工具',
      order: 1,
      status: 'published',
      createdAt,
    },
    {
      id: 'link-2',
      name: 'MDN Web Docs',
      url: 'https://developer.mozilla.org/',
      description: 'Web 技术文档与开发者指南。',
      avatar: '',
      category: '学习',
      order: 2,
      status: 'published',
      createdAt,
    },
    {
      id: 'link-3',
      name: 'GitHub',
      url: 'https://github.com/',
      description: '代码托管与协作平台。',
      avatar: '',
      category: '工具',
      order: 3,
      status: 'published',
      createdAt,
    },
    {
      id: 'link-4',
      name: 'V2EX',
      url: 'https://www.v2ex.com/',
      description: '创意工作者社区。',
      avatar: '',
      category: '社区',
      order: 4,
      status: 'published',
      createdAt,
    },
  ];
  for (const link of links) await saveLink(env, link);

  await bumpVersion(env);
}
