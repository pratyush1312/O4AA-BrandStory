# Okta for AI Agents · Leadership V2

An interactive renewal story with a simulated identity and access policy. The demo uses local browser state and bundled media. No Okta tenant, API keys, database, paid generation service or server runtime is needed.

## Presenting over a network

Open [presentation mode](https://o4aa-brandstory.vercel.app/?present=1) ahead of the meeting and wait for the opening screen. This loads the selected opening tier and all 14 story packs before enabling navigation. Keep this tab open. Reloading or opening a new presenter window can require network access. The first visit transfers roughly 150–190 MB depending on viewport. No frames are recompressed.

The standard URL starts after the opening pack loads, then fetches upcoming shots in story order. On data-saver connections it loads on demand. Versioned packs can be reused across visits. If replacing any binary later, update its manifest version to the first 20 hexadecimal characters of its SHA-256 digest, then update the checksums.

## Deploy to Vercel

1. In the intended Vercel team, import **pratyush1312/O4AA-BrandStory** from GitHub. Use branch `main` and leave Root Directory at the repository root (`./`).
2. Keep the settings in [vercel.json](vercel.json). The framework is **Other**, the build command is `node build.mjs` and the output directory is **site**. Use Node 22 or 24. No package installation is needed.
3. Deploy and open the deployment root URL. Look for **Verified 42 files and 19 frame packs** in the build log. Check who can access the URL before sharing it.
4. Run the checks below on the preview before using it in a meeting.

**Keep the repository root as the build root.** Five large packs are stored in lossless pieces under `parts/`. The build reassembles them inside `site/media/packs/` and verifies all 3,232 indexed frames. Uploading the unbuilt site folder will leave out those packs.

## Other static hosts or local preview

From a fresh clone, run these commands at the repo root.

```sh
node build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080/ or publish the **built contents of site/** with any static host that supports files of at least 45 MB. The Python server is only for local testing. Preserve paths, filenames and bytes. Serve .mjs and .js as JavaScript, .css as text/css and .bin as application/octet-stream. Return real 404s for missing files. Disable SPA rewrites, HTML injection and automatic media conversion. Revalidate stable filenames when deploying updates.

## Check a deployment

With Node 22 or 24, from the matching checkout, run the following once with the actual canonical preview URL and a trailing slash.

```sh
node build.mjs https://your-preview.example/
```

This downloads approximately 228 MiB and compares every published file with the approved checksums. It also checks script and CSS MIME types. It fails on redirects, login pages or modified HTML. For access-protected deployments, keep protection enabled and test in an authorized browser instead.

- Try a fresh desktop tab and a phone. Let the opening finish loading. Test forward and reverse scrolling, the moment picker and presenter view.
- Create Aria, discover the evidence and print the receipt. Continue through registration, Gateway and delegated pricing. Confirm that the required clicks still stop scrolling.
- Watch the quote handoff and handshake. “What if Aria goes too far?” should appear once before the audit trail. Inspect the export, activate the kill switch and retest the read. Aria should lose access while the people stay active. Confirm the closing and restart.
- Use normal forward scrolling to see the four two-second chapter introductions. Direct jumps intentionally skip them.
- Check the browser Network panel for missing resources, failed requests and unexpected HTML. A cold connection can take longer than local disk. Rehearse on the presentation network and keep the approved local copy as a fallback.

The public edition omits the private field brief. The presenter window still contains the demo prompts. All published assets can be read by visitors. Search indexing directives do not restrict access.
