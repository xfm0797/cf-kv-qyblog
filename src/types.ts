export interface Env {
  BLOG_KV: KVNamespace;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  SESSION_SECRET?: string;
  SITE_URL?: string;
  SITE_NAME?: string;
  SITE_DESCRIPTION?: string;
}

export type Status = 'published' | 'draft';

export interface NavItem {
  label: string;
  href: string;
}

export type CommentProvider = 'none' | 'giscus' | 'twikoo' | 'waline' | 'custom';

export interface CommentsConfig {
  provider: CommentProvider;
  /** Giscus：GitHub 仓库（owner/repo） */
  giscusRepo: string;
  giscusRepoId: string;
  giscusCategory: string;
  giscusCategoryId: string;
  /** Twikoo / Waline：服务端地址 */
  twikooUrl: string;
  walineUrl: string;
  /** 自定义：直接嵌入的评论组件代码（仅管理员可写） */
  customHtml: string;
}

export type ImageBedProvider = 'none' | 'smms' | 'telegraph' | 'custom';

/** 文章页分享按钮配置。 */
export interface ShareConfig {
  /** 是否在文章详情页显示分享栏 */
  enabled: boolean;
}

export interface ImageBedConfig {
  provider: ImageBedProvider;
  /** SM.MS 的 API Token；自定义 API 时可选，作为 Bearer Token 发送 */
  token: string;
  /** 自定义上传 API 地址 */
  apiUrl: string;
  /** 自定义 API 的文件字段名 */
  fileField: string;
}

export interface MediaRecord {
  id: string;
  url: string;
  name: string;
  provider: ImageBedProvider;
  size: number;
  /** SM.MS 返回的删除凭证 */
  deleteHash?: string;
  createdAt: string;
}

export interface SiteSettings {
  name: string;
  description: string;
  url: string;
  footer: string;
  nav: NavItem[];
  comments: CommentsConfig;
  imageBed: ImageBedConfig;
  /** 自定义 favicon URL；留空使用内置 /favicon.svg */
  favicon: string;
  /** 默认分享图（og:image）；留空使用内置 /og-default.png */
  ogImage: string;
  share: ShareConfig;
  version: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  categoryId: string;
  tags: string[];
  status: Status;
  cover: string;
  publishedAt: string;
  updatedAt: string;
  /** 是否在首页「编辑精选」推荐；未设置时回退到最新文章 */
  featured?: boolean;
}

export interface PostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string;
  tags: string[];
  status: Status;
  cover: string;
  publishedAt: string;
  updatedAt: string;
  /** 同样带入索引，首页无需读取正文即可判断精选 */
  featured?: boolean;
  /** 正文纯文本片段（截断），用于全文搜索，避免搜索时逐篇读取 KV */
  searchText?: string;
}

export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  status: Status;
  updatedAt: string;
}

export interface PageSummary {
  id: string;
  slug: string;
  title: string;
  status: Status;
  updatedAt: string;
}

export interface LinkItem {
  id: string;
  name: string;
  url: string;
  description: string;
  avatar: string;
  category: string;
  order: number;
  status: Status;
  createdAt: string;
}

export interface SessionPayload {
  exp: number;
  u: string;
  /** 管理员凭证指纹：改密码或换密钥后旧会话自动失效。 */
  p?: string;
}
