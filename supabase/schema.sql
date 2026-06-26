create table company_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamp with time zone default now(),
  company_name text not null,
  website_url text,
  country text,
  user_product text,
  status text default 'pending',
  raw_sources jsonb,
  extracted_facts jsonb,
  analysis_result jsonb,
  final_report_markdown text,
  error_message text
);
