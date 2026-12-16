# Deployment handoff

This is the approved Leadership V2 demo. Preserve the audience experience, including the footage, decision gates, chapter timing, stage order and final state. No framework conversion or new generation is needed.

- Work from the repository root on main. Use Node 22 or 24 and run `node build.mjs`. No dependencies or credentials are needed for the build.
- Use the Vercel team selected by the operator. Import the GitHub repo at the root. Keep vercel.json, framework Other, build command node build.mjs and output site. Keep existing team access controls. Do not change DNS or promote a preview without authorization.
- For another provider, build first, then publish only site/. Keep relative URLs, correct MIME types and exact binary content. Do not commit generated copies of the split packs.
- Follow README.md for acceptance testing. On a directly accessible preview, run `node build.mjs https://your-preview.example/` with the canonical URL. If a hash fails, check the revision, missing pieces, redirect rules, caching and response transformations before touching any source. Never regenerate checksums to bypass a failure.
- Report the tested URL, branch, commit and any checks that could not run.
