import React from "react"
import { usePluginStore } from "./store/plugin-store"
import { TABS } from "./lib/constants"
import { SetupTab } from "./tabs/SetupTab"
import { GatingTab } from "./tabs/GatingTab"
import { CheckoutTab } from "./tabs/CheckoutTab"
import { PortalTab } from "./tabs/PortalTab"
import { SettingsTab } from "./tabs/SettingsTab"

export function App() {
  const { currentTab, setCurrentTab, settings } = usePluginStore()

  const renderTabContent = () => {
    switch (currentTab) {
      case "setup":
        return <SetupTab />
      case "gating":
        return <GatingTab />
      case "checkout":
        return <CheckoutTab />
      case "portal":
        return <PortalTab />
      case "settings":
        return <SettingsTab />
      default:
        return <SetupTab />
    }
  }

  return (
    <div className="app-container" style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      {/* Header */}
      <div className="header" style={{ 
        padding: "12px", 
        borderBottom: "1px solid var(--border-primary)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "20px" }}>🔐</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: "14px" }}>WhopAuth</div>
            {settings.isConnected && (
              <div style={{ fontSize: "11px", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ width: "6px", height: "6px", background: "var(--accent-green)", borderRadius: "50%" }}></span>
                @{settings.connectedUsername}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="tab-content" style={{ 
        flex: 1, 
        overflowY: "auto",
        padding: "12px"
      }}>
        {renderTabContent()}
      </div>

      {/* Bottom Navigation */}
      <div className="nav" style={{ 
        borderTop: "1px solid var(--border-primary)",
        display: "flex",
        background: "var(--bg-secondary)"
      }}>
        {TABS.map((tab) => {
          const isActive = currentTab === tab.id
          const isLocked = !settings.isConnected && tab.id !== "setup"
          
          return (
            <button
              key={tab.id}
              onClick={() => !isLocked && setCurrentTab(tab.id)}
              disabled={isLocked}
              style={{
                flex: 1,
                padding: "10px",
                background: "transparent",
                border: "none",
                cursor: isLocked ? "not-allowed" : "pointer",
                color: isLocked ? "var(--text-tertiary)" : isActive ? "var(--text-primary)" : "var(--text-secondary)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                borderBottom: isActive ? "2px solid var(--accent-purple)" : "2px solid transparent",
                transition: "all var(--transition)",
              }}
            >
              <span style={{ fontSize: "18px" }}>{tab.icon}</span>
              <span style={{ fontSize: "11px", fontWeight: 500 }}>{tab.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
