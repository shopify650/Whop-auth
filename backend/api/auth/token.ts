import type { VercelRequest, VercelResponse } from '@vercel/node';
import { pollStore, TokenData } from '../../lib/poll-store';
import { isValidReadKey } from '../../lib/pkce';
import { rateLimiter } from '../../lib/rate-limiter';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
        code: 'METHOD_NOT_ALLOWED',
      });
    }

    const { readKey } = req.query;

    if (!readKey || typeof readKey !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'readKey is required',
        code: 'MISSING_READ_KEY',
      });
    }

    if (!isValidReadKey(readKey)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid readKey format',
        code: 'INVALID_READ_KEY',
      });
    }

    if (rateLimiter.isRateLimited(readKey)) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests',
        code: 'RATE_LIMITED',
      });
    }

    const tokenData = await pollStore.retrieve(readKey);

    if (!tokenData) {
      return res.status(200).json({
        success: false,
        pending: true,
      });
    }

    console.log(`[Token] Successfully delivered tokens for readKey: ${readKey}`);

    return res.status(200).json({
      success: true,
      data: tokenData as TokenData,
    });
  } catch (error) {
    console.error('[Token] Unexpected error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}
