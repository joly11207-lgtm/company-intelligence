export interface SearchSource {
  title: string
  url: string
  snippet: string
  sourceType:
    | 'official_website'
    | 'registry'
    | 'social'
    | 'news'
    | 'review'
    | 'unknown'
}

export interface SearchInput {
  companyName: string
  websiteUrl?: string
  country?: string
}

function classifySource(url: string, title: string): SearchSource['sourceType'] {
  const u = url.toLowerCase()
  const t = title.toLowerCase()
  if (
    u.includes('linkedin.com') ||
    u.includes('facebook.com') ||
    u.includes('twitter.com') ||
    u.includes('instagram.com')
  )
    return 'social'
  if (
    u.includes('kvk.nl') ||
    u.includes('companieshouse.gov') ||
    u.includes('opencorporates') ||
    u.includes('handelsregister') ||
    t.includes('registry') ||
    t.includes('register') ||
    t.includes('chamber')
  )
    return 'registry'
  if (
    u.includes('trustpilot') ||
    u.includes('yelp') ||
    u.includes('google.com/maps') ||
    t.includes('review')
  )
    return 'review'
  if (
    t.includes('news') ||
    t.includes('press') ||
    u.includes('reuters') ||
    u.includes('bloomberg')
  )
    return 'news'
  return 'unknown'
}

async function searchTavily(query: string): Promise<SearchSource[]> {
  const apiKey = process.env.SEARCH_API_KEY
  if (!apiKey) throw new Error('SEARCH_API_KEY is not set')

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: 'basic',
      max_results: 5,
    }),
  })
  if (!res.ok) throw new Error(`Tavily error ${res.status}`)
  const data = await res.json()
  return (data.results || []).map((r: { title: string; url: string; content: string }) => ({
    title: r.title,
    url: r.url,
    snippet: r.content,
    sourceType: classifySource(r.url, r.title),
  }))
}

async function searchSerper(query: string): Promise<SearchSource[]> {
  const apiKey = process.env.SEARCH_API_KEY
  if (!apiKey) throw new Error('SEARCH_API_KEY is not set')

  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-KEY': apiKey,
    },
    body: JSON.stringify({ q: query, num: 5 }),
  })
  if (!res.ok) throw new Error(`Serper error ${res.status}`)
  const data = await res.json()
  return (data.organic || []).map((r: { title: string; link: string; snippet: string }) => ({
    title: r.title,
    url: r.link,
    snippet: r.snippet,
    sourceType: classifySource(r.link, r.title),
  }))
}

async function searchBrave(query: string): Promise<SearchSource[]> {
  const apiKey = process.env.SEARCH_API_KEY
  if (!apiKey) throw new Error('SEARCH_API_KEY is not set')

  const res = await fetch(
    `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=5`,
    {
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': apiKey,
      },
    }
  )
  if (!res.ok) throw new Error(`Brave error ${res.status}`)
  const data = await res.json()
  return (data.web?.results || []).map((r: { title: string; url: string; description: string }) => ({
    title: r.title,
    url: r.url,
    snippet: r.description,
    sourceType: classifySource(r.url, r.title),
  }))
}

async function runSearch(query: string): Promise<SearchSource[]> {
  const provider = process.env.SEARCH_PROVIDER || 'tavily'
  try {
    if (provider === 'tavily') return await searchTavily(query)
    if (provider === 'serper') return await searchSerper(query)
    if (provider === 'brave') return await searchBrave(query)
    return await searchTavily(query)
  } catch {
    return []
  }
}

function dedup(sources: SearchSource[]): SearchSource[] {
  const seen = new Set<string>()
  return sources.filter((s) => {
    if (seen.has(s.url)) return false
    seen.add(s.url)
    return true
  })
}

export async function searchCompany(input: SearchInput): Promise<SearchSource[]> {
  const { companyName, country } = input
  const loc = country ? ` ${country}` : ''

  const queries = [
    `"${companyName}" official website${loc}`,
    `"${companyName}" contact information${loc}`,
    `"${companyName}" products services${loc}`,
    `"${companyName}" LinkedIn company`,
    `"${companyName}" company registry${loc}`,
    `"${companyName}" reviews${loc}`,
    `"${companyName}" news${loc}`,
  ]

  const results = await Promise.all(queries.map(runSearch))
  return dedup(results.flat()).slice(0, 40)
}
