import { escapeHtml, sanitizeHref, slugify } from './utils';

function inline(raw: string): string {
  let text = escapeHtml(raw);
  const tokens: string[] = [];
  // 行内代码 / 图片 / 链接先生成占位符，最后统一回填：
  // 否则后面的 **、_、~~ 正则会改写已生成标签的属性（如 URL 中的 __）。
  const hold = (html: string): string => `\u0001${tokens.push(html) - 1}\u0001`;

  text = text.replace(/`([^`]+)`/g, (_match, code: string) =>
    hold(`<code class="inline-code">${code}</code>`),
  );

  // 注意：raw 已被 escapeHtml，取出的 url/label 也是转义后的文本。
  // 这里只做协议白名单校验，不能再次转义，否则 & 会变成 &amp;amp; 破坏查询参数。
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_match, alt: string, url: string) =>
    hold(`<img src="${sanitizeHref(url)}" alt="${alt}" loading="lazy" decoding="async">`),
  );

  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
    const href = sanitizeHref(url);
    const external = /^https?:\/\//i.test(href);
    return hold(`<a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`);
  });

  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  text = text.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  return text.replace(/\u0001(\d+)\u0001/g, (_match, index: string) => tokens[Number(index)] || '');
}

function plainText(raw: string): string {
  return escapeHtml(raw)
    .replace(/[`*_~\[\]()#!>]/g, '')
    .trim();
}

export function renderMarkdown(markdown: string): string {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const output: string[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let listTag: 'ul' | 'ol' | null = null;
  let quote: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    output.push(`<p>${inline(paragraph.join(' '))}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (!listTag || !listItems.length) return;
    output.push(`<${listTag}>${listItems.map((item) => `<li>${inline(item)}</li>`).join('')}</${listTag}>`);
    listItems = [];
    listTag = null;
  };

  const flushQuote = () => {
    if (!quote.length) return;
    output.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
    quote = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const line of lines) {
    if (inCode) {
      if (/^\s*```/.test(line)) {
        output.push(
          `<pre class="code-block"${codeLang ? ` data-lang="${escapeHtml(codeLang)}"` : ''}><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`,
        );
        inCode = false;
        codeLang = '';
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
      codeLang = fence[1] || '';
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
      const id = slugify(plainText(heading[2])).slice(0, 48) || `section-${output.length}`;
      output.push(`<h${level} id="${id}">${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) {
      flushAll();
      output.push('<hr>');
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
      const tag: 'ul' | 'ol' = unordered ? 'ul' : 'ol';
      if (listTag !== tag) flushList();
      listTag = tag;
      listItems.push((unordered || ordered)![1]);
      continue;
    }
    if (listTag) flushList();

    paragraph.push(line.trim());
  }

  if (inCode && codeLines.length) {
    output.push(`<pre class="code-block"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }
  flushAll();
  return output.join('\n');
}
