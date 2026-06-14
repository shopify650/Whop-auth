import type { VercelRequest, VercelResponse } from '@vercel/node';
import { whopRequest } from '../../lib/whop-api';

async function handleSubscriptions(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const accessToken = authHeader.split(' ')[1];
  const whopApiBaseUrl = process.env.WHOP_API_BASE_URL || 'https://api.whop.com';
  const membershipsResponse = await whopRequest(
    `${whopApiBaseUrl}/api/v1/me/memberships`,
    { headers: { 'Authorization': `Bearer ${accessToken}` } }
  );
  const subscriptions = (membershipsResponse as any).data?.map((m: any) => ({
    id: m.id,
    status: m.status,
    expires_at: m.expires_at,
    product_id: m.product_id,
    plan: m.plan ? { id: m.plan.id, name: m.plan.name, price: m.plan.price, interval: m.plan.interval } : null
  })) || [];
  return res.status(200).json({ subscriptions });
}

async function handleInvoices(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const invoices = [
    { id: '1', date: new Date().toISOString(), description: 'Pro Plan - Monthly', amount: 29, currency: 'USD', status: 'paid', pdfUrl: '#' }
  ];
  return res.status(200).json({ invoices });
}

async function handleDownloads(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const files = [
    { id: '1', name: 'Product Guide.pdf', type: 'pdf', size: '2.4 MB', productName: 'Pro Plan', downloadUrl: '#' },
    { id: '2', name: 'Assets.zip', type: 'zip', size: '12.8 MB', productName: 'Pro Plan', downloadUrl: '#' }
  ];
  return res.status(200).json({ files });
}

async function handleCancel(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const accessToken = authHeader.split(' ')[1];
  const { membershipId, reason, acceptedRetentionOffer } = req.body;
  if (!membershipId) {
    return res.status(400).json({ error: 'Missing membershipId' });
  }
  const whopApiBaseUrl = process.env.WHOP_API_BASE_URL || 'https://api.whop.com';
  const cancelResponse = await whopRequest(
    `${whopApiBaseUrl}/api/v1/memberships/${membershipId}/cancel`,
    { method: 'POST', headers: { 'Authorization': `Bearer ${accessToken}` } }
  );
  const cancelledMembership = cancelResponse as any;
  return res.status(200).json({ cancelled: true, accessUntil: cancelledMembership.expires_at });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
    const path = url.pathname.replace(/^\/api\/portal\//, '');

    switch (path) {
      case 'subscriptions':
        return handleSubscriptions(req, res);
      case 'invoices':
        return handleInvoices(req, res);
      case 'downloads':
        return handleDownloads(req, res);
      case 'cancel':
        return handleCancel(req, res);
      default:
        return res.status(404).json({ error: 'Not found' });
    }
  } catch (err) {
    console.error('[Portal] Unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
