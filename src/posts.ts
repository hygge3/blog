export type Post = {
  slug: string
  title: string
  date: string
  description: string
  tags: string[]
  body: string
  chars: number
  minutes: number
}

const sources = import.meta.glob('./content/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const parse = (path: string, source: string): Post => {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  const meta: Record<string, string> = {}
  for (const line of match?.[1].split(/\r?\n/) ?? []) {
    const at = line.indexOf(':')
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim()
  }
  const body = match?.[2] ?? source
  const chars = body.replace(/\s+/g, '').length
  return {
    slug: path.replace(/^.*\//, '').replace(/\.md$/, ''),
    title: meta.title ?? '',
    date: meta.date ?? '',
    description: meta.description ?? '',
    tags: (meta.tags ?? '')
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    body,
    chars,
    minutes: Math.max(1, Math.ceil(chars / 300)),
  }
}

export const posts: Post[] = Object.entries(sources)
  .map(([path, source]) => parse(path, source))
  .sort((a, b) => b.date.localeCompare(a.date))

export const findPost = (slug: string) => posts.find((post) => post.slug === slug)

export const findByTag = (tag: string) => posts.filter((post) => post.tags.includes(tag))

export const searchPosts = (query: string) => {
  const needle = query.toLowerCase()
  if (!needle) return []
  return posts.filter((post) =>
    [post.title, post.description, post.body, ...post.tags].join('\n').toLowerCase().includes(needle),
  )
}

export const archiveByYear = () => {
  const years = new Map<string, Post[]>()
  for (const post of posts) {
    const year = post.date.slice(0, 4)
    const list = years.get(year) ?? []
    list.push(post)
    years.set(year, list)
  }
  return [...years.entries()]
}
