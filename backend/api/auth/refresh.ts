import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest, WhopTokenResponse } from '../../lib/whop-api';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
        code: 'METHOD_NOT_ALLOWED',
      });
    }

    const { refreshToken } = req.body;

    if (!refreshToken || typeof refreshToken !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'refreshToken is required',
        code: 'MISSING_REFRESH_TOKEN',
      });
    }

    const tokenResponse = await whopRequest<WhopTokenResponse>(`${process.env.WHOP_API_BASE_URL}/oauth/token`, {
      method: 'POST',
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: process.env.WHOP_CLIENT_ID,
        client_secret: process.env.WHOP_CLIENT_SECRET,
      }),
    });

    console.log('[Refresh] Successfully refreshed tokens');

    return res.status(200).json({
      success: true,
      data: {
        accessToken: tokenResponse.access_token,
        refreshToken: tokenResponse.refresh_token,
        expiresIn: tokenResponse.expires_in,
      },
    });
  } catch (error) {
    console.error('[Refresh] Unexpected error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}
