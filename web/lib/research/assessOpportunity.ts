import { callLLMJSON } from '../llm'
import type { ExtractedFacts } from './extractFacts'
import type { BusinessAnalysis } from './analyzeBusiness'

export interface OpportunityAssessment {
  fitScore: number | null
  fitLevel: 'high' | 'medium' | 'low' | 'unknown'
  whyItFits: string[]
  whyItMayNotFit: string[]
  recommendedProducts: string[]
  productsToAvoid: string[]
  entryStrategy: string
  message?: string
}

export async function assessOpportunity(
  facts: ExtractedFacts,
  analysis: BusinessAnalysis,
  userProduct?: string
): Promise<OpportunityAssessment> {
  if (!userProduct) {
    return {
      fitScore: null,
      fitLevel: 'unknown',
      whyItFits: [],
      whyItMayNotFit: [],
      recommendedProducts: [],
      productsToAvoid: [],
      entryStrategy: '',
      message: 'Product fit assessment requires the user\'s product or service.',
    }
  }

  const prompt = `You are a B2B sales strategist. Assess the opportunity of selling the following product/service to this company.

USER'S PRODUCT/SERVICE: "${userProduct}"

COMPANY FACTS:
${JSON.stringify(facts, null, 2)}

BUSINESS ANALYSIS:
${JSON.stringify(analysis, null, 2)}

Rules:
- Base conclusions on company facts, not assumptions.
- Note clearly what is inferred vs. confirmed.
- Be specific and actionable.

Return JSON:
{
  "fitScore": 0-100,
  "fitLevel": "high | medium | low",
  "whyItFits": ["reason 1", "reason 2"],
  "whyItMayNotFit": ["concern 1", "concern 2"],
  "recommendedProducts": ["product variant 1"],
  "productsToAvoid": ["product to avoid"],
  "entryStrategy": "specific first-contact strategy"
}`

  return callLLMJSON<OpportunityAssessment>([{ role: 'user', content: prompt }])
}
