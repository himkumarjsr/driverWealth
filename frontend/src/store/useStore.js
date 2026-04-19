import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import client from '../api/client'
import useTranslation from './useTranslation'

const useStore = create(
  persist(
    (set, get) => ({
      isLoggedIn: false,
      driverId: null,
      name: null,
      avatar: null,
      lang: 'en',
      country: 'SG',
      currency: 'SGD',
      city: null,
      totalTrips: 0,
      rating: 0,
      formCompleted: false,
      plan: null,
      planLoading: false,
      planError: null,
      loading: false,
      error: null,
      login: async (driverId, password) => {
        set({ loading: true, error: null })
        try {
          const res = await client.post('/auth/login', { driver_id: driverId, password })
          const d = res.data
          set({
            isLoggedIn: true,
            driverId: d.driver_id,
            name: d.name,
            avatar: d.avatar,
            lang: d.lang,
            country: d.country,
            currency: d.currency,
            city: d.city,
            totalTrips: d.total_trips,
            rating: d.rating,
            formCompleted: d.form_completed,
            loading: false,
          })
          return { success: true, formCompleted: d.form_completed }
        } catch (err) {
          const msg = err.response?.data?.detail || 'Login failed'
          set({ loading: false, error: msg })
          return { success: false, error: msg }
        }
      },
      logout: () =>
        set({
          isLoggedIn: false,
          driverId: null,
          name: null,
          avatar: null,
          formCompleted: false,
          plan: null,
          error: null,
        }),
      submitForm: async (formData) => {
        const { driverId } = get()
        set({ loading: true, error: null })
        try {
          await client.post(`/driver/${driverId}/form`, formData)
          set({ formCompleted: true, loading: false, plan: null })
          return { success: true }
        } catch (err) {
          const msg = err.response?.data?.detail || 'Form submission failed'
          set({ loading: false, error: msg })
          return { success: false, error: msg }
        }
      },
      fetchPlan: async (refresh = false) => {
        const { driverId } = get()
        if (!driverId) return
        const showEnglish = useTranslation.getState().showEnglish
        set({ planLoading: true, planError: null })
        try {
          const params = new URLSearchParams()
          if (refresh) params.set('refresh', 'true')
          if (showEnglish) params.set('lang', 'en')
          const qs = params.toString()
          const res = await client.get(`/plan/${driverId}${qs ? `?${qs}` : ''}`)
          set({ plan: res.data, planLoading: false })
        } catch (err) {
          set({ planLoading: false, planError: err.response?.data?.detail || 'Could not load plan' })
        }
      },
      clearError: () => set({ error: null }),
    }),
    {
      name: 'driverwealth-v2',
      partialize: (s) => ({
        isLoggedIn: s.isLoggedIn,
        driverId: s.driverId,
        name: s.name,
        avatar: s.avatar,
        lang: s.lang,
        country: s.country,
        currency: s.currency,
        city: s.city,
        totalTrips: s.totalTrips,
        rating: s.rating,
        formCompleted: s.formCompleted,
      }),
    }
  )
)

export default useStore
