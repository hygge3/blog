import { html, raw } from 'hono/html'
import aboutMd from './about.md?raw'
import otherMd from './other.md?raw'
import {
  SITE,
  layout,
  pagination,
  postList,
  postNav,
  searchForm,
  tagLinks,
  tocBlock,
  type Site,
} from './components'
import { renderMarkdown } from './markdown'
import { archiveByYear, findByTag, posts, searchPosts, type Post } from './posts'

const PAGE_SIZE = 4

// 正文只在部署后变化，渲染结果可在 Worker 实例内复用
const rendered = new Map<string, ReturnType<typeof renderMarkdown>>()
const renderCached = (key: string, body: string) => {
  let result = rendered.get(key)
  if (!result) {
    result = renderMarkdown(body)
    rendered.set(key, result)
  }
  return result
}

export const homePage = (site: Site, rawPage?: string) => {
  const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE))
  const page = Math.min(totalPages, Math.max(1, Number(rawPage) || 1))
  const items = posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return layout(
    { ...site, title: SITE.title },
    html`<section class="hero">
        <h1 class="hitokoto" data-hitokoto>${SITE.title}</h1>
        <p class="lead" data-hitokoto-from>${SITE.description}</p>
      </section>
      ${postList(items, '还没有文章。')} ${pagination(page, totalPages)}`,
  )
}

export const postPage = (post: Post, site: Site) => {
  const index = posts.indexOf(post)
  const newer = posts[index - 1]
  const older = posts[index + 1]
  const rendered = renderCached(`post:${post.slug}`, post.body)
  return layout(
    {
      ...site,
      title: post.title,
      description: post.description || SITE.description,
      type: 'article',
    },
    html`<div class="reading-progress" aria-hidden="true"></div>
      <div class="post-layout">
        ${rendered.toc.length > 0 && html`<aside class="post-aside">${tocBlock(rendered.toc)}</aside>`}
        <div class="post-main">
          <p class="back"><a href="/">← 全部文章</a></p>
          <article>
            <header class="article-head">
              <h1>${post.title}</h1>
              <div class="post-meta">
                <time datetime="${post.date}">${post.date}</time>
                <span class="sep">·</span>
                <span>${post.chars} 字</span>
                <span class="sep">·</span>
                <span>约 ${post.minutes} 分钟</span>
              </div>
            </header>
            <div class="article-body">${raw(rendered.html)}</div>
            ${post.tags.length > 0 && html`<footer class="tags">${tagLinks(post.tags)}</footer>`}
          </article>
          ${postNav(older, newer)}
        </div>
      </div>`,
  )
}

export const searchPage = (q: string, site: Site) => {
  const hits = searchPosts(q)
  return layout(
    { ...site, title: q ? `搜索：${q}` : '搜索', noindex: true },
    html`<p class="back"><a href="/">← 返回首页</a></p>
      <h1>搜索</h1>
      ${searchForm(q)}
      ${q
        ? html`<p class="meta">“${q}” 找到 ${hits.length} 篇文章</p>
          ${postList(hits, '没有匹配的文章。')}`
        : html`<p class="empty">输入关键词搜索标题、摘要、正文和标签。</p>`}`,
  )
}

export const tagPage = (tag: string, site: Site) => {
  const items = findByTag(tag)
  return layout(
    { ...site, title: `标签：${tag}` },
    html`<p class="back"><a href="/">← 返回首页</a></p>
      <h1>${tag}</h1>
      <p class="meta">${items.length} 篇文章</p>
      ${postList(items, '这个标签下还没有文章。')}`,
  )
}

export const archivePage = (site: Site) => {
  const years = archiveByYear()
  return layout(
    { ...site, title: '归档' },
    html`<h1>归档</h1>
      <p class="lead">共 ${posts.length} 篇文章</p>
      ${raw(
        years
          .map(
            ([year, list]) => html`<section class="archive-year">
              <h2>${year}</h2>
              <ul class="archive-list">
                ${raw(
                  list
                    .map(
                      (post) => html`<li>
                        <time datetime="${post.date}">${post.date.slice(5)}</time>
                        <a href="/posts/${post.slug}">${post.title}</a>
                      </li>`,
                    )
                    .join(''),
                )}
              </ul>
            </section>`,
          )
          .join(''),
      )}`,
  )
}

export const aboutPage = (site: Site) => {
  const rendered = renderCached('about', aboutMd)
  return layout(
    { ...site, title: '关于' },
    html`<article class="article-body">${raw(rendered.html)}</article>`,
  )
}

export const otherPage = (site: Site) => {
  const rendered = renderCached('other', otherMd)
  return layout(
    { ...site, title: '其他' },
    html`<p class="back"><a href="/">← 返回首页</a></p>
      <article class="article-body">${raw(rendered.html)}</article>`,
  )
}

export const notFoundPage = (site: Site) =>
  layout(
    { ...site, title: '404', noindex: true },
    html`<p class="back"><a href="/">← 返回首页</a></p>
      <h1>404</h1>
      <p>页面不存在。</p>`,
  )
