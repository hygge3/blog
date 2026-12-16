import { Hono } from 'hono'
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

const app = new Hono()

app.get('/', (c) => c.html(homePage(c.req.query('page'))))

app.get('/posts/:slug', (c) => {
  const post = findPost(c.req.param('slug'))
  if (!post) return c.notFound()
  return c.html(postPage(post))
})

app.get('/search', (c) => c.html(searchPage((c.req.query('q') ?? '').trim())))

app.get('/tags/:tag', (c) => c.html(tagPage(c.req.param('tag'))))

app.get('/archive', (c) => c.html(archivePage()))

app.get('/about', (c) => c.html(aboutPage()))

app.get('/other', (c) => c.html(otherPage()))

app.get('/favicon.svg', (c) =>
  c.body(FAVICON, 200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=86400',
  }),
)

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
  return c.body(xml, 200, { 'Content-Type': 'application/rss+xml; charset=UTF-8' })
})

app.notFound((c) => c.html(notFoundPage(), 404))

export default app
