import { create } from 'zustand'

const useTranslation = create((set) => ({
  showEnglish: false,
  toggle: () => set((s) => ({ showEnglish: !s.showEnglish })),
}))

export default useTranslation
