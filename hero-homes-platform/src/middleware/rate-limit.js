"use strict";

class RateLimiter {
  constructor({ windowMs = 60_000, cleanupIntervalMs = 60_000 } = {}) {
    this.windowMs = windowMs;
    this.buckets = new Map();
    this.cleanup = setInterval(() => this.prune(), cleanupIntervalMs);
    this.cleanup.unref?.();
  }
  allow(key, limit) {
    const now = Date.now();
    const recent = (this.buckets.get(key) || []).filter(
      (timestamp) => now - timestamp < this.windowMs,
    );
    if (recent.length >= limit) {
      this.buckets.set(key, recent);
      return false;
    }
    recent.push(now);
    this.buckets.set(key, recent);
    return true;
  }
  prune() {
    const now = Date.now();
    for (const [key, times] of this.buckets) {
      const recent = times.filter(
        (timestamp) => now - timestamp < this.windowMs,
      );
      recent.length ? this.buckets.set(key, recent) : this.buckets.delete(key);
    }
  }
  close() {
    clearInterval(this.cleanup);
    this.buckets.clear();
  }
}

function clientKey(req, action) {
  return `${action}:${req.socket.remoteAddress || "unknown"}`;
}
module.exports = { RateLimiter, clientKey };
