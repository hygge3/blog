import { html, raw } from 'hono/html'
import type { Heading } from './markdown'
import type { Post } from './posts'
import clientJs from './client.js?raw'
import css from './style.css?inline'

export const SITE = {
  title: 'LH',
  description: '记录想法的地方',
  since: '2023-06-12T00:00:00+08:00',
}

const formatUptime = (since: number) => {
  const seconds = Math.max(0, Math.floor((Date.now() - since) / 1000))
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${days} 天 ${hours} 小时 ${minutes} 分 ${seconds % 60} 秒`
}

export const FAVICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#g)"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 8.5V20a4 4 0 0 0 4 4H17"/><path d="M21.5 8.5V24"/><path d="M10.5 15.5h11"/></g></svg>'

const inlineThemeScript =
  "try{const t=localStorage.getItem('color-scheme');if(t==='light'||t==='dark')document.querySelector('meta[name=\"color-scheme\"]').content=t}catch{}"

export type Site = { url: URL; nonce: string }

export type Page = Site & {
  title: string
  description?: string
  noindex?: boolean
  type?: 'website' | 'article'
}

const isCurrent = (url: URL, href: string) =>
  href === '/' ? url.pathname === '/' : url.pathname === href || url.pathname.startsWith(`${href}/`)

export const layout = (page: Page, content: ReturnType<typeof html>) => {
  const description = page.description || SITE.description
  const canonical = page.url.href
  const title = page.title === SITE.title ? page.title : `${page.title} · ${SITE.title}`
  const current = (href: string) => (isCurrent(page.url, href) ? raw('aria-current="page"') : '')
  return html`<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <script nonce="${page.nonce}">${raw(inlineThemeScript)}</script>
    <meta name="description" content="${description}" />
    ${page.noindex && html`<meta name="robots" content="noindex" />`}
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="${page.type ?? 'website'}" />
    <meta property="og:site_name" content="${SITE.title}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${canonical}" />
    <meta name="twitter:card" content="summary" />
    <title>${title}</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="alternate" type="application/rss+xml" title="${SITE.title}" href="/feed.xml" />
    <style nonce="${page.nonce}">${raw(css)}</style>
  </head>
  <body>
    <a class="skip-link" href="#main">跳到主内容</a>
    <header class="site-header">
      <div class="wrap">
        <a class="brand" href="/" aria-label="首页">${raw(FAVICON)}</a>
        <nav aria-label="主导航">
          ${searchForm()}
          <a href="/archive" ${current('/archive')}>归档</a>
          <a href="/about" ${current('/about')}>关于</a>
          <a href="/other" ${current('/other')}>其他</a>
          <a href="/feed.xml">RSS</a>
          <button class="theme-toggle" type="button" hidden aria-label="切换主题">
            <svg class="icon-sun" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>
            <svg class="icon-moon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
          </button>
        </nav>
      </div>
    </header>
    <main class="wrap" id="main">${content}</main>
    <footer class="site-footer">
      <div class="wrap">
        <span>© ${new Date().getFullYear()} ${SITE.title}</span>
        <span class="site-runtime" data-runtime data-since="${SITE.since}">
          已运行 ${formatUptime(Date.parse(SITE.since))}
        </span>
      </div>
    </footer>
    <script nonce="${page.nonce}">${raw(clientJs)}</script>
  </body>
</html>`
}

export const tagLinks = (tags: string[]) =>
  raw(
    tags
      .map((tag) => html`<a class="tag" href="/tags/${encodeURIComponent(tag)}">${tag}</a>`)
      .join(''),
  )

export const searchForm = (value = '') =>
  html`<form class="search" action="/search" method="get" role="search">
    <input
      type="search"
      name="q"
      value="${value}"
      placeholder="搜索文章…"
      aria-label="搜索文章"
    />
  </form>`

const postItem = (post: Post) => html`<li>
  <a class="post-link" href="/posts/${post.slug}">${post.title}</a>
  ${post.description && html`<p class="post-desc">${post.description}</p>`}
  <div class="post-meta">
    <time datetime="${post.date}">${post.date}</time>
    ${post.tags.length > 0 && html`<span class="sep">·</span>${tagLinks(post.tags)}`}
  </div>
</li>`

export const postList = (items: Post[], empty: string) =>
  items.length === 0
    ? html`<p class="empty">${empty}</p>`
    : html`<ul class="post-list">
        ${raw(items.map(postItem).join(''))}
      </ul>`

export const tocBlock = (toc: Heading[]) =>
  toc.length === 0
    ? ''
    : html`<details class="toc" open>
        <summary>目录</summary>
        <ol>
          ${raw(
            toc
              .map(
                (heading) =>
                  html`<li class="depth-${heading.depth}"><a href="#${heading.id}">${heading.text}</a></li>`,
              )
              .join(''),
          )}
        </ol>
      </details>`

export const pagination = (page: number, totalPages: number) =>
  totalPages <= 1
    ? ''
    : html`<nav class="pagination" aria-label="分页">
        ${page > 1 &&
        html`<a class="page-btn" href="${page === 2 ? '/' : `/?page=${page - 1}`}">← 上一页</a>`}
        <span class="page-info">${page} / ${totalPages}</span>
        ${page < totalPages && html`<a class="page-btn" href="/?page=${page + 1}">下一页 →</a>`}
      </nav>`

export const postNav = (prev?: Post, next?: Post) =>
  !prev && !next
    ? ''
    : html`<nav class="post-nav" aria-label="相邻文章">
        ${prev &&
        html`<a class="post-nav-link prev" href="/posts/${prev.slug}">
          <span>← 上一篇</span>
          <strong>${prev.title}</strong>
        </a>`}
        ${next &&
        html`<a class="post-nav-link next" href="/posts/${next.slug}">
          <span>下一篇 →</span>
          <strong>${next.title}</strong>
        </a>`}
      </nav>`
