import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import useStore from '../store/useStore'

const demoAccounts = [
  { id: 'SG001', pass: 'SFG1234X', name: 'Ahmad Razif', flag: '🇸🇬', score: '~61' },
  { id: 'SG002', pass: 'SKB5678Y', name: 'Priya Nair', flag: '🇸🇬', score: '~91' },
  { id: 'ID001', pass: 'B1234XYZ', name: 'Budi Santoso', flag: '🇮🇩', score: '~42' },
  { id: 'ID002', pass: 'D5678ABC', name: 'Sari Wulandari', flag: '🇮🇩', score: '~38' },
  { id: 'SG004', pass: 'SLA3456W', name: 'Nurul Hidayah', flag: '🇸🇬', score: 'New' },
]

export default function LoginPage() {
  const [driverId, setDriverId] = useState('')
  const [password, setPassword] = useState('')
  const login = useStore((s) => s.login)
  const loading = useStore((s) => s.loading)
  const error = useStore((s) => s.error)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    const res = await login(driverId, password)
    if (res.success) navigate(res.formCompleted ? '/dashboard' : '/form')
  }

  return (
    <div className="min-h-screen bg-[#0D1117] px-4 py-10">
      <div className="mx-auto max-w-sm rounded-2xl border border-[#30363D] bg-[#161B22] p-6">
        <h1 className="text-center text-3xl font-bold text-[#00B14F]">DriverWealth</h1>
        <p className="mt-2 text-center text-sm text-[#8B949E]">Financial intelligence for everyday drivers</p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          <input className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] p-3" placeholder="SG001" value={driverId} onChange={(e) => setDriverId(e.target.value)} />
          <input className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] p-3" placeholder="SFG1234X" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button disabled={loading} className="w-full rounded-lg bg-[#00B14F] py-3 font-semibold text-black">
            {loading ? 'Logging in...' : 'Login'}
          </button>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </form>
        <div className="mt-5">
          <p className="mb-2 text-sm text-[#8B949E]">Demo Accounts</p>
          <div className="space-y-2">
            {demoAccounts.map((a) => (
              <button key={a.id} type="button" className="w-full rounded-lg border border-[#30363D] px-3 py-2 text-left text-sm hover:border-[#00B14F]" onClick={() => { setDriverId(a.id); setPassword(a.pass) }}>
                {a.id} | {a.name} {a.flag} <span className="text-[#8B949E]">Score {a.score}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
