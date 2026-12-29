# Deployment and domain setup

The static site and application endpoint are separate deployments:

- `rememberingpresence.com` — Astro on GitHub Pages
- `forms.rememberingpresence.com` — Cloudflare Worker

## GitHub Pages

1. In the GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Under **Custom domain**, enter `rememberingpresence.com` and save it before changing DNS.
4. In Cloudflare DNS, remove any conflicting placeholder records for the apex and add four `A` records with name `@`:
   - `185.199.108.153`
   - `185.199.109.153`
   - `185.199.110.153`
   - `185.199.111.153`
5. Set these records to **DNS only** while GitHub provisions the site certificate.
6. Add a `CNAME` record named `www` targeting `aleatorydialogue.github.io`, also initially **DNS only**.
7. After DNS resolves and GitHub enables the option, select **Enforce HTTPS**.

Do not add a wildcard DNS record. DNS and TLS provisioning can take time.

## Interactive example

The Pages workflow runs `bash scripts/stage-balloon.sh` before the Astro build. Run it locally from the repository root before previewing the scene. The script retrieves the approved living room release and checks every file before staging it. A missing or changed file stops the deployment. The site serves these files from its own domain. No application endpoint deployment is needed. See [the viewer integration guide](../../public/splat-viewer/INTEGRATION.md) for testing and rollback.

## Homepage portrait and unlisted capture review

The public homepage uses two approved autumn portraits at `/portraits/autumn-960.webp` and `/portraits/autumn-1536.webp` on the forms host. These read-only routes are pinned to the exact rendered WebPs. Anyone can view and save them. They are cached for ten minutes. The playroom film and private review keep their original subjects. The interactive example shows a separate living room balloon toss.

The unlinked `/review/` page uses the playroom portrait. Its fragment authorizes image reads from `/review/960.webp` and `/review/1536.webp` on the forms host. The review is marked noindex and the application form is disabled. Do not post the link in the repository.

The site publisher uses authenticated PUT and DELETE on the existing review paths for the playroom or on `/review/autumn-960.webp` and `/review/autumn-1536.webp` for the autumn portrait. Only approved image digests can be stored. Keep portraits in the private R2 bucket outside Git. To replace a portrait, verify its new public URLs before switching the homepage. Retire old public routes after the page update and keep the underlying files while any page still needs them.

## Resend email setup

Cloudflare's outbound Email Service currently requires the Workers paid plan. The v0 Worker therefore uses Resend's free transactional-email API.

1. Create a free Resend account.
2. Add `send.rememberingpresence.com` as a sending domain.
3. Add the DNS records Resend provides to the `rememberingpresence.com` zone in Cloudflare. Keep this sending subdomain separate from the GitHub Pages records and future inbound-email routing.
4. Wait until Resend reports the domain as verified.
5. Create a Resend API key restricted to sending access and copy it once.

The Worker sends from `applications@send.rememberingpresence.com` to `aleatorydialogue@gmail.com`. It sets the applicant's address as Reply-To. Resend's current free plan allows 3,000 emails per month and 100 per day, with 30-day data retention.

Cloudflare Email Routing can separately forward `hello@rememberingpresence.com` to Gmail when desired; it is not required for application delivery.

## Worker deployment credentials

1. In Cloudflare, copy the **Account ID** for the account holding the domain.
2. Create a narrowly scoped API token using the **Edit Cloudflare Workers** template, limited to this account and the `rememberingpresence.com` zone.
3. In GitHub, open **Settings → Secrets and variables → Actions** and add repository secrets:
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_API_TOKEN`
   - `RESEND_API_KEY`
4. Open **Actions → Deploy application Worker → Run workflow**.
5. Confirm `https://forms.rememberingpresence.com/health` returns JSON with `"ok": true`.

The Worker configuration creates the `forms.rememberingpresence.com` custom domain. Do not create a competing DNS record for `forms` manually.

## End-to-end verification

1. Visit `https://rememberingpresence.com` in a private browser window.
2. Confirm the form button is enabled.
3. Submit a clearly labeled test application.
4. Confirm the page returns to the form with a success message.
5. Confirm the message arrives at `aleatorydialogue@gmail.com` and that Reply targets the applicant address.
6. Delete the test message when finished.

The site deployment workflow runs automatically on `main`. The Worker workflow remains manual so ordinary content changes cannot redeploy the intake system unexpectedly.

## Unlisted long replay

The Balloons replay in `public/replay/balloons/` has no navigation entry and asks crawlers to skip it. Anyone with the URL can play and download it. For a phone demonstration, `?review&t=23` starts when the blue and pink balloons are both visible. The first section still loads to initialize playback. The viewer's `?review` option starts with the controls guide closed.

Run `bash scripts/stage-replay.sh` before the site build for a local copy of the player. Pages stages only the verified viewer bundle and notices for this replay. The page policy pins the viewer's inline `event.stopPropagation()` listener by hash. The browser fetches scene data directly from the site media Worker on Play. Cross-origin access is configured for the production origin.

Deploy the Worker and verify the files before publishing a new replay page. The active allowlist in `worker/src/replay-files-v2.json` pins the exact public files in the balloons-v2 namespace. Version 2 streams 25 sections and one shared room. It requires the matching viewer and decoder. Keep the original allowlist and balloons-v1 assets for rollback. Revert the Pages switch alone and run the original staging script to recover the prior page. To verify rollback, check the original hashes and confirm that the page requests only v1 media. Keep original captures, generated payloads and publisher credentials out of Git. To retire the replay, remove the replay staging step and page and deploy Pages, then remove the corresponding media route and deploy the Worker separately. Readers may retain cached files for ten minutes or save their own copies.

## Unlinked dance playback

The dance player uses the same delivery split as Balloons. Pages serves only the authored HTML. The existing Worker exposes a second set of immutable approved derivatives from the private media bucket. The Worker checks the exact filename, byte length, media type and SHA-256 on upload. It serves only the pinned objects. All media responses and the page request exclusion from search. No navigation or sitemap entry points to the page. **Anyone who finds the URL can download the scene.** The path is visible in this public repository. This workflow is only for the approved public example.

Use a sealed site directory outside this checkout. Review the derivatives and publication scope first. Keep camera originals, private receipts, builds, credential files and browser recordings out of Git. Each of the 300 time groups in this release has a matching body and detail page. The shared room and rig load separately. The release checker verifies the complete 4,491-frame clock and the hashes against the scene index before creating the Worker pins. Repeating the upload skips objects already present and verifies their public bytes. A different release needs its own namespace. Do not reuse a published namespace.

On the publishing machine use Node 24, Python 3.10 or later with Requests and the existing GitHub CLI sign-in. The publisher uses the existing local Field Notes credential for authenticated writes to the forms host. Keep credentials off the command line. Run from the repository root with `SITE` set to the absolute sealed directory.

```sh
python3 scripts/dance_replay.py prepare "$SITE"
python3 scripts/dance_replay.py check "$SITE"
python3 -B scripts/test_dance_replay.py
npm ci
(cd worker && npm ci && npm test)
bash scripts/stage-balloon.sh
bash scripts/stage-replay.sh
npm run check
PUBLIC_APPLICATION_FORM_ENDPOINT=https://forms.rememberingpresence.com/apply npm run build
```

Commit the reviewed source, the generated Worker allowlist and the corresponding page. Check the diff for unwanted files before pushing the release branch. Deploy the Worker from that exact revision. Wait for its successful workflow result before uploading the media. The uploader probes with settings, checks all dependencies and sends the scene index last. It reads every file back and checks length, digest, media type, crawler exclusion and production CORS. Use `verify` in place of `upload` for a read-only recheck.

```sh
BRANCH=site/dance-web-20261229
git push origin HEAD:refs/heads/"$BRANCH"
gh workflow run deploy-worker.yml --ref "$BRANCH"
gh run list --workflow deploy-worker.yml --branch "$BRANCH" --limit 1
gh run watch "$WORKER_RUN_ID" --exit-status
python3 scripts/dance_replay.py upload "$SITE"
```

Check that production has not advanced independently. Use a fast-forward push to main and wait for the Pages workflow. Check the HTTPS page and media on both phone and desktop, including seeking to the final seconds, returning to the beginning and moving behind the performer. Verify the homepage and both Balloons routes still work.

```sh
git push origin HEAD:refs/heads/main
gh run list --workflow deploy-pages.yml --branch main --limit 1
gh run watch "$PAGES_RUN_ID" --exit-status
```

For an ordinary rollback, revert only the dance release on main, deploy Pages and then dispatch the Worker workflow on the reverted source. For an urgent withdrawal, disable the Worker namespace first. The previous Pages revision was `fe7d6c1` and its Worker source matches the deployed Worker revision `e015c25`. Avoid redeploying old intake code over subsequent changes. Verify the dance routes no longer return content, the application endpoint is healthy and both previous releases are unaffected. Cached files may persist for ten minutes and visitors may keep copies. Keep the file inventory for separately authorized storage retirement.
