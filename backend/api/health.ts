import type { VercelRequest, VercelResponse } from "@vercel/node"

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" })
  }

  try {
    const status = {
      success: true,
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      backend: {
        status: "ok",
        responseTime: 0
      },
      whop: {
        status: "ok",
        authenticated: !!process.env.WHOP_API_KEY,
        companyName: process.env.WHOP_COMPANY_ID ? "Connected" : "Not connected"
      },
      supabase: {
        status: process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "ok" : "not configured"
      }
    }

    return res.status(200).json(status)
  } catch (err) {
    console.error(err)
    return res.status(500).json({
      success: false,
      error: "Internal server error"
    })
  }
}
