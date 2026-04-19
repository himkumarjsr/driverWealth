import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore'
import useTranslation from '../store/useTranslation'
import TranslateBtn from '../components/TranslateBtn'
import client from '../api/client'

function ReturnBar({ value, max = 8 }) {
  const pct = Math.min((value / max) * 100, 100)
  const color = value >= 6 ? '#00B14F' : value >= 4 ? '#0EA5E9' : '#F59E0B'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 bg-[#21262D] rounded-full h-2">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-sm font-bold w-20 text-right" style={{ color }}>
        {typeof value === 'number' ? `${value}%/yr` : value}
      </span>
    </div>
  )
}

export default function InvestmentPage() {
  const navigate = useNavigate()
  const driverId = useStore((s) => s.driverId)
  const fetchPlan = useStore((s) => s.fetchPlan)
  const showEnglish = useTranslation((s) => s.showEnglish)
  const [guide, setGuide] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPlan(false)
  }, [fetchPlan, showEnglish])

  useEffect(() => {
    if (!driverId) return
    client
      .get(`/plan/${driverId}/investments`)
      .then((r) => setGuide(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [driverId])

  if (loading)
    return (
      <div className="min-h-screen bg-[#0D1117] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#30363D] border-t-[#00B14F] rounded-full animate-spin" />
      </div>
    )

  if (!guide)
    return (
      <div className="min-h-screen bg-[#0D1117] flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-[#E6EDF3]">Could not load investment guide.</p>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="text-sm text-[#00B14F] underline"
        >
          Back to dashboard
        </button>
      </div>
    )

  return (
    <div className="min-h-screen bg-[#0D1117] py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="text-[#8B949E] hover:text-[#E6EDF3] text-sm"
            >
              ← Back
            </button>
            <h1 className="text-xl font-bold text-[#E6EDF3]">Investment Guide</h1>
          </div>
          <TranslateBtn />
        </div>

        {!guide?.invest_ready && (
          <div className="bg-[#161B22] border border-amber-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">🔒</span>
              <p className="font-semibold text-amber-400">Investment Gate — Not Yet Unlocked</p>
            </div>
            <p className="text-sm text-[#8B949E] leading-relaxed">{guide?.unlock_message}</p>
            <div className="mt-4 p-4 bg-[#0D1117] rounded-xl">
              <p className="text-xs text-[#8B949E] mb-2">
                While you wait, here are low-risk options to grow your emergency fund:
              </p>
            </div>
          </div>
        )}

        {guide?.invest_ready && (
          <div className="bg-[#161B22] border border-[#00B14F]/40 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📈</span>
              <div>
                <p className="font-semibold text-[#00B14F]">Investment Unlocked!</p>
                <p className="text-xs text-[#8B949E]">
                  Score ≥70 + emergency fund complete. You can start investing.
                </p>
              </div>
            </div>
          </div>
        )}

        {guide?.top_pick && (
          <div className="bg-[#161B22] border-2 border-[#00B14F]/50 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">🏆</span>
              <p className="text-xs font-bold text-[#00B14F] uppercase tracking-wider">
                Top Recommendation for You
              </p>
            </div>
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-lg font-bold text-[#E6EDF3]">{guide.top_pick.name}</p>
                <p className="text-xs text-[#8B949E]">{guide.top_pick.type}</p>
              </div>
              <span className="text-xs bg-[#00B14F]/20 text-[#00B14F] px-3 py-1 rounded-full font-semibold">
                {guide.top_pick.badge}
              </span>
            </div>
            <ReturnBar value={guide.top_pick.return_numeric} />
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-[#0D1117] rounded-lg p-3">
                <p className="text-xs text-[#484F58]">Min. Investment</p>
                <p className="text-sm font-semibold text-[#E6EDF3]">
                  {guide.currency} {guide.top_pick.min_investment.toLocaleString()}
                </p>
              </div>
              <div className="bg-[#0D1117] rounded-lg p-3">
                <p className="text-xs text-[#484F58]">Liquidity</p>
                <p className="text-sm font-semibold text-[#E6EDF3]">{guide.top_pick.liquidity}</p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-[#00B14F]/5 border border-[#00B14F]/20 rounded-xl">
              <p className="text-xs text-[#8B949E] mb-1 font-semibold">How to start</p>
              <p className="text-sm text-[#E6EDF3]">{guide.top_pick.how_to_start}</p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <p className="text-sm font-semibold text-[#8B949E] uppercase tracking-wider">All Options</p>
          {(guide?.options || []).map((opt, i) => (
            <div
              key={i}
              className={`bg-[#161B22] border rounded-xl p-5 ${
                opt.highlight ? 'border-[#30363D]' : 'border-[#21262D]'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[#E6EDF3]">{opt.name}</p>
                    {opt.badge && <span className="text-xs text-[#8B949E]">{opt.badge}</span>}
                  </div>
                  <p className="text-xs text-[#484F58] mt-0.5">{opt.type}</p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full font-semibold ${
                    opt.risk === 'Zero' || opt.risk === 'Nol — dijamin pemerintah'
                      ? 'bg-green-500/20 text-green-400'
                      : opt.risk === 'Sangat Rendah' || opt.risk === 'Very Low'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  Risk: {opt.risk}
                </span>
              </div>

              <ReturnBar value={opt.return_numeric} />

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <p className="text-[#484F58] mb-1">Min. Investment</p>
                  <p className="text-[#E6EDF3] font-medium">
                    {guide.currency} {opt.min_investment.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[#484F58] mb-1">Liquidity</p>
                  <p className="text-[#E6EDF3] font-medium">{opt.liquidity}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[#484F58] mb-1">Who it&apos;s for</p>
                  <p className="text-[#8B949E]">{opt.who_for}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[#484F58] mb-1">How to start</p>
                  <p className="text-[#00B14F] font-medium">{opt.how_to_start}</p>
                </div>
                {opt.tax && (
                  <div className="col-span-2">
                    <p className="text-[#484F58] mb-1">Tax</p>
                    <p className="text-[#8B949E]">{opt.tax}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {guide?.disclaimer && (
          <p className="text-xs text-[#484F58] text-center leading-relaxed pb-8">⚠️ {guide.disclaimer}</p>
        )}
      </div>
    </div>
  )
}
