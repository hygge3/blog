const meta = document.querySelector('meta[name="color-scheme"]')
const toggle = document.querySelector('.theme-toggle')
const darkQuery = matchMedia('(prefers-color-scheme: dark)')

const readTheme = () => {
  try {
    return localStorage.getItem('color-scheme')
  } catch {
    return null
  }
}

const resolvedTheme = () => readTheme() ?? (darkQuery.matches ? 'dark' : 'light')

const syncToggle = () => {
  if (!toggle) return
  const theme = resolvedTheme()
  toggle.hidden = false
  toggle.dataset.theme = theme
  toggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题')
}

toggle?.addEventListener('click', () => {
  const next = resolvedTheme() === 'dark' ? 'light' : 'dark'
  const system = darkQuery.matches ? 'dark' : 'light'
  try {
    if (next === system) localStorage.removeItem('color-scheme')
    else localStorage.setItem('color-scheme', next)
  } catch {}
  meta.content = next === system ? 'light dark' : next
  syncToggle()
})

darkQuery.addEventListener('change', syncToggle)

addEventListener('storage', (event) => {
  if (event.key !== 'color-scheme') return
  meta.content = event.newValue ?? 'light dark'
  syncToggle()
})

syncToggle()

document.addEventListener('click', async (event) => {
  const button = event.target.closest('.copy-btn')
  if (!button) return
  const code = button.closest('.code-block')?.querySelector('code')
  if (!code) return
  try {
    await navigator.clipboard.writeText(code.textContent ?? '')
    button.textContent = '已复制'
  } catch {
    button.textContent = '复制失败'
  }
  setTimeout(() => (button.textContent = '复制'), 1500)
})

const tocLinks = [...document.querySelectorAll('.toc a')]
const headings = tocLinks
  .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
  .filter(Boolean)

if (headings.length > 0 && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        tocLinks.forEach((link) =>
          link.classList.toggle('active', decodeURIComponent(link.hash.slice(1)) === entry.target.id),
        )
      }
    },
    { rootMargin: '0px 0px -70% 0px' },
  )
  headings.forEach((heading) => observer.observe(heading))
}

const quoteEl = document.querySelector('[data-hitokoto]')
if (quoteEl) {
  const sourceEl = document.querySelector('[data-hitokoto-from]')
  const today = new Date().toLocaleDateString('en-CA')
  let cached = null
  try {
    cached = JSON.parse(localStorage.getItem('hitokoto') ?? 'null')
  } catch {}

  const showQuote = async (data) => {
    if (!data?.hitokoto) return
    if (sourceEl && data.from) {
      sourceEl.textContent = `—— ${data.from_who ? `${data.from_who} · ` : ''}${data.from}`
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      quoteEl.textContent = data.hitokoto
      return
    }
    quoteEl.textContent = ''
    for (const char of data.hitokoto) {
      quoteEl.textContent += char
      await new Promise((resolve) => setTimeout(resolve, 70))
    }
  }

  ;(async () => {
    if (cached?.date === today && cached.data?.hitokoto) return showQuote(cached.data)
    try {
      const res = await fetch('https://international.v1.hitokoto.cn/?encode=json')
      if (!res.ok) throw new Error('hitokoto request failed')
      const data = await res.json()
      try {
        localStorage.setItem('hitokoto', JSON.stringify({ date: today, data }))
      } catch {}
      await showQuote(data)
    } catch {
      if (cached?.data?.hitokoto) await showQuote(cached.data)
    }
  })()
}

const runtimeEl = document.querySelector('[data-runtime]')
if (runtimeEl) {
  const since = Date.parse(runtimeEl.dataset.since ?? '')
  if (!Number.isNaN(since)) {
    const tick = () => {
      const seconds = Math.max(0, Math.floor((Date.now() - since) / 1000))
      const days = Math.floor(seconds / 86400)
      const hours = Math.floor((seconds % 86400) / 3600)
      const minutes = Math.floor((seconds % 3600) / 60)
      runtimeEl.textContent = `已运行 ${days} 天 ${hours} 小时 ${minutes} 分 ${seconds % 60} 秒`
    }
    tick()
    setInterval(tick, 1000)
  }
}
