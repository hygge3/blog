import { Hono, type Context } from 'hono'
import { FAVICON, SITE } from './components'
import {
  aboutPage,
  archivePage,
  homePage,
  notFoundPage,
  otherPage,
  postPage,
  searchPage,
  tagPage,
} from './pages'
import { findPost, posts } from './posts'

const xmlEscape = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

type Env = { Variables: { nonce: string } }

const csp = (nonce: string) =>
  [
    "default-src 'self'",
    `script-src 'nonce-${nonce}'`,
    `style-src 'nonce-${nonce}'`,
    "img-src 'self' data:",
    "connect-src 'self' https://international.v1.hitokoto.cn",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
  ].join('; ')

const app = new Hono<Env>()

app.use('*', async (c, next) => {
  c.set('nonce', crypto.randomUUID().replace(/-/g, ''))
  await next()
  if (!(c.res.headers.get('content-type') ?? '').includes('text/html')) return
  c.res.headers.set('Content-Security-Policy', csp(c.get('nonce')))
  c.res.headers.set('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400')
  c.res.headers.set('X-Content-Type-Options', 'nosniff')
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
})

// 页面需要的请求上下文：绝对地址用于 canonical/og:url，nonce 用于 CSP
const site = (c: Context<Env>) => ({ url: new URL(c.req.url), nonce: c.get('nonce') })

app.get('/', (c) => c.html(homePage(site(c), c.req.query('page'))))

app.get('/posts/:slug', (c) => {
  const post = findPost(c.req.param('slug'))
  if (!post) return c.notFound()
  return c.html(postPage(post, site(c)))
})

app.get('/search', (c) => c.html(searchPage((c.req.query('q') ?? '').trim(), site(c))))

app.get('/tags/:tag', (c) => c.html(tagPage(c.req.param('tag'), site(c))))

app.get('/archive', (c) => c.html(archivePage(site(c))))

app.get('/about', (c) => c.html(aboutPage(site(c))))

app.get('/other', (c) => c.html(otherPage(site(c))))

app.get('/favicon.svg', (c) =>
  c.body(FAVICON, 200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=86400',
  }),
)

app.get('/robots.txt', (c) => {
  const origin = new URL(c.req.url).origin
  return c.text(
    `User-agent: *\nAllow: /\nDisallow: /search\n\nSitemap: ${origin}/sitemap.xml\n`,
    200,
    { 'Cache-Control': 'public, max-age=3600' },
  )
})

app.get('/sitemap.xml', (c) => {
  const origin = new URL(c.req.url).origin
  const entries: { loc: string; lastmod?: string }[] = [
    ...['/', '/archive', '/about', '/other'].map((path) => ({ loc: `${origin}${path}` })),
    ...posts.map((post) => ({
      loc: `${origin}/posts/${encodeURIComponent(post.slug)}`,
      lastmod: /^\d{4}-\d{2}-\d{2}$/.test(post.date) ? post.date : undefined,
    })),
    ...[...new Set(posts.flatMap((post) => post.tags))].map((tag) => ({
      loc: `${origin}/tags/${encodeURIComponent(tag)}`,
    })),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) =>
      `  <url><loc>${xmlEscape(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`,
  )
  .join('\n')}
</urlset>`
  return c.body(xml, 200, {
    'Content-Type': 'application/xml; charset=UTF-8',
    'Cache-Control': 'public, max-age=3600',
  })
})

app.get('/feed.xml', (c) => {
  const origin = new URL(c.req.url).origin
  const items = posts
    .map((post) => {
      const link = `${origin}/posts/${encodeURIComponent(post.slug)}`
      return `<item>
      <title>${xmlEscape(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${xmlEscape(post.description)}</description>
    </item>`
    })
    .join('\n    ')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${xmlEscape(SITE.title)}</title>
    <link>${origin}/</link>
    <description>${xmlEscape(SITE.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date(posts[0]?.date ?? Date.now()).toUTCString()}</lastBuildDate>
    ${items}
  </channel>
</rss>`
  return c.body(xml, 200, {
    'Content-Type': 'application/rss+xml; charset=UTF-8',
    'Cache-Control': 'public, max-age=600, s-maxage=3600',
  })
})

app.notFound((c) => c.html(notFoundPage(site(c)), 404))

export default app
