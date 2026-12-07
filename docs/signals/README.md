# Quality Signals
The portal's field desk at /signals connects upstream releases to small, reproducible checks that teams can run before an upgrade. It is a selective release watch, not a scraper, endorsement, or vulnerability feed. Release names link directly to official maintainers. Checks and reference reading are authored editorial content.

- The Tuesday/Friday Pages schedule (14:23 UTC) builds a static snapshot and RSS feed. Pushes and manual builds use the same refresh.
- The allowlist is src/signals/sources.json. The fetcher requests official GitHub API endpoints with a timeout, rejects redirects, caps body size, and keeps up to three stable releases for each configured repository. Remote descriptions and markup are not copied.
- If a source cannot be validated, refresh fails before changing either file; a scheduled failure leaves the last deployed version running. The page displays the date its upstream sources were last checked, not the date every release shipped.
- No client network fetch, background process, model key, newsletter audience, or credentials are needed. The RSS subscription lives in the reader's own feed app.
- For local work, the committed snapshot builds offline. Run `npm run refresh:signals` if network access is available, `npm run test:signals` for the feed contract, and the site's usual build and SEO checks. Refresh writes src/signals/snapshot.json and public/signals.xml together after all sources succeed.
