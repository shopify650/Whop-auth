export type Tab = "setup" | "gating" | "checkout" | "portal" | "settings"

export interface PluginSettings {
  backendUrl: string
  siteId: string
  apiKey: string
  whopCompanyId: string
  whopClientId: string
  isConnected: boolean
  connectedUsername: string
  connectedAvatar: string
  accentColor: string
  checkoutMode: "modal" | "redirect" | "embedded"
  successUrl: string
  cancelUrl: string
}

export interface WhopUser {
  id: string
  username: string
  email: string
  avatar: string
}
