import Redis from 'ioredis';

// ============================================
// Rental Living OS - Redis Client
// Supports both standard Redis and Upstash
// ============================================

const REDIS_URL = process.env.REDIS_URL;

// In-memory fallback for local development without Redis
class MockRedis {
  private store = new Map<string, string>();
  private timeouts = new Map<string, NodeJS.Timeout>();

  async get(key: string): Promise<string | null> {
    return this.store.get(key) || null;
  }

  async set(key: string, value: string, mode?: string, duration?: number): Promise<'OK'> {
    this.store.set(key, value);
    
    if (mode === 'EX' && duration) {
      if (this.timeouts.has(key)) clearTimeout(this.timeouts.get(key)!);
      const timeout = setTimeout(() => {
        this.store.delete(key);
        this.timeouts.delete(key);
      }, duration * 1000);
      this.timeouts.set(key, timeout);
    }
    
    return 'OK';
  }

  async del(key: string): Promise<number> {
    const existed = this.store.delete(key);
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key)!);
      this.timeouts.delete(key);
    }
    return existed ? 1 : 0;
  }

  async incr(key: string): Promise<number> {
    const current = parseInt(this.store.get(key) || '0');
    const next = current + 1;
    this.store.set(key, next.toString());
    return next;
  }

  async expire(key: string, seconds: number): Promise<number> {
    if (this.store.has(key)) {
      if (this.timeouts.has(key)) clearTimeout(this.timeouts.get(key)!);
      const timeout = setTimeout(() => {
        this.store.delete(key);
        this.timeouts.delete(key);
      }, seconds * 1000);
      this.timeouts.set(key, timeout);
      return 1;
    }
    return 0;
  }
}

export const redis = REDIS_URL 
  ? new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
    }) 
  : (new MockRedis() as unknown as Redis);

// Handle connection errors
if (REDIS_URL) {
  redis.on('error', (err) => {
    console.error('Redis connection error:', err);
  });
}
