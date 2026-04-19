import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useStore from '../store/useStore'
import useTranslation from '../store/useTranslation'
import TranslateBtn from '../components/TranslateBtn'
import client from '../api/client'

function fmtCompact(n, currency) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  if (currency === 'IDR') {
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}jt`
    if (v >= 1000) return `${(v / 1000).toFixed(0)}rb`
    return `${Math.round(v)}`
  }
  return v.toLocaleString(undefined, { maximumFractionDigits: 0 })
}

function SurplusBreakdown({ surplusPlan }) {
  if (!surplusPlan) return null
  const {
    monthly_income: monthlyIncome,
    total_emi: totalEmi,
    monthly_expenses: monthlyExpenses,
    surplus,
    extra_income_per_month: extraIncomePerMonth,
    currency,
    allocation,
    remaining_unallocated: remainingUnallocated,
  } = surplusPlan

  const fmt = (n) => {
    const v = Number(n)
    if (currency === 'IDR') {
      if (v >= 1000000) return `${(v / 1000000).toFixed(1)}jt`
      if (v >= 1000) return `${(v / 1000).toFixed(0)}rb`
      return `${Math.round(v)}`
    }
    return Number(v).toLocaleString(undefined, { maximumFractionDigits: 0 })
  }

  const rows = [
    { label: 'Monthly income', value: monthlyIncome, color: '#00B14F', sign: '+', bold: false },
    { label: 'Loan EMIs', value: -totalEmi, color: '#EF4444', sign: '−', bold: false },
    { label: 'Living expenses', value: -monthlyExpenses, color: '#EF4444', sign: '−', bold: false },
    {
      label: 'YOUR SURPLUS',
      value: surplus,
      color: surplus >= 0 ? '#0EA5E9' : '#EF4444',
      sign: '=',
      bold: true,
    },
  ]

  const allocationEntries = Object.entries(allocation || {})

  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6">
      <p className="text-sm font-semibold text-[#8B949E] uppercase tracking-wider mb-5">
        💰 Where Your Money Goes
      </p>

      <div className="space-y-2 mb-5">
        {rows.map((r, i) => (
          <div
            key={i}
            className={`flex items-center justify-between py-2 ${r.bold ? 'border-t border-[#30363D] pt-3 mt-1' : ''}`}
          >
            <span className={`text-sm ${r.bold ? 'font-bold text-[#E6EDF3]' : 'text-[#8B949E]'}`}>
              {r.sign} {r.label}
            </span>
            <span className={`font-bold ${r.bold ? 'text-base' : 'text-sm'}`} style={{ color: r.color }}>
              {currency} {fmt(Math.abs(r.value))}
            </span>
          </div>
        ))}
      </div>

      {allocationEntries.length > 0 && surplus > 0 && (
        <>
          <p className="text-xs text-[#8B949E] uppercase tracking-wider font-semibold mb-3">
            Surplus split across your goals:
          </p>
          <div className="space-y-2 mb-4">
            {allocationEntries.map(([label, amount], i) => {
              const pct = Math.round((Number(amount) / surplus) * 100)
              return (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8B949E]">{label}</span>
                    <span className="text-[#E6EDF3] font-medium">
                      {currency} {fmt(amount)}/mo ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#21262D] rounded-full">
                    <div className="h-1.5 rounded-full bg-[#0EA5E9]" style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                </div>
              )
            })}
            {remainingUnallocated > 0 && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#484F58]">Unallocated buffer</span>
                  <span className="text-[#484F58]">
                    {currency} {fmt(remainingUnallocated)}/mo
                  </span>
                </div>
                <div className="h-1.5 bg-[#21262D] rounded-full">
                  <div
                    className="h-1.5 rounded-full bg-[#30363D]"
                    style={{ width: `${Math.min(Math.round((remainingUnallocated / surplus) * 100), 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <div className="p-4 bg-[#00B14F]/5 border border-[#00B14F]/20 rounded-xl">
        <p className="text-xs font-semibold text-[#00B14F] mb-1">
          ⚡ +2 extra rides/day adds {currency} {fmt(extraIncomePerMonth)}/month
        </p>
        <p className="text-xs text-[#8B949E]">
          This extra income can go straight to your emergency fund and shorten your timeline (capped at +2 rides/day).
        </p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const name = useStore((s) => s.name)
  const avatar = useStore((s) => s.avatar)
  const driverId = useStore((s) => s.driverId)
  const country = useStore((s) => s.country)
  const currency = useStore((s) => s.currency)
  const plan = useStore((s) => s.plan)
  const planLoading = useStore((s) => s.planLoading)
  const fetchPlan = useStore((s) => s.fetchPlan)
  const logout = useStore((s) => s.logout)
  const showEnglish = useTranslation((s) => s.showEnglish)
  const [driverProfile, setDriverProfile] = useState(null)

  useEffect(() => {
    fetchPlan(false)
  }, [fetchPlan, showEnglish])

  useEffect(() => {
    if (!driverId) return
    client
      .get(`/driver/${driverId}`)
      .then((r) => setDriverProfile(r.data))
      .catch(() => setDriverProfile(null))
  }, [driverId])

  if (planLoading || !plan) return <div className="p-6">Loading dashboard...</div>

  const fin = driverProfile?.finance || {}
  const planCurrency = plan.surplus_plan?.currency || plan.surplus_calculation?.currency || currency
  const sc = plan.surplus_calculation || {}
  const extraMonthly = Number(sc.extra_rides_monthly) || 0
  const perExtraRidePerDay = extraMonthly > 0 ? extraMonthly / 26 / 2 : 0

  const priorityRows = (() => {
    const raw = [...(plan.priorities || [])].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
    if (raw.length) return raw
    return (plan.gaps || []).map((g, i) => ({
      rank: i + 1,
      icon: g.type === 'urgent' ? '🔴' : g.type === 'warning' ? '⚠️' : '📊',
      label: g.title,
      status: g.type || 'warning',
      extra_rides_needed: 0,
      months_without_extra: null,
      months_with_extra: null,
      action: g.detail,
    }))
  })()

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <div className="flex items-center justify-between rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <div className="text-2xl font-bold text-[#00B14F]">DriverWealth</div>
        <div className="flex items-center gap-3">
          <span>{name}</span><span className="rounded-full bg-[#30363D] px-3 py-1">{avatar}</span>
          <TranslateBtn />
          <button onClick={() => navigate('/form')} className="rounded border border-[#00B14F] px-3 py-1">Edit Profile</button>
          <button onClick={logout} className="rounded border border-red-500 px-3 py-1">Logout</button>
        </div>
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <div className="flex flex-wrap items-center gap-6">
          <div className="text-6xl font-bold" style={{ color: plan.score_color }}>{plan.health_score}</div>
          <div>
            <p className="text-xl">{plan.score_label}</p>
            {plan.health_score_story ? (
              <p className="text-sm text-[#E6EDF3]">{plan.health_score_story}</p>
            ) : null}
          </div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#00B14F] bg-[#161B22] p-4">
          <h3 className="mb-2 text-lg">What You've Achieved</h3>
          {plan.achievements?.map((a) => <p key={a}>✅ {a}</p>)}
        </div>
        <div className="rounded-2xl border border-[#30363D] bg-[#161B22] p-5">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#8B949E]">⚠️ What Needs Work</p>

          {priorityRows.length === 0 ? (
            <p className="text-sm text-[#00B14F]">🎉 No major gaps — you’re on track!</p>
          ) : (
            <div className="space-y-4">
              {priorityRows.map((p) => {
                const isUrgent = p.status === 'urgent'
                const isWarning = p.status === 'warning'
                const isBuilding = p.status === 'building'
                const borderColor = isUrgent ? 'border-red-500/40' : isWarning ? 'border-amber-500/40' : 'border-[#30363D]'
                const bgColor = isUrgent ? 'bg-red-500/5' : isWarning ? 'bg-amber-500/5' : 'bg-[#21262D]/40'
                const dotColor = isUrgent ? 'text-red-400' : isWarning ? 'text-amber-400' : 'text-blue-400'
                const currentBase =
                  p.current_rides_per_day != null
                    ? Number(p.current_rides_per_day)
                    : p.total_rides_today != null && p.extra_rides_needed != null
                      ? Number(p.total_rides_today) - Number(p.extra_rides_needed)
                      : plan.daily_target?.current_trips
                const currentTrips = Number.isFinite(currentBase)
                  ? currentBase
                  : Number(plan.daily_target?.current_trips) || 0
                const extraNeeded = Math.min(2, Math.max(0, Number(p.extra_rides_needed) || 0))
                const extraDayEarn = Math.round(extraNeeded * perExtraRidePerDay)
                const mWithout = p.months_without_extra
                const mWith = p.months_with_extra
                const showTimeline = mWithout != null && mWith != null && Number(mWithout) > 0

                return (
                  <div
                    key={`${p.rank}-${p.label}`}
                    className={`space-y-3 rounded-xl border p-4 ${borderColor} ${bgColor}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{p.icon || '•'}</span>
                        <span className="text-sm font-semibold text-[#E6EDF3]">{p.label}</span>
                      </div>
                      <span className={`text-xs font-bold ${dotColor}`}>
                        {isUrgent ? '🔴 Urgent' : isWarning ? '⚠️ Soon' : isBuilding ? '📊 Building' : '📌 Priority'}
                      </span>
                    </div>

                    {p.gap != null && Number(p.gap) > 0 && (
                      <p className="text-xs text-[#8B949E]">
                        Gap: {planCurrency} {fmtCompact(p.gap, planCurrency)}
                        {p.savings_usable != null && Number(p.savings_usable) > 0
                          ? ` · from savings ${planCurrency} ${fmtCompact(p.savings_usable, planCurrency)}`
                          : ''}
                      </p>
                    )}

                    {extraNeeded > 0 ? (
                      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2">
                        <span className="text-sm text-[#8B949E]">{currentTrips}</span>
                        <span className="font-bold text-[#00B14F]">+ {extraNeeded}</span>
                        <span className="text-base font-bold text-white">= {currentTrips + extraNeeded} rides/day</span>
                        {extraDayEarn > 0 && (
                          <span className="ml-auto text-xs text-[#8B949E]">
                            +{planCurrency} {fmtCompact(extraDayEarn, planCurrency)}/day extra
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg border border-[#00B14F]/20 bg-[#00B14F]/5 px-3 py-2">
                        <span className="text-sm text-[#00B14F]">✓</span>
                        <span className="text-sm text-[#00B14F]">
                          Covered from your monthly surplus — no extra rides needed
                        </span>
                      </div>
                    )}

                    {showTimeline ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-2.5 text-center">
                          <p className="mb-1 text-xs text-[#8B949E]">Without extra rides</p>
                          <p className="text-base font-bold text-red-400">{mWithout} months</p>
                        </div>
                        <div className="rounded-lg border border-[#00B14F]/20 bg-[#00B14F]/5 p-2.5 text-center">
                          <p className="mb-1 text-xs text-[#8B949E]">With +{extraNeeded} rides/day</p>
                          <p className="text-base font-bold text-[#00B14F]">{mWith} months</p>
                        </div>
                      </div>
                    ) : null}

                    {isUrgent && mWith != null && Number(mWith) <= 2 ? (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-bold text-red-400">⏱</span>
                        <span className="text-[#E6EDF3]">
                          {Number(mWith) === 0
                            ? 'Use your savings now — funds available where possible'
                            : `~${Math.round(Number(mWith) * 30)} days to cover the remaining amount`}
                        </span>
                      </div>
                    ) : null}

                    {p.action ? (
                      <p className="border-t border-[#30363D] pt-3 text-xs leading-relaxed text-[#8B949E]">→ {p.action}</p>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {plan.surplus_plan && <SurplusBreakdown surplusPlan={plan.surplus_plan} />}

      {fin.form_completed && (
        <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
          <h3 className="mb-3 text-lg">Insurance status</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div
              className={`rounded-lg border p-3 ${
                fin.has_medical_insurance ? 'border-[#00B14F]/40 bg-[#00B14F]/5' : 'border-red-500/40 bg-red-500/5'
              }`}
            >
              <p className="text-xs text-[#8B949E]">Medical / health</p>
              <p className="font-semibold text-[#E6EDF3]">{fin.has_medical_insurance ? '✅ Covered' : '❌ Gap'}</p>
              {fin.has_medical_insurance && (
                <p className="mt-1 text-xs text-[#8B949E]">
                  {fin.medical_insurance_provider || '—'} · {currency}{' '}
                  {(fin.medical_insurance_monthly ?? 0).toLocaleString?.() ?? fin.medical_insurance_monthly}/mo
                </p>
              )}
            </div>
            <div
              className={`rounded-lg border p-3 ${
                fin.has_term_insurance ? 'border-[#00B14F]/40 bg-[#00B14F]/5' : 'border-amber-500/40 bg-amber-500/5'
              }`}
            >
              <p className="text-xs text-[#8B949E]">Term / life</p>
              <p className="font-semibold text-[#E6EDF3]">{fin.has_term_insurance ? '✅ Covered' : '⚠️ Check cover'}</p>
              {fin.has_term_insurance && (
                <p className="mt-1 text-xs text-[#8B949E]">
                  {fin.term_insurance_provider || '—'} · sum assured {currency}{' '}
                  {(fin.term_insurance_sum_assured ?? 0).toLocaleString?.() ?? fin.term_insurance_sum_assured}
                </p>
              )}
            </div>
            {country === 'ID' && (
              <div
                className={`rounded-lg border p-3 ${
                  fin.has_bpjs_ketenagakerjaan
                    ? 'border-[#00B14F]/40 bg-[#00B14F]/5'
                    : 'border-[#30363D] bg-[#0D1117]'
                }`}
              >
                <p className="text-xs text-[#8B949E]">BPJS Ketenagakerjaan</p>
                <p className="font-semibold text-[#E6EDF3]">{fin.has_bpjs_ketenagakerjaan ? '✅ Enrolled' : '— Not enrolled'}</p>
                {fin.has_bpjs_ketenagakerjaan && (
                  <p className="mt-1 text-xs text-[#8B949E]">
                    IDR {(fin.bpjs_ketenagakerjaan_monthly ?? 0).toLocaleString?.() ?? fin.bpjs_ketenagakerjaan_monthly}
                    /mo
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[#00B14F] bg-[#161B22] p-4">
        <p className="text-3xl font-bold">{plan.daily_target?.total_rides} rides today</p>
        {plan.daily_nudge ? <p className="text-sm text-[#E6EDF3]">{plan.daily_nudge}</p> : null}
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="mb-2 text-lg">Priorities & extra rides</h3>
        <p className="mb-3 text-xs text-[#8B949E]">
          Amounts and timelines are estimated from your profile. Extra rides are capped at +2/day.
        </p>
        {Array.isArray(plan.extra_rides_plan) && plan.extra_rides_plan.length ? (
          <div className="space-y-2 text-sm">
            {plan.extra_rides_plan.map((x) => (
              <div key={x.goal} className="rounded border border-[#30363D] bg-[#0D1117] p-3">
                <p className="font-semibold">{x.goal}</p>
                {x.message ? (
                  <p className="text-[#8B949E] mt-1 leading-relaxed">{x.message}</p>
                ) : (
                  <p className="text-[#8B949E]">
                    {x.monthly_amount
                      ? `From surplus ~${x.monthly_amount?.toLocaleString?.() ?? x.monthly_amount} ${x.currency}/month`
                      : null}
                    {x.rides_per_month != null && x.rides_per_month > 0
                      ? ` → ~${x.rides_per_month} trips/month at your fare`
                      : null}
                  </p>
                )}
                <p className="text-[#00B14F] mt-1">Extra rides/day vs today: +{x.extra_rides_per_day_vs_current ?? 0}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#8B949E]">No priority breakdown yet.</p>
        )}
        {plan.savings_plan?.suggested_monthly_save ? (
          <p className="mt-3 text-sm text-[#E6EDF3]">
            Suggested auto-save: <span className="font-semibold text-[#00B14F]">{plan.savings_plan.currency} {plan.savings_plan.suggested_monthly_save.toLocaleString()}/month</span>
          </p>
        ) : null}
        {plan.rides_savings_advice ? (
          <p className="mt-3 text-sm text-[#E6EDF3]">{plan.rides_savings_advice}</p>
        ) : null}
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="mb-2 text-lg">Investment options (country-specific menu)</h3>
        <div className="space-y-2 text-sm">
          {(plan.investment_playbook || []).map((it) => (
            <div key={it.name} className="rounded border border-[#30363D] bg-[#0D1117] p-3">
              <p className="font-semibold">{it.name}</p>
              <p className="text-[#8B949E]">{it.why}</p>
              <p className="text-xs text-[#484F58]">Risk: {it.risk}</p>
            </div>
          ))}
        </div>
        {plan.investment_advice ? (
          <p className="mt-3 text-sm text-[#E6EDF3]">{plan.investment_advice}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/investments')}
          className="rounded-xl border border-[#8B5CF6] px-5 py-2 text-sm font-semibold text-[#8B5CF6] hover:bg-[#8B5CF6] hover:text-white transition-all"
        >
          📈 View Investment Guide →
        </button>
        <Link to="/plan" className="block w-fit rounded border border-[#00B14F] px-5 py-2">
          View Your Full 1-Year Plan →
        </Link>
      </div>
    </div>
  )
}
