# Deployment handoff

This is the approved Leadership V2 demo. Preserve the audience experience, including the footage, decision gates, chapter timing, stage order and final state. No framework conversion or new generation is needed.

- Work from the repository root on main. Use Node 22 or 24 and run `node build.mjs`. No dependencies or credentials are needed for the build.
- Use the Vercel team selected by the operator. Import the GitHub repo at the root. Keep vercel.json, framework Other, build command node build.mjs and output site. Keep existing team access controls. Do not change DNS or promote a preview without authorization.
- For another provider, build first, then publish only site/. Keep relative URLs, correct MIME types and exact binary content. Do not commit generated copies of the split packs.
- Follow README.md for acceptance testing. On a directly accessible preview, run `node build.mjs https://your-preview.example/` with the canonical URL. If a hash fails, check the revision, missing pieces, redirect rules, caching and response transformations before touching any source. Never regenerate checksums to bypass a failure.
- Report the tested URL, branch, commit and any checks that could not run.

## Meeting link and playback checks

Use the existing o4aa-brandstory project for updates. Deploy the latest main containing e2c5299 when authorized. Redeploying an older build will leave the old player in place.

1. Return the full **meeting link** first. For production use https://o4aa-brandstory.vercel.app/?present=1 and for a different deployment append `?present=1` to its root URL. Keep the query string through redirects. The bare URL loads later scenes in the background. No Vercel environment variable is needed.
2. Verify the deployed revision with the README checks. Open the meeting link in a fresh tab. After the opening loads, look for “Preparing presentation” and wait for the opening screen. Before scrolling, confirm `window.o4aaVideoMetrics?.prepared === true` in the browser console. A page that merely opens is insufficient because earlier versions ignore the query parameter.
3. Keep this tab open. In a separate test session, after preparation finishes, switch the browser offline and run the entire story without reloading. Check the pricing transition and the kill switch. Restore network access afterward. Report the exact tested meeting link, commit and outcome. Distinguish unverified deployments from successful tests.
