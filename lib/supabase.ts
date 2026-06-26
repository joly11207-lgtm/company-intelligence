import { createClient, SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | null = null

export function getSupabase(): SupabaseClient {
  if (_client) return _client
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase environment variables are not set')
  _client = createClient(url, key)
  return _client
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop]
  },
})

export type ReportStatus =
  | 'pending'
  | 'searching'
  | 'crawling'
  | 'extracting'
  | 'analyzing'
  | 'completed'
  | 'failed'

export interface CompanyReport {
  id: string
  created_at: string
  company_name: string
  website_url?: string
  country?: string
  user_product?: string
  status: ReportStatus
  raw_sources?: unknown
  extracted_facts?: unknown
  analysis_result?: unknown
  final_report_markdown?: string
  error_message?: string
}
