import { createClient } from '@supabase/supabase-js';

// Supabase client helper for WhopAuth backend
// Uses Supabase JS SDK with service role for server-side operations

let supabaseClient: any = null;

/**
 * Lazy-initialized Supabase service role client
 * @returns Supabase client instance
 */
export function getSupabaseClient() {
  if (supabaseClient) {
    return supabaseClient;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables');
  }

  supabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  return supabaseClient;
}

export interface GatingRule {
  id: string;
  site_id: string;
  layer_id?: string;
  layer_name?: string;
  page_id?: string;
  page_name?: string;
  product_id: string;
  product_name?: string;
  redirect_url: string;
  gating_type: 'section' | 'page' | 'global';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccessCacheEntry {
  user_id: string;
  product_id: string;
  has_access: boolean;
  verified_at: string;
  expires_at: string;
  membership_data: any;
}

export interface AccessAuditLogEntry {
  id?: string;
  user_id?: string;
  product_id: string;
  site_id: string;
  had_access: boolean;
  reason?: string;
  ip_address?: string;
  user_agent?: string;
  created_at?: string;
}

/**
 * Gets cached access verification if it exists and is not expired
 * @param userId User ID
 * @param productId Product ID
 */
export async function getCachedAccess(userId: string, productId: string): Promise<AccessCacheEntry | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('access_cache')
    .select('*')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

/**
 * Caches access verification result for 60 seconds
 * @param userId User ID
 * @param productId Product ID
 * @param hasAccess Whether user has access
 * @param membershipData Membership data if available
 */
export async function cacheAccess(
  userId: string,
  productId: string,
  hasAccess: boolean,
  membershipData: any = null
): Promise<void> {
  const supabase = getSupabaseClient();
  const expiresAt = new Date(Date.now() + 60 * 1000); // 60 seconds

  const { error } = await supabase
    .from('access_cache')
    .upsert({
      user_id: userId,
      product_id: productId,
      has_access: hasAccess,
      verified_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
      membership_data: membershipData,
    }, {
      onConflict: 'user_id,product_id'
    });

  if (error) {
    console.error('[Supabase] Failed to cache access:', error);
  }
}

/**
 * Logs access attempt to audit log
 * @param entry Audit log entry
 */
export async function logAccessAttempt(entry: AccessAuditLogEntry): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('access_audit_log')
    .insert([entry]);

  if (error) {
    console.error('[Supabase] Failed to log access attempt:', error);
  }
}

/**
 * Gets all gating rules for a site
 * @param siteId Site ID
 */
export async function getGatingRules(siteId: string): Promise<GatingRule[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('gating_rules')
    .select('*')
    .eq('site_id', siteId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data || [];
}

/**
 * Creates a new gating rule
 * @param rule Rule data
 */
export async function createGatingRule(rule: Omit<GatingRule, 'id' | 'created_at' | 'updated_at'>): Promise<GatingRule> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('gating_rules')
    .insert([rule])
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Updates an existing gating rule
 * @param id Rule ID
 * @param updates Updated fields
 */
export async function updateGatingRule(
  id: string,
  updates: Partial<Omit<GatingRule, 'id' | 'created_at' | 'updated_at'>>
): Promise<GatingRule> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('gating_rules')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Deletes a gating rule
 * @param id Rule ID
 */
export async function deleteGatingRule(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('gating_rules')
    .delete()
    .eq('id', id);

  if (error) {
    throw error;
  }
}
