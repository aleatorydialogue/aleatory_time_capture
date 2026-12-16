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

## Homepage portrait and unlisted capture review

The homepage uses the two approved playroom WebPs at `/portraits/playroom-960.webp` and `/portraits/playroom-1536.webp` on the forms host. These public read-only paths refer to the same private R2 objects as the original review. Anyone can view and save the published images. The site caches them for ten minutes. The public routes pin the approved files by digest, so a new review does not automatically change the published artwork.

For the next capture, publish only approved renders. Verify the replacement paths before changing the homepage, then remove the old public routes. Keep the original files in R2 while either page still needs them.

The unlinked `/review/` page needs the complete review link. Its fragment stays in the browser and authorizes one of two rendered WebP images through the website media service. The page is marked noindex and the application form is disabled. Anyone with the complete link can view and save the image. Do not post the link in the repository.

The site publisher can PUT only the two approved image digests to `/review/960.webp` and `/review/1536.webp` on the forms host using the existing media upload credential. Portraits stay in the private R2 bucket outside Git. To retire the review, remove its page and protected routes without removing shared components or published images. Use authenticated DELETE only when neither page needs the objects, before retiring their upload paths. No application settings or Field Notes videos need to change.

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
