'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'

type Status = 'pending' | 'searching' | 'crawling' | 'extracting' | 'analyzing' | 'completed' | 'failed'

interface Report {
  id: string
  status: Status
  company_name: string
  website_url?: string
  country?: string
  user_product?: string
  final_report_markdown?: string
  analysis_result?: {
    facts?: {
      companyName?: { value: string; confidence: number }
      website?: { value: string; confidence: number }
      country?: { value: string; confidence: number }
      businessDescription?: { value: string; confidence: number }
      contacts?: { email: string[]; phone: string[]; address: string[] }
      socialProfiles?: string[]
      unknowns?: string[]
    }
    business?: {
      businessType?: string
      b2bOrB2c?: string
      targetCustomers?: string
      categoryFocus?: string
      businessModelConfidence?: number
      reasoning?: string[]
    }
    risk?: {
      overallRiskScore?: number
      riskLevel?: string
      risks?: { title: string; severity: string; explanation: string }[]
      paymentAdvice?: string
      verificationNeeded?: string[]
    }
    opportunity?: {
      fitScore?: number | null
      fitLevel?: string
      whyItFits?: string[]
      whyItMayNotFit?: string[]
      entryStrategy?: string
      message?: string
    }
    outreach?: {
      recommendedContactRole?: string
      channelPriority?: string[]
      emailSubjectLines?: string[]
      firstEmail?: string
      followUpEmail?: string
      linkedinMessage?: string
    }
  }
  error_message?: string
  raw_sources?: { title: string; url: string; snippet: string; sourceType: string }[]
}

const STEPS: { status: Status; label: string }[] = [
  { status: 'searching', label: 'Searching public sources' },
  { status: 'crawling', label: 'Reading website' },
  { status: 'extracting', label: 'Extracting facts' },
  { status: 'analyzing', label: 'Analyzing business model' },
  { status: 'completed', label: 'Generating report' },
]

function stepIndex(status: Status): number {
  const idx = STEPS.findIndex((s) => s.status === status)
  return idx === -1 ? 0 : idx
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded ${color}`}>
      {label}
    </span>
  )
}

function ScoreRing({ score, label, color }: { score: number; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`text-3xl font-bold ${color}`}>{score}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  )
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button
      onClick={copy}
      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg transition-colors font-medium"
    >
      {copied ? '✓ Copied' : label}
    </button>
  )
}

export default function ReportPage() {
  const { id } = useParams<{ id: string }>()
  const [report, setReport] = useState<Report | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [activeTab, setActiveTab] = useState<'report' | 'markdown' | 'sources'>('report')

  const fetchReport = useCallback(async () => {
    const res = await fetch(`/api/reports/${id}`)
    if (res.status === 404) { setNotFound(true); return }
    if (!res.ok) return
    const data = await res.json()
    setReport(data)
    return data.status
  }, [id])

  useEffect(() => {
    fetchReport()
    const interval = setInterval(async () => {
      const status = await fetchReport()
      if (status === 'completed' || status === 'failed') clearInterval(interval)
    }, 3000)
    return () => clearInterval(interval)
  }, [fetchReport])

  if (notFound) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">404</div>
          <p className="text-slate-600">Report not found.</p>
          <a href="/" className="text-blue-600 mt-4 inline-block">← Back to home</a>
        </div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading…</div>
      </div>
    )
  }

  const { status, company_name, analysis_result, final_report_markdown, raw_sources } = report
  const a = analysis_result || {}
  const facts = a.facts || {}
  const business = a.business || {}
  const risk = a.risk || {}
  const opportunity = a.opportunity || {}
  const outreach = a.outreach || {}
  const isLoading = status !== 'completed' && status !== 'failed'

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div>
          <a href="/" className="text-sm text-blue-600 hover:underline">← New Report</a>
          <h1 className="text-xl font-bold text-slate-900 mt-1">{company_name}</h1>
          {report.country && <span className="text-sm text-slate-500">{report.country}</span>}
        </div>
        <div className="flex items-center gap-2">
          {final_report_markdown && (
            <>
              <CopyButton text={final_report_markdown} label="Copy Markdown" />
              <button
                onClick={() => {
                  const blob = new Blob([final_report_markdown], { type: 'text/markdown' })
                  const a = document.createElement('a')
                  a.href = URL.createObjectURL(blob)
                  a.download = `${company_name.replace(/\s+/g, '-')}-report.md`
                  a.click()
                }}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
              >
                Export Markdown
              </button>
            </>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Progress Steps */}
        {isLoading && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">Generating Report…</h2>
            <div className="flex flex-col gap-3">
              {STEPS.map((step, i) => {
                const current = stepIndex(status)
                const done = i < current
                const active = i === current
                return (
                  <div key={step.status} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                      done ? 'bg-green-500 text-white' : active ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-400'
                    }`}>
                      {done ? '✓' : i + 1}
                    </div>
                    <span className={`text-sm ${active ? 'text-blue-700 font-medium' : done ? 'text-green-700' : 'text-slate-400'}`}>
                      {step.label}
                      {active && <span className="ml-2 animate-pulse">…</span>}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {status === 'failed' && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8">
            <h2 className="text-red-800 font-semibold mb-1">Report generation failed</h2>
            <p className="text-red-600 text-sm">{report.error_message}</p>
            <button
              onClick={async () => {
                await fetch(`/api/reports/${id}/regenerate`, { method: 'POST' })
                setReport({ ...report, status: 'pending' })
              }}
              className="mt-3 bg-red-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {status === 'completed' && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Business Type</div>
                <div className="text-lg font-bold text-slate-900 capitalize">{business.businessType || '—'}</div>
                <div className="text-sm text-slate-500 mt-1">{business.b2bOrB2c || '—'}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center justify-center">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Risk Score</div>
                <ScoreRing
                  score={risk.overallRiskScore ?? 0}
                  label={`${(risk.riskLevel || 'unknown').toUpperCase()} RISK`}
                  color={risk.riskLevel === 'low' ? 'text-green-600' : risk.riskLevel === 'high' ? 'text-red-600' : 'text-amber-600'}
                />
              </div>
              {opportunity.fitScore != null ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center justify-center">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Fit Score</div>
                  <ScoreRing
                    score={opportunity.fitScore}
                    label={`${(opportunity.fitLevel || 'unknown').toUpperCase()} FIT`}
                    color={opportunity.fitLevel === 'high' ? 'text-green-600' : opportunity.fitLevel === 'low' ? 'text-red-600' : 'text-amber-600'}
                  />
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Opportunity</div>
                  <div className="text-sm text-slate-400">{opportunity.message || 'No product provided'}</div>
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-6 w-fit">
              {(['report', 'markdown', 'sources'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors capitalize ${
                    activeTab === tab ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === 'markdown' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-semibold text-slate-900">Full Report (Markdown)</h2>
                  {final_report_markdown && <CopyButton text={final_report_markdown} label="Copy All" />}
                </div>
                <pre className="text-xs text-slate-600 overflow-x-auto whitespace-pre-wrap font-mono bg-slate-50 rounded-lg p-4 max-h-[600px] overflow-y-auto">
                  {final_report_markdown}
                </pre>
              </div>
            )}

            {activeTab === 'sources' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h2 className="font-semibold text-slate-900 mb-4">Source List ({(raw_sources || []).length} sources)</h2>
                <div className="flex flex-col gap-3">
                  {(raw_sources || []).slice(0, 20).map((s, i) => (
                    <div key={i} className="border border-slate-100 rounded-lg p-3">
                      <div className="flex items-start gap-2 mb-1">
                        <Badge label={s.sourceType} color="bg-slate-100 text-slate-600" />
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-blue-700 hover:underline">
                          {s.title}
                        </a>
                      </div>
                      <p className="text-xs text-slate-500 ml-0">{s.snippet?.slice(0, 150)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'report' && (
              <div className="flex flex-col gap-6">
                {/* Company Snapshot */}
                <Section title="Company Snapshot">
                  <table className="w-full text-sm">
                    <tbody>
                      {[
                        ['Company Name', facts.companyName?.value, facts.companyName?.confidence],
                        ['Website', facts.website?.value, facts.website?.confidence],
                        ['Country', facts.country?.value, facts.country?.confidence],
                        ['Description', facts.businessDescription?.value, facts.businessDescription?.confidence],
                      ].map(([label, value, conf]) => (
                        <tr key={label as string} className="border-b border-slate-100 last:border-0">
                          <td className="py-2 pr-4 font-medium text-slate-500 w-36 align-top">{label as string}</td>
                          <td className="py-2 text-slate-900">{value as string || '—'}</td>
                          <td className="py-2 pl-4 text-right w-24 align-top">
                            {conf != null && (
                              <ConfBadge conf={conf as number} />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {facts.contacts && (
                    <div className="mt-3 pt-3 border-t border-slate-100">
                      <ContactRow label="Email" items={facts.contacts.email} />
                      <ContactRow label="Phone" items={facts.contacts.phone} />
                      <ContactRow label="Address" items={facts.contacts.address} />
                    </div>
                  )}
                  {facts.socialProfiles && facts.socialProfiles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {facts.socialProfiles.map((s, i) => (
                        <a key={i} href={s} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">{s}</a>
                      ))}
                    </div>
                  )}
                </Section>

                {/* Business Analysis */}
                <Section title="Business Analysis">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <InfoItem label="Business Type" value={business.businessType} />
                    <InfoItem label="B2B / B2C" value={business.b2bOrB2c} />
                    <InfoItem label="Target Customers" value={business.targetCustomers} />
                    <InfoItem label="Category Focus" value={business.categoryFocus} />
                  </div>
                  {business.reasoning && business.reasoning.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Reasoning</div>
                      <div className="flex flex-col gap-1.5">
                        {business.reasoning.map((r, i) => (
                          <div key={i} className="flex gap-2 text-sm text-slate-700">
                            <Badge label="INFERENCE" color="bg-amber-100 text-amber-700" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Section>

                {/* Risk Assessment */}
                <Section title="Risk Assessment">
                  <div className="flex items-center gap-6 mb-4">
                    <ScoreRing
                      score={risk.overallRiskScore ?? 0}
                      label="Overall Score"
                      color={risk.riskLevel === 'low' ? 'text-green-600' : risk.riskLevel === 'high' ? 'text-red-600' : 'text-amber-600'}
                    />
                    <div className="flex-1">
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${risk.riskLevel === 'low' ? 'bg-green-500' : risk.riskLevel === 'high' ? 'bg-red-500' : 'bg-amber-500'}`}
                          style={{ width: `${risk.overallRiskScore ?? 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  {(risk.risks || []).map((r, i) => (
                    <div key={i} className="flex gap-3 p-3 bg-slate-50 rounded-lg mb-2">
                      <Badge
                        label="RISK"
                        color={r.severity === 'high' ? 'bg-red-100 text-red-700' : r.severity === 'low' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-800">{r.title}</div>
                        <div className="text-sm text-slate-600">{r.explanation}</div>
                      </div>
                    </div>
                  ))}
                  {risk.paymentAdvice && (
                    <div className="flex gap-2 mt-3 p-3 bg-blue-50 rounded-lg">
                      <Badge label="ACTION" color="bg-blue-100 text-blue-700" />
                      <div className="text-sm text-blue-800">{risk.paymentAdvice}</div>
                    </div>
                  )}
                  {risk.verificationNeeded && risk.verificationNeeded.length > 0 && (
                    <div className="mt-3">
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Verification Needed</div>
                      {risk.verificationNeeded.map((v, i) => (
                        <div key={i} className="flex gap-2 text-sm text-slate-700 mb-1">
                          <Badge label="ACTION" color="bg-blue-100 text-blue-700" />
                          <span>{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>

                {/* Opportunity Assessment */}
                {opportunity.fitScore != null && (
                  <Section title="Opportunity Assessment">
                    <div className="flex items-center gap-6 mb-4">
                      <ScoreRing
                        score={opportunity.fitScore}
                        label="Fit Score"
                        color={opportunity.fitLevel === 'high' ? 'text-green-600' : opportunity.fitLevel === 'low' ? 'text-red-600' : 'text-amber-600'}
                      />
                      <div className="flex-1">
                        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-green-500" style={{ width: `${opportunity.fitScore}%` }} />
                        </div>
                      </div>
                    </div>
                    {opportunity.whyItFits && opportunity.whyItFits.length > 0 && (
                      <div className="mb-3">
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Why It Fits</div>
                        {opportunity.whyItFits.map((r, i) => (
                          <div key={i} className="flex gap-2 text-sm text-slate-700 mb-1">
                            <Badge label="INFERENCE" color="bg-green-100 text-green-700" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {opportunity.whyItMayNotFit && opportunity.whyItMayNotFit.length > 0 && (
                      <div className="mb-3">
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Concerns</div>
                        {opportunity.whyItMayNotFit.map((r, i) => (
                          <div key={i} className="flex gap-2 text-sm text-slate-700 mb-1">
                            <Badge label="INFERENCE" color="bg-amber-100 text-amber-700" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {opportunity.entryStrategy && (
                      <div className="flex gap-2 mt-3 p-3 bg-green-50 rounded-lg">
                        <Badge label="ACTION" color="bg-green-100 text-green-700" />
                        <div className="text-sm text-green-800">{opportunity.entryStrategy}</div>
                      </div>
                    )}
                  </Section>
                )}

                {/* Outreach Drafts */}
                {outreach.firstEmail && (
                  <Section title="Outreach Drafts">
                    {outreach.recommendedContactRole && (
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-sm text-slate-500">Recommended contact:</span>
                        <Badge label={outreach.recommendedContactRole} color="bg-purple-100 text-purple-700" />
                      </div>
                    )}
                    {outreach.emailSubjectLines && outreach.emailSubjectLines.length > 0 && (
                      <div className="mb-4">
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Subject Lines</div>
                        <div className="flex flex-col gap-1">
                          {outreach.emailSubjectLines.map((s, i) => (
                            <div key={i} className="text-sm text-slate-700 bg-slate-50 px-3 py-1.5 rounded">{s}</div>
                          ))}
                        </div>
                      </div>
                    )}
                    <EmailBlock title="First Email" content={outreach.firstEmail} />
                    {outreach.followUpEmail && (
                      <EmailBlock title="Follow-Up Email" content={outreach.followUpEmail} />
                    )}
                    {outreach.linkedinMessage && (
                      <EmailBlock title="LinkedIn Message" content={outreach.linkedinMessage} />
                    )}
                  </Section>
                )}

                {/* Unknowns */}
                {facts.unknowns && facts.unknowns.length > 0 && (
                  <Section title="Unknowns & Verification Steps">
                    {facts.unknowns.map((u, i) => (
                      <div key={i} className="flex gap-2 text-sm text-slate-700 mb-1">
                        <Badge label="UNKNOWN" color="bg-slate-100 text-slate-600" />
                        <span>{u}</span>
                      </div>
                    ))}
                  </Section>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6">
      <h2 className="text-base font-bold text-slate-900 mb-4">{title}</h2>
      {children}
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <div className="text-xs font-semibold text-slate-400 uppercase mb-0.5">{label}</div>
      <div className="text-sm text-slate-800">{value || '—'}</div>
    </div>
  )
}

function ContactRow({ label, items }: { label: string; items?: string[] }) {
  if (!items || items.length === 0) return null
  return (
    <div className="flex gap-2 text-sm mb-1">
      <span className="font-medium text-slate-500 w-16">{label}:</span>
      <span className="text-slate-800">{items.join(', ')}</span>
    </div>
  )
}

function ConfBadge({ conf }: { conf: number }) {
  const pct = Math.round(conf * 100)
  const color = pct >= 85 ? 'bg-green-100 text-green-700' : pct >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'
  const label = pct >= 85 ? 'FACT' : pct >= 60 ? 'INFERENCE' : 'UNCERTAIN'
  return <Badge label={label} color={color} />
}

function EmailBlock({ title, content }: { title: string; content: string }) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm font-semibold text-slate-700">{title}</div>
        <CopyButton text={content} label="Copy" />
      </div>
      <pre className="text-sm text-slate-700 bg-slate-50 rounded-lg p-4 whitespace-pre-wrap font-sans border border-slate-100">
        {content}
      </pre>
    </div>
  )
}
