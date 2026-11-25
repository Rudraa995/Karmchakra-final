"""A small, free, in-memory rate limiter (no extra package needed).

It limits how many times one visitor (by IP address) or one user may call an endpoint in a
time window. This slows down password guessing and spam uploads.

Limits of this simple version (fine for a college project):
  * The counters live in memory, so they reset when the server restarts.
  * If you run several server processes, each process counts separately.
  * Behind a proxy/load balancer every visitor may look like the same IP.
For a real production system, use a shared store such as Redis.

To switch it off while testing, set the environment variable RATE_LIMIT_DISABLED=1.
"""
import os
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request


class RateLimiter:
    def __init__(self, name: str, max_calls: int, window_seconds: int):
        self.name = name
        self.max_calls = max_calls
        self.window = window_seconds
        self._hits = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        """Count one call for `key`. Raise HTTP 429 if the limit is exceeded."""
        if os.getenv("RATE_LIMIT_DISABLED") == "1":
            return
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] >= self.window:
                hits.popleft()
            if len(hits) >= self.max_calls:
                retry_after = max(1, int(self.window - (now - hits[0])) + 1)
                raise HTTPException(
                    status_code=429,
                    detail=f"Too many requests. Please try again in {retry_after} seconds.",
                    headers={"Retry-After": str(retry_after)},
                )
            hits.append(now)
            if not hits:
                del self._hits[key]

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    # Used as a FastAPI dependency: limits by the visitor's IP address.
    def __call__(self, request: Request) -> None:
        ip = request.client.host if request.client else "unknown"
        self.check(f"ip:{ip}")


# ---- The limits (change the numbers here if needed) ----
login_limiter = RateLimiter("login", max_calls=10, window_seconds=60)           # 10 logins / minute / IP
register_limiter = RateLimiter("register", max_calls=10, window_seconds=3600)    # 10 sign-ups / hour / IP
tree_submit_limiter = RateLimiter("tree_submit", max_calls=20, window_seconds=600)  # 20 trees / 10 min / user
