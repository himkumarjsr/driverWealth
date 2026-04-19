import useStore from '../store/useStore'
import useTranslation from '../store/useTranslation'

export default function TranslateBtn() {
  const showEnglish = useTranslation((s) => s.showEnglish)
  const toggle = useTranslation((s) => s.toggle)
  const fetchPlan = useStore((s) => s.fetchPlan)
  return (
    <button
      type="button"
      onClick={() => {
        toggle()
        fetchPlan(false)
      }}
      title={showEnglish ? 'Show plan in your account language' : 'Translate plan to English'}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
        showEnglish
          ? 'border-[#00B14F] bg-[#00B14F]/15 text-[#00B14F]'
          : 'border-[#30363D] bg-transparent text-[#8B949E] hover:border-[#8B949E] hover:text-[#E6EDF3]'
      }`}
    >
      🌐 {showEnglish ? 'EN ✓' : 'Translate'}
    </button>
  )
}
