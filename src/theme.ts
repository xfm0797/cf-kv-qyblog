import qrcode from 'qrcode-generator';
import type { Heading } from './markdown';
import type { CategorySummary, PostSummary, SiteSettings } from './types';
import { escapeHtml, formatDate, safeUrl, siteBaseUrl, truncate } from './utils';

export interface OgOptions {
  /** og:type，文章页传 article */
  type?: 'website' | 'article';
  /** 分享图 URL；不传时使用站点默认分享图 */
  image?: string;
  /** 本页规范地址（含 base），缺省用 canonical */
  url?: string;
  /** 文章发布时间（ISO，og:type=article 时输出） */
  publishedTime?: string;
  /** 文章标签（og:type=article 时输出 article:tag） */
  tags?: string[];
}

export interface LayoutOptions {
  description?: string;
  active?: string;
  head?: string;
  bodyClass?: string;
  origin?: string;
  /** 当前页面的站点内路径，用于生成准确的 canonical，例如 /posts/hello。 */
  canonicalPath?: string;
  /** Open Graph / Twitter Card 元信息。 */
  og?: OgOptions;
}

const CSS = `
:root{
  --bg:#f4fffd;--surface:#ffffff;--surface-soft:#eefbf8;--ink:#17343b;--muted:#5f7c83;
  --brand:#0fb6a4;--brand-dark:#088a7d;--brand-soft:#d8f7f1;--blue:#5b8cff;--orange:#ff8a5b;
  --line:#dcefea;--shadow:0 16px 40px rgba(16,92,89,.09);--shadow-sm:0 6px 18px rgba(16,92,89,.07);
  --radius:20px;--radius-sm:12px;--max:1120px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;min-height:100vh;color:var(--ink);background:var(--bg);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  line-height:1.7;-webkit-font-smoothing:antialiased;
}
body::before,body::after{content:"";position:fixed;z-index:-1;filter:blur(2px);pointer-events:none}
body::before{width:520px;height:520px;top:-220px;left:-180px;border-radius:50%;background:radial-gradient(circle,#d9fff7,transparent 68%)}
body::after{width:460px;height:460px;right:-200px;top:180px;border-radius:50%;background:radial-gradient(circle,#e8efff,transparent 68%)}
a{color:inherit;text-decoration:none}
img{max-width:100%;height:auto;display:block}
button,input,select,textarea{font:inherit}
.wrap{width:min(var(--max),calc(100% - 40px));margin:0 auto}
.site-header{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.78);backdrop-filter:blur(16px);border-bottom:1px solid rgba(220,239,234,.9)}
.header-inner{height:72px;display:flex;align-items:center;justify-content:space-between;gap:24px}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.18rem;letter-spacing:-.02em}
.brand-mark{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,var(--brand),var(--blue));box-shadow:0 6px 14px rgba(15,182,164,.28);position:relative;overflow:hidden}
.brand-mark::after{content:"";position:absolute;width:16px;height:16px;border-radius:50%;background:#fff;opacity:.9;top:7px;left:7px}
.brand-mark::before{content:"";position:absolute;width:20px;height:8px;border-radius:99px;background:rgba(255,255,255,.65);bottom:5px;left:7px;transform:rotate(-18deg)}
.nav{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.nav a{padding:8px 14px;border-radius:999px;color:var(--muted);font-size:.94rem;font-weight:600;transition:.2s ease}
.nav a:hover,.nav a.active{color:var(--brand-dark);background:var(--brand-soft)}
.nav-admin{display:inline-flex!important;background:var(--ink)!important;color:#fff!important;padding:8px 16px!important}
.nav-admin:hover{background:var(--brand-dark)!important;color:#fff!important}
.menu-toggle{display:none;border:0;background:var(--surface-soft);border-radius:10px;padding:8px 12px;cursor:pointer}
.hero{position:relative;padding:78px 0 54px;overflow:hidden}
.hero-grid{display:grid;grid-template-columns:1.15fr .85fr;gap:48px;align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(15,182,164,.1);color:var(--brand-dark);font-size:.82rem;font-weight:700;letter-spacing:.04em}
.eyebrow::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--brand);box-shadow:0 0 0 4px rgba(15,182,164,.14)}
.hero h1{font-size:clamp(2.5rem,6vw,4.4rem);line-height:1.08;margin:20px 0 18px;letter-spacing:-.045em}
.hero h1 span{background:linear-gradient(100deg,var(--brand),var(--blue) 65%,var(--orange));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p.lead{font-size:1.13rem;color:var(--muted);max-width:560px;margin:0 0 30px}
.hero-actions{display:flex;gap:12px;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 22px;border-radius:999px;font-weight:700;font-size:.95rem;border:1px solid transparent;transition:transform .18s ease,box-shadow .18s ease,background .18s ease;cursor:pointer}
.btn:hover{transform:translateY(-2px)}
.btn-primary{color:#fff;background:linear-gradient(120deg,var(--brand),var(--blue));box-shadow:0 12px 26px rgba(15,182,164,.26)}
.btn-ghost{background:#fff;border-color:var(--line);color:var(--ink)}
.btn-danger{background:#fff0ed;color:#c8482a;border-color:#ffd9cf}
.btn-small{padding:7px 14px;font-size:.84rem}
.hero-art{position:relative;min-height:320px;border-radius:32px;background:linear-gradient(145deg,#dffaf4,#eaf0ff);box-shadow:var(--shadow);overflow:hidden}
.hero-art::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 25% 25%,rgba(255,255,255,.9),transparent 38%),radial-gradient(circle at 80% 70%,rgba(255,255,255,.75),transparent 40%)}
.art-card{position:absolute;background:rgba(255,255,255,.92);border:1px solid rgba(255,255,255,.9);border-radius:18px;padding:16px 18px;box-shadow:var(--shadow-sm);backdrop-filter:blur(6px)}
.art-card.one{top:38px;left:30px;width:190px;transform:rotate(-5deg)}
.art-card.two{top:118px;right:26px;width:170px;transform:rotate(4deg)}
.art-card.three{bottom:34px;left:52px;width:210px;transform:rotate(2deg)}
.art-line{height:8px;border-radius:99px;background:var(--brand-soft);margin:9px 0}
.art-line.short{width:58%}.art-line.blue{background:#e5edff}.art-line.orange{background:#fff0e7}
.art-dot{width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,var(--brand),var(--blue));margin-bottom:10px}
.art-dot.orange{background:linear-gradient(135deg,var(--orange),#ffc46b)}
.section{padding:34px 0}
.section-head{display:flex;align-items:end;justify-content:space-between;gap:16px;margin-bottom:22px}
.section-head h2{font-size:1.65rem;margin:0;letter-spacing:-.02em}
.section-head p{margin:4px 0 0;color:var(--muted)}
.section-head a{color:var(--brand-dark);font-weight:700;font-size:.92rem}
.grid{display:grid;gap:20px}
.grid-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.grid-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow-sm);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
.card:hover{transform:translateY(-4px);box-shadow:var(--shadow);border-color:#bce8df}
.post-card{padding:22px;display:flex;flex-direction:column;min-height:220px}
.post-card a{display:flex;flex-direction:column;height:100%}
.card-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;font-size:.82rem;color:var(--muted)}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:var(--brand-soft);color:var(--brand-dark);font-weight:700;font-size:.78rem}
.pill::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.post-card h3{font-size:1.2rem;margin:0 0 10px;line-height:1.4;letter-spacing:-.01em}
.post-card p{color:var(--muted);margin:0 0 18px;font-size:.94rem}
.read-more{margin-top:auto;color:var(--brand-dark);font-weight:700;font-size:.88rem}
.tags{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:16px}
.tag{padding:3px 10px;border-radius:999px;background:#f1f6f8;color:#6b838a;font-size:.75rem}
.featured{display:grid;grid-template-columns:1.05fr .95fr;gap:26px;padding:28px;background:linear-gradient(135deg,#ffffff,#f0fffb);align-items:center}
.featured h3{font-size:1.9rem;line-height:1.3;margin:12px 0 14px;letter-spacing:-.025em}
.featured-visual{min-height:220px;border-radius:18px;background:linear-gradient(135deg,var(--brand-soft),#e8efff);position:relative;overflow:hidden;display:grid;place-items:center}
.featured-visual span{font-size:4.2rem;opacity:.85;filter:drop-shadow(0 10px 18px rgba(15,182,164,.22))}
.category-strip{display:flex;gap:12px;flex-wrap:wrap}
.category-chip{padding:14px 18px;border-radius:16px;background:#fff;border:1px solid var(--line);box-shadow:var(--shadow-sm);min-width:160px;transition:.2s ease}
.category-chip:hover{transform:translateY(-3px);border-color:#bce8df}
.category-chip strong{display:block;font-size:1rem}
.category-chip span{font-size:.82rem;color:var(--muted)}
.link-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.link-card{padding:20px;display:flex;gap:14px;align-items:flex-start}
.link-avatar{flex:0 0 44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--brand),var(--blue));color:#fff;display:grid;place-items:center;font-weight:800;overflow:hidden}
.link-avatar img{width:100%;height:100%;object-fit:cover}
.link-card h3{margin:0 0 4px;font-size:1.03rem}
.link-card p{margin:0;color:var(--muted);font-size:.88rem}
.link-meta{font-size:.76rem;color:var(--brand-dark);font-weight:700;margin-top:8px;display:inline-block}
.article{background:var(--surface);border:1px solid var(--line);border-radius:26px;box-shadow:var(--shadow);padding:clamp(24px,5vw,52px);margin-top:34px}
.article-header{border-bottom:1px solid var(--line);padding-bottom:24px;margin-bottom:28px}
.article-header h1{font-size:clamp(2rem,5vw,3rem);line-height:1.2;margin:14px 0 12px;letter-spacing:-.035em}
.article-meta{display:flex;gap:16px;flex-wrap:wrap;color:var(--muted);font-size:.88rem}
.markdown{font-size:1.02rem;color:#27454c}
.markdown h1,.markdown h2,.markdown h3,.markdown h4{margin:1.8em 0 .7em;line-height:1.3;letter-spacing:-.02em}
.markdown h1{font-size:1.9rem}.markdown h2{font-size:1.55rem}.markdown h3{font-size:1.24rem}
.markdown p{margin:0 0 1.1em}
.markdown ul,.markdown ol{padding-left:1.4em;margin:0 0 1.2em}
.markdown li{margin:.35em 0}
.markdown blockquote{margin:1.4em 0;padding:14px 18px;border-left:4px solid var(--brand);background:var(--surface-soft);border-radius:0 14px 14px 0;color:#42616a}
.markdown a{color:var(--brand-dark);text-decoration:underline;text-underline-offset:3px}
.markdown img{border-radius:16px;margin:18px 0;box-shadow:var(--shadow-sm)}
.markdown hr{border:0;border-top:1px dashed var(--line);margin:2em 0}
mark{background:linear-gradient(transparent 55%,#ffe9a3 55%);color:inherit;padding:0 2px;border-radius:3px}
.toc{background:var(--surface-soft);border:1px solid var(--line);border-radius:18px;padding:16px 22px 18px;margin:0 0 26px}
.toc h2{font-size:.92rem;margin:0 0 10px;letter-spacing:.04em;color:var(--muted);text-transform:uppercase}
.toc ol{list-style:none;margin:0;padding:0;display:grid;gap:5px}
.toc li{font-size:.92rem;line-height:1.5}
.toc li.toc-l3{padding-left:16px;font-size:.88rem}
.toc a{color:var(--brand-dark);font-weight:600}
.toc a:hover{text-decoration:underline;text-underline-offset:3px}
.status.scheduled{background:#e8f0ff;color:#3a63b8}
.comments{background:var(--surface);border:1px solid var(--line);border-radius:26px;box-shadow:var(--shadow);padding:clamp(24px,5vw,44px);margin-top:26px}
.comments h2{margin:0 0 18px;font-size:1.3rem;letter-spacing:-.02em}
.comments .giscus-wrap{display:flex;justify-content:center}
.share-bar{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:26px;padding:16px 20px;background:var(--surface-soft);border:1px solid var(--line);border-radius:18px}
.share-label{font-size:.86rem;font-weight:700;color:var(--muted);margin-right:6px;display:inline-flex;align-items:center;gap:6px}
.share-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink);font-size:.84rem;font-weight:700;cursor:pointer;transition:.18s ease;text-decoration:none}
.share-btn:hover{transform:translateY(-2px);color:var(--brand-dark);border-color:#bce8df;background:var(--brand-soft)}
.share-toast{position:fixed;left:50%;bottom:36px;transform:translate(-50%,16px);background:var(--ink);color:#fff;padding:11px 20px;border-radius:999px;font-size:.9rem;font-weight:700;box-shadow:var(--shadow);opacity:0;transition:.25s ease;z-index:300;pointer-events:none}
.share-toast.show{opacity:1;transform:translate(-50%,0)}
.qr-modal{position:fixed;inset:0;display:none;place-items:center;background:rgba(15,52,58,.52);backdrop-filter:blur(6px);z-index:220;padding:20px}
.qr-modal.open{display:grid}
.qr-card{background:#fff;border-radius:22px;padding:28px 30px;text-align:center;max-width:320px;width:100%;box-shadow:var(--shadow);position:relative}
.qr-card img{width:220px;height:220px;margin:14px auto;border-radius:12px;border:1px solid var(--line)}
.qr-card h3{margin:0;font-size:1.05rem}
.qr-card p{color:var(--muted);font-size:.82rem;margin:6px 0 0}
.qr-close{position:absolute;top:12px;right:14px;border:0;background:var(--surface-soft);border-radius:10px;padding:5px 10px;cursor:pointer;font-weight:700;color:var(--muted)}
.nav-search{font-size:1.05rem!important;padding:8px 12px!important}
.md-toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}
.md-btn{padding:6px 12px;border-radius:10px;border:1px solid var(--line);background:#fff;color:#3c5a62;font-weight:700;font-size:.82rem;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.md-btn:hover{background:var(--brand-soft);color:var(--brand-dark);border-color:#bce8df}
.md-btn-upload{margin-left:auto;background:var(--brand-soft);color:var(--brand-dark);border-color:#bce8df}
.md-status{min-height:20px;font-size:.8rem;color:var(--brand-dark);font-weight:600;margin-top:8px}
.md-status.error{color:#b33b1f}
#md-content{min-height:320px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;font-size:.92rem;line-height:1.7}
#md-content.md-dropping{border-color:var(--brand);box-shadow:0 0 0 4px rgba(15,182,164,.15);background:var(--brand-soft)}
.inline-code{background:#eef6f8;padding:2px 7px;border-radius:6px;font-size:.9em;color:#c2415a}
.code-block{background:#132e35;color:#d8f5f0;border-radius:16px;padding:18px 20px;overflow:auto;margin:1.4em 0;font-size:.9rem;line-height:1.6}
.code-block[data-lang]::before{content:attr(data-lang);display:block;font-size:.72rem;color:#7dd3c5;margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em}
.empty{padding:60px 24px;text-align:center;color:var(--muted)}
.empty h2{color:var(--ink);margin:0 0 8px}
.pagination{display:flex;gap:10px;justify-content:center;margin-top:34px;align-items:center}
.pagination a,.pagination span{padding:9px 15px;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:.9rem;font-weight:600}
.pagination .current{background:var(--ink);color:#fff;border-color:var(--ink)}
.site-footer{margin-top:60px;border-top:1px solid var(--line);background:rgba(255,255,255,.7);padding:34px 0 40px;color:var(--muted);font-size:.9rem}
.footer-inner{display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap;align-items:center}
.footer-links{display:flex;gap:18px;flex-wrap:wrap}
.notice{padding:12px 16px;border-radius:14px;background:var(--brand-soft);color:var(--brand-dark);font-weight:700;margin-bottom:20px}
.archive-group{margin-bottom:24px}
.archive-year{font-size:1.3rem;font-weight:800;margin:0 0 12px}
.archive-list{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.archive-list li{display:flex;justify-content:space-between;gap:14px;padding:12px 16px;background:#fff;border:1px solid var(--line);border-radius:12px}
.archive-list time{color:var(--muted);font-size:.85rem;white-space:nowrap}
.search-box{display:flex;gap:10px;max-width:720px;margin:0 0 18px}
.search-box input{flex:1;padding:13px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;outline:none}
.search-box input:focus{border-color:var(--brand);box-shadow:0 0 0 4px rgba(15,182,164,.12)}
.search-select{padding:13px 16px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink);outline:none;cursor:pointer}
.search-select:focus{border-color:var(--brand);box-shadow:0 0 0 4px rgba(15,182,164,.12)}
.search-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 26px}
.search-chip{padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--muted);font-size:.85rem;font-weight:600;transition:.18s ease}
.search-chip:hover{border-color:#bce8df;color:var(--brand-dark)}
.search-chip.active{background:var(--brand-soft);border-color:#bce8df;color:var(--brand-dark)}
.theme-toggle{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;font-size:1rem;line-height:1;transition:.18s ease}
.theme-toggle:hover{background:var(--brand-soft);border-color:#bce8df}
.admin-shell{display:grid;grid-template-columns:230px 1fr;gap:26px;margin-top:32px;align-items:start}
.admin-sidebar{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow-sm);padding:18px;position:sticky;top:94px}
.admin-sidebar h3{font-size:.78rem;letter-spacing:.12em;color:var(--muted);text-transform:uppercase;margin:14px 10px 8px}
.admin-sidebar a{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;color:var(--muted);font-weight:600;font-size:.93rem}
.admin-sidebar a:hover,.admin-sidebar a.active{background:var(--brand-soft);color:var(--brand-dark)}
.admin-main{min-width:0}
.admin-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow-sm);padding:24px;margin-bottom:20px}
.admin-card h2{margin:0 0 16px;font-size:1.25rem}
.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:20px}
.stat{padding:18px;border-radius:16px;background:linear-gradient(135deg,#fff,#f2fffb);border:1px solid var(--line)}
.stat strong{display:block;font-size:1.8rem;line-height:1.1}
.stat span{color:var(--muted);font-size:.85rem}
.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.field{display:flex;flex-direction:column;gap:7px}
.field.full{grid-column:1/-1}
.field label{font-size:.86rem;font-weight:700;color:#3c5a62}
.field input,.field select,.field textarea{width:100%;padding:11px 13px;border:1px solid var(--line);border-radius:12px;background:#fff;outline:none;color:var(--ink)}
.field textarea{min-height:180px;resize:vertical;line-height:1.6;font-family:inherit}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--brand);box-shadow:0 0 0 4px rgba(15,182,164,.1)}
.hint{font-size:.78rem;color:var(--muted)}
.table-wrap{overflow:auto}
table{width:100%;border-collapse:collapse;font-size:.92rem}
th,td{text-align:left;padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
th{font-size:.78rem;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.row-actions{display:flex;gap:8px;white-space:nowrap}
.status{font-size:.75rem;padding:3px 9px;border-radius:999px;font-weight:700}
.status.published{background:var(--brand-soft);color:var(--brand-dark)}
.status.draft{background:#fff3e8;color:#b96a22}
.login-page{min-height:70vh;display:grid;place-items:center;padding:40px 0}
.login-card{width:min(420px,100%);background:#fff;border:1px solid var(--line);border-radius:26px;box-shadow:var(--shadow);padding:34px}
.login-card h1{margin:0 0 6px;font-size:1.7rem}
.login-card p{color:var(--muted);margin:0 0 24px}
.error{background:#fff0ed;color:#b33b1f;padding:11px 14px;border-radius:12px;margin-bottom:16px;font-size:.9rem}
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
/* 深色模式：只覆盖变量与仍在用固定浅色的组件，保持主题一致 */
[data-theme=dark]{--bg:#0e1b1e;--surface:#16282c;--surface-soft:#1b3135;--ink:#e4f2f0;--muted:#9db7bc;--brand:#2fd8c4;--brand-dark:#7fe8db;--brand-soft:#1c3a3c;--line:#27454b;--shadow:0 16px 40px rgba(0,0,0,.38);--shadow-sm:0 6px 18px rgba(0,0,0,.3)}
[data-theme=dark] body::before,[data-theme=dark] body::after{opacity:.22}
[data-theme=dark] .site-header{background:rgba(14,27,30,.82)}
[data-theme=dark] .site-footer{background:rgba(14,27,30,.72)}
[data-theme=dark] .hero-art{background:linear-gradient(145deg,#163035,#1b2733)}
[data-theme=dark] .art-card{background:rgba(22,40,44,.92);border-color:rgba(255,255,255,.06)}
[data-theme=dark] .featured{background:linear-gradient(135deg,#16282c,#162e2c)}
[data-theme=dark] .featured-visual{background:linear-gradient(135deg,#1c3a3c,#1c2836)}
[data-theme=dark] .btn-ghost,[data-theme=dark] .category-chip,[data-theme=dark] .pagination a,[data-theme=dark] .pagination span,[data-theme=dark] .archive-list li,[data-theme=dark] .field input,[data-theme=dark] .field select,[data-theme=dark] .field textarea,[data-theme=dark] .search-box input,[data-theme=dark] .search-select,[data-theme=dark] .search-chip,[data-theme=dark] .md-btn,[data-theme=dark] .share-btn,[data-theme=dark] .qr-card,[data-theme=dark] .login-card,[data-theme=dark] .theme-toggle{background:var(--surface);border-color:var(--line);color:var(--ink)}
[data-theme=dark] .stat{background:linear-gradient(135deg,#182b2f,#16282c)}
[data-theme=dark] .nav-admin{background:var(--brand)!important;color:#0e1b1e!important}
[data-theme=dark] .nav-admin:hover{background:var(--brand-dark)!important}
[data-theme=dark] .pagination .current{background:var(--brand);color:#0e1b1e;border-color:transparent}
[data-theme=dark] .markdown{color:#cfe2e1}
[data-theme=dark] .markdown blockquote{color:#a9c3c6}
[data-theme=dark] .code-block{background:#0a171b;color:#cdeee9}
[data-theme=dark] .inline-code{background:#1e363a;color:#ffb0c1}
[data-theme=dark] .tag{background:#1e3438;color:#a8c0c4}
[data-theme=dark] .field label{color:#b9d2d5}
[data-theme=dark] .status.draft{background:#3a2a1a;color:#ffc38a}
[data-theme=dark] .status.scheduled{background:#1f2c46;color:#a9c6ff}
[data-theme=dark] .error{background:#3a1f1b;color:#ffb4a2}
[data-theme=dark] .md-status.error{color:#ff9d84}
[data-theme=dark] mark{color:#17343b}
[data-theme=dark] .qr-close,[data-theme=dark] .menu-toggle{background:var(--surface-soft);color:var(--muted)}
`;

const ADMIN_JS = `
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-confirm]');
  if(t && !window.confirm(t.getAttribute('data-confirm')||'确定要执行吗？')) e.preventDefault();
  var c=e.target.closest('[data-copy]');
  if(c){
    var text=c.getAttribute('data-copy')||'';
    (navigator.clipboard&&navigator.clipboard.writeText(text)||Promise.reject()).then(function(){
      var old=c.textContent;c.textContent='已复制 ✓';
      setTimeout(function(){c.textContent=old;},1200);
    }).catch(function(){window.prompt('手动复制链接：',text);});
  }
});
var toggle=document.querySelector('.menu-toggle');
if(toggle) toggle.addEventListener('click',function(){
  document.querySelector('.nav').classList.toggle('open');
});
/* 深色模式切换：主题在 <head> 内联脚本中先行确定，这里只负责按钮状态与切换。 */
(function(){
  var btn=document.querySelector('[data-theme-toggle]');
  if(!btn) return;
  function sync(){
    var dark=document.documentElement.dataset.theme==='dark';
    btn.textContent=dark?'☀️':'🌙';
    btn.setAttribute('aria-label',dark?'切换到浅色模式':'切换到深色模式');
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

/* 后台 Markdown 编辑器：工具栏、快捷键、拖拽/粘贴上传图床。 */
const EDITOR_JS = `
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
    var selected=ta.value.slice(s,e)||placeholder||'文本';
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
    bold:function(){wrap('**','**','粗体');},
    italic:function(){wrap('*','*','斜体');},
    strike:function(){wrap('~~','~~','删除线');},
    quote:function(){linePrefix('> ');},
    ul:function(){linePrefix('- ');},
    ol:function(){linePrefix('1. ');},
    code:function(){wrap('\\u0060','\\u0060','代码');},
    codeblock:function(){wrap('\\n\\u0060\\u0060\\u0060\\n','\\n\\u0060\\u0060\\u0060\\n','// 代码');},
    link:function(){
      var url=window.prompt('链接地址：','https://');
      if(url!==null) wrap('[',']('+url+')','链接文字');
    },
    image:function(){
      var url=window.prompt('图片地址（也可用「上传到图床」按钮）：','https://');
      if(url!==null) insertText('![图片描述]('+url+')');
    },
    hr:function(){insertText('\\n\\n---\\n\\n');},
    table:function(){insertText('\\n| 列一 | 列二 | 列三 |\\n| --- | --- | --- |\\n| 内容 | 内容 | 内容 |\\n');}
  };
  var buttons=[
    ['h2','H2','二级标题'],['h3','H3','三级标题'],['bold','B','粗体 (Ctrl+B)'],['italic','I','斜体 (Ctrl+I)'],
    ['strike','S','删除线'],['quote','引用','引用'],['ul','• 列表','无序列表'],['ol','1. 列表','有序列表'],
    ['code','行内代码','行内代码'],['codeblock','代码块','代码块'],['link','🔗 链接','插入链接'],
    ['image','🖼 图片','插入图片'],['hr','— 分隔线','插入分隔线'],['table','▦ 表格','插入表格']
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
  /* 上传前压缩：体积较大的位图先用 canvas 缩到长边 1600 再转 webp，GIF/SVG 保持原样。 */
  var MAX_EDGE=1600,COMPRESS_BYTES=600*1024;
  function loadLocalImage(file){
    return new Promise(function(resolve,reject){
      var objectUrl=URL.createObjectURL(file);
      var img=new Image();
      img.onload=function(){URL.revokeObjectURL(objectUrl);resolve(img);};
      img.onerror=function(){URL.revokeObjectURL(objectUrl);reject(new Error('图片解码失败'));};
      img.src=objectUrl;
    });
  }
  async function compressImage(file){
    if(!/^image\/(jpeg|png|webp|bmp)$/i.test(file.type||'')) return file;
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
    if(!csrfInput||!csrfInput.value) throw new Error('缺少 CSRF 凭证，请刷新页面后重试');
    var fd=new FormData();
    fd.append('_csrf',csrfInput.value);
    fd.append('file',file,file.name||'image');
    var res=await fetch('/admin/media/upload?json=1',{method:'POST',body:fd});
    var data=await res.json().catch(function(){return {ok:false,message:'服务响应异常'};});
    if(!data.ok) throw new Error(data.message||'上传失败');
    return data.url;
  }
  async function handleFiles(files){
    if(!files.length) return;
    if(!canUpload()){setStatus('尚未配置图床：请先到「站点设置」启用外部图床。',true);return;}
    if(busy) return;
    busy=true;
    for(var i=0;i<files.length;i++){
      var f=files[i];
      setStatus('正在处理 '+(f.name||'图片')+' …（'+(i+1)+'/'+files.length+'）');
      try{
        var upload=f;
        if(f.size>COMPRESS_BYTES){
          var shrunk=await compressImage(f);
          if(shrunk!==f){
            upload=shrunk;
            setStatus('已压缩 '+(f.name||'图片')+'：'+Math.round(f.size/1024)+'KB → '+Math.round(shrunk.size/1024)+'KB，正在上传…');
          }
        }
        var url;
        try{
          url=await uploadFile(upload);
        }catch(uploadError){
          // 图床不接受 webp 时回退原图再试一次
          if(upload!==f) url=await uploadFile(f); else throw uploadError;
        }
        var alt=(f.name||'图片').replace(/[\\[\\]]/g,'').replace(/\\.[a-z0-9]+$/i,'')||'图片';
        insertText('!['+alt+']('+url+')\\n');
        setStatus('已上传：'+(f.name||'图片'));
      }catch(err){
        setStatus('上传失败：'+(err&&err.message||err),true);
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
    upBtn.textContent='⬆ 上传到图床';
    upBtn.title='选择图片上传并插入 Markdown（也可以直接把图片拖进编辑器或截图后粘贴）';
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

const SHARE_JS = `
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
      try{document.execCommand('copy');done();}catch(e){window.prompt('手动复制链接：',text);}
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
      copy(pageUrl,function(){toast('链接已复制 ✓');});
    }else if(kind==='wechat'){
      var modal=document.querySelector('.qr-modal');
      if(!modal) return;
      modal.classList.add('open');
    }else if(kind==='native'){
      if(navigator.share){
        navigator.share({title:pageTitle,url:pageUrl}).catch(function(){});
      }else{
        copy(pageUrl,function(){toast('当前浏览器不支持系统分享，链接已复制 ✓');});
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

/** 前台只加载导航 + 分享脚本，后台额外加载编辑器脚本，减少前台 JS 体积。 */
function scriptsFor(adminPage: boolean): string {
  return adminPage ? `${ADMIN_JS}${SHARE_JS}${EDITOR_JS}` : `${ADMIN_JS}${SHARE_JS}`;
}

export function layout(
  settings: SiteSettings,
  title: string,
  body: string,
  options: LayoutOptions = {},
): string {
  const base = siteBaseUrl(settings.url, options.origin);
  const canonical = options.canonicalPath
    ? `${base}${options.canonicalPath.startsWith('/') ? options.canonicalPath : `/${options.canonicalPath}`}`
    : base;
  const description = options.description || settings.description;
  const og = options.og || {};
  const ogType = og.type || 'website';
  const ogUrl = og.url || canonical;
  const ogImage = og.image || settings.ogImage || `${base}/og-default.png`;
  const ogImageAbsolute = /^(https?:\/\/)/i.test(ogImage) ? ogImage : `${base}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
  const isBuiltinOg = !og.image && !settings.ogImage;
  const faviconUrl = settings.favicon || '/favicon.svg';
  const faviconAbsolute = /^(https?:\/\/|\/)/i.test(faviconUrl) ? faviconUrl : `/${faviconUrl}`;
  const appleIconUrl = settings.favicon || '/apple-touch-icon.png';
  const navItems: Array<{ label: string; href: string; key: string; title?: string }> = [
    { label: '首页', href: '/', key: 'home' },
    { label: '文章', href: '/posts', key: 'posts' },
    { label: '分类', href: '/categories', key: 'categories' },
    { label: '页面', href: '/pages', key: 'pages' },
    { label: '友链', href: '/links', key: 'links' },
    ...settings.nav.map((item) => ({ label: item.label, href: item.href, key: item.href })),
    { label: '🔍', href: '/search', key: 'search', title: '搜索文章' },
  ];
  const navHtml = navItems
    .map((item) => {
      const active = options.active === item.key || (item.key === 'posts' && options.active === 'post');
      const cls = `${active ? 'active' : ''}${item.key === 'search' ? ' nav-search' : ''}`.trim();
      return `<a href="${escapeHtml(item.href)}"${cls ? ` class="${cls}"` : ''}${item.title ? ` title="${escapeHtml(item.title)}" aria-label="${escapeHtml(item.title)}"` : ''}>${escapeHtml(item.label)}</a>`;
    })
    .join('');

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)} · ${escapeHtml(settings.name)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="#0fb6a4">
  <link rel="icon" href="${escapeHtml(faviconAbsolute)}"${/\.svg$/i.test(faviconAbsolute) ? ' type="image/svg+xml"' : ''}>
  <link rel="apple-touch-icon" href="${escapeHtml(appleIconUrl)}">
  <meta property="og:site_name" content="${escapeHtml(settings.name)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="${ogType === 'article' ? 'article' : 'website'}">
  <meta property="og:url" content="${escapeHtml(ogUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImageAbsolute)}">
  ${isBuiltinOg ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}
  <meta property="og:locale" content="zh_CN">
  ${ogType === 'article' && og.publishedTime ? `<meta property="article:published_time" content="${escapeHtml(og.publishedTime)}">` : ''}
  ${(og.tags || []).slice(0, 8).map((tag) => `<meta property="article:tag" content="${escapeHtml(tag)}">`).join('\n  ')}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImageAbsolute)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(settings.name)} RSS" href="/rss.xml">
  <style>${CSS}</style>
  <script>try{var t=localStorage.getItem('qy-theme');if(t?t==='dark':window.matchMedia('(prefers-color-scheme:dark)').matches)document.documentElement.dataset.theme='dark';}catch(e){}</script>
  ${options.head || ''}
</head>
<body class="${escapeHtml(options.bodyClass || '')}">
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/"><span class="brand-mark"></span><span>${escapeHtml(settings.name)}</span></a>
      <button class="menu-toggle" type="button" aria-label="展开导航">菜单</button>
      <nav class="nav">${navHtml}<button class="theme-toggle" type="button" data-theme-toggle aria-label="切换深色模式" title="切换深色模式">🌙</button><a class="nav-admin" href="/admin">管理</a></nav>
    </div>
  </header>
  <main class="wrap ${options.bodyClass === 'admin-page' ? 'admin-wrap' : ''}">${body}</main>
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <span>${escapeHtml(settings.footer)}</span>
      <span class="footer-links"><a href="/rss.xml">RSS</a><a href="/sitemap.xml">站点地图</a><a href="/admin">后台</a></span>
    </div>
  </footer>
  <script>${scriptsFor(options.bodyClass === 'admin-page')}</script>
</body>
</html>`;
}

/** 服务端生成微信扫码用二维码 SVG data URI（本地编码，无外部请求、不泄露访问 URL）。 */
function qrDataUri(text: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * 文章分享栏：复制链接、微信二维码、微博、QQ、X、Telegram 与系统分享。
 * 链接地址来自服务端拼装（含 canonical base），避免客户端拼错。
 */
export function shareBar(postUrl: string, title: string): string {
  const url = escapeHtml(postUrl);
  const encTitle = escapeHtml(title);
  return `<div class="share-bar" data-url="${url}" data-title="${encTitle}">
    <span class="share-label">🔗 分享</span>
    <button class="share-btn" type="button" data-share="copy" title="复制文章链接">⧉ 复制链接</button>
    <button class="share-btn" type="button" data-share="wechat" title="微信扫码分享">💬 微信</button>
    <button class="share-btn" type="button" data-share="weibo" title="分享到微博">📖 微博</button>
    <button class="share-btn" type="button" data-share="qq" title="分享到 QQ 好友">🐧 QQ</button>
    <button class="share-btn" type="button" data-share="twitter" title="Share on X / Twitter">𝕏 分享</button>
    <button class="share-btn" type="button" data-share="telegram" title="分享到 Telegram">✈️ Telegram</button>
    <button class="share-btn" type="button" data-share="native" title="调用系统分享">⋯ 更多</button>
  </div>
  <div class="qr-modal" role="dialog" aria-modal="true" aria-label="微信扫码分享">
    <div class="qr-card">
      <button class="qr-close" type="button" data-qr-close aria-label="关闭">✕</button>
      <h3>微信扫码分享</h3>
      <img alt="文章二维码" src="${escapeHtml(qrDataUri(postUrl))}">
      <p>用微信「扫一扫」识别二维码，在手机上继续阅读。</p>
    </div>
  </div>`;
}

/** 文章目录：只取 h2/h3，少于两条时不展示，避免短文章多出一块噪音。 */
export function articleToc(headings: Heading[]): string {
  const items = headings.filter((item) => item.level === 2 || item.level === 3);
  if (items.length < 2) return '';
  const links = items
    .map(
      (item) =>
        `<li class="toc-l${item.level}"><a href="#${encodeURIComponent(item.id)}">${escapeHtml(item.text)}</a></li>`,
    )
    .join('');
  return `<nav class="toc" aria-label="文章目录"><h2>目录</h2><ol>${links}</ol></nav>`;
}

export function postCard(
  post: PostSummary,
  categories: CategorySummary[],
): string {
  const category = categories.find((item) => item.id === post.categoryId);
  const color = category?.color || '#0fb6a4';
  const tags = post.tags
    .slice(0, 3)
    .map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`)
    .join('');
  return `<article class="card post-card">
    <a href="/posts/${encodeURIComponent(post.slug)}">
      <div class="card-top">
        <span class="pill" style="background:${escapeHtml(color)}1a;color:${escapeHtml(color)}">${escapeHtml(category?.name || '未分类')}</span>
        <time datetime="${escapeHtml(post.publishedAt)}">${formatDate(post.publishedAt)}</time>
      </div>
      <h3>${escapeHtml(post.title)}</h3>
      <p>${escapeHtml(truncate(post.excerpt, 92))}</p>
      <div class="tags">${tags}</div>
      <span class="read-more">阅读全文 →</span>
    </a>
  </article>`;
}

export function sectionHead(title: string, subtitle: string, href?: string, linkLabel = '查看全部'): string {
  return `<div class="section-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div>${
    href ? `<a href="${escapeHtml(href)}">${escapeHtml(linkLabel)} →</a>` : ''
  }</div>`;
}

export function pagination(
  page: number,
  totalPages: number,
  basePath: string,
  params: Record<string, string> = {},
): string {
  if (totalPages <= 1) return '';
  // 附加查询参数（如搜索的 q / cat），保证翻页时不丢失筛选条件。
  const extra = new URLSearchParams(params).toString();
  const link = (target: number, label: string) =>
    target === page
      ? `<span class="current">${label}</span>`
      : `<a href="${escapeHtml(basePath)}?${extra ? `${escapeHtml(extra)}&` : ''}page=${target}">${label}</a>`;
  const items: string[] = [];
  if (page > 1) items.push(link(page - 1, '上一页'));
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) items.push(link(i, String(i)));
    else if (items[items.length - 1] !== '<span>…</span>') items.push('<span>…</span>');
  }
  if (page < totalPages) items.push(link(page + 1, '下一页'));
  return `<nav class="pagination" aria-label="分页">${items.join('')}</nav>`;
}

export function safeLinkCard(input: {
  name: string;
  url: string;
  description: string;
  avatar: string;
  category: string;
}): string {
  const href = safeUrl(input.url);
  const initial = escapeHtml(input.name.trim().slice(0, 1).toUpperCase() || '#');
  const avatar = input.avatar
    ? `<img src="${safeUrl(input.avatar)}" alt="${escapeHtml(input.name)}" loading="lazy">`
    : initial;
  return `<a class="card link-card" href="${href}" target="_blank" rel="noopener noreferrer">
    <span class="link-avatar">${avatar}</span>
    <span><h3>${escapeHtml(input.name)}</h3><p>${escapeHtml(input.description)}</p><span class="link-meta">${escapeHtml(input.category || '友链')}</span></span>
  </a>`;
}

export function notFoundPage(settings: SiteSettings, origin?: string): string {
  return layout(
    settings,
    '页面未找到',
    `<div class="empty"><h2>这里好像没有内容</h2><p>链接可能已经搬家了，回到首页继续逛逛吧。</p><p style="margin-top:22px"><a class="btn btn-primary" href="/">返回首页</a></p></div>`,
    { origin },
  );
}
