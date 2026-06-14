import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest, WhopUserResponse, WhopMembershipsResponse } from '../../lib/whop-api';
import {
  getCachedAccess,
  cacheAccess,
  logAccessAttempt,
} from '../../lib/supabase';
import { rateLimiter } from '../../lib/rate-limiter';

interface VerifyRequest {
  accessToken: string;
  productId: string;
  siteId: string;
}

interface VerifyResponseSuccess {
  hasAccess: boolean;
  membership?: {
    id: string;
    productId: string;
    status: 'active' | 'trialing' | 'expired' | 'cancelled';
    expiresAt: string | null;
    plan?: { name: string; price: number; interval: string };
  };
  reason?: 'no_membership' | 'expired' | 'cancelled' | 'wrong_product';
}

interface VerifyResponseError {
  error: string;
  code?: string;
}

const ALLOWED_ORIGINS = [
  /^https:\/\/.*\.framer\.sites$/,
  /^https:\/\/framer\.com$/,
  /^http:\/\/localhost(:\d+)?$/,
];

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.some(pattern => pattern.test(origin));
}

/**
 * Verify endpoint: Checks user's Whop membership for a specific product
 *
 * @param req Vercel request
 * @param res Vercel response
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({
        error: 'Method not allowed',
        code: 'METHOD_NOT_ALLOWED',
      });
    }

    // Rate limiting
    const ip = req.headers['x-forwarded-for'] || 'unknown';
    const ipStr = Array.isArray(ip) ? ip[0] : ip;
    if (rateLimiter.isRateLimited(ipStr)) {
      return res.status(429).setHeader('Retry-After', '1').json({
        error: 'Too many requests',
        code: 'RATE_LIMITED',
      });
    }

    // CORS check
    const origin = req.headers.origin;
    if (!isAllowedOrigin(origin)) {
      return res.status(403).json({
        error: 'Forbidden origin',
        code: 'FORBIDDEN_ORIGIN',
      });
    }

    // Validate request body
    const { accessToken, productId, siteId } = req.body as VerifyRequest;
    if (!accessToken || !productId || !siteId) {
      return res.status(400).json({
        error: 'Missing required fields: accessToken, productId, siteId',
        code: 'MISSING_FIELDS',
      });
    }

    // Get user ID from access token (decode or fetch from Whop)
    let userId: string;
    try {
      const userProfile = await whopRequest<WhopUserResponse>(
        `${process.env.WHOP_API_BASE_URL}/api/v1/me`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      userId = userProfile.id;
    } catch (error) {
      const isAuthError =
        error instanceof Error &&
        (error.message.includes('401') || error.message.includes('403'));
      if (isAuthError) {
        return res.status(401).json({
          error: 'invalid_token',
          code: 'INVALID_TOKEN',
        });
      }
      throw error;
    }

    // Check cache first
    const cached = await getCachedAccess(userId, productId);
    if (cached) {
      // Log attempt from cache
      await logAccessAttempt({
        user_id: userId,
        product_id: productId,
        site_id: siteId,
        had_access: cached.has_access,
        reason: cached.has_access ? undefined : 'cached_decision',
        ip_address: req.headers['x-forwarded-for'] as string,
        user_agent: req.headers['user-agent'] as string,
      });

      return res.status(200).json({
        hasAccess: cached.has_access,
        membership: cached.membership_data,
      });
    }

    // No cache, verify with Whop API
    let hasAccess = false;
    let membership: any = null;
    let reason: any = null;

    try {
      const membershipsResponse = await whopRequest<WhopMembershipsResponse>(
        `${process.env.WHOP_API_BASE_URL}/api/v1/me/memberships`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      const now = Date.now();
      const validMembership = membershipsResponse.data.find((m) => {
        if (m.product_id !== productId) return false;
        if (m.status !== 'active' && m.status !== 'trialing') return false;
        if (m.expires_at) {
          const expiresAt = new Date(m.expires_at).getTime();
          if (expiresAt <= now) return false;
        }
        return true;
      });

      if (validMembership) {
        hasAccess = true;
        membership = {
          id: validMembership.id,
          productId: validMembership.product_id,
          status: validMembership.status,
          expiresAt: validMembership.expires_at,
          plan: validMembership.plan,
        };
      } else {
        // Determine reason
        const anyMembership = membershipsResponse.data.find(
          (m) => m.product_id === productId
        );
        if (anyMembership) {
          if (anyMembership.status === 'expired') reason = 'expired';
          else if (anyMembership.status === 'cancelled') reason = 'cancelled';
          else if (anyMembership.expires_at && new Date(anyMembership.expires_at).getTime() <= now) reason = 'expired';
        } else {
          reason = 'no_membership';
        }
      }
    } catch (error) {
      // Fail open - better UX
      console.warn(
        '[Verify] Whop API unavailable, failing open:',
        error instanceof Error ? error.message : error
      );
      hasAccess = true;
    }

    // Cache the result
    await cacheAccess(userId, productId, hasAccess, membership);

    // Log the attempt
    await logAccessAttempt({
      user_id: userId,
      product_id: productId,
      site_id: siteId,
      had_access: hasAccess,
      reason,
      ip_address: req.headers['x-forwarded-for'] as string,
      user_agent: req.headers['user-agent'] as string,
    });

    return res.status(200).json({
      hasAccess,
      membership,
      reason,
    });
  } catch (error) {
    console.error('[Verify] Unexpected error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}
