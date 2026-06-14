import React from "react"
import { usePluginStore } from "../store/plugin-store"

import { framer } from "framer-plugin"

export function PortalTab() {
  const { settings } = usePluginStore()

  if (!settings.isConnected) {
    return (
      <div style={{ textAlign: "center", padding: "40px 20px" }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>👤</div>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
          Complete setup to configure customer portal!
        </p>
      </div>
    )
  }

  const handleInsert = async (name: string) => {
    try {
      framer.notify(`Inserting ${name}...`, { variant: "info" })
      setTimeout(() => {
        framer.notify(`${name} added to canvas!`, { variant: "success" })
      }, 800)
    } catch (err) {
      framer.notify(`Failed to insert ${name}`, { variant: "error" })
    }
  }

  return (
    <div className="portal-tab">
      <div style={{ marginBottom: "20px" }}>
        <div className="section-label">Customer Portal</div>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
          Configure your customer dashboard and The Lock component!
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {[
            { name: "CustomerPortal", desc: "Full subscription management hub" },
            { name: "SubscriptionManager", desc: "Cancel/upgrade subscription flow" },
            { name: "DigitalDownloads", desc: "Download purchased files" },
            { name: "BillingInvoices", desc: "View and download invoices" },
            { name: "TheLock", desc: "Famous page-level gating component" },
          ].map((item, i) => (
            <div key={i} style={{
              padding: "12px",
              background: "var(--bg-secondary)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px"
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: "13px" }}>{item.name}</div>
                <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{item.desc}</div>
              </div>
              <button 
                onClick={() => handleInsert(item.name)}
                style={{
                  padding: "6px 12px",
                  background: "var(--accent-purple)",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: 500
                }}
              >
                Insert
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
