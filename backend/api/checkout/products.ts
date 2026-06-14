import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest } from '../../lib/whop-api';

interface WhopPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string;
  description?: string;
  trial_period_days?: number;
}

interface WhopPlansResponse {
  data: WhopPlan[];
}

interface NormalizedPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: 'monthly' | 'yearly' | 'one_time';
  trialDays: number | null;
  features: string[];
  isActive: boolean;
  whopPlanId: string;
}

const logger = {
  debug: (...args: any[]) => console.log('[CheckoutProducts]', ...args),
  error: (...args: any[]) => console.error('[CheckoutProducts]', ...args)
};

function parseFeatures(description?: string): string[] {
  if (!description) return [];
  const lines = description.split(/\n|•/).map(l => l.trim()).filter(Boolean);
  return lines;
}

function normalizeInterval(interval: string): 'monthly' | 'yearly' | 'one_time' {
  const lower = interval.toLowerCase();
  if (lower.includes('month')) return 'monthly';
  if (lower.includes('year')) return 'yearly';
  return 'one_time';
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { companyId } = req.query;
    if (!companyId || typeof companyId !== 'string') {
      return res.status(400).json({ error: 'companyId is required' });
    }

    const whopApiKey = process.env.WHOP_API_KEY;
    if (!whopApiKey) {
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const whopApiBaseUrl = process.env.WHOP_API_BASE_URL || 'https://api.whop.com';

    // Fetch plans from Whop API
    const plansResponse = await whopRequest<WhopPlansResponse>(
      `${whopApiBaseUrl}/api/v1/plans?company_id=${companyId}`,
      {
        headers: {
          Authorization: `Bearer ${whopApiKey}`,
        },
      }
    );

    // Normalize the plans
    const plans: NormalizedPlan[] = plansResponse.data.map(plan => ({
      id: plan.id,
      name: plan.name,
      price: plan.price,
      currency: plan.currency,
      interval: normalizeInterval(plan.interval),
      trialDays: plan.trial_period_days || null,
      features: parseFeatures(plan.description),
      isActive: true,
      whopPlanId: plan.id
    }));

    return res.status(200).json({
      plans,
      cachedAt: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching products:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
