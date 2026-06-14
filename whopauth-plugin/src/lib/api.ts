import { BACKEND_URL } from "./constants"
import { usePluginStore } from "../store/plugin-store"

interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  code?: string
}

/**
 * Base fetch wrapper for all backend API calls
 */
async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  apiKey?: string
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  }

  if (apiKey) {
    headers["X-API-Key"] = apiKey
  }

  const configuredBackendUrl = usePluginStore.getState().settings.backendUrl || BACKEND_URL

  try {
    const res = await fetch(`${configuredBackendUrl}${path}`, {
      ...options,
      headers,
    })

    const json = await res.json()
    return json as ApiResponse<T>
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Network error",
      code: "NETWORK_ERROR",
    }
  }
}

// ── Auth ──────────────────────────────────────────────────────────

/** Poll backend for OAuth token after user completes Whop login */
export function pollForToken(readKey: string) {
  return apiFetch<{
    accessToken: string
    refreshToken: string
    expiresIn: number
    whopUserId: string
    userProfile: import("../types/auth").WhopUserProfile
  }>(`/api/auth/token?readKey=${readKey}`)
}

/** Get current user info using their access token */
export function getMe(accessToken: string) {
  return apiFetch<import("../types/auth").WhopUserProfile>("/api/auth/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

// ── Gating ────────────────────────────────────────────────────────

/** Fetch all gating rules for this site */
export function fetchGatingRules(siteId: string, apiKey: string) {
  return apiFetch<import("../types/gating").GatingRule[]>(
    `/api/gating/rules?siteId=${siteId}`,
    {},
    apiKey
  )
}

/** Create a new gating rule */
export function createGatingRule(
  rule: Omit<import("../types/gating").GatingRule, "id" | "createdAt">,
  apiKey: string
) {
  return apiFetch<import("../types/gating").GatingRule>(
    "/api/gating/rules",
    { method: "POST", body: JSON.stringify(rule) },
    apiKey
  )
}

/** Delete a gating rule */
export function deleteGatingRule(id: string, apiKey: string) {
  return apiFetch<void>(
    `/api/gating/rules/${id}`,
    { method: "DELETE" },
    apiKey
  )
}

/** Verify a Whop product ID exists */
export function verifyProduct(productId: string, apiKey: string) {
  return apiFetch<{ isValid: boolean; productName?: string }>(
    "/api/gating/verify-product",
    { method: "POST", body: JSON.stringify({ productId }) },
    apiKey
  )
}

// ── Checkout ──────────────────────────────────────────────────────

/** Fetch products from Whop */
export function fetchProducts(companyId: string, apiKey: string) {
  return apiFetch<import("../types/checkout").WhopProduct[]>(
    `/api/checkout/products?companyId=${companyId}`,
    {},
    apiKey
  )
}

// ── Health ────────────────────────────────────────────────────────

/** Health check - tests backend + Whop connection */
export function healthCheck() {
  return apiFetch<{ status: string; whop: string; supabase: string }>(
    "/api/health"
  )
}
