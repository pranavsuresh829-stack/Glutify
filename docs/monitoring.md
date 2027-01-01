# Monitoring step 1 — free liveness and operational signals

- GET /api/health returns only {"status":"ok"}, HTTP 200, no-store. It checks app liveness, not upstream data accuracy, Redis, USDA, or recalls.
- USDA degraded/rate-limited responses and partial/failed recall feeds emit fixed JSON events in Vercel runtime logs, at most once per event per instance per minute. No request payload, barcode, IP, secret, URL or error object is passed to the logger. Platform-managed request logs are separate.
- Check Vercel Logs for the four event names: usda_unavailable, usda_rate_limited, recalls_partial, recalls_unavailable. Hobby logs have limited retention. The scheduled GitHub Actions check below can notify the owner of failures if GitHub Actions notifications are enabled.
- Preview smoke: open /, /api/health, /about and /privacy; verify health status 200 and no-store; malformed USDA lookup returns 400; valid known product returns found or accurately states unavailable; check recall response. Do not intentionally flood the live quota or send real feedback.
- The included GitHub Actions workflow checks production liveness twice an hour. Standard GitHub-hosted runners are free for this public repository. The schedule runs only from main after launch; it may be delayed or disabled after inactivity. Verify Actions is enabled and notifications are configured after promotion. Do not bypass a protected Preview via a persistent secret or make Preview public.
- Next: verify free uptime alerts, then performance/Speed Insights and review error logs. Do not enable paid add-ons.

## Step 2 — Speed Insights (free)

- Pinned official @vercel/speed-insights 2.1.1; no paid plan or add-on. Vercel's standard free allocation is 10,000 events per team over a rolling 30 days; when exhausted, collection pauses rather than charging overages.
- 25% sampling, no soft-navigation collection, only home and About, explicit route labels, no custom events, same-origin URL allowlist with search/fragment/credentials removed. DNT/GPC prevent script injection on eligible initial pages and are checked again before sending events. Privacy notice updated.
- The React adapter receives Vercel's injected client configuration and explicit route labels, avoiding Next adapter's query-based route computation. Same-origin CSP is unchanged.
- Local browser tests mock only the SDK intake script; deployed verification checks real script availability and health. Dashboard data depends on eligible real visits; no synthetic traffic flood. Do not upgrade to Plus.
- Docs: https://vercel.com/docs/speed-insights/quickstart ; https://vercel.com/docs/speed-insights/limits-and-pricing ; https://vercel.com/docs/speed-insights/privacy-policy .
