import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { runResearchPipeline } from '@/lib/research/pipeline'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { data, error } = await supabase
    .from('company_reports')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 })
  }

  await supabase
    .from('company_reports')
    .update({ status: 'pending', error_message: null })
    .eq('id', id)

  runResearchPipeline(id, {
    companyName: data.company_name,
    websiteUrl: data.website_url,
    country: data.country,
    userProduct: data.user_product,
  }).catch(console.error)

  return NextResponse.json({ id })
}
