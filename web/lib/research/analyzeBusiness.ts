import { callLLMJSON } from '../llm'
import type { ExtractedFacts } from './extractFacts'

export interface BusinessAnalysis {
  businessType:
    | 'brand'
    | 'distributor'
    | 'wholesaler'
    | 'retailer'
    | 'importer'
    | 'manufacturer'
    | 'service provider'
    | 'unknown'
  b2bOrB2c: 'B2B' | 'B2C' | 'mixed' | 'unknown'
  targetCustomers: string
  revenueLogic: string
  categoryFocus: string
  businessModelConfidence: number
  reasoning: string[]
}

export async function analyzeBusiness(facts: ExtractedFacts): Promise<BusinessAnalysis> {
  const prompt = `You are a B2B business analyst. Analyze the following company facts and determine the business model.

COMPANY FACTS:
${JSON.stringify(facts, null, 2)}

Rules:
- Base conclusions only on the provided facts.
- Mark uncertain conclusions clearly.
- Use confidence scores between 0 and 1.

Return JSON:
{
  "businessType": "brand | distributor | wholesaler | retailer | importer | manufacturer | service provider | unknown",
  "b2bOrB2c": "B2B | B2C | mixed | unknown",
  "targetCustomers": "description of likely customers",
  "revenueLogic": "how the company likely makes money",
  "categoryFocus": "product or service category",
  "businessModelConfidence": 0.0,
  "reasoning": ["reason 1", "reason 2", "..."]
}`

  return callLLMJSON<BusinessAnalysis>([{ role: 'user', content: prompt }])
}
