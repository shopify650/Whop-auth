import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest } from '../../lib/whop-api';

interface CreateSessionRequest {
  planId: string;
  userId?: string;
  returnUrl: string;
  cancelUrl: string;
}

interface WhopCheckoutSession {
  id: string;
  url: string;
}

interface WhopCheckoutResponse {
  id: string;
  url: string;
}

const logger = {
  debug: (...args: any[]) => console.log('[CreateSession]', ...args),
  error: (...args: any[]) => console.error('[CreateSession]', ...args)
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { planId, userId, returnUrl, cancelUrl } = req.body as CreateSessionRequest;
    if (!planId || !returnUrl || !cancelUrl) {
      return res.status(400).json({ error: 'Missing required fields: planId, returnUrl, cancelUrl' });
    }

    const whopApiKey = process.env.WHOP_API_KEY;
    if (!whopApiKey) {
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const whopApiBaseUrl = process.env.WHOP_API_BASE_URL || 'https://api.whop.com';

    // Create checkout session via Whop API
    const checkoutResponse = await whopRequest<WhopCheckoutResponse>(
      `${whopApiBaseUrl}/api/v1/checkout_sessions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${whopApiKey}`,
        },
        body: JSON.stringify({
          plan: planId,
          success_url: returnUrl,
          cancel_url: cancelUrl,
        }),
      }
    );

    return res.status(200).json({
      checkoutUrl: checkoutResponse.url,
      sessionId: checkoutResponse.id,
    });
  } catch (error) {
    logger.error('Error creating checkout session:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
