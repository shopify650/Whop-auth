import type { WhopUser } from "./plugin"

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
  whopUserId: string
  storedAt: number
}

export interface OAuthPollResponse {
  success: boolean
  pending?: boolean
  expired?: boolean
  data?: {
    accessToken: string
    refreshToken: string
    expiresIn: number
    whopUserId: string
    userProfile: WhopUserProfile
  }
}

export interface WhopUserProfile {
  id: string
  username: string
  email: string
  avatar: string
  purchasedProductIds: string[]
}
