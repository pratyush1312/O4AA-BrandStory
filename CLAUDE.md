# Partner V3.0 preview handoff

Build the exact `partner-v3.0` branch of `pratyush1312/O4AA-BrandStory`. Leave V2 on main, the production deployment, team settings and domains untouched. Create a separate preview only. Never promote or merge without explicit approval.

Keep every other branch unchanged. Test Guided with a wheel burst, a single swipe and arrow keys. Verify each required action waits. Check Explore for continuous scrolling. Check the presenter script and its print preview.

Use the repo root, Node 22 or 24, framework Other, command `node build.mjs`, output `dist`. No dependencies, secrets or Vercel settings changes are needed. Keep the V2 source media and approved storytelling intact.

Read README.md. Check both links on the new preview and report the tested commit and URLs.

1. At the root URL, measure first campus display and scroll readiness in a fresh browser. Test the complete story, then revisit twice in the same profile. Once fully downloaded, check `window.o4aaVideoMetrics.cache` for hits and bytes downloaded. Browser storage is optional.
2. At `/?present=1`, confirm `window.o4aaOfflineReady === true` before scrolling. In a test session, disconnect after loading, run all 15 scenes and five decisions, and reconnect before reloading. Check pricing, the meeting, governance and the closing.
3. Run `node build.mjs https://your-preview.example/` against a directly accessible preview. Keep protected previews protected. Verify in an authorized browser if an authentication redirect prevents command-line verification.
