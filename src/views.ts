import { renderArticle } from './markdown';
import { articleToc } from './theme';
import type { CategorySummary, Page, Post } from './types';
import { escapeHtml, formatDate } from './utils';

function categoryPill(category?: CategorySummary): string {
  const style = category?.color
    ? ` style="background:${escapeHtml(category.color)}1a;color:${escapeHtml(category.color)}"`
    : '';
  return `<span class="pill"${style}>${escapeHtml(category?.name || '未分类')}</span>`;
}

/**
 * 文章正文区块：前台详情页与后台预览共用，保证「预览所见即前台所得」。
 * share 为详情页额外的分享栏；预览不传。
 */
export function postArticleHtml(input: {
  post: Post;
  category?: CategorySummary;
  share?: string;
}): string {
  const { post, category, share = '' } = input;
  const { html, headings } = renderArticle(post.content);
  const tags = post.tags.map((tag) => `#${escapeHtml(tag)}`).join('  ');
  return `<article class="article">
    <header class="article-header">
      <div class="card-top">${categoryPill(category)}<time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time></div>
      <h1>${escapeHtml(post.title)}</h1>
      <div class="article-meta"><span>发布于 ${formatDate(post.publishedAt)}</span><span>更新于 ${formatDate(post.updatedAt)}</span><span>${tags}</span></div>
    </header>
    ${articleToc(headings)}
    <div class="markdown">${html}</div>
    ${share}
  </article>`;
}

/** 独立页面正文区块，同样带上目录。 */
export function pageArticleHtml(page: Page): string {
  const { html, headings } = renderArticle(page.content);
  return `<article class="article"><header class="article-header"><div class="card-top"><span class="pill">独立页面</span><time>${formatDate(page.updatedAt)}</time></div><h1>${escapeHtml(page.title)}</h1></header>${articleToc(headings)}<div class="markdown">${html}</div></article>`;
}
