import { callLLMJSON } from '../llm'
import type { SearchSource } from './searchCompany'
import type { CrawlResult } from './crawlWebsite'

export interface FactValue {
  value: string
  confidence: number
  evidence: string[]
}

export interface ProductFact {
  name: string
  category: string
  evidence: string[]
}

export interface ExtractedFacts {
  companyName: FactValue
  website: FactValue
  country: FactValue
  businessDescription: FactValue
  foundedYear: FactValue
  employeeCount: FactValue
  products: ProductFact[]
  contacts: {
    email: string[]
    phone: string[]
    address: string[]
    evidence: string[]
  }
  socialProfiles: string[]
  registryInfo: Record<string, string>
  unknowns: string[]
}

export async function extractFacts(
  companyName: string,
  sources: SearchSource[],
  crawl?: CrawlResult
): Promise<ExtractedFacts> {
  const sourceText = sources
    .slice(0, 15)
    .map((s) => `[${s.url}]\nTitle: ${s.title}\nSnippet: ${s.snippet}`)
    .join('\n\n---\n\n')

  const crawlText = crawl
    ? `
HOMEPAGE TEXT:
${crawl.homepageText.slice(0, 2000)}

ABOUT PAGE:
${crawl.aboutText.slice(0, 1500)}

CONTACT PAGE:
${crawl.contactText.slice(0, 1000)}

PRODUCTS PAGE:
${crawl.productText.slice(0, 1500)}
`
    : ''

  const systemPrompt = `You are a factual business intelligence analyst. Your job is to extract only verified facts from public sources about a company.

STRICT RULES:
1. Never invent or fabricate any information.
2. Never guess owner names, personal emails, revenue, or purchase intent.
3. Only state what is clearly supported by the provided sources.
4. Assign confidence scores: 0.9+ = explicitly stated, 0.7-0.9 = strongly implied, 0.5-0.7 = inferred, <0.5 = uncertain.
5. Attach evidence URLs from the provided sources.
6. If information is not found, use "Not found in public sources" as value with confidence 0.
7. List all unknowns.

Return a JSON object matching the ExtractedFacts schema.`

  const userPrompt = `Extract verified facts about the company: "${companyName}"

SEARCH RESULTS:
${sourceText}

${crawlText ? 'WEBSITE CRAWL DATA:' + crawlText : ''}

Return JSON with this exact structure:
{
  "companyName": { "value": "...", "confidence": 0.9, "evidence": ["url"] },
  "website": { "value": "...", "confidence": 0.9, "evidence": ["url"] },
  "country": { "value": "...", "confidence": 0.8, "evidence": ["url"] },
  "businessDescription": { "value": "...", "confidence": 0.8, "evidence": ["url"] },
  "foundedYear": { "value": "...", "confidence": 0.7, "evidence": [] },
  "employeeCount": { "value": "...", "confidence": 0.5, "evidence": [] },
  "products": [{ "name": "...", "category": "...", "evidence": ["url"] }],
  "contacts": { "email": [], "phone": [], "address": [], "evidence": [] },
  "socialProfiles": [],
  "registryInfo": {},
  "unknowns": ["No verified owner name found", "..."]
}`

  return callLLMJSON<ExtractedFacts>([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ])
}
