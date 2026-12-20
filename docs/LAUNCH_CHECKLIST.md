# Launch checklist: what only you can do

Everything in the repo is built and tested. These steps happen inside your own accounts, so they're yours. Do them in this order; each says where and what to enter. Nothing here has been done yet.

## 1. Fill in your details (10 minutes)

Replace these placeholders everywhere in `landing/` (search the folder):

| Placeholder | Example |
|---|---|
| `{{COMPANY_NAME}}` | Your Wyoming LLC's legal name |
| `{{COMPANY_ADDRESS}}` | Its registered address |
| `{{SUPPORT_EMAIL}}` | An inbox you check, e.g. support@yourdomain.com |
| `{{EFFECTIVE_DATE}}` | The day you publish the pages |
| `{{SITE_URL}}` (in `store/`) | Where the landing page lives |

Bundle ID / package name is set to `com.katoriapp.calories` in `mobile/app.json`. Change it now if you want your company's own prefix; it can't change after the first upload.

## 2. Put the landing page online (free)

Use Cloudflare Pages or Netlify (both free): connect the GitHub repo, set the build output folder to `landing`, no build command. Use the free `*.pages.dev` / `*.netlify.app` address or a domain you own. Apple and Google both need the privacy policy URL to work before review.

## 3. AI key and server

1. Sign in at console.anthropic.com, add billing (this is the only running cost: each scan on the default model costs a fraction of a US cent), and create an API key.
2. On your server: install Docker, copy the `server/` folder, `cp .env.example .env`, fill in `ANTHROPIC_API_KEY`, `API_DOMAIN` and (after step 6) `REVENUECAT_SECRET_KEY`.
3. Point a DNS A record for `API_DOMAIN` at the server, then run `docker compose up -d`. Check `https://API_DOMAIN/health` returns `{"ok":true}`.

## 4. App Store Connect (Apple)

1. **Agreements, Tax and Banking**: accept the Paid Apps agreement and add your US bank account and W-9 tax form for the LLC. Subscriptions don't work until this shows Active.
2. **Apps › + New App**: platform iOS, name "Katori: Indian Calorie AI", primary language English, bundle ID from step 1, SKU `katori`.
3. **Monetization › Subscriptions**: create the group "Katori Premium" with three auto-renewable products:
   - `katori_premium_yearly`: 1 year, India price ₹1,499 (let Apple fill other countries, then raise US/UK/UAE/Canada to about $29.99). Add an introductory offer: free trial, 3 days.
   - `katori_premium_monthly`: 1 month, ₹299 (about $5.99 in the US).
   - `katori_premium_yearly_offer`: 1 year, ₹749. This is the one-time discount screen.
   Give each a display name and description in English and Hindi, and a review screenshot (use `store/screenshots/raw/en-paywall.png`).
4. **Users and Access › Integrations › In-App Purchase**: generate an In-App Purchase key and download the .p8 for RevenueCat.
5. **App Privacy**: answer from `store/privacy-answers.md`. Add the privacy policy URL.
6. **App Information**: category Health & Fitness, age rating questionnaire (all "No" gives 4+), add a Hindi localization.
7. **Version page**: paste text from `store/listing-en.md` and `store/listing-hi.md`; upload `store/screenshots/appstore-iphone-6.9/` and `appstore-ipad-13/` (the app supports iPad); review notes from `store/review-notes.md`; attach the three subscriptions to the version.

## 5. Google Play Console

1. **Setup › Payments profile**: link your merchant account (US LLC and bank).
2. **Create app**: name "Katori: Indian Calorie AI", free app, declarations.
3. **Important:** if your Play developer account is a *personal* account created after November 2023, Google requires a closed test with at least 12 testers for 14 days before you can publish to production. Organization accounts (registered with a D-U-N-S number for the LLC) are exempt. Start the closed test on day one if it applies.
4. **Monetize › Subscriptions**: `katori_premium_yearly` (base plan yearly ₹1,499 with an offer "3-day free trial" for new customers), `katori_premium_monthly` (₹299), `katori_premium_yearly_offer` (₹749).
5. **App content**: privacy policy URL, Data safety from `store/privacy-answers.md`, content rating questionnaire, target audience 18+, ads: none, health apps declaration.
6. **Store listing**: text from `store/listing-*.md`; icon `store/screenshots/play-icon-512.png`; feature graphic `store/screenshots/play-feature-graphic.png`; phone screenshots `store/screenshots/play-phone/`; tablet screenshots from `appstore-ipad-13/`.
7. **Google Cloud**: create a service account with Play Console financial access so RevenueCat can read purchases (RevenueCat's guide walks through it), download its JSON key.

## 6. RevenueCat

1. Create a project with an iOS app (bundle ID, upload the .p8 key) and an Android app (package name, upload the service account JSON).
2. **Entitlements**: create `premium` and attach all six products (3 Apple, 3 Google).
3. **Offerings**:
   - `default` (mark as current): package Annual → the two `katori_premium_yearly` products; package Monthly → the two `katori_premium_monthly` products.
   - `winback`: package Annual → the two `katori_premium_yearly_offer` products.
4. **API keys**: copy the public Apple key (`appl_…`) and Google key (`goog_…`) into `mobile/.env` (see `mobile/.env.example`), and the secret key into the server's `.env`.

## 7. Build and submit with EAS (free Expo account)

```bash
cd mobile
cp .env.example .env        # fill in API URL, site URL, support email, RevenueCat keys
npx eas-cli@latest login
npx eas-cli@latest init     # links the project and fills extra.eas.projectId
npx eas-cli@latest env:push --path .env --environment production
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform ios --latest
npx eas-cli@latest submit --platform android --latest
```

EAS will ask to sign in to your Apple account to create certificates; that sign-in is yours. Before submitting for review, install the TestFlight / internal-testing build and buy each subscription once with a Sandbox tester to confirm the paywall, trial and Restore work.

## 8. Before you press "Submit for review"

- [ ] Privacy, terms and support pages load from the URLs in the listing
- [ ] `https://API_DOMAIN/health` works and a real scan returns results on the TestFlight build
- [ ] Sandbox purchase of yearly shows the 3-day trial; Restore purchases works
- [ ] Hindi listing and screenshots uploaded
- [ ] Review notes pasted
