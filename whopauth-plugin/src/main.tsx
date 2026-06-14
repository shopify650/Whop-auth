import "framer-plugin/framer.css"
import "./globals.css"
import { framer } from "framer-plugin"

framer.showUI({
  width: 340,
  height: 600,
  position: "top right",
  resizable: true,
})

import React from "react"
import ReactDOM from "react-dom/client"
import { App } from "./App"

const root = document.getElementById("root")
if (!root) throw new Error("Root element not found")

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
