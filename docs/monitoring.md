# Monitoring step 1 — free liveness and operational signals

- GET /api/health returns only {"status":"ok"}, HTTP 200, no-store. It checks app liveness, not upstream data accuracy, Redis, USDA, or recalls.
- USDA degraded/rate-limited responses and partial/failed recall feeds emit fixed JSON events in Vercel runtime logs, at most once per event per instance per minute. No request payload, barcode, IP, secret, URL or error object is passed to the logger. Platform-managed request logs are separate.
- Check Vercel Logs for the four event names: usda_unavailable, usda_rate_limited, recalls_partial, recalls_unavailable. Hobby logs have limited retention. The scheduled GitHub Actions check below can notify the owner of failures if GitHub Actions notifications are enabled.
- Preview smoke: open /, /api/health, /about and /privacy; verify health status 200 and no-store; malformed USDA lookup returns 400; valid known product returns found or accurately states unavailable; check recall response. Do not intentionally flood the live quota or send real feedback.
- The included GitHub Actions workflow checks production liveness twice an hour. Standard GitHub-hosted runners are free for this public repository. The schedule runs only from main after launch; it may be delayed or disabled after inactivity. Verify Actions is enabled and notifications are configured after promotion. Do not bypass a protected Preview via a persistent secret or make Preview public.
- Next: verify free uptime alerts, then performance/Speed Insights and review error logs. Do not enable paid add-ons.
