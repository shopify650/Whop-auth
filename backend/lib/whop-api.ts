const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

export interface WhopTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export interface WhopUserResponse {
  id: string;
  username: string;
  email: string;
  avatar_url: string;
}

export interface WhopPlan {
  id: string;
  name: string;
  price: number;
  interval: string;
}

export interface WhopProduct {
  id: string;
  name: string;
  description?: string;
}

export interface WhopMembership {
  id: string;
  product_id: string;
  plan_id: string;
  status: 'active' | 'past_due' | 'cancelled' | 'expired' | 'trialing';
  expires_at: string;
  plan?: WhopPlan;
}

export interface WhopMembershipsResponse {
  data: WhopMembership[];
}

export interface WhopProductResponse {
  id: string;
  name: string;
}

/**
 * Helper function to wait for a given number of milliseconds
 * @param {number} ms Milliseconds to wait
 */
function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Makes a request to Whop API with exponential backoff retries
 * @param {string} url Whop API URL
 * @param {RequestInit} options Fetch options
 * @returns {Promise<T>} Parsed JSON response
 */
export async function whopRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[WhopAPI] Request attempt ${attempt}/${MAX_RETRIES}: ${options.method || 'GET'} ${url}`);
      
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Whop API error: ${response.status} - ${errorText}`);
      }

      return await response.json() as T;
    } catch (error) {
      lastError = error as Error;
      console.warn(`[WhopAPI] Request failed (attempt ${attempt}/${MAX_RETRIES}):`, lastError.message);
      
      if (attempt < MAX_RETRIES) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1);
        console.log(`[WhopAPI] Retrying in ${delay}ms...`);
        await wait(delay);
      }
    }
  }

  throw lastError || new Error('Unknown error occurred during Whop API request');
}

/**
 * Fetches a single product from Whop API
 * @param productId Whop product ID
 * @param apiKey Whop API key
 */
export async function fetchWhopProduct(productId: string, apiKey: string): Promise<WhopProductResponse> {
  return whopRequest<WhopProductResponse>(
    `${process.env.WHOP_API_BASE_URL}/api/v1/products/${productId}`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    }
  );
}

/**
 * Verifies user membership for a specific product
 * @param accessToken User's Whop access token
 * @param productId Whop product ID
 */
export async function verifyMembership(
  accessToken: string,
  productId: string
): Promise<{ hasAccess: boolean; membership?: WhopMembership }> {
  try {
    const membershipsResponse = await whopRequest<WhopMembershipsResponse>(
      `${process.env.WHOP_API_BASE_URL}/api/v1/me/memberships`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const now = Date.now();
    const validMembership = membershipsResponse.data.find((membership) => {
      if (membership.product_id !== productId) return false;
      if (membership.status !== 'active' && membership.status !== 'trialing') return false;
      if (membership.expires_at) {
        const expiresAt = new Date(membership.expires_at).getTime();
        if (expiresAt <= now) return false;
      }
      return true;
    });

    if (validMembership) {
      return { hasAccess: true, membership: validMembership };
    }

    // Find the membership to determine the reason
    const anyMembership = membershipsResponse.data.find((m) => m.product_id === productId);
    if (anyMembership) {
      return { hasAccess: false };
    }

    return { hasAccess: false };
  } catch (error) {
    throw error;
  }
}
