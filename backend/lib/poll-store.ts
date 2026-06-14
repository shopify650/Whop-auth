import { getSupabaseClient } from './supabase';

interface BaseStoredData {
  storedAt: number;
  readKey: string;
}

export interface OAuthStateData extends BaseStoredData {
  codeVerifier: string;
  state: string;
}

export interface TokenData extends BaseStoredData {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  whopUserId: string;
  userProfile: {
    id: string;
    username: string;
    email: string;
    avatar_url: string;
  };
  memberships: Array<{
    id: string;
    product_id: string;
    plan_id: string;
    status: 'active' | 'past_due' | 'cancelled' | 'expired' | 'trialing';
    expires_at: string;
  }>;
}

type StoredDataType = OAuthStateData | TokenData;

class PollStore {
  private readonly DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes

  /**
   * Stores data in the database
   * @param {string} key Unique key to store data under
   * @param {StoredDataType} data Data to store
   * @param {number} [ttlMs] Time to live in milliseconds (default: 10 minutes)
   */
  async store(key: string, data: StoredDataType, ttlMs?: number): Promise<void> {
    const ttl = ttlMs || this.DEFAULT_TTL_MS;
    const expiresAt = new Date(Date.now() + ttl);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('poll_store')
        .upsert({
          key,
          data,
          expires_at: expiresAt.toISOString()
        });
      
      if (error) {
        console.error(`[PollStore] Supabase upsert error:`, error);
      } else {
        console.log(`[PollStore] Stored data in Supabase for key: ${key}, expires at: ${expiresAt.toISOString()}`);
      }
    } catch (error) {
      console.error(`[PollStore] Failed to store data for key ${key}:`, error);
    }
  }

  /**
   * Retrieves and deletes data from the database (one-time read)
   * @param {string} key Key to retrieve data for
   * @returns {Promise<StoredDataType | null>} Stored data or null if not found/expired
   */
  async retrieve(key: string): Promise<StoredDataType | null> {
    try {
      const supabase = getSupabaseClient();
      const { data: record, error } = await supabase
        .from('poll_store')
        .select('*')
        .eq('key', key)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (error) {
        console.error(`[PollStore] Supabase retrieve error:`, error);
        return null;
      }

      if (!record) {
        console.log(`[PollStore] No data found in Supabase for key: ${key}`);
        return null;
      }

      // One-time read: delete after retrieving
      const { error: deleteError } = await supabase
        .from('poll_store')
        .delete()
        .eq('key', key);

      if (deleteError) {
        console.error(`[PollStore] Supabase delete error:`, deleteError);
      }

      console.log(`[PollStore] Retrieved and deleted data from Supabase for key: ${key}`);
      return record.data as StoredDataType;
    } catch (error) {
      console.error(`[PollStore] Failed to retrieve data for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Peeks at data without deleting it (for testing/debugging only)
   * @param {string} key Key to peek at
   * @returns {Promise<StoredDataType | null>} Data or null
   */
  async peek(key: string): Promise<StoredDataType | null> {
    try {
      const supabase = getSupabaseClient();
      const { data: record, error } = await supabase
        .from('poll_store')
        .select('*')
        .eq('key', key)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (error || !record) {
        return null;
      }
      return record.data as StoredDataType;
    } catch (error) {
      console.error(`[PollStore] Failed to peek data for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Destroys the store (No-op since using DB)
   */
  destroy(): void {}
}

// Singleton instance
export const pollStore = new PollStore();
