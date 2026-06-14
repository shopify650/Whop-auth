import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Tab, PluginSettings } from "../types/plugin"
import type { WhopUserProfile } from "../types/auth"
import type { GatingRule } from "../types/gating"
import type { WhopProduct } from "../types/checkout"

interface PluginStore {
  // Navigation
  currentTab: Tab
  setCurrentTab: (tab: Tab) => void

  // Plugin settings (persisted)
  settings: PluginSettings
  updateSettings: (updates: Partial<PluginSettings>) => void

  // Auth state (current Whop connection)
  connectedUser: WhopUserProfile | null
  setConnectedUser: (user: WhopUserProfile | null) => void
  isConnecting: boolean
  setIsConnecting: (val: boolean) => void

  // Gating rules
  gatingRules: GatingRule[]
  setGatingRules: (rules: GatingRule[]) => void
  addGatingRule: (rule: GatingRule) => void
  removeGatingRule: (id: string) => void
  updateGatingRule: (id: string, updates: Partial<GatingRule>) => void

  // Products
  products: WhopProduct[]
  setProducts: (products: WhopProduct[]) => void

  // UI state
  isLoading: boolean
  setIsLoading: (val: boolean) => void
  toast: { message: string; type: "success" | "error" | "info" } | null
  showToast: (message: string, type?: "success" | "error" | "info") => void
  hideToast: () => void
}

const DEFAULT_SETTINGS: PluginSettings = {
  backendUrl: "",
  siteId: "",
  apiKey: "",
  whopCompanyId: "",
  whopClientId: "",
  isConnected: false,
  connectedUsername: "",
  connectedAvatar: "",
  accentColor: "#7B61FF",
  checkoutMode: "modal",
  successUrl: "/dashboard",
  cancelUrl: "/pricing",
}

export const usePluginStore = create<PluginStore>()(
  persist(
    (set) => ({
      currentTab: "setup",
      setCurrentTab: (tab) => set({ currentTab: tab }),

      settings: DEFAULT_SETTINGS,
      updateSettings: (updates) =>
        set((state) => ({
          settings: { ...state.settings, ...updates },
        })),

      connectedUser: null,
      setConnectedUser: (user) =>
        set({
          connectedUser: user,
          settings: user
            ? {
                ...DEFAULT_SETTINGS,
                isConnected: true,
                connectedUsername: user.username,
                connectedAvatar: user.avatar,
              }
            : { ...DEFAULT_SETTINGS },
        }),
      isConnecting: false,
      setIsConnecting: (val) => set({ isConnecting: val }),

      gatingRules: [],
      setGatingRules: (rules) => set({ gatingRules: rules }),
      addGatingRule: (rule) =>
        set((state) => ({ gatingRules: [...state.gatingRules, rule] })),
      removeGatingRule: (id) =>
        set((state) => ({
          gatingRules: state.gatingRules.filter((r) => r.id !== id),
        })),
      updateGatingRule: (id, updates) =>
        set((state) => ({
          gatingRules: state.gatingRules.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        })),

      products: [],
      setProducts: (products) => set({ products }),

      isLoading: false,
      setIsLoading: (val) => set({ isLoading: val }),

      toast: null,
      showToast: (message, type = "info") => {
        set({ toast: { message, type } })
        setTimeout(() => set({ toast: null }), 3000)
      },
      hideToast: () => set({ toast: null }),
    }),
    {
      name: "whopauth-plugin-store",
      partialize: (state) => ({
        settings: state.settings,
        connectedUser: state.connectedUser,
        gatingRules: state.gatingRules,
      }),
    }
  )
)
