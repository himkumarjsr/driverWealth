import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore'
import client from '../api/client'

function Field({ label, hint, children }) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-[#E6EDF3]">
        {label}
        {hint && <span className="ml-2 text-xs text-[#8B949E] font-normal">{hint}</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls = `
  w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-4 py-2.5
  text-[#E6EDF3] text-sm placeholder-[#484F58]
  focus:outline-none focus:border-[#00B14F] focus:ring-1 focus:ring-[#00B14F]
  transition-colors
`

function Section({ icon, title, children }) {
  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4">
      <h3 className="text-sm font-semibold text-[#00B14F] uppercase tracking-wider flex items-center gap-2">
        <span>{icon}</span> {title}
      </h3>
      {children}
    </div>
  )
}

function AiLoadingScreen({ driverName }) {
  const [step, setStep] = useState(0)
  const steps = [
    { icon: '📊', text: 'Reading your financial profile...' },
    { icon: '🧮', text: 'Computing your Health Score...' },
    { icon: '🔍', text: 'Identifying achievements and gaps...' },
    { icon: '🤖', text: 'AI is writing your personalised plan...' },
    { icon: '📅', text: 'Building your 1-year milestones...' },
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((s) => (s < steps.length - 1 ? s + 1 : s))
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-[#0D1117] flex items-center justify-center">
      <div className="text-center max-w-md px-6">
        <div className="relative w-24 h-24 mx-auto mb-8">
          <div className="absolute inset-0 rounded-full border-4 border-[#21262D]" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#00B14F] animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-3xl">{steps[step].icon}</div>
        </div>

        <h2 className="text-xl font-bold text-[#E6EDF3] mb-2">
          Building your plan, {driverName?.split(' ')[0]}...
        </h2>
        <p className="text-[#00B14F] text-sm font-medium mb-8">{steps[step].text}</p>

        <div className="flex justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-500 ${
                i <= step ? 'bg-[#00B14F]' : 'bg-[#30363D]'
              }`}
            />
          ))}
        </div>

        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 text-left space-y-2">
          <p className="text-xs text-[#8B949E] uppercase tracking-wider font-semibold">What's happening</p>
          {steps.map((s, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 text-sm transition-all duration-300 ${
                i < step ? 'text-[#00B14F]' : i === step ? 'text-[#E6EDF3]' : 'text-[#484F58]'
              }`}
            >
              <span>{i < step ? '✅' : i === step ? '⏳' : '⭕'}</span>
              <span>{s.text}</span>
            </div>
          ))}
        </div>

        <p className="text-[#484F58] text-xs mt-6">Powered by LangChain + Groq AI · Usually takes 10–20 seconds</p>
      </div>
    </div>
  )
}

export default function FormPage() {
  const navigate = useNavigate()
  const { name, currency, country, driverId, submitForm, fetchPlan, error, clearError } = useStore()
  const [isGenerating, setIsGenerating] = useState(false)
  const [form, setForm] = useState({
    monthly_income: '',
    avg_daily_trips: '',
    avg_fare_per_trip: '',
    vehicle_loan_emi: '0',
    vehicle_loan_months_left: '0',
    vehicle_loan_bank: '',
    no_vehicle_loan: false,
    other_loan_emi: '0',
    other_loan_name: '',
    other_loan_months_left: '0',
    no_other_loan: true,
    insurance_expiry: '',
    insurance_annual_cost: '',
    last_service_km: '',
    current_km: '',
    service_interval_km: '5000',
    service_cost: '',
    savings_current: '',
    savings_target_months: '3',
    monthly_expenses: '',
    married: false,
    kids: '0',
    kids_school_fee_annual: '0',
    has_medical_insurance: false,
    medical_insurance_provider: '',
    medical_insurance_monthly: '0',
    has_term_insurance: false,
    term_insurance_provider: '',
    term_insurance_monthly: '0',
    term_insurance_sum_assured: '0',
    has_bpjs_ketenagakerjaan: false,
    bpjs_ketenagakerjaan_monthly: '0',
  })

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  useEffect(() => {
    let cancelled = false
    async function loadExisting() {
      if (!driverId) return
      try {
        const res = await client.get(`/driver/${driverId}`)
        const finance = res.data?.finance || {}
        if (!finance || !finance.form_completed) return
        if (cancelled) return
        setForm((prev) => ({
          ...prev,
          monthly_income: String(finance.monthly_income ?? ''),
          avg_daily_trips: String(finance.avg_daily_trips ?? ''),
          avg_fare_per_trip: String(finance.avg_fare_per_trip ?? ''),
          vehicle_loan_emi: String(finance.vehicle_loan_emi ?? 0),
          vehicle_loan_months_left: String(finance.vehicle_loan_months_left ?? 0),
          vehicle_loan_bank: finance.vehicle_loan_bank ?? '',
          no_vehicle_loan: Number(finance.vehicle_loan_emi ?? 0) === 0,
          other_loan_emi: String(finance.other_loan_emi ?? 0),
          other_loan_name: finance.other_loan_name ?? '',
          other_loan_months_left: String(finance.other_loan_months_left ?? 0),
          no_other_loan: Number(finance.other_loan_emi ?? 0) === 0,
          insurance_expiry: finance.insurance_expiry ?? '',
          insurance_annual_cost: String(finance.insurance_annual_cost ?? ''),
          last_service_km: String(finance.last_service_km ?? ''),
          current_km: String(finance.current_km ?? ''),
          service_interval_km: String(finance.service_interval_km ?? 5000),
          service_cost: String(finance.service_cost ?? ''),
          savings_current: String(finance.savings_current ?? ''),
          savings_target_months: String(finance.savings_target_months ?? 3),
          monthly_expenses: String(finance.monthly_expenses ?? ''),
          married: Boolean(finance.married),
          kids: String(finance.kids ?? 0),
          kids_school_fee_annual: String(finance.kids_school_fee_annual ?? 0),
          has_medical_insurance: Boolean(finance.has_medical_insurance),
          medical_insurance_provider: finance.medical_insurance_provider ?? '',
          medical_insurance_monthly: String(finance.medical_insurance_monthly ?? 0),
          has_term_insurance: Boolean(finance.has_term_insurance),
          term_insurance_provider: finance.term_insurance_provider ?? '',
          term_insurance_monthly: String(finance.term_insurance_monthly ?? 0),
          term_insurance_sum_assured: String(finance.term_insurance_sum_assured ?? 0),
          has_bpjs_ketenagakerjaan: Boolean(finance.has_bpjs_ketenagakerjaan),
          bpjs_ketenagakerjaan_monthly: String(finance.bpjs_ketenagakerjaan_monthly ?? 0),
        }))
      } catch (_e) {
      }
    }
    loadExisting()
    return () => {
      cancelled = true
    }
  }, [driverId])
  const emTarget = form.monthly_expenses
    ? parseInt(form.monthly_expenses || 0, 10) * parseInt(form.savings_target_months || 3, 10)
    : 0

  const handleSubmit = async () => {
    if (!form.monthly_income || !form.avg_daily_trips || !form.avg_fare_per_trip) {
      alert('Please fill in at least your earnings information.')
      return
    }
    if (!form.insurance_expiry) {
      alert('Please enter your insurance expiry date.')
      return
    }

    setIsGenerating(true)
    clearError()

    const payload = {
      monthly_income: parseFloat(form.monthly_income),
      avg_daily_trips: parseInt(form.avg_daily_trips, 10),
      avg_fare_per_trip: parseFloat(form.avg_fare_per_trip),
      vehicle_loan_emi: form.no_vehicle_loan ? 0 : parseFloat(form.vehicle_loan_emi || 0),
      vehicle_loan_months_left: form.no_vehicle_loan ? 0 : parseInt(form.vehicle_loan_months_left || 0, 10),
      vehicle_loan_bank: form.no_vehicle_loan ? null : form.vehicle_loan_bank || null,
      other_loan_emi: form.no_other_loan ? 0 : parseFloat(form.other_loan_emi || 0),
      other_loan_name: form.no_other_loan ? null : form.other_loan_name || null,
      other_loan_months_left: form.no_other_loan ? 0 : parseInt(form.other_loan_months_left || 0, 10),
      insurance_expiry: form.insurance_expiry,
      insurance_annual_cost: parseFloat(form.insurance_annual_cost || 0),
      last_service_km: parseInt(form.last_service_km || 0, 10),
      current_km: parseInt(form.current_km || 0, 10),
      service_interval_km: parseInt(form.service_interval_km || 5000, 10),
      service_cost: parseFloat(form.service_cost || 0),
      savings_current: parseFloat(form.savings_current || 0),
      savings_target_months: parseInt(form.savings_target_months || 3, 10),
      monthly_expenses: parseFloat(form.monthly_expenses || 0),
      married: form.married,
      kids: parseInt(form.kids || 0, 10),
      kids_school_fee_annual: parseFloat(form.kids_school_fee_annual || 0),
      has_medical_insurance: form.has_medical_insurance,
      medical_insurance_provider: form.medical_insurance_provider || null,
      medical_insurance_monthly: parseFloat(form.medical_insurance_monthly || 0),
      has_term_insurance: form.has_term_insurance,
      term_insurance_provider: form.term_insurance_provider || null,
      term_insurance_monthly: parseFloat(form.term_insurance_monthly || 0),
      term_insurance_sum_assured: parseFloat(form.term_insurance_sum_assured || 0),
      has_bpjs_ketenagakerjaan: form.has_bpjs_ketenagakerjaan || false,
      bpjs_ketenagakerjaan_monthly: parseFloat(form.bpjs_ketenagakerjaan_monthly || 0),
    }

    const formResult = await submitForm(payload)
    if (!formResult.success) {
      setIsGenerating(false)
      return
    }

    await fetchPlan(true)
    navigate('/dashboard')
  }

  if (isGenerating) return <AiLoadingScreen driverName={name} />

  return (
    <div className="min-h-screen bg-[#0D1117] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#00B14F]">Your Financial Profile</h1>
          <p className="text-[#8B949E] text-sm mt-1">
            Fill this once — AI will use it to build your personal 1-year financial plan
          </p>
        </div>

        <Section icon="💰" title="Monthly Earnings">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Monthly Income" hint={currency}>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                <input type="number" className={inputCls + ' pl-12'} placeholder="3200" value={form.monthly_income} onChange={(e) => set('monthly_income', e.target.value)} />
              </div>
            </Field>
            <Field label="Avg Trips Per Day">
              <input type="number" className={inputCls} placeholder="14" value={form.avg_daily_trips} onChange={(e) => set('avg_daily_trips', e.target.value)} />
            </Field>
            <Field label="Avg Fare Per Trip" hint={currency}>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                <input type="number" step="0.1" className={inputCls + ' pl-12'} placeholder="11.50" value={form.avg_fare_per_trip} onChange={(e) => set('avg_fare_per_trip', e.target.value)} />
              </div>
            </Field>
          </div>
        </Section>

        <Section icon="🚗" title="Vehicle Loan">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.no_vehicle_loan} onChange={(e) => set('no_vehicle_loan', e.target.checked)} className="accent-[#00B14F] w-4 h-4" />
            <span className="text-sm text-[#8B949E]">No vehicle loan (paid off or no loan)</span>
          </label>
          {!form.no_vehicle_loan && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Monthly EMI" hint={currency}>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                  <input type="number" className={inputCls + ' pl-12'} placeholder="650" value={form.vehicle_loan_emi} onChange={(e) => set('vehicle_loan_emi', e.target.value)} />
                </div>
              </Field>
              <Field label="Months Remaining">
                <input type="number" className={inputCls} placeholder="24" value={form.vehicle_loan_months_left} onChange={(e) => set('vehicle_loan_months_left', e.target.value)} />
              </Field>
              <Field label="Bank Name" hint="optional">
                <input type="text" className={inputCls} placeholder="DBS Bank" value={form.vehicle_loan_bank} onChange={(e) => set('vehicle_loan_bank', e.target.value)} />
              </Field>
            </div>
          )}
        </Section>

        <Section icon="💳" title="Other Loans">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.no_other_loan} onChange={(e) => set('no_other_loan', e.target.checked)} className="accent-[#00B14F] w-4 h-4" />
            <span className="text-sm text-[#8B949E]">No other loans (personal loan, credit card debt, etc.)</span>
          </label>
          {!form.no_other_loan && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Monthly EMI" hint={currency}>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                  <input type="number" className={inputCls + ' pl-12'} placeholder="200" value={form.other_loan_emi} onChange={(e) => set('other_loan_emi', e.target.value)} />
                </div>
              </Field>
              <Field label="Months Remaining">
                <input type="number" className={inputCls} placeholder="12" value={form.other_loan_months_left} onChange={(e) => set('other_loan_months_left', e.target.value)} />
              </Field>
              <Field label="Loan Name" hint="optional">
                <input type="text" className={inputCls} placeholder="Personal Loan (OCBC)" value={form.other_loan_name} onChange={(e) => set('other_loan_name', e.target.value)} />
              </Field>
            </div>
          )}
        </Section>

        <Section icon="🛡️" title="Vehicle & Insurance">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Insurance Expiry Date">
              <input type="date" className={inputCls} value={form.insurance_expiry} onChange={(e) => set('insurance_expiry', e.target.value)} />
            </Field>
            <Field label="Annual Insurance Cost" hint={currency}>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                <input type="number" className={inputCls + ' pl-12'} placeholder="1800" value={form.insurance_annual_cost} onChange={(e) => set('insurance_annual_cost', e.target.value)} />
              </div>
            </Field>
            <Field label="Current Odometer (km)">
              <input type="number" className={inputCls} placeholder="58000" value={form.current_km} onChange={(e) => set('current_km', e.target.value)} />
            </Field>
            <Field label="Last Service at (km)">
              <input type="number" className={inputCls} placeholder="56000" value={form.last_service_km} onChange={(e) => set('last_service_km', e.target.value)} />
            </Field>
            <Field label="Service Every (km)" hint="usually 5000">
              <input type="number" className={inputCls} placeholder="5000" value={form.service_interval_km} onChange={(e) => set('service_interval_km', e.target.value)} />
            </Field>
            <Field label="Estimated Service Cost" hint={currency}>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                <input type="number" className={inputCls + ' pl-12'} placeholder="280" value={form.service_cost} onChange={(e) => set('service_cost', e.target.value)} />
              </div>
            </Field>
          </div>
        </Section>

        <Section icon="🏦" title="Savings & Monthly Expenses">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Current Savings" hint={`${currency} in bank/GXS`}>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                <input type="number" className={inputCls + ' pl-12'} placeholder="1200" value={form.savings_current} onChange={(e) => set('savings_current', e.target.value)} />
              </div>
            </Field>
            <Field label="Monthly Living Expenses" hint="rent + food + utilities (not loans)">
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                <input type="number" className={inputCls + ' pl-12'} placeholder="1400" value={form.monthly_expenses} onChange={(e) => set('monthly_expenses', e.target.value)} />
              </div>
            </Field>
          </div>

          {emTarget > 0 && (
            <div className="flex items-center gap-3 p-3 bg-[#0D1117] border border-[#00B14F]/30 rounded-lg">
              <span className="text-lg">🛟</span>
              <div>
                <p className="text-sm font-medium text-[#E6EDF3]">
                  Emergency Fund Target: <span className="text-[#00B14F] font-bold">{currency} {emTarget.toLocaleString()}</span>
                </p>
                <p className="text-xs text-[#8B949E]">
                  = {form.savings_target_months} months × {currency} {parseInt(form.monthly_expenses || 0, 10).toLocaleString()} expenses
                </p>
              </div>
              <select className="ml-auto bg-[#21262D] border border-[#30363D] text-[#E6EDF3] text-sm rounded px-2 py-1" value={form.savings_target_months} onChange={(e) => set('savings_target_months', e.target.value)}>
                <option value="3">3 months</option>
                <option value="6">6 months</option>
              </select>
            </div>
          )}
        </Section>

        <Section icon="👨‍👩‍👧" title="Family">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.married} onChange={(e) => set('married', e.target.checked)} className="accent-[#00B14F] w-4 h-4" />
            <span className="text-sm text-[#E6EDF3]">I am married</span>
          </label>
          {form.married && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6 border-l-2 border-[#30363D]">
              <Field label="Number of Children">
                <select className={inputCls} value={form.kids} onChange={(e) => set('kids', e.target.value)}>
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n === 0 ? 'No children' : `${n} child${n > 1 ? 'ren' : ''}`}</option>
                  ))}
                </select>
              </Field>
              {parseInt(form.kids, 10) > 0 && (
                <Field label="Annual School Fees (total)" hint={currency}>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                    <input type="number" className={inputCls + ' pl-12'} placeholder="6000" value={form.kids_school_fee_annual} onChange={(e) => set('kids_school_fee_annual', e.target.value)} />
                  </div>
                </Field>
              )}
            </div>
          )}
        </Section>

        <Section icon="🏥" title="Insurance Coverage">
          <p className="text-xs text-[#8B949E] -mt-2 mb-2">
            As a gig worker you have no employer coverage. This matters for your financial safety.
          </p>

          <div className="space-y-3">
            <p className="text-sm font-medium text-[#E6EDF3]">🏥 Medical / Health Insurance</p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.has_medical_insurance}
                onChange={(e) => set('has_medical_insurance', e.target.checked)}
                className="accent-[#00B14F] w-4 h-4"
              />
              <span className="text-sm text-[#8B949E]">
                I have medical/health insurance
                {country === 'ID' ? ' (BPJS Kesehatan or private)' : ' (MediShield Life or private)'}
              </span>
            </label>

            {form.has_medical_insurance && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6 border-l-2 border-[#30363D]">
                <Field label="Insurance Provider" hint="e.g. BPJS Kesehatan, AIA, Prudential">
                  <input
                    type="text"
                    className={inputCls}
                    placeholder={currency === 'IDR' ? 'BPJS Kesehatan' : 'MediShield Life'}
                    value={form.medical_insurance_provider}
                    onChange={(e) => set('medical_insurance_provider', e.target.value)}
                  />
                </Field>
                <Field label="Monthly Premium" hint={currency}>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                    <input
                      type="number"
                      className={inputCls + ' pl-12'}
                      placeholder={currency === 'IDR' ? '42000' : '50'}
                      value={form.medical_insurance_monthly}
                      onChange={(e) => set('medical_insurance_monthly', e.target.value)}
                    />
                  </div>
                </Field>
              </div>
            )}

            {!form.has_medical_insurance && (
              <div className="pl-6 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                <p className="text-xs text-red-400 font-medium">⚠️ High Risk — No Medical Coverage</p>
                <p className="text-xs text-[#8B949E] mt-1">
                  {currency === 'IDR'
                    ? 'BPJS Kesehatan starts from IDR 42,000/month. One hospital visit without it can wipe out months of savings.'
                    : 'MediShield Life is mandatory for Singapore residents. Check if you are enrolled.'}
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-[#30363D] pt-4 space-y-3">
            <p className="text-sm font-medium text-[#E6EDF3]">🛡️ Term Life Insurance</p>
            <p className="text-xs text-[#8B949E]">
              Pays your family if something happens to you. Critical if you have dependents.
            </p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.has_term_insurance}
                onChange={(e) => set('has_term_insurance', e.target.checked)}
                className="accent-[#00B14F] w-4 h-4"
              />
              <span className="text-sm text-[#8B949E]">I have term/life insurance</span>
            </label>

            {form.has_term_insurance && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pl-6 border-l-2 border-[#30363D]">
                <Field label="Insurance Provider">
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Prudential, AIA..."
                    value={form.term_insurance_provider}
                    onChange={(e) => set('term_insurance_provider', e.target.value)}
                  />
                </Field>
                <Field label="Monthly Premium" hint={currency}>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                    <input
                      type="number"
                      className={inputCls + ' pl-12'}
                      placeholder={currency === 'IDR' ? '150000' : '30'}
                      value={form.term_insurance_monthly}
                      onChange={(e) => set('term_insurance_monthly', e.target.value)}
                    />
                  </div>
                </Field>
                <Field label="Sum Assured" hint={`${currency} payout to family`}>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">{currency}</span>
                    <input
                      type="number"
                      className={inputCls + ' pl-12'}
                      placeholder={currency === 'IDR' ? '500000000' : '200000'}
                      value={form.term_insurance_sum_assured}
                      onChange={(e) => set('term_insurance_sum_assured', e.target.value)}
                    />
                  </div>
                </Field>
              </div>
            )}

            {!form.has_term_insurance && (form.married || parseInt(form.kids, 10) > 0) && (
              <div className="pl-6 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <p className="text-xs text-amber-400 font-medium">⚠️ Family Risk — No Life Cover</p>
                <p className="text-xs text-[#8B949E] mt-1">
                  {currency === 'IDR'
                    ? 'You are married or have dependents. Term insurance from IDR 100,000/month protects your family income for 20+ years.'
                    : 'You have dependents. Term insurance from SGD 20-30/month provides SGD 200,000+ family cover.'}
                </p>
              </div>
            )}
          </div>

          {country === 'ID' && (
            <div className="border-t border-[#30363D] pt-4 space-y-3">
              <p className="text-sm font-medium text-[#E6EDF3]">🔰 BPJS Ketenagakerjaan</p>
              <p className="text-xs text-[#8B949E]">
                Work accident & old-age savings. Gig drivers can enroll independently.
              </p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.has_bpjs_ketenagakerjaan}
                  onChange={(e) => set('has_bpjs_ketenagakerjaan', e.target.checked)}
                  className="accent-[#00B14F] w-4 h-4"
                />
                <span className="text-sm text-[#8B949E]">I am enrolled in BPJS Ketenagakerjaan</span>
              </label>
              {form.has_bpjs_ketenagakerjaan && (
                <div className="pl-6 border-l-2 border-[#30363D]">
                  <Field label="Monthly Contribution" hint="IDR">
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-[#8B949E] text-sm">IDR</span>
                      <input
                        type="number"
                        className={inputCls + ' pl-12'}
                        placeholder="85000"
                        value={form.bpjs_ketenagakerjaan_monthly}
                        onChange={(e) => set('bpjs_ketenagakerjaan_monthly', e.target.value)}
                      />
                    </div>
                  </Field>
                </div>
              )}
            </div>
          )}
        </Section>

        <div className="bg-[#161B22] border border-[#00B14F]/20 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🤖</span>
            <div>
              <p className="text-sm font-semibold text-[#E6EDF3] mb-1">What happens when you click Generate</p>
              <div className="space-y-1 text-xs text-[#8B949E]">
                <p>① Python computes your Financial Health Score from these numbers</p>
                <p>② Identifies what you've achieved and what gaps exist</p>
                <p>③ LangChain sends everything to Groq AI (llama-3.3-70b)</p>
                <p>④ AI writes your personalised diagnosis + 1-year plan in your language</p>
              </div>
            </div>
          </div>
        </div>

        {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>}

        <button onClick={handleSubmit} className="w-full py-4 bg-[#00B14F] hover:bg-[#007A37] text-white font-bold text-base rounded-xl transition-colors flex items-center justify-center gap-3">
          <span>🤖</span>
          Generate My Financial Plan
          <span>→</span>
        </button>

        <p className="text-center text-[#484F58] text-xs pb-6">Your data stays private · Plan generates in ~15 seconds</p>
      </div>
    </div>
  )
}
