import React from "react"
import { usePluginStore } from "../store/plugin-store"

export function SettingsTab() {
  const { settings, updateSettings, setConnectedUser } = usePluginStore()

  const handleDisconnect = () => {
    if (confirm("Are you sure you want to disconnect your Whop account?")) {
      setConnectedUser(null)
    }
  }

  return (
    <div className="settings-tab">
      <div style={{ marginBottom: "20px" }}>
        <div className="section-label">Account</div>
        {settings.isConnected ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{
              padding: "12px",
              background: "var(--bg-secondary)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              flexDirection: "column",
              gap: "4px"
            }}>
              <div style={{ fontWeight: 600, fontSize: "13px" }}>Connected as @{settings.connectedUsername}</div>
            </div>

            <button onClick={handleDisconnect} style={{
              width: "100%",
              padding: "10px",
              background: "var(--bg-secondary)",
              color: "var(--accent-red)",
              border: "1px solid var(--border-primary)",
              borderRadius: "var(--radius-md)",
              fontWeight: 500,
              cursor: "pointer",
              fontSize: "13px"
            }}>
              Disconnect Whop Account
            </button>
          </div>
        ) : (
          <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
            No Whop account connected yet!
          </p>
        )}
      </div>

      <div className="divider"></div>

      <div style={{ marginBottom: "20px" }}>
        <div className="section-label">Appearance</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{
            padding: "12px",
            background: "var(--bg-secondary)",
            borderRadius: "var(--radius-md)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}>
            <label style={{ fontSize: "13px" }}>Accent Color</label>
            <input type="color" value={settings.accentColor} onChange={(e) => updateSettings({ accentColor: e.target.value })} style={{
              width: "100%",
              height: "40px",
              border: "none",
              background: "transparent",
              cursor: "pointer"
            }} />
          </div>
        </div>
      </div>

      <div className="divider"></div>

      <div style={{ marginBottom: "20px" }}>
        <div className="section-label">Advanced</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{
            padding: "12px",
            background: "var(--bg-secondary)",
            borderRadius: "var(--radius-md)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}>
            <label style={{ fontSize: "13px" }}>Backend URL</label>
            <input type="text" value={settings.backendUrl} onChange={(e) => updateSettings({ backendUrl: e.target.value })} placeholder="https://your-backend.vercel.app" style={{
              width: "100%",
              padding: "10px 12px",
              background: "var(--bg-tertiary)",
              border: "1px solid var(--border-primary)",
              borderRadius: "var(--radius-md)",
              color: "var(--text-primary)",
              fontSize: "13px",
              outline: "none"
            }} />
          </div>
        </div>
      </div>
    </div>
  )
}
