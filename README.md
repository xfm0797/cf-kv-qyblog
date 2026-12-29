# Qingyu Blog · 青屿博客

一个完全运行在 Cloudflare Workers 免费计划上的轻量动态博客。数据存于 KV，前台含首页、文章、分类、独立页面、友链、归档、全文搜索、RSS、Sitemap；后台可在线管理文章、分类、页面、友链、图床与站点设置，并支持集成 Giscus / Twikoo / Waline 等评论系统。内置 favicon 与默认 OG 分享图、完善 Open Graph 协议、文章页一键分享（含微信扫码）。界面清新淡雅：衬线标题 + 纸感留白排版、低饱和青绿主色、轻描边卡片、深色模式与移动端响应式。

> **开发者**：XFM · [github.com/xfm0797](https://github.com/xfm0797)
> 仓库地址：`https://github.com/xfm0797/cf-kv-qyblog`

## 预览

**首页** —— 清新渐变主题、卡片式布局、移动端响应式：

![博客首页预览](docs/screenshots/home.png)

**后台概览** —— 登录后在线管理文章、分类、页面与友链：

![后台管理预览](docs/screenshots/admin.png)

**后台写作** —— Markdown 工具栏编辑器、拖拽/粘贴上传图片：

![后台编辑器预览](docs/screenshots/admin-editor.png)

## 功能

- **前台**：首页、文章列表与详情、分类页、独立页面、友链、归档、RSS、Sitemap、robots.txt、健康检查。
- **后台** `/admin`：文章/分类/页面/友链的增删改，站点设置，一键初始化示例内容。
- **写作**：Markdown（标题、列表、引用、代码块、粗体/斜体、删除线、链接、图片），HTML 转义防注入。
- **编辑器增强**：常用语法按钮工具栏（H2/H3、粗体、斜体、删除线、引用、有序/无序列表、行内代码、代码块、链接、图片、分隔线、表格），支持 Ctrl+B / Ctrl+I 快捷键；已配置图床时支持**拖拽图片、粘贴截图、工具栏上传**，上传经 Worker 代理并在光标处自动插入 Markdown 图片语法。上传前会在浏览器端自动压缩超过 600KB 的位图（长边缩到 1600、转 WebP），图床不接受 WebP 时自动回退原图重试。
- **全文搜索** 🔍：保存文章时自动生成正文纯文本索引，搜索覆盖标题、正文、摘要与标签，结果关键词 `<mark>` 高亮并展示上下文片段，也能搜到独立页面；支持**分类筛选与结果分页**（只选分类不输关键词即按分类浏览），导航栏右侧有搜索入口。
- **深色模式**：跟随系统 `prefers-color-scheme`，导航栏可手动切换并记住选择；主题变量驱动，无页面闪烁。
- **评论集成**：站点设置中一键配置 **Giscus**（GitHub Discussions）/ **Twikoo** / **Waline** / 自定义嵌入代码，文章详情页自动渲染评论区，前台零改动。
- **Favicon**：内置清新 SVG 站点图标（`/favicon.svg`）与 apple-touch-icon，无需任何配置；可在站点设置中填入自定义图标 URL 覆盖。
- **Open Graph / 分享卡片**：全站输出完整的 `og:*` 与 Twitter Card 元信息（标题、描述、规范地址、locale）；文章页额外输出 `article:published_time` 与 `article:tag`，分享图优先使用文章封面，否则回退到内置默认分享图 `/og-default.png`（1200×630，随包内置、零外部请求），也可在站点设置中自定义。
- **文章分享**：文章详情页内置分享栏——复制链接（带 Toast 反馈）、**微信扫码**（二维码由 Worker 服务端本地生成，无外部请求、不泄露访问 URL）、微博、QQ、X / Twitter、Telegram、系统原生分享（`navigator.share`，不支持时自动回退为复制）；可在站点设置中一键关闭。
- **外部图床**：站点设置中配置 **SM.MS** / **Telegraph** / 自定义上传 API 后，后台「图床」页面可在线上传图片——上传由 Worker 代理（Token 不暴露给浏览器），自动记录上传历史，一键复制链接，SM.MS 支持远端删除。
- **安全**：密码登录、签名 Cookie、CSRF 校验、登录失败限流、HttpOnly + SameSite Cookie。
- **写作体验**：文章页自动生成**目录（TOC）**（取 h2/h3，同名标题自动去重锚点）；后台支持**草稿 / 定时文章预览**（按前台样式渲染，访客不可见）；**定时发布**——发布时间未到的文章对前台、搜索、RSS 与 Sitemap 全部隐藏；首页「编辑精选」可在编辑器勾选指定，未指定时回退最新一篇。
- **数据备份**：后台概览一键**导出 JSON 备份**（全部 KV 键值原样打包，仅登录可见、POST + CSRF 保护）。
- **持续集成**：GitHub Actions 执行 `npm run ci`（类型检查 + 单元测试 + 构建），并校验 `_worker.js` 与源码构建产物一致，避免预构建文件漂移。
- **免费计划优化**：摘要索引与正文分离（搜索索引随摘要一并存储，搜索零额外 KV 读取）、Cache API 页面缓存、版本号失效缓存、isolate 内短时缓存与串行锁。
- **依赖**：唯一打包依赖为 `qrcode-generator`（MIT，服务端生成微信二维码 SVG）；二维码与默认分享图均本地生成，不依赖任何第三方在线服务。

## 部署指南

有三种部署方式，按需选择其一即可：

| 方式 | 适合场景 | 是否需要本地构建 |
| --- | --- | --- |
| **方式一**：Workers 源码部署 | 想要完整开发流程、会使用命令行 | 需要 `npm install`（wrangler 打包） |
| **方式二**：Pages + `_worker.js` | 只想上传文件、用 Pages 管理域名 | 不需要，直接用预构建产物 |
| **方式三**：Workers 静态资产 + `_worker.js` | 想留在 Workers、又不走源码构建 | 不需要 |

三种方式的运行逻辑完全一致，区别只在「代码怎么交上去」和「机密怎么配置」。

### 前置要求

- 一个 Cloudflare 账号（免费计划即可，本博客按免费额度设计）
- 方式一需要 Node.js ≥ 18 与 npm；方式二 / 三只需要一个浏览器或 `wrangler` 命令行

无论哪种方式，都必须完成两件事：

1. **创建一个 KV 命名空间**，并把它绑定到项目，绑定名必须是 **`BLOG_KV`**
2. **配置以下变量 / 机密**（缺一则后台登录被禁用或无法登录）：

| 变量 | 作用 | 要求 |
| --- | --- | --- |
| `ADMIN_PASSWORD` 或 `ADMIN_PASSWORD_HASH` | 后台登录密码 | 二选一，必填。`HASH` 为密码的 SHA-256 十六进制值（生成方法见下） |
| `SESSION_SECRET` | 会话 Cookie 签名密钥 | **必填**，长随机串（建议 ≥ 32 字符），不可与密码相同。未配置时后台禁用 |
| `SITE_URL` | RSS / Sitemap / Canonical / 分享链接的站点地址 | 可选，留空自动使用请求 origin。建议显式设置，如 `https://blog.example.com` |
| `SITE_NAME` / `SITE_DESCRIPTION` | 站点名称 / 描述默认值 | 可选，后台「站点设置」可覆盖 |

生成强随机 `SESSION_SECRET` 与密码哈希：

```bash
openssl rand -hex 32                      # SESSION_SECRET 候选值
echo -n '你的密码' | sha256sum            # ADMIN_PASSWORD_HASH 值（注意 -n，去掉行尾换行）
```

> 安全提示：`SESSION_SECRET` 是会话防伪的根基。系统**不会**使用任何硬编码默认值，也不会用管理员密码充当密钥；未配置时后台直接禁用，避免会话被伪造。

---

### 方式一：源码部署到 Cloudflare Workers（推荐）

**第 1 步 · 安装依赖**

```bash
git clone https://github.com/xfm0797/cf-kv-qyblog.git
cd cf-kv-qyblog
npm install
```

**第 2 步 · 创建 KV 命名空间**

```bash
npx wrangler kv namespace create BLOG_KV
npx wrangler kv namespace create BLOG_KV --preview
```

命令会输出两个 `id`，把它们填入 `wrangler.toml`：

```toml
[[kv_namespaces]]
binding = "BLOG_KV"
id = "<生产 id>"
preview_id = "<预览 id>"
```

> 如果只打算线上使用，`preview_id` 也必须保留占位或填入同样的 id，否则 `wrangler dev` 会报错。

**第 3 步 · 配置机密（生产环境）**

```bash
npx wrangler login                      # 首次使用先登录 Cloudflare 账号
npx wrangler secret put ADMIN_PASSWORD  # 按提示输入登录密码
npx wrangler secret put SESSION_SECRET  # 按提示粘贴上面生成的随机串
```

如需固定站点地址（使用自定义域名时建议设置）：

```bash
npx wrangler secret put SITE_URL        # 例如 https://blog.example.com
```

**第 4 步 · 部署**

```bash
npm run deploy          # 即 npx wrangler deploy
```

完成后 wrangler 会输出类似 `https://qingyu-blog.<你的子域>.workers.dev` 的地址，直接访问即可。

**第 5 步 · 验证与初始化**

1. 访问 `https://<你的域名>/health`，应返回 `{"ok":true,"service":"qingyu-blog",...}`
2. 访问 `/admin` 用刚才设置的密码登录
3. 在「概览」页点击 **「初始化示例内容」**，写入演示文章、分类、页面与友链（也可跳过，直接开始写）
4. 进入「站点设置」修改站点名称、描述、页脚、导航与评论 / 图床配置

**第 6 步 · 绑定自定义域名（可选）**

在 Cloudflare 控制台 → Workers & Pages → `qingyu-blog` → Settings → Domains & Routes 中添加自定义域（域名需已托管在同一 Cloudflare 账号）。绑定后建议回填 `SITE_URL` 机密，保证分享链接、RSS 与 Sitemap 使用正确域名。

**第 7 步 · 后续更新**

改完源码后重复 `npm run deploy` 即可；KV 数据不受部署影响。

---

### 方式二：Cloudflare Pages + `_worker.js`（免构建）

Pages 的高级模式允许用一个单文件 Worker 脚本处理全部动态请求，仓库已提供现成产物 **`_worker.js`**（约 236 KB，自包含、无外部 import）。

1. 在 Cloudflare 控制台进入 **Workers & Pages → Create application → Pages → Upload assets**（或已有 Pages 项目直接「Create new deployment」）
2. 在本地新建一个空目录（例如 `deploy/`），把仓库里的 `_worker.js` 放进去，然后把这个目录整体拖拽上传；项目名随意（如 `qingyu-blog`）
3. 上传完成后进入项目 **Settings**：
   - **Functions → KV namespace bindings**：新建绑定，变量名 `BLOG_KV`，选择你创建的 KV 命名空间
   - **Environment variables (production)**：添加 `ADMIN_PASSWORD`（或 `ADMIN_PASSWORD_HASH`）、`SESSION_SECRET`，类型选 **Secret（加密）**；可选添加 `SITE_URL`、`SITE_NAME`、`SITE_DESCRIPTION`（类型 Text）
4. 重新发起一次部署（绑定 KV / 环境变量后需要重新部署才生效）
5. 访问 `<pages 域名>/health` 验证，再登录 `/admin` 初始化内容

**更新内容**：重新上传包含最新 `_worker.js` 的目录即可。若源码有改动，先在源码目录执行：

```bash
npx wrangler deploy --dry-run --outdir dist
cp dist/index.js _worker.js
```

> 注意：Pages 方式下 KV 绑定与环境变量均在 Pages 项目设置里配置（不是 `wrangler.toml`）；`wrangler.toml` 仅对方式一 / 三生效。

---

### 方式三：Workers + 静态资产 + `_worker.js`（免构建）

希望留在 Workers 又不想装 Node 构建链时，可直接用 `_worker.js` 作为入口：

1. 准备目录：`_worker.js` + 一个精简 `wrangler.toml`：

   ```toml
   name = "qingyu-blog"
   main = "_worker.js"
   compatibility_date = "2026-12-02"

   [[kv_namespaces]]
   binding = "BLOG_KV"
   id = "<你的 KV id>"
   ```

2. 配置机密（与方式一相同）：

   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put SESSION_SECRET
   ```

3. 部署：

   ```bash
   npx wrangler deploy
   ```

---

### 本地开发（方式一 / 三）

```bash
cp .dev.vars.example .dev.vars   # 填入 SESSION_SECRET 与 ADMIN_PASSWORD
npm install
npx wrangler kv namespace create BLOG_KV --preview  # 把 preview_id 填入 wrangler.toml
npm run dev                      # http://localhost:8787
npm run typecheck                # 类型检查
npm test                         # 单元测试（node:test）
npm run ci                       # 类型检查 + 单元测试 + 构建
npm run build && npm run sync:worker   # 重新生成 _worker.js 预构建产物
```

`.dev.vars` 只影响本地模拟环境，已被 `.gitignore` 排除，**不要**提交到仓库。

### 部署验证清单

| 检查项 | 期望结果 |
| --- | --- |
| `GET /health` | 返回 `{"ok":true,"service":"qingyu-blog"}` |
| `GET /admin` 未登录 | 跳转到 `/admin/login`，能正常登录 |
| `GET /favicon.svg`、`/og-default.png` | 返回 200，图标 / 分享图可打开 |
| 分享一篇文章链接到聊天工具 | 卡片显示标题、描述与默认分享图 |
| `/rss.xml`、`/sitemap.xml` | 内容可访问，域名正确 |
| 后台保存一篇文章 | 前台刷新立即可见（缓存版本号自动失效） |

### 常见问题

- **登录页提示「未配置 SESSION_SECRET，后台已禁用」**：说明会话密钥没配好，按上文设置 `SESSION_SECRET` 后重新部署 / 重新部署 Pages。
- **访问报 1101 / 500**：检查 KV 绑定名是否为 `BLOG_KV`、id 是否有效。
- **文章链接分享出去的域名不对**：设置 `SITE_URL` 为最终对外地址。
- **改了源码但行为没变**：确认部署的是最新产物（方式二重新上传 `_worker.js`），并强刷浏览器缓存。

## 目录结构

```
src/
  index.ts      Worker 入口、前台路由、内置静态资源（favicon/OG 图）、页面缓存与错误兜底
  admin.ts      后台路由与页面渲染、登录与限流、图床上传
  store.ts      KV 索引/对象读写、缓存失效、批量关联处理
  markdown.ts   Markdown 渲染
  comments.ts   评论组件（Giscus / Twikoo / Waline / 自定义）渲染
  imagebed.ts   外部图床上传代理（SM.MS / Telegraph / 自定义 API）
  theme.ts      主题 HTML/CSS、OG/Twitter Card、分享栏、文章目录、编辑器工具栏与上传脚本
  views.ts      文章 / 页面正文区块渲染（前台详情与后台预览共用，保证预览所见即所得）
  assets.ts     内置 favicon SVG / apple-touch-icon / 默认 OG 分享图（base64）
  utils.ts      转义、URL 校验、时间、可见性判断、签名与会话
  types.ts      类型定义
tests/          node:test 单元测试（Markdown、slug、URL 白名单、会话指纹、memo 等）
_worker.js      预构建单文件产物（免构建直接部署用）
```

## KV 键结构

| Key | 内容 |
| --- | --- |
| `meta:site` | 站点设置（含缓存版本号 `version`） |
| `meta:post_index` / `post:<slug>` | 文章摘要索引（含搜索文本片段）/ 正文 |
| `meta:page_index` / `page:<slug>` | 页面摘要索引 / 正文 |
| `meta:category_index` / `category:<slug>` | 分类索引 / 详情 |
| `meta:link_index` / `link:<id>` | 友链索引 / 详情 |
| `meta:media_index` | 图床上传记录（URL、大小、删除凭证） |

## 说明与已知限制

- **Slug**：支持中文标题自动生成可读中文 slug（如 `/posts/中文标题`），英文标题仍生成小写英文 slug；URL 会自动百分号编码。文章 ID 独立保存，改 slug 不会导致 ID 漂移。
- **时区**：后台填写的发布时间按北京时间（`Asia/Shanghai`）解析，前台日期与归档月份也按北京时间显示。
- **图床安全**：自定义上传 API 在生产环境必须为 **HTTPS**（本地开发允许 `http://localhost` / `127.0.0.1`），避免 Token 明文外泄；图床响应超时 15 秒、大小上限 1MB。
- **最终一致性**：Cloudflare KV 最终一致，跨地域修改后可能最多约 60 秒才完全可见；后台写入会立即更新当前 isolate 缓存并递增版本号，前台一般刷新即可看到。索引读-改-写在单 isolate 内串行化；若需跨地域强一致的索引，应改用 D1 / Durable Object。
- **缓存**：公开页面使用 Cache API 缓存，缓存 Key 带版本号；后台任何内容变更都会递增版本号使旧缓存自动失效。搜索结果不缓存（避免任意关键词撑爆缓存），后台请求体最大 11MB。
- **登录限流**：同一 IP 10 分钟内最多 5 次失败登录；失败记录会自动清理并限制条目数。该限制在单个 Worker isolate 内生效，多 isolate 场景仍建议配合 Cloudflare 的 WAF / Rate Limiting 规则。
- **免费计划额度**：写入操作集中在后台手动编辑，前台读取走索引与缓存，适合个人博客规模。
- **评论与图床**：评论脚本由访客浏览器直连服务商；图床上传由 Worker 代理转发（每次上传消耗 1 次子请求），Token 保存在站点设置的 KV 中，仅后台可见。自定义评论嵌入代码仅限管理员填写，等同站点所有者输入，请勿填入不可信来源的代码。
- **静态资源缓存**：`/favicon.svg`、`/og-default.png`、`/apple-touch-icon.png` 内容随版本固定，浏览器侧缓存一天；如自定义了图标/分享图 URL，请自行保证其长期有效。
- **定时发布**：可见性以请求时刻判断，文章到点后自动公开；已缓存的列表页最多再等一个缓存周期（约 60 秒）刷新。
- **数据导出**：单次最多导出 500 个 KV 键（超出会在文件里标记 `truncated`）；导出值为 KV 中的原始字符串，恢复时按 key 原样写回即可。

## 许可证

MIT © XFM
