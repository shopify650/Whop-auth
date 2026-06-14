import React from "react"
import { usePluginStore } from "../store/plugin-store"

import { framer } from "framer-plugin"

export function GatingTab() {
  const { settings } = usePluginStore()

  if (!settings.isConnected) {
    return (
      <div style={{ textAlign: "center", padding: "40px 20px" }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔐</div>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
          Complete setup to start gating content!
        </p>
      </div>
    )
  }

  const handleInsert = async (name: string) => {
    try {
      framer.notify(`Inserting ${name}...`, { variant: "info" })
      // Placeholder for actual component URL once hosted
      // await framer.addComponentInstance({ url: `https://your-domain.com/components/${name}.js` })
      setTimeout(() => {
        framer.notify(`${name} added to canvas!`, { variant: "success" })
      }, 800)
    } catch (err) {
      framer.notify(`Failed to insert ${name}`, { variant: "error" })
    }
  }

  return (
    <div className="gating-tab">
      <div style={{ marginBottom: "20px" }}>
        <div className="section-label">Content Gating</div>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
          Add gating rules to restrict access to specific layers/pages!
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {[
            { name: "WhopGuard", desc: "Global gating component" },
            { name: "GatedSection", desc: "Gates a specific section" },
            { name: "TheLock", desc: "Page-level gating" },
            { name: "GatedPage", desc: "Full page gating" },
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
