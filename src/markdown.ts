import { Marked } from 'marked'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

hljs.registerLanguage('bash', bash)
hljs.registerLanguage('css', css)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('python', python)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('yaml', yaml)

export type Heading = {
  id: string
  text: string
  depth: number
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

// 每个 renderer 自带 toc/id 状态，避免并发渲染互相污染
const createRenderer = () => {
  const toc: Heading[] = []
  const headingCounts = new Map<string, number>()

  const nextHeadingId = (text: string) => {
    const base =
      text
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]/gu, '')
        .replace(/\s+/g, '-') || 'section'
    const count = (headingCounts.get(base) ?? 0) + 1
    headingCounts.set(base, count)
    return count === 1 ? base : `${base}-${count}`
  }

  const md = new Marked()
  md.use({
    renderer: {
      heading(token) {
        const content = this.parser.parseInline(token.tokens)
        const id = nextHeadingId(token.text)
        if (token.depth === 2 || token.depth === 3) {
          toc.push({ id, text: token.text, depth: token.depth })
        }
        return `<h${token.depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${content}</h${token.depth}>\n`
      },
      code(token) {
        const lang = (token.lang ?? '').trim().split(/\s+/)[0]
        const language = lang && hljs.getLanguage(lang) ? lang : ''
        const body = language
          ? hljs.highlight(token.text, { language, ignoreIllegals: true }).value
          : escapeHtml(token.text)
        return `<div class="code-block">
  <div class="code-bar"><span>${escapeHtml(lang || 'text')}</span><button class="copy-btn" type="button" aria-label="复制代码">复制</button></div>
  <pre><code class="hljs${language ? ` language-${language}` : ''}">${body}</code></pre>
</div>
`
      },
    },
  })

  return { md, toc }
}

export const renderMarkdown = (body: string) => {
  const { md, toc } = createRenderer()
  const html = md.parse(body, { async: false }) as string
  return { html, toc }
}
