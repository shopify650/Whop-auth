export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || "https://your-backend.vercel.app"

export const PLUGIN_VERSION = "1.0.0"

export const POLL_INTERVAL_MS = 2000
export const POLL_TIMEOUT_MS = 5 * 60 * 1000 // 5 minutes

export const WHOP_OAUTH_SCOPES = [
  "openid",
  "profile",
  "email",
  "memberships:read",
].join(" ")

export const TABS = [
  { id: "setup",    label: "Setup",    icon: "🔑" },
  { id: "gating",   label: "Gating",   icon: "🔐" },
  { id: "checkout", label: "Checkout", icon: "🛍️" },
  { id: "portal",   label: "Portal",   icon: "👤" },
  { id: "settings", label: "Settings", icon: "⚙️" },
] as const
