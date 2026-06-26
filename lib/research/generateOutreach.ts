import { callLLMJSON } from '../llm'
import type { ExtractedFacts } from './extractFacts'
import type { BusinessAnalysis } from './analyzeBusiness'
import type { OpportunityAssessment } from './assessOpportunity'

export interface OutreachStrategy {
  recommendedContactRole: string
  channelPriority: string[]
  emailSubjectLines: string[]
  firstEmail: string
  followUpEmail: string
  linkedinMessage: string
}

export async function generateOutreach(
  facts: ExtractedFacts,
  analysis: BusinessAnalysis,
  opportunity: OpportunityAssessment,
  userProduct?: string
): Promise<OutreachStrategy> {
  const prompt = `You are a B2B sales development expert. Write professional, personalized outreach for the following company.

COMPANY FACTS:
Company: ${facts.companyName.value}
Country: ${facts.country.value}
Description: ${facts.businessDescription.value}
${userProduct ? `USER'S PRODUCT/SERVICE: ${userProduct}` : ''}

BUSINESS ANALYSIS:
${JSON.stringify(analysis, null, 2)}

OPPORTUNITY ASSESSMENT:
${JSON.stringify(opportunity, null, 2)}

Rules:
- Write specific, non-spammy messages.
- Reference what is known about the company.
- Do not fabricate personal details.
- Be professional and concise.
- First email: 150-200 words max.
- Follow-up: 80-100 words.
- LinkedIn: 50-70 words.

Return JSON:
{
  "recommendedContactRole": "purchasing manager | founder | operations | product manager | general company email",
  "channelPriority": ["email", "LinkedIn", "phone"],
  "emailSubjectLines": ["subject 1", "subject 2", "subject 3"],
  "firstEmail": "full email body",
  "followUpEmail": "full follow-up email body",
  "linkedinMessage": "linkedin connection message"
}`

  return callLLMJSON<OutreachStrategy>([{ role: 'user', content: prompt }])
}
