import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import api from "../api/client";

function createSafeStorage() {
  return {
    getItem: (name) => {
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // ignore storage failures (Safari private mode, etc.)
      }
    },
    removeItem: (name) => {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // ignore
      }
    },
  };
}

const useDriverStore = create(
  persist(
    (set, get) => ({
      isLoggedIn: false,
      driverId: "",
      driverName: "",
      driverLang: "en",
      driverCity: "",
      driverCountry: "",
      driverCurrency: "SGD",
      driverAvatar: "",
      driverTier: "",
      dashboard: null,
      earnings: null,
      notifications: [],
      notifCount: 0,
      manualProgressByDriver: {},
      plan: null,
      planLoading: false,
      isLoading: false,
      error: null,
      login: async (driverId, vehicleNo) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post("/auth/login", {
            driver_id: driverId,
            vehicle_no: vehicleNo,
          });
          set({
            isLoggedIn: true,
            driverId: data.driver_id,
            driverName: data.name,
            driverLang: data.lang,
            driverCity: data.city,
            driverCountry: data.country,
            driverCurrency: data.currency,
            driverAvatar: data.avatar,
            driverTier: data.tier,
            isLoading: false,
          });
          await get().fetchDashboard();
          await get().fetchNotifications();
          return true;
        } catch (e) {
          set({ error: e.response?.data?.detail || "Login failed", isLoading: false });
          return false;
        }
      },
      logout: () =>
        set({
          isLoggedIn: false,
          driverId: "",
          dashboard: null,
          earnings: null,
          notifications: [],
          notifCount: 0,
        }),
      fetchDashboard: async () => {
        if (!get().driverId) return;
        const { data } = await api.get(`/driver/${get().driverId}/dashboard`);
        set({ dashboard: data });
      },
      fetchEarnings: async (days = 30) => {
        const { data } = await api.get(`/driver/${get().driverId}/earnings?days=${days}`);
        set({ earnings: data });
      },
      fetchNotifications: async () => {
        const { data } = await api.get(`/notifications/${get().driverId}`);
        set({ notifications: data, notifCount: data.filter((n) => n.urgent).length });
      },
      fetchPlan: async (forceRefresh = false) => {
        const driverId = get().driverId;
        if (!driverId) return;
        set({ planLoading: true });
        try {
          const res = await api.get(
            `/driver/${driverId}/plan${forceRefresh ? "?refresh=true" : ""}`
          );
          set({ plan: res.data, planLoading: false });
        } catch (err) {
          set({ planLoading: false });
          // keep UI resilient; PlanPage handles its own error state
          console.error("Plan fetch error:", err);
        }
      },
      updateProfile: async (payload) => {
        const { data } = await api.post(`/driver/${get().driverId}/profile`, payload);
        await get().fetchDashboard();
        return data;
      },
      savePersonalProfileAndRegeneratePlan: async (payload) => {
        // 1) save profile into backend
        await get().updateProfile(payload);
        // 2) invalidate plan cache, then force-refresh plan
        try {
          await api.post(`/driver/${get().driverId}/plan/invalidate`);
        } catch {
          // ignore invalidation errors; refresh will still regenerate if needed
        }
        await get().fetchPlan(true);
      },
      addManualProgress: (rides, earning) => {
        const driverId = get().driverId;
        if (!driverId) return;
        const current = get().manualProgressByDriver[driverId] || { rides: 0, earning: 0 };
        set({
          manualProgressByDriver: {
            ...get().manualProgressByDriver,
            [driverId]: {
              rides: current.rides + Math.max(0, Number(rides) || 0),
              earning: current.earning + Math.max(0, Number(earning) || 0),
            },
          },
        });
      },
      resetManualProgress: () => {
        const driverId = get().driverId;
        if (!driverId) return;
        set({
          manualProgressByDriver: {
            ...get().manualProgressByDriver,
            [driverId]: { rides: 0, earning: 0 },
          },
        });
      },
    }),
    {
      name: "driverwealth-auth",
      storage: createJSONStorage(() => createSafeStorage()),
      partialize: (s) => ({
        isLoggedIn: s.isLoggedIn,
        driverId: s.driverId,
        driverName: s.driverName,
        driverLang: s.driverLang,
        driverCity: s.driverCity,
        driverCountry: s.driverCountry,
        driverCurrency: s.driverCurrency,
        driverAvatar: s.driverAvatar,
        driverTier: s.driverTier,
        manualProgressByDriver: s.manualProgressByDriver,
        plan: s.plan,
      }),
    }
  )
);

export default useDriverStore;
