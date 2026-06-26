import type { ExtractedFacts } from './extractFacts'
import type { BusinessAnalysis } from './analyzeBusiness'
import type { RiskAssessment } from './assessRisk'
import type { OpportunityAssessment } from './assessOpportunity'
import type { OutreachStrategy } from './generateOutreach'
import type { SearchSource } from './searchCompany'

export interface FullAnalysis {
  facts: ExtractedFacts
  business: BusinessAnalysis
  risk: RiskAssessment
  opportunity: OpportunityAssessment
  outreach: OutreachStrategy
  sources: SearchSource[]
}

function confidence(score: number): string {
  if (score >= 0.85) return '**[FACT]**'
  if (score >= 0.6) return '*[INFERENCE]*'
  return '*[UNCERTAIN]*'
}

export function buildFinalReport(input: {
  companyName: string
  websiteUrl?: string
  country?: string
  userProduct?: string
  analysis: FullAnalysis
}): string {
  const { companyName, userProduct, analysis } = input
  const { facts, business, risk, opportunity, outreach, sources } = analysis

  const now = new Date().toISOString().split('T')[0]

  const md = `# Company Intelligence Report
**Company:** ${companyName}
**Generated:** ${now}
${userProduct ? `**Your Product/Service:** ${userProduct}` : ''}

---

## 1. Executive Summary

${confidence(facts.businessDescription.confidence)} ${facts.companyName.value} is a ${business.businessType} based in ${facts.country.value}.

**Business focus:** ${facts.businessDescription.value}

**Risk level:** ${risk.riskLevel.toUpperCase()} (Score: ${risk.overallRiskScore}/100)
${opportunity.fitScore !== null ? `**Opportunity fit:** ${opportunity.fitLevel.toUpperCase()} (Score: ${opportunity.fitScore}/100)` : ''}

**Recommended action:** ${opportunity.entryStrategy || risk.paymentAdvice}

---

## 2. Company Snapshot

| Field | Value | Confidence |
|-------|-------|-----------|
| Company Name | ${facts.companyName.value} | ${(facts.companyName.confidence * 100).toFixed(0)}% |
| Website | ${facts.website.value} | ${(facts.website.confidence * 100).toFixed(0)}% |
| Country | ${facts.country.value} | ${(facts.country.confidence * 100).toFixed(0)}% |
| Founded | ${facts.foundedYear.value} | ${(facts.foundedYear.confidence * 100).toFixed(0)}% |
| Employees | ${facts.employeeCount.value} | ${(facts.employeeCount.confidence * 100).toFixed(0)}% |

---

## 3. Verified Facts

### Business Description
${confidence(facts.businessDescription.confidence)} ${facts.businessDescription.value}
${facts.businessDescription.evidence.length ? `*Sources: ${facts.businessDescription.evidence.join(', ')}*` : ''}

### Contact Information
${facts.contacts.email.length ? `- **Email:** ${facts.contacts.email.join(', ')}` : '- **Email:** Not found in public sources'}
${facts.contacts.phone.length ? `- **Phone:** ${facts.contacts.phone.join(', ')}` : '- **Phone:** Not found in public sources'}
${facts.contacts.address.length ? `- **Address:** ${facts.contacts.address.join(', ')}` : '- **Address:** Not found in public sources'}

### Social Profiles
${facts.socialProfiles.length ? facts.socialProfiles.map((s) => `- ${s}`).join('\n') : '- No social profiles found'}

### Registry Information
${Object.keys(facts.registryInfo).length ? Object.entries(facts.registryInfo).map(([k, v]) => `- **${k}:** ${v}`).join('\n') : '- No registry information found'}

---

## 4. Business Analysis

${confidence(business.businessModelConfidence)} **Business Type:** ${business.businessType}
**B2B / B2C:** ${business.b2bOrB2c}
**Target Customers:** ${business.targetCustomers}
**Revenue Logic:** ${business.revenueLogic}
**Category Focus:** ${business.categoryFocus}

### Reasoning
${business.reasoning.map((r) => `- *[INFERENCE]* ${r}`).join('\n')}

---

## 5. Product and Category Analysis

${facts.products.length > 0 ? facts.products.map((p) => `- **${p.name}** *(${p.category})*${p.evidence.length ? ` — Source: ${p.evidence[0]}` : ''}`).join('\n') : '- No specific products verified'}

---

## 6. Customer Type Assessment

*[INFERENCE]* ${business.targetCustomers}

**Business orientation:** ${business.b2bOrB2c}

---

## 7. Risk Assessment

**Overall Risk Score:** ${risk.overallRiskScore}/100 — **${risk.riskLevel.toUpperCase()} RISK**

${risk.risks.map((r) => `### **[RISK]** ${r.title}
**Severity:** ${r.severity.toUpperCase()}
${r.explanation}
${r.evidence.length ? `*Evidence: ${r.evidence.join(', ')}*` : ''}`).join('\n\n')}

### Payment Advice
**[ACTION]** ${risk.paymentAdvice}

### Verification Needed
${risk.verificationNeeded.map((v) => `- **[ACTION]** ${v}`).join('\n')}

---

## 8. Opportunity Assessment

${opportunity.fitScore !== null ? `**Fit Score:** ${opportunity.fitScore}/100 — **${opportunity.fitLevel.toUpperCase()} FIT**

### Why It Fits
${opportunity.whyItFits.map((r) => `- *[INFERENCE]* ${r}`).join('\n')}

### Why It May Not Fit
${opportunity.whyItMayNotFit.map((r) => `- *[INFERENCE]* ${r}`).join('\n')}

${opportunity.recommendedProducts.length ? `### Recommended Product Angles\n${opportunity.recommendedProducts.map((p) => `- ${p}`).join('\n')}` : ''}

${opportunity.productsToAvoid.length ? `### Products to Avoid\n${opportunity.productsToAvoid.map((p) => `- ${p}`).join('\n')}` : ''}` : `*${opportunity.message || 'No product/service provided for opportunity assessment.'}*`}

---

## 9. Recommended Development Strategy

*[ACTION]* ${opportunity.entryStrategy || 'Complete verification steps before engaging.'}

---

## 10. Outreach Drafts

**Recommended Contact Role:** ${outreach.recommendedContactRole}
**Channel Priority:** ${outreach.channelPriority.join(' → ')}

### Suggested Subject Lines
${outreach.emailSubjectLines.map((s) => `- ${s}`).join('\n')}

### First Email
\`\`\`
${outreach.firstEmail}
\`\`\`

### Follow-Up Email
\`\`\`
${outreach.followUpEmail}
\`\`\`

### LinkedIn Message
\`\`\`
${outreach.linkedinMessage}
\`\`\`

---

## 11. Unknowns and Next Verification Steps

${facts.unknowns.map((u) => `- **[UNKNOWN]** ${u}`).join('\n')}

---

## 12. Source List

${sources.slice(0, 20).map((s, i) => `${i + 1}. [${s.title}](${s.url}) — *${s.sourceType}*\n   ${s.snippet.slice(0, 100)}...`).join('\n\n')}

---
*Report generated by AI Company Intelligence. Facts and inferences are labeled separately. Always verify before making business decisions.*
`

  return md
}
