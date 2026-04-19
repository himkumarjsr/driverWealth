import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import useStore from '../store/useStore'
import useTranslation from '../store/useTranslation'
import TranslateBtn from '../components/TranslateBtn'

function DualText({ nativeText, englishText }) {
  if (!nativeText && !englishText) return null
  return (
    <div className="space-y-1">
      {nativeText ? <p>{nativeText}</p> : null}
      {englishText && englishText !== nativeText ? <p className="text-xs text-[#8B949E]">EN: {englishText}</p> : null}
    </div>
  )
}

export default function PlanPage() {
  const plan = useStore((s) => s.plan)
  const fetchPlan = useStore((s) => s.fetchPlan)
  const showEnglish = useTranslation((s) => s.showEnglish)

  useEffect(() => {
    fetchPlan(false)
  }, [fetchPlan, showEnglish])

  if (!plan) return <div className="p-6">No plan loaded.</div>
  const inv = plan.investment || {}
  const unlocked = inv.unlocked === true || plan.health_score >= 70
  const oneYearPlan = Array.isArray(plan.one_year_plan)
    ? plan.one_year_plan
    : typeof plan.one_year_plan === 'string' && plan.one_year_plan.trim()
      ? [{ quarter: 'Q1-Q4', goal: plan.one_year_plan, action: '', milestone: '' }]
      : []
  const oneYearPlanEn = Array.isArray(plan.one_year_plan_en)
    ? plan.one_year_plan_en
    : typeof plan.one_year_plan_en === 'string' && plan.one_year_plan_en.trim()
      ? [{ quarter: 'Q1-Q4', goal: plan.one_year_plan_en, action: '', milestone: '' }]
      : []
  const primaryFocusText =
    typeof plan.primary_focus === 'string'
      ? plan.primary_focus
      : plan.primary_focus?.title || plan.primary_focus?.label || 'Stay consistent with your plan'
  const priorities = Array.isArray(plan.priorities) ? plan.priorities : []

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/dashboard" className="inline-block rounded border border-[#30363D] px-3 py-1">Back</Link>
        <TranslateBtn />
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="text-xl font-semibold">Primary Focus</h3>
        <div className="mt-2">
          <DualText nativeText={primaryFocusText} englishText={plan.primary_focus_en} />
        </div>
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h2 className="mb-3 text-2xl font-bold">Quarterly Plan</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {oneYearPlan.map((q, idx) => (
            <div key={`${q.quarter || 'plan'}-${idx}`} className={`rounded border p-3 ${(q.quarter || '').includes('Q1') ? 'border-[#00B14F]' : 'border-[#30363D]'}`}>
              <p className="font-semibold">{q.quarter || `Phase ${idx + 1}`}</p>
              <DualText nativeText={q.goal} englishText={oneYearPlanEn[idx]?.goal} />
              {q.action ? <p className="text-sm text-[#8B949E]">{q.action}</p> : null}
              {oneYearPlanEn[idx]?.action ? <p className="text-xs text-[#8B949E]">EN: {oneYearPlanEn[idx].action}</p> : null}
              {q.milestone ? <p className="text-sm">{q.milestone}</p> : null}
              {oneYearPlanEn[idx]?.milestone ? <p className="text-xs text-[#8B949E]">EN: {oneYearPlanEn[idx].milestone}</p> : null}
            </div>
          ))}
        </div>
        {!oneYearPlan.length && <p className="text-sm text-[#8B949E]">No yearly plan returned yet. Try refresh.</p>}
      </div>
      <div className={`rounded-xl border p-4 ${unlocked ? 'border-purple-500 bg-purple-900/20' : 'border-[#30363D] bg-[#161B22]'}`}>
        <h3 className="text-xl font-semibold">{unlocked ? 'Investment Ready 📈' : 'Investment Locked'}</h3>
        <DualText nativeText={plan.investment_message} englishText={plan.investment_message_en} />
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="mb-2 text-xl">Priorities & extra rides</h3>
        {Array.isArray(plan.extra_rides_plan) && plan.extra_rides_plan.length ? (
          <div className="space-y-2 text-sm">
            {plan.extra_rides_plan.map((x) => (
              <div key={x.goal} className="rounded border border-[#30363D] bg-[#0D1117] p-3">
                <p className="font-semibold">{x.goal}</p>
                {x.message ? (
                  <p className="text-[#8B949E] mt-1">{x.message}</p>
                ) : (
                  <p className="text-[#8B949E]">
                    {x.monthly_amount
                      ? `~${x.monthly_amount?.toLocaleString?.() ?? x.monthly_amount} ${x.currency}/month`
                      : ''}
                    {x.rides_per_month != null && x.rides_per_month > 0 ? ` → ~${x.rides_per_month} trips/mo` : ''}
                  </p>
                )}
                <p className="text-[#00B14F] mt-1">Extra rides/day: +{x.extra_rides_per_day_vs_current ?? 0}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#8B949E]">No breakdown yet.</p>
        )}
        {plan.savings_plan?.suggested_monthly_save ? (
          <p className="mt-3 text-sm">
            Suggested auto-save: <span className="font-semibold text-[#00B14F]">{plan.savings_plan.currency} {plan.savings_plan.suggested_monthly_save.toLocaleString()}/month</span>
          </p>
        ) : null}
        <div className="mt-3">
          <DualText nativeText={plan.rides_savings_advice} englishText={plan.rides_savings_advice_en} />
        </div>
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="mb-2 text-xl">Country-specific investment menu</h3>
        <div className="space-y-2 text-sm">
          {(plan.investment_playbook || []).map((it) => (
            <div key={it.name} className="rounded border border-[#30363D] bg-[#0D1117] p-3">
              <p className="font-semibold">{it.name}</p>
              <p className="text-[#8B949E]">{it.why}</p>
              <p className="text-xs text-[#484F58]">Risk: {it.risk}</p>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <DualText nativeText={plan.investment_advice} englishText={plan.investment_advice_en} />
        </div>
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="mb-2 text-xl">Priority List</h3>
        {priorities.length ? priorities.map((p, i) => {
          const amt = p.gap ?? p.amount ?? p.monthly_cost ?? p.from_surplus
          return (
            <p key={`${p.label || 'priority'}-${i}`}>
              {i + 1}. {p.icon ? `${p.icon} ` : ''}{p.label}
              {p.currency && amt != null ? ` — ${p.currency} ${Number(amt).toLocaleString()}` : ''}
              {p.months_with_extra != null ? ` — ~${p.months_with_extra} mo (with +2 rides/day)` : ''}
              {p.action ? <span className="block text-xs text-[#8B949E] mt-1">{p.action}</span> : null}
            </p>
          )
        }) : <p className="text-sm text-[#8B949E]">No active priorities. You are in a strong position.</p>}
      </div>
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4">
        <h3 className="mb-2 text-xl">Debug Snapshot</h3>
        <pre className="overflow-x-auto text-xs text-[#8B949E]">{JSON.stringify(plan.source_snapshot || {}, null, 2)}</pre>
      </div>
    </div>
  )
}

