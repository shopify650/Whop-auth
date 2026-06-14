interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private store: Map<string, RateLimitEntry>;
  private readonly MAX_REQUESTS = 1;
  private readonly WINDOW_MS = 1000; // 1 second

  constructor() {
    this.store = new Map();
  }

  /**
   * Checks if a key is rate limited
   * @param {string} key Key to check
   * @returns {boolean} True if rate limited
   */
  isRateLimited(key: string): boolean {
    const now = Date.now();
    const entry = this.store.get(key);

    if (!entry || now > entry.resetTime) {
      this.store.set(key, { count: 1, resetTime: now + this.WINDOW_MS });
      return false;
    }

    if (entry.count >= this.MAX_REQUESTS) {
      return true;
    }

    entry.count++;
    return false;
  }
}

export const rateLimiter = new RateLimiter();
