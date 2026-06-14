import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import path from "path"
import { fileURLToPath } from "url"

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const app = express()
const PORT = 3000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Mock data
const mockUser = {
  id: "usr_12345",
  username: "testuser",
  email: "test@example.com",
  avatar: "",
  purchasedProductIds: ["prod_abc123"]
}

const mockProducts = [
  { id: "prod_abc123", name: "Premium Plan", price: 29, currency: "USD", interval: "monthly", trialDays: null, features: ["Access to all content", "Priority support", "Early access"], isActive: true, whopPlanId: "plan_123" },
  { id: "prod_def456", name: "Pro Plan", price: 99, currency: "USD", interval: "monthly", trialDays: 7, features: ["Everything in Premium", "Unlimited downloads", "Custom branding"], isActive: true, whopPlanId: "plan_456" }
]

// --- Mock API Routes ---
app.get("/", (req, res) => {
  res.redirect("/api/health")
})

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    backend: { status: "ok", responseTime: 0 },
    whop: { status: "ok", authenticated: true, companyName: "Test Company" },
    supabase: { status: "ok" }
  })
})

app.post("/api/auth/login", (req, res) => {
  res.json({
    success: true,
    data: {
      accessToken: "mock_access_token_" + Date.now(),
      refreshToken: "mock_refresh_token",
      expiresIn: 3600,
      whopUserId: mockUser.id,
      userProfile: mockUser
    }
  })
})

app.get("/api/auth/me", (req, res) => {
  res.json({ success: true, data: mockUser })
})

app.get("/api/checkout/products", (req, res) => {
  res.json({ success: true, data: mockProducts })
})

app.post("/api/checkout/create-session", (req, res) => {
  res.json({
    success: true,
    data: {
      checkoutUrl: "https://checkout.whop.com/test",
      sessionId: "sess_test"
    }
  })
})

app.post("/api/gating/verify", (req, res) => {
  const { productId } = req.body
  const hasAccess = mockUser.purchasedProductIds.includes(productId)
  res.json({ success: true, data: { hasAccess } })
})

// Start server
app.listen(PORT, () => {
  console.log(`✅ Local WhopAuth dev server running at http://localhost:${PORT}`)
  console.log("📋 Health check: http://localhost:3000/api/health")
  console.log("🧪 This is a mock server with fake data!")
})
