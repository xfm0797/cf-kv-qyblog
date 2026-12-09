import type { SiteSettings } from './types';
import { escapeHtml } from './utils';

/** 内联 <script> 中的 JSON 字符串：转义可能与 HTML 解析器冲突的字符。 */
function inlineJson(value: string): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * 按站点设置渲染评论区 HTML。
 *
 * - giscus：基于 GitHub Discussions，无需自建服务。
 * - twikoo / waline：需要自部署或使用公共实例的服务端地址。
 * - custom：直接嵌入管理员填写的组件代码（仅管理员可编辑，等同站点所有者输入）。
 *
 * 所有配置值在输出前做 HTML 转义；外部脚本地址仅接受 https:// 开头。
 */
export function renderComments(settings: SiteSettings): string {
  const config = settings.comments;
  if (!config || config.provider === 'none') return '';

  let embed = '';

  if (config.provider === 'giscus') {
    if (!config.giscusRepo.trim() || !config.giscusRepoId.trim() || !config.giscusCategoryId.trim()) {
      return '';
    }
    embed = `<div class="giscus-wrap"><script src="https://giscus.app/client.js"
      data-repo="${escapeHtml(config.giscusRepo.trim())}"
      data-repo-id="${escapeHtml(config.giscusRepoId.trim())}"
      data-category="${escapeHtml(config.giscusCategory.trim() || 'Announcements')}"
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
      async></script></div>`;
  } else if (config.provider === 'twikoo') {
    const url = config.twikooUrl.trim();
    if (!/^https?:\/\//i.test(url)) return '';
    embed = `<div id="tcomment"></div>
      <script src="https://cdn.jsdelivr.net/npm/twikoo@1.6.39/dist/twikoo.min.js"></script>
      <script>twikoo.init({ envId: ${inlineJson(url)}, el: '#tcomment', lang: 'zh-CN' });</script>`;
  } else if (config.provider === 'waline') {
    const url = config.walineUrl.trim();
    if (!/^https?:\/\//i.test(url)) return '';
    embed = `<div id="waline"></div>
      <link rel="stylesheet" href="https://unpkg.com/@waline/client@3/dist/waline.css">
      <script type="module">
        import { init } from 'https://unpkg.com/@waline/client@3/dist/waline.js';
        init({ el: '#waline', serverURL: ${inlineJson(url)}, lang: 'zh-CN', emoji: false });
      </script>`;
  } else if (config.provider === 'custom') {
    if (!config.customHtml.trim()) return '';
    // 站点所有者的自定义嵌入代码，与手写主题模板同等信任级别。
    embed = config.customHtml;
  }

  return `<section class="comments"><h2>评论</h2>${embed}</section>`;
}
