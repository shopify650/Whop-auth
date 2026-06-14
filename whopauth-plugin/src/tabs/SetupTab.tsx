import React, { useState } from "react"
import { usePluginStore } from "../store/plugin-store"

export function SetupTab() {
  const { settings, updateSettings, setConnectedUser } = usePluginStore()
  const [step, setStep] = useState(1)
  const [isConnecting, setIsConnecting] = useState(false)

  // Generate a unique site ID
  const generateSiteId = () => {
    return `site_${Date.now().toString(36)}${Math.random().toString(36).substr(2, 9)}`
  }

  const handleWhopConnect = async () => {
    setIsConnecting(true)
    const backendUrl = settings.backendUrl || "http://localhost:3000"
    
    // 1. Try mock POST request first (works with node server.mjs mock API)
    try {
      const res = await fetch(`${backendUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readKey: "plugin_dev_key" })
      })
      
      const text = await res.text()
      let data: any
      try {
        data = JSON.parse(text)
      } catch (e) {
        // Not JSON - probably redirected or failed
      }

      if (data && data.success && data.data) {
        const rawUser = data.data.userProfile
        const mappedUser = {
          id: rawUser.id,
          username: rawUser.username,
          email: rawUser.email,
          avatar: rawUser.avatar || rawUser.avatar_url || "",
          purchasedProductIds: rawUser.purchasedProductIds || []
        }
        setConnectedUser(mappedUser)
        setIsConnecting(false)
        setStep(3)
        return
      }
    } catch (err) {
      console.log("Mock login POST failed, falling back to PKCE popup flow:", err)
    }

    // 2. PKCE Popup Flow (Works with Vercel dev serverless environment or production)
    try {
      const readKey = crypto.randomUUID()
      const loginUrl = `${backendUrl}/api/auth/login?readKey=${readKey}`
      
      const popup = window.open(
        loginUrl,
        "Whop Login",
        "width=600,height=700,scrollbars=yes"
      )

      if (!popup) {
        alert("Popup blocked! Please allow popups for this site.")
        setIsConnecting(false)
        return
      }

      const pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`${backendUrl}/api/auth/token?readKey=${readKey}`)
          const data = await res.json()
          
          if (data.success && data.data) {
            clearInterval(pollInterval)
            popup.close()
            
            const rawUser = data.data.userProfile
            const mappedUser = {
              id: rawUser.id,
              username: rawUser.username,
              email: rawUser.email,
              avatar: rawUser.avatar || rawUser.avatar_url || "",
              purchasedProductIds: rawUser.purchasedProductIds || []
            }
            setConnectedUser(mappedUser)
            setIsConnecting(false)
            setStep(3)
          }
        } catch (e) {
          console.error("Error polling token:", e)
        }
      }, 2000)

      // Timeout after 5 minutes
      setTimeout(() => {
        clearInterval(pollInterval)
        if (!popup.closed) {
          popup.close()
        }
        setIsConnecting(false)
      }, 5 * 60 * 1000)

    } catch (error) {
      console.error("Connection failed:", error)
      setIsConnecting(false)
      alert("Failed to connect: " + (error instanceof Error ? error.message : "Unknown error"))
    }
  }

  return (
    <div className="setup-tab">
      {step === 1 && (
        <div className="step">
          <div style={{ textAlign: "center", marginBottom: "24px" }}>
            <div style={{ fontSize: "48px", marginBottom: "8px" }}>🔐</div>
            <h2 style={{ fontSize: "20px", fontWeight: 600, marginBottom: "4px" }}>
              Welcome to WhopAuth
            </h2>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              Connect your Whop account and start gating content!
            </p>
          </div>

          <div className="divider"></div>

          <div style={{ marginBottom: "16px" }}>
            <div className="section-label">What you can do</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {[
                { icon: "🔑", text: "Sign in with Whop" },
                { icon: "🔐", text: "Gate content with Whop passes" },
                { icon: "🛍️", text: "Embedded checkout modal" },
                { icon: "👤", text: "Customer portal dashboard" },
              ].map((item, i) => (
                <div key={i} style={{
                  padding: "10px 12px",
                  background: "var(--bg-secondary)",
                  borderRadius: "var(--radius-md)",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px"
                }}>
                  <span>{item.icon}</span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <button onClick={() => setStep(2)} style={{
            width: "100%",
            padding: "12px",
            background: "var(--accent-purple)",
            color: "white",
            border: "none",
            borderRadius: "var(--radius-md)",
            fontWeight: 600,
            cursor: "pointer",
            fontSize: "14px"
          }}>
            Get Started →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="step">
          <h3 style={{ marginBottom: "16px", fontWeight: 600 }}>Connect Whop Account</h3>
          
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
            Connect your Whop creator account to start sync your products, memberships, and manage gating rules!
          </p>

          <button onClick={handleWhopConnect} disabled={isConnecting} style={{
            width: "100%",
            padding: "12px",
            background: "#7B61FF",
            color: "white",
            border: "none",
            borderRadius: "var(--radius-md)",
            fontWeight: 600,
            cursor: isConnecting ? "not-allowed" : "pointer",
            fontSize: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            opacity: isConnecting ? 0.7 : 1
          }}>
            {isConnecting ? "Connecting..." : "🔗 Connect with Whop"}
          </button>

          <div style={{ marginTop: "12px", textAlign: "center" }}>
            <button onClick={() => setStep(1)} style={{
              background: "transparent",
              border: "none",
              color: "var(--text-secondary)",
              fontSize: "13px",
              cursor: "pointer",
              padding: "8px"
            }}>
              ← Back
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="step">
          <h3 style={{ marginBottom: "16px", fontWeight: 600 }}>Site ID</h3>
          
          <div style={{
            padding: "12px",
            background: "var(--bg-secondary)",
            borderRadius: "var(--radius-md)",
            fontFamily: "monospace",
            marginBottom: "12px",
            wordBreak: "break-all"
          }}>
            {settings.siteId || generateSiteId()}
          </div>

          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
            Add this ID to your Framer site settings!
          </p>

          <button onClick={() => {
            if (!settings.siteId) {
              updateSettings({ siteId: generateSiteId() })
            }
            setStep(4)
          }} style={{
            width: "100%",
            padding: "12px",
            background: "var(--accent-purple)",
            color: "white",
            border: "none",
            borderRadius: "var(--radius-md)",
            fontWeight: 600,
            cursor: "pointer",
            fontSize: "14px"
          }}>
            I've Added It →
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="step">
          <h3 style={{ marginBottom: "16px", fontWeight: 600 }}>🎉 All Done!</h3>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
            You're ready to start using WhopAuth! Go to any other tabs to configure gating, checkout, and portal!
          </p>
        </div>
      )}
    </div>
  )
}
