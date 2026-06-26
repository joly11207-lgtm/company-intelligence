import { callLLMJSON } from '../llm'
import type { ExtractedFacts } from './extractFacts'
import type { BusinessAnalysis } from './analyzeBusiness'

export interface RiskItem {
  title: string
  severity: 'low' | 'medium' | 'high'
  explanation: string
  evidence: string[]
}

export interface RiskAssessment {
  overallRiskScore: number
  riskLevel: 'low' | 'medium' | 'high'
  risks: RiskItem[]
  paymentAdvice: string
  verificationNeeded: string[]
}

export async function assessRisk(
  facts: ExtractedFacts,
  analysis: BusinessAnalysis
): Promise<RiskAssessment> {
  const prompt = `You are a B2B risk analyst. Assess the risk of engaging with this company for a first business order.

Assess these risk areas:
1. Company identity consistency
2. Website credibility
3. Contact completeness
4. Business activity signals
5. Payment risk for first order
6. Verification gaps

COMPANY FACTS:
${JSON.stringify(facts, null, 2)}

BUSINESS ANALYSIS:
${JSON.stringify(analysis, null, 2)}

Return JSON:
{
  "overallRiskScore": 0-100 (100 = safest),
  "riskLevel": "low | medium | high",
  "risks": [
    {
      "title": "...",
      "severity": "low | medium | high",
      "explanation": "...",
      "evidence": ["url or reason"]
    }
  ],
  "paymentAdvice": "specific payment advice for first order",
  "verificationNeeded": ["step 1", "step 2"]
}`

  return callLLMJSON<RiskAssessment>([{ role: 'user', content: prompt }])
}
