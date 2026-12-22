package com.heroine.ev.common.security;

import com.heroine.ev.common.exception.RateLimitExceededException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
public class RateLimiterService {

    static final int MAX_BUCKETS = 10_000;
    private static final int EVICT_BATCH_LIMIT = 32;

    private static final class Bucket {
        final Deque<Long> timestamps = new ArrayDeque<>();
        volatile long lastSeenEpochSec;
    }

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final ConcurrentLinkedDeque<String> order = new ConcurrentLinkedDeque<>();
    private final Object evictLock = new Object();

    public void checkLimit(String key, int maxRequests, long windowSeconds) {
        long now = Instant.now().getEpochSecond();
        long cutoff = now - windowSeconds;

        Bucket bucket = buckets.get(key);
        if (bucket == null) {
            evictIfNeeded(now - 3600);
            Bucket fresh = new Bucket();
            fresh.lastSeenEpochSec = now;
            Bucket existing = buckets.putIfAbsent(key, fresh);
            if (existing == null) {
                order.addLast(key);
                bucket = fresh;
                if (buckets.size() > MAX_BUCKETS) {
                    evictIfNeeded(now - 3600);
                }
            } else {
                bucket = existing;
            }
        }

        synchronized (bucket) {
            bucket.lastSeenEpochSec = now;
            while (!bucket.timestamps.isEmpty() && bucket.timestamps.peekFirst() <= cutoff) {
                bucket.timestamps.pollFirst();
            }
            if (bucket.timestamps.size() >= maxRequests) {
                throw new RateLimitExceededException("Too many requests. Please wait before retrying.");
            }
            bucket.timestamps.addLast(now);
        }
    }

    private void evictIfNeeded(long staleCutoffSec) {
        synchronized (evictLock) {
            int steps = 0;
            while (buckets.size() > MAX_BUCKETS && steps < EVICT_BATCH_LIMIT) {
                steps++;
                String oldestKey = order.pollFirst();
                if (oldestKey == null) {
                    break;
                }
                Bucket candidate = buckets.get(oldestKey);
                if (candidate == null) {
                    continue;
                }
                if (candidate.lastSeenEpochSec <= staleCutoffSec || buckets.size() > MAX_BUCKETS) {
                    buckets.remove(oldestKey, candidate);
                } else {
                    order.addLast(oldestKey);
                }
            }
        }
    }

    public int bucketCountForTest() {
        return buckets.size();
    }
}
