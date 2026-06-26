import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { runResearchPipeline } from '@/lib/research/pipeline'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { companyName, websiteUrl, country, userProduct } = body

  if (!companyName) {
    return NextResponse.json({ error: 'companyName is required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('company_reports')
    .insert({
      company_name: companyName,
      website_url: websiteUrl || null,
      country: country || null,
      user_product: userProduct || null,
      status: 'pending',
    })
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to create report' }, { status: 500 })
  }

  // Run pipeline in background (fire and forget)
  runResearchPipeline(data.id, { companyName, websiteUrl, country, userProduct }).catch(
    console.error
  )

  return NextResponse.json({ id: data.id })
}
