import assert from 'node:assert/strict';
import test from 'node:test';

import { renderArticle, renderMarkdown } from '../src/markdown.ts';
import { articleToc, clientScript, pagination } from '../src/theme.ts';
import type { Env } from '../src/types.ts';
import {
  b64urlDecode,
  b64urlEncode,
  createSessionCookie,
  escapeHtml,
  highlight,
  invalidateMemo,
  isPubliclyVisible,
  markdownToPlainText,
  memo,
  normalizeSlug,
  readSession,
  safeUrl,
  slugify,
  splitTags,
  timingSafeEqual,
} from '../src/utils.ts';

function fakeEnv(overrides: Partial<Record<keyof Env, string>> = {}): Env {
  return { SESSION_SECRET: 'test-secret', ADMIN_PASSWORD: 'p@ss', ...overrides } as unknown as Env;
}

function sessionRequest(cookie: string): Request {
  return new Request('https://example.com/admin', {
    headers: { Cookie: `blog_session=${encodeURIComponent(cookie)}` },
  });
}

test('escapeHtml 覆盖引号与尖括号', () => {
  assert.equal(escapeHtml(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});

test('renderMarkdown 转义原始 HTML，阻止脚本注入', () => {
  const html = renderMarkdown('<script>alert(1)</script>');
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('renderMarkdown 拦截 javascript: 链接与图片', () => {
  const link = renderMarkdown('[点我](javascript:alert(1))');
  assert.ok(link.includes('href="#"'));
  assert.ok(!link.includes('javascript:'));
  const image = renderMarkdown('![x](javascript:alert(1))');
  assert.ok(image.includes('src="#"'));
  assert.ok(!image.includes('javascript:'));
});

test('renderMarkdown 不再被 URL 中的 __ 触发强调语法', () => {
  const html = renderMarkdown('[文档](https://example.com/a__b__c)');
  assert.ok(html.includes('href="https://example.com/a__b__c"'));
  assert.ok(!html.includes('<strong>'));
});

test('renderMarkdown 行内代码中的标记保持原样', () => {
  const html = renderMarkdown('使用 `a ** b _c_` 写法');
  assert.ok(html.includes('<code class="inline-code">a ** b _c_</code>'));
  assert.ok(!html.includes('<strong>'));
});

test('renderMarkdown 基础块级结构', () => {
  const html = renderMarkdown('## 标题\n\n- 一\n- 二\n\n```ts\nconst a = 1;\n```');
  assert.ok(html.includes('<h2 id="标题">标题</h2>'));
  assert.ok(html.includes('<ul><li>一</li><li>二</li></ul>'));
  assert.ok(html.includes('data-lang="ts"'));
});

test('renderArticle 返回目录所需的标题，重复标题 id 自动去重', () => {
  const { html, headings } = renderArticle('## 安装\n\n正文\n\n### 安装\n\n更多正文\n\n#### 三级以下不进目录');
  assert.deepEqual(
    headings.map((item) => [item.level, item.id, item.text]),
    [
      [2, '安装', '安装'],
      [3, '安装-2', '安装'],
      [4, '三级以下不进目录', '三级以下不进目录'],
    ],
  );
  assert.ok(html.includes('<h3 id="安装-2">安装</h3>'));
});

test('isPubliclyVisible 支持定时发布', () => {
  const now = Date.parse('2026-12-29T00:00:00.000Z');
  assert.equal(isPubliclyVisible({ status: 'published', publishedAt: '2026-12-28T00:00:00.000Z' }, now), true);
  assert.equal(isPubliclyVisible({ status: 'published', publishedAt: '2026-12-30T00:00:00.000Z' }, now), false);
  assert.equal(isPubliclyVisible({ status: 'draft', publishedAt: '2026-12-01T00:00:00.000Z' }, now), false);
  // 独立页面没有 publishedAt 字段，只看状态
  assert.equal(isPubliclyVisible({ status: 'published' }, now), true);
});

test('slugify 归一化大小写与符号', () => {
  assert.equal(slugify('Hello, World!!'), 'hello-world');
  assert.equal(slugify('中文 标题'), '中文-标题');
});

test('normalizeSlug 限制长度并保留中文', () => {
  assert.equal(normalizeSlug('我的第一篇', ''), '我的第一篇');
  const long = normalizeSlug('长'.repeat(200), '');
  assert.ok(long.length <= 60, `长度应被截断，实际 ${long.length}`);
  assert.ok(!long.endsWith('-'));
  // 全部字符被过滤时使用 fallback
  assert.equal(normalizeSlug('!!!', 'fallback'), 'fallback');
});

test('safeUrl 只放行白名单协议', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '#');
  assert.equal(safeUrl('//evil.example.com'), '#');
  assert.equal(safeUrl('data:text/html;base64,xx'), '#');
  assert.equal(safeUrl('https://example.com/?a=1&b=2'), 'https://example.com/?a=1&amp;b=2');
  assert.equal(safeUrl('/posts'), '/posts');
  assert.equal(safeUrl('mailto:a@b.com'), 'mailto:a@b.com');
});

test('highlight 转义文本并标记关键词', () => {
  assert.equal(highlight('<b>x</b> foo', 'foo'), '&lt;b&gt;x&lt;/b&gt; <mark>foo</mark>');
  assert.equal(highlight('abc', ''), 'abc');
});

test('markdownToPlainText 生成搜索用纯文本', () => {
  const text = markdownToPlainText('## 标题\n\n[链接](https://a.com) 与 `code`\n\n```js\nignore();\n```');
  assert.ok(text.includes('标题'));
  assert.ok(text.includes('链接 与 code'));
  assert.ok(!text.includes('ignore'));
  assert.ok(!text.includes('https://a.com'));
  assert.ok(markdownToPlainText('x'.repeat(50), 10).length === 10);
});

test('splitTags 支持中英文分隔符并限流', () => {
  assert.deepEqual(splitTags(' a, b、c，d '), ['a', 'b', 'c', 'd']);
  assert.equal(splitTags(Array.from({ length: 30 }, (_, i) => `t${i}`).join(',')).length, 12);
});

test('b64url 编解码可往返 Unicode', () => {
  const value = '青屿-hello🌊';
  assert.equal(b64urlDecode(b64urlEncode(value)), value);
});

test('timingSafeEqual 比较结果正确', () => {
  assert.equal(timingSafeEqual('abc', 'abc'), true);
  assert.equal(timingSafeEqual('abc', 'abd'), false);
  assert.equal(timingSafeEqual('abc', 'ab'), false);
});

test('会话签名有效，篡改或缺少密钥时拒绝', async () => {
  const env = fakeEnv();
  const cookie = await createSessionCookie(env);
  const session = await readSession(sessionRequest(cookie), env);
  assert.equal(session?.u, 'admin');

  const tampered = `${cookie.slice(0, -1)}${cookie.endsWith('a') ? 'b' : 'a'}`;
  assert.equal(await readSession(sessionRequest(tampered), env), null);

  const noSecret = fakeEnv({ SESSION_SECRET: '' });
  assert.equal(await readSession(sessionRequest(cookie), noSecret), null);
});

test('修改管理员密码后旧会话立即失效', async () => {
  const cookie = await createSessionCookie(fakeEnv());
  assert.ok(await readSession(sessionRequest(cookie), fakeEnv()));
  assert.equal(await readSession(sessionRequest(cookie), fakeEnv({ ADMIN_PASSWORD: 'changed' })), null);
});

test('memo 命中缓存、失效后重载，且旧值不会覆盖新值', async () => {
  let calls = 0;
  const key = `test-memo-${Date.now()}`;
  const first = await memo(key, 1000, async () => {
    calls += 1;
    return 'v1';
  });
  assert.equal(first, 'v1');
  assert.equal(await memo(key, 1000, async () => 'v2'), 'v1');
  assert.equal(calls, 1);

  invalidateMemo(key);
  let release!: (value: string) => void;
  const slow = memo(key, 1000, () => new Promise<string>((resolve) => {
    release = resolve;
  }));
  invalidateMemo(key);
  const fresh = memo(key, 1000, async () => 'new');
  release('stale');
  await slow;
  assert.equal(await fresh, 'new');
  invalidateMemo(key);
});

test('pagination 保留搜索筛选参数', () => {
  const html = pagination(2, 5, '/search', { q: 'a b', cat: 'cat-tech' });
  assert.ok(html.includes('page=3'));
  assert.ok(html.includes('q=a+b'));
  assert.ok(html.includes('cat=cat-tech'));
  assert.equal(pagination(1, 1, '/search'), '');
});

test('articleToc 只收录 h2/h3，少于两条不渲染', () => {
  assert.equal(articleToc([{ level: 1, id: 'a', text: 'A' }]), '');
  const html = articleToc([
    { level: 2, id: '安装', text: '安装' },
    { level: 3, id: '安装-2', text: '安装' },
    { level: 4, id: 'skip', text: 'Skip' },
  ]);
  assert.ok(html.includes('href="#%E5%AE%89%E8%A3%85"'));
  assert.ok(html.includes('toc-l3'));
  assert.ok(!html.includes('skip'));
});

test('内联客户端脚本语法合法（防止模板转义破坏正则）', () => {
  assert.doesNotThrow(() => new Function(clientScript(false)));
  assert.doesNotThrow(() => new Function(clientScript(true)));
});
