import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchWhopProduct } from '../../lib/whop-api';
import {
  getGatingRules,
  createGatingRule,
  updateGatingRule,
  deleteGatingRule,
  GatingRule,
} from '../../lib/supabase';

/**
 * Rules CRUD endpoint: Manages gating rules for sites
 *
 * @param req Vercel request
 * @param res Vercel response
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    // Handle different HTTP methods
    switch (req.method) {
      case 'GET':
        return handleGet(req, res);
      case 'POST':
        return handlePost(req, res);
      case 'PUT':
        return handlePut(req, res);
      case 'DELETE':
        return handleDelete(req, res);
      default:
        return res.status(405).json({
          success: false,
          error: 'Method not allowed',
          code: 'METHOD_NOT_ALLOWED',
        });
    }
  } catch (error) {
    console.error('[Rules] Unexpected error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  }
}

/**
 * Handle GET requests - Fetch all rules for a site
 */
async function handleGet(req: VercelRequest, res: VercelResponse) {
  const { siteId } = req.query;
  if (!siteId || typeof siteId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid siteId query parameter',
      code: 'MISSING_SITE_ID',
    });
  }

  const rules = await getGatingRules(siteId);
  return res.status(200).json({
    success: true,
    data: rules,
  });
}

/**
 * Handle POST requests - Create a new gating rule
 */
async function handlePost(req: VercelRequest, res: VercelResponse) {
  const {
    site_id,
    layer_id,
    layer_name,
    page_id,
    page_name,
    product_id,
    redirect_url,
    gating_type,
    is_active,
  } = req.body;

  if (!site_id || !product_id || !redirect_url || !gating_type) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields',
      code: 'MISSING_FIELDS',
    });
  }

  // Fetch product name from Whop
  let product_name: string | undefined;
  try {
    const whopApiKey = process.env.WHOP_API_KEY;
    if (!whopApiKey) {
      console.warn('[Rules] WHOP_API_KEY not set, skipping product name fetch');
    } else {
      const product = await fetchWhopProduct(product_id, whopApiKey);
      product_name = product.name;
    }
  } catch (error) {
    console.warn('[Rules] Failed to fetch product name from Whop:', error);
  }

  const newRule = await createGatingRule({
    site_id,
    layer_id,
    layer_name,
    page_id,
    page_name,
    product_id,
    product_name,
    redirect_url,
    gating_type: gating_type as 'section' | 'page' | 'global',
    is_active: is_active !== false,
  });

  return res.status(201).json({
    success: true,
    data: newRule,
  });
}

/**
 * Handle PUT requests - Update an existing rule
 */
async function handlePut(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid id query parameter',
      code: 'MISSING_RULE_ID',
    });
  }

  const updates = req.body;

  // If product_id is being updated, fetch new product name
  if (updates.product_id) {
    try {
      const whopApiKey = process.env.WHOP_API_KEY;
      if (whopApiKey) {
        const product = await fetchWhopProduct(updates.product_id, whopApiKey);
        updates.product_name = product.name;
      }
    } catch (error) {
      console.warn('[Rules] Failed to fetch product name from Whop:', error);
    }
  }

  const updatedRule = await updateGatingRule(id, updates);
  return res.status(200).json({
    success: true,
    data: updatedRule,
  });
}

/**
 * Handle DELETE requests - Delete a rule
 */
async function handleDelete(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid id query parameter',
      code: 'MISSING_RULE_ID',
    });
  }

  await deleteGatingRule(id);
  return res.status(200).json({
    success: true,
  });
}
