package com.heroine.ev.common.security;

import com.heroine.ev.common.exception.RateLimitExceededException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimiterService {

    private static final int MAX_BUCKETS = 10_000;
    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public void checkLimit(String key, int maxRequests, long windowSeconds) {
        long now = Instant.now().getEpochSecond();
        long cutoff = now - windowSeconds;
        if (buckets.size() > MAX_BUCKETS) {
            buckets.entrySet().removeIf(e -> {
                Deque<Long> d = e.getValue();
                synchronized (d) {
                    while (!d.isEmpty() && d.peekFirst() <= cutoff) {
                        d.pollFirst();
                    }
                    return d.isEmpty();
                }
            });
        }
        Deque<Long> deque = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() <= cutoff) {
                deque.pollFirst();
            }
            if (deque.size() >= maxRequests) {
                throw new RateLimitExceededException("Too many requests. Please wait before retrying.");
            }
            deque.addLast(now);
        }
    }
}
