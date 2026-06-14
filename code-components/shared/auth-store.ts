import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  decodeJWT,
  isTokenExpired,
  shouldRefresh,
  secureStore,
  secureRetrieve,
  TokenData
} from './token-manager'

export interface Membership {
  id: string
  productId: string
  status: string
  expiresAt: string
}

export interface WhopUser {
  userId: string
  username: string
  email: string
  avatar: string
  purchasedProductIds: string[]
  activeMemberships: Membership[]
}

interface AuthState {
  user: WhopUser | null
  accessToken: string | null
  refreshToken: string | null
  tokenExpiresAt: number | null
  isLoading: boolean
  isAuthenticated: boolean
  backendUrl: string
  setBackendUrl: (url: string) => void

  setUser: (user: WhopUser, tokens: TokenData) => void
  clearUser: () => void
  refreshToken_: () => Promise<boolean>
  checkAuthStatus: () => Promise<void>
  getPurchasedProducts: () => string[]
  hasProductAccess: (productId: string) => boolean
}

const STORAGE_KEY = 'whopauth_session'

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      tokenExpiresAt: null,
      isLoading: true,
      isAuthenticated: false,
      backendUrl: 'https://your-backend.vercel.app',

      setBackendUrl: (url: string) => set({ backendUrl: url }),

      setUser: (user: WhopUser, tokens: TokenData) => {
        const decoded = decodeJWT(tokens.accessToken)
        const expiresAt = decoded?.exp ? decoded.exp * 1000 : null
        set({
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          tokenExpiresAt: expiresAt,
          isAuthenticated: true,
          isLoading: false
        })
      },

      clearUser: () => {
        localStorage.removeItem(STORAGE_KEY)
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          tokenExpiresAt: null,
          isAuthenticated: false,
          isLoading: false
        })
      },

      refreshToken_: async () => {
        const { refreshToken, backendUrl } = get()
        if (!refreshToken) return false
        try {
          const res = await fetch(`${backendUrl}/api/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
          })
          const data = await res.json()
          if (data.success) {
            get().setUser(data.userProfile, data.tokens)
            return true
          }
          return false
        } catch {
          return false
        }
      },

      checkAuthStatus: async () => {
        const { accessToken, refreshToken, isAuthenticated } = get()
        if (!accessToken || !refreshToken) {
          set({ isLoading: false, isAuthenticated: false })
          return
        }

        if (isTokenExpired(accessToken)) {
          const success = await get().refreshToken_()
          if (!success) {
            get().clearUser()
          }
        } else if (shouldRefresh(accessToken)) {
          get().refreshToken_()
        } else {
          set({ isLoading: false, isAuthenticated: true })
        }
      },

      getPurchasedProducts: () => {
        const { user } = get()
        return user?.purchasedProductIds || []
      },

      hasProductAccess: (productId: string) => {
        const { user } = get()
        return user?.purchasedProductIds.includes(productId) || false
      }
    }),
    {
      name: STORAGE_KEY,
      storage: {
        getItem: (name) => {
          const val = secureRetrieve(name)
          return val ? JSON.parse(val) : null
        },
        setItem: (name, value) => {
          secureStore(name, JSON.stringify(value))
        },
        removeItem: (name) => {
          localStorage.removeItem(name)
        }
      }
    }
  )
)
