import { describe, expect, it } from 'vitest'
import { archiveByYear, findByTag, parsePost, posts, searchPosts } from './posts'

describe('parsePost', () => {
  const source = `---
title: 测试文章
date: 2026-01-02
description: 一句话摘要
tags: 写作, 笔记
---

## 正文

内容
`

  it('解析 frontmatter 与正文', () => {
    const post = parsePost('./content/hello.md', source)
    expect(post.slug).toBe('hello')
    expect(post.title).toBe('测试文章')
    expect(post.date).toBe('2026-01-02')
    expect(post.description).toBe('一句话摘要')
    expect(post.tags).toEqual(['写作', '笔记'])
    expect(post.body.trimStart().startsWith('## 正文')).toBe(true)
    expect(post.chars).toBeGreaterThan(0)
    expect(post.minutes).toBe(1)
  })

  it('无 frontmatter 时正文取全文', () => {
    const post = parsePost('a/b.md', '只有正文')
    expect(post.title).toBe('')
    expect(post.body).toBe('只有正文')
  })

  it('搜索索引包含标题、正文与标签且已小写', () => {
    const post = parsePost('x.md', '---\ntitle: Hello\ntags: SQL\n---\n正文')
    expect(post.searchText).toContain('hello')
    expect(post.searchText).toContain('sql')
    expect(post.searchText).toBe(post.searchText.toLowerCase())
  })
})

describe('posts', () => {
  it('按日期倒序且 slug 唯一', () => {
    const dates = posts.map((post) => post.date)
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)))
    expect(new Set(posts.map((post) => post.slug)).size).toBe(posts.length)
  })
})

describe('searchPosts', () => {
  it('空查询返回空', () => expect(searchPosts('')).toEqual([]))

  it('大小写不敏感', () => {
    const hits = searchPosts('MYSQL')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((post) => post.searchText.includes('mysql'))).toBe(true)
  })

  it('能按标签命中', () => {
    const post = posts.find((item) => item.tags.length > 0)
    if (!post) return
    expect(searchPosts(post.tags[0] ?? '').map((item) => item.slug)).toContain(post.slug)
  })
})

describe('findByTag / archiveByYear', () => {
  it('归档年份倒序且覆盖全部文章', () => {
    const years = archiveByYear()
    const keys = years.map(([year]) => year)
    expect(keys).toEqual([...keys].sort().reverse())
    expect(years.flatMap(([, list]) => list)).toHaveLength(posts.length)
  })

  it('findByTag 只返回带该标签的文章', () => {
    const tag = posts.flatMap((post) => post.tags)[0]
    if (!tag) return
    const hits = findByTag(tag)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((post) => post.tags.includes(tag))).toBe(true)
  })
})
