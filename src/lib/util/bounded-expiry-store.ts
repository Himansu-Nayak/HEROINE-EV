/**
 * Small bounded, TTL-aware store used for in-memory fallbacks in non-production
 * runtimes. Production persistence is always provided by PostgreSQL; these
 * stores prevent unbounded process memory growth when PostgreSQL is absent.
 */
export interface BoundedExpiryStoreOptions {
  maxEntries: number;
  defaultTtlMs?: number | null;
  /** Optional clock injection for deterministic expiry tests. */
  now?: () => number;
  /** Run a full expiry sweep every N operations (key checks still expire eagerly). */
  sweepInterval?: number;
}

interface StoredEntry<V> {
  value: V;
  expiresAt: number | null;
}

export class BoundedExpiryStore<V> {
  private readonly entries = new Map<string, StoredEntry<V>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number | null;
  private readonly nowFn: () => number;
  private readonly sweepInterval: number;
  private operationsSinceSweep = 0;

  constructor(options: BoundedExpiryStoreOptions) {
    if (!Number.isInteger(options.maxEntries) || options.maxEntries < 1) {
      throw new Error('BoundedExpiryStore maxEntries must be a positive integer');
    }
    this.maxEntries = options.maxEntries;
    this.defaultTtlMs = options.defaultTtlMs ?? null;
    this.nowFn = options.now ?? (() => Date.now());
    this.sweepInterval = Math.max(1, options.sweepInterval ?? 64);
  }

  private now(): number {
    return this.nowFn();
  }

  private maybeSweep(now: number): void {
    this.operationsSinceSweep += 1;
    if (this.operationsSinceSweep >= this.sweepInterval) {
      this.prune(now);
    }
  }

  prune(now: number = this.now()): number {
    let removed = 0;
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt !== null && entry.expiresAt <= now) {
        this.entries.delete(key);
        removed += 1;
      }
    }
    this.operationsSinceSweep = 0;
    return removed;
  }

  get(key: string): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt !== null && entry.expiresAt <= this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: V, expiresAt?: number | null): void {
    const now = this.now();
    this.maybeSweep(now);
    const resolvedExpiry =
      expiresAt !== undefined
        ? expiresAt
        : this.defaultTtlMs !== null
          ? now + this.defaultTtlMs
          : null;
    if (this.entries.has(key)) {
      this.entries.delete(key);
    }
    this.entries.set(key, { value, expiresAt: resolvedExpiry });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  delete(key: string): boolean {
    return this.entries.delete(key);
  }

  clear(): void {
    this.entries.clear();
    this.operationsSinceSweep = 0;
  }

  get size(): number {
    this.prune();
    return this.entries.size;
  }

  keys(): string[] {
    this.prune();
    return Array.from(this.entries.keys());
  }

  values(): V[] {
    this.prune();
    return Array.from(this.entries.values(), (entry) => entry.value);
  }
}
