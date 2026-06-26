import { supabase } from '../supabase'
import { searchCompany } from './searchCompany'
import { crawlWebsite } from './crawlWebsite'
import { extractFacts } from './extractFacts'
import { analyzeBusiness } from './analyzeBusiness'
import { assessRisk } from './assessRisk'
import { assessOpportunity } from './assessOpportunity'
import { generateOutreach } from './generateOutreach'
import { buildFinalReport } from './buildFinalReport'

async function setStatus(id: string, status: string) {
  await supabase.from('company_reports').update({ status }).eq('id', id)
}

export async function runResearchPipeline(
  id: string,
  input: {
    companyName: string
    websiteUrl?: string
    country?: string
    userProduct?: string
  }
) {
  const { companyName, websiteUrl, country, userProduct } = input

  try {
    // Step 1: Search
    await setStatus(id, 'searching')
    const sources = await searchCompany({ companyName, websiteUrl, country })
    await supabase
      .from('company_reports')
      .update({ raw_sources: sources })
      .eq('id', id)

    // Step 2: Crawl
    await setStatus(id, 'crawling')
    let crawl
    const siteUrl = websiteUrl || sources.find((s) => s.sourceType === 'official_website')?.url
    if (siteUrl) {
      try {
        crawl = await crawlWebsite(siteUrl)
      } catch {
        // crawl failure is non-fatal
      }
    }

    // Step 3: Extract facts
    await setStatus(id, 'extracting')
    const facts = await extractFacts(companyName, sources, crawl)

    // Step 4: Analyze
    await setStatus(id, 'analyzing')
    const [business, risk] = await Promise.all([
      analyzeBusiness(facts),
      assessRisk(facts, await analyzeBusiness(facts)),
    ])
    const opportunity = await assessOpportunity(facts, business, userProduct)
    const outreach = await generateOutreach(facts, business, opportunity, userProduct)

    const analysisResult = { facts, business, risk, opportunity, outreach }

    await supabase
      .from('company_reports')
      .update({ extracted_facts: facts, analysis_result: analysisResult })
      .eq('id', id)

    // Step 5: Build report
    const markdown = buildFinalReport({
      companyName,
      websiteUrl,
      country,
      userProduct,
      analysis: { facts, business, risk, opportunity, outreach, sources },
    })

    await supabase
      .from('company_reports')
      .update({
        final_report_markdown: markdown,
        status: 'completed',
      })
      .eq('id', id)
  } catch (err) {
    await supabase
      .from('company_reports')
      .update({
        status: 'failed',
        error_message: err instanceof Error ? err.message : String(err),
      })
      .eq('id', id)
  }
}
