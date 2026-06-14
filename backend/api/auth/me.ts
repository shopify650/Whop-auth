import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest, WhopUserResponse, WhopMembershipsResponse, WhopMembership } from '../../lib/whop-api';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
        code: 'METHOD_NOT_ALLOWED',
      });
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Missing or invalid authorization header',
        code: 'UNAUTHORIZED',
      });
    }

    const accessToken = authHeader.slice(7);

    const userProfile = await whopRequest<WhopUserResponse>(`${process.env.WHOP_API_BASE_URL}/api/v1/me`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const membershipsResponse = await whopRequest<WhopMembershipsResponse>(`${process.env.WHOP_API_BASE_URL}/api/v1/me/memberships`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const activeMemberships = membershipsResponse.data.filter(m => m.status === 'active');
    const purchasedProducts = [...new Set(activeMemberships.map(m => m.product_id))];

    return res.status(200).json({
      success: true,
      data: {
        userId: userProfile.id,
        username: userProfile.username,
        email: userProfile.email,
        avatar: userProfile.avatar_url,
        purchasedProducts,
        activeMemberships,
      },
    });
  } catch (error) {
    console.error('[Me] Unexpected error:', error);
    
    const isAuthError = error instanceof Error && 
      (error.message.includes('401') || error.message.includes('403'));
    
    if (isAuthError) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}
