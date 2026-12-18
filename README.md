# Okta for AI Agents · Partner Edition V3.0

Use branch `partner-v3.0` for a separate preview. Leadership V2 remains on `main`. This demo runs a fictional renewal simulation in the browser and needs no live tenant, API keys or database.

## Present the renewal

Guided playback is the default. Scroll once, swipe, select Play the renewal or press → to start. Playback continues across chapter boundaries until a decision button appears or the closing finishes. Space pauses playback. Use the blue decision buttons at stops. Share only the customer tab. Open Presenter view for live notes and a printable 15-scene script.

Jump to moment → Playback switches between Guided and Explore. Use `/?mode=explore` for V2.3-style scrubbing. Reduced-motion users start in Explore unless they select Guided or use `/?mode=guided`. The preload flag `present=1` works independently.

## Choose the link

- **Standard preview** shows the full-screen Okta loader until the campus is ready. Scrolling starts once the opening buffer is ready. The remaining footage downloads in the background in story order.
- **Meeting preview** uses `/?present=1`. Wait for the opening prompt before presenting. All the selected footage is then available in this tab without network access. Open the presenter window before disconnecting. A new tab or refresh may still require connectivity.

A complete first visit transfers about 118 MB on a phone, 130 MB on a typical desktop or 153 MB on a wide display. Browser storage can reuse the exact media on later visits. On shared devices, private browsing, storage eviction or restricted browser settings may require another download. Use meeting mode on slow connections or for fast jumps.

## Deploy a separate Vercel preview

1. Use the repository root of `pratyush1312/O4AA-BrandStory` on branch `partner-v3.0`. Keep V2 production and its domain untouched.
2. Use Node 22 or 24. The Vercel framework is **Other**, the build command is `node build.mjs` and the output directory is **dist**. No dependency installation is required. Check that no project override points at the old site folder.
3. Check for both build results. The original 42 source files and 19 packs must pass verification. The optimized build then compares all 2,218 included WebP frames against their original bytes. It does not transcode the media.

## Local run or another static host

```sh
node build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080/ or publish the contents of `dist/` after the build. The source directory `site/` is not standalone. Serve .js and .mjs as JavaScript and .bin as application/octet-stream. Use HTTPS, preserve URLs and avoid SPA rewrites, HTML injection and automatic media conversion. Only the fingerprinted .bin files should be cached indefinitely. Keep the entry page and scripts revalidating.

## Check a deployment

With Node 22 or 24, from the matching checkout, run the following once with the actual canonical preview URL and a trailing slash.

```sh
node build.mjs https://your-preview.example/
```

This downloads approximately 176 MiB and compares every published file with the approved checksums. It also checks JavaScript MIME types. It fails on redirects, login pages or modified HTML. For access-protected deployments, keep protection enabled and test in an authorized browser instead.

- Try a fresh desktop tab and a phone. Let the opening finish loading. Test forward and reverse scrolling, the moment picker and presenter view.
- Create Aria, discover the evidence and print the receipt. Continue through registration, Gateway and delegated pricing. Confirm that the required clicks still stop scrolling.
- Watch the quote handoff and handshake. “The meeting is over. Why did Aria ask for the whole list?” should appear once before the audit trail. Inspect the export, activate the kill switch and retest the read. Aria should lose access while the people stay active. Confirm the closing and restart.
- Use normal forward scrolling to see the four two-second chapter introductions. Direct jumps intentionally skip them.
- Check the browser Network panel for missing resources, failed requests and unexpected HTML. A cold connection can take longer than local disk. Rehearse on the presentation network and keep the approved local copy as a fallback.

The public edition omits the private field brief. The presenter window still contains the demo prompts. All published assets can be read by visitors. Search indexing directives do not restrict access.
