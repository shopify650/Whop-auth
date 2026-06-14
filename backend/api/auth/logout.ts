import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest } from '../../lib/whop-api';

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

    try {
      await whopRequest(`${process.env.WHOP_API_BASE_URL}/oauth/revoke`, {
        method: 'POST',
        body: JSON.stringify({
          token: refreshToken,
          client_id: process.env.WHOP_CLIENT_ID,
          client_secret: process.env.WHOP_CLIENT_SECRET,
        }),
      });
    } catch (error) {
      console.warn('[Logout] Whop revoke endpoint failed, proceeding anyway:', error);
    }

    console.log('[Logout] Successfully logged out user');

    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    console.error('[Logout] Unexpected error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}
