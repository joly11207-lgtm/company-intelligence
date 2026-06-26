export interface CrawledPage {
  url: string
  title: string
  text: string
}

export interface CrawlResult {
  homepageText: string
  aboutText: string
  contactText: string
  productText: string
  policyText: string
  pages: CrawledPage[]
}

const MAX_PAGES = 10
const MAX_CHARS = 20000
const PAGE_CHAR_LIMIT = 3000

async function fetchText(url: string): Promise<{ title: string; text: string; links: string[] }> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ResearchBot/1.0)' },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return { title: '', text: '', links: [] }
    const html = await res.text()

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
    const title = titleMatch ? titleMatch[1].trim() : ''

    // Remove scripts, styles, nav, header, footer
    const cleaned = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    const text = cleaned.slice(0, PAGE_CHAR_LIMIT)

    // Extract internal links
    const linkRegex = /href=["']([^"']+)["']/gi
    const links: string[] = []
    let m: RegExpExecArray | null
    while ((m = linkRegex.exec(html)) !== null) {
      links.push(m[1])
    }

    return { title, text, links }
  } catch {
    return { title: '', text: '', links: [] }
  }
}

function resolveUrl(base: string, href: string): string | null {
  try {
    return new URL(href, base).href
  } catch {
    return null
  }
}

function isSameDomain(base: string, url: string): boolean {
  try {
    return new URL(base).hostname === new URL(url).hostname
  } catch {
    return false
  }
}

function classifyPage(
  url: string,
  title: string
): 'about' | 'contact' | 'product' | 'policy' | 'home' | 'other' {
  const u = url.toLowerCase()
  const t = title.toLowerCase()
  if (u === '/' || u.endsWith('/') || u.match(/\/(index|home)(\.\w+)?$/)) return 'home'
  if (u.includes('/about') || t.includes('about')) return 'about'
  if (u.includes('/contact') || t.includes('contact')) return 'contact'
  if (
    u.includes('/product') ||
    u.includes('/shop') ||
    u.includes('/catalog') ||
    u.includes('/services') ||
    t.includes('product') ||
    t.includes('service')
  )
    return 'product'
  if (
    u.includes('/terms') ||
    u.includes('/privacy') ||
    u.includes('/policy') ||
    u.includes('/return') ||
    t.includes('privacy') ||
    t.includes('terms')
  )
    return 'policy'
  return 'other'
}

export async function crawlWebsite(websiteUrl: string): Promise<CrawlResult> {
  const result: CrawlResult = {
    homepageText: '',
    aboutText: '',
    contactText: '',
    productText: '',
    policyText: '',
    pages: [],
  }

  const visited = new Set<string>()
  const queue: string[] = [websiteUrl]
  let totalChars = 0

  // Priority paths to look for
  const priorityPaths = ['/about', '/about-us', '/contact', '/contact-us', '/products', '/services', '/privacy-policy', '/terms']

  // Normalize homepage URL
  try {
    const base = new URL(websiteUrl)
    for (const p of priorityPaths) {
      queue.push(`${base.origin}${p}`)
    }
  } catch {
    // ignore
  }

  while (queue.length > 0 && result.pages.length < MAX_PAGES && totalChars < MAX_CHARS) {
    const url = queue.shift()!
    let normalized: string
    try {
      normalized = new URL(url).href
    } catch {
      continue
    }

    if (visited.has(normalized)) continue
    visited.add(normalized)
    if (!isSameDomain(websiteUrl, normalized)) continue

    const { title, text, links } = await fetchText(normalized)
    if (!text) continue

    const page: CrawledPage = { url: normalized, title, text }
    result.pages.push(page)
    totalChars += text.length

    const type = classifyPage(normalized, title)
    if (type === 'home' || normalized === websiteUrl) result.homepageText += text
    else if (type === 'about') result.aboutText += text
    else if (type === 'contact') result.contactText += text
    else if (type === 'product') result.productText += text
    else if (type === 'policy') result.policyText += text

    // Add new links to queue
    for (const href of links) {
      const resolved = resolveUrl(normalized, href)
      if (resolved && isSameDomain(websiteUrl, resolved) && !visited.has(resolved)) {
        queue.push(resolved)
      }
    }
  }

  return result
}
