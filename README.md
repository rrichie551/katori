# Katori: AI calorie counter for Indian food

Snap your thali, or type "2 roti aur 1 katori rajma", and Katori estimates calories, protein, carbs and fat. Hindi and English. Built for iOS and Android with Expo, with a small Node server that calls Claude for photo and text analysis, and RevenueCat for subscriptions.

| Folder | What it is |
|---|---|
| `mobile/` | Expo (React Native) app: onboarding quiz, personal plan, paywall with one-time offer, photo and text scan, Indian food search (107 dishes), today view, progress, settings, Hindi and English |
| `server/` | Node API (`POST /v1/analyze`): free-scan quota, RevenueCat entitlement check, rate limits, Claude vision call with structured output. Docker + Caddy for HTTPS |
| `landing/` | Static website: landing page (English/Hindi), privacy policy, terms, support |
| `store/` | App Store and Google Play listing copy (English and Hindi), privacy questionnaire answers, review notes, framed screenshots, feature graphic |
| `marketing/` | Zero-budget launch plan based on the Starter Story founder playbooks, slideshow and video scripts, creator outreach and revenue-share terms, trackers |
| `docs/LAUNCH_CHECKLIST.md` | The steps that happen in your own accounts: App Store Connect, Play Console, RevenueCat, server, EAS build and submit |
| `tools/` | Device-size test runner, store screenshot generator, icon generator |

## Run it

```bash
# server
cd server && npm install && cp .env.example .env   # add ANTHROPIC_API_KEY
npm test && npm start                                # http://localhost:8787/health

# app
cd mobile && npm install && cp .env.example .env    # EXPO_PUBLIC_API_URL=http://<your-computer-ip>:8787
npm test
npx expo start            # web preview: press w. Purchases run in demo mode without RevenueCat keys
npx eas-cli@latest build --profile development   # RevenueCat and the camera need a development build
```

## Tests

- `mobile`: 31 Jest tests (nutrition maths, food database sanity, Hindi/English completeness, store, API client, purchase helpers, and full screen flows: onboarding, paywall and one-time offer, scan, search, today, progress, settings).
- `server`: 21 Node tests (input validation, prompt building, structured-output schema, macro reconciliation, refusal handling, RevenueCat entitlement cache, persistent free-scan quota, HTTP endpoints).
- `.github/workflows/ci.yml` runs the unit tests, the screen-size check and the app on Android emulators (Pixel 7, Nexus 5, Pixel Tablet) on every push; `ios.yml` runs it on iOS simulators (the newest Pro Max, the smallest iPhone, iPad Pro 13") when the app changes. Both use the Maestro flow in `mobile/.maestro/`. Screenshots from each device are saved as run artifacts. macOS runners use GitHub Actions minutes 10 times faster than Linux ones on private repos, so run it on demand if your free minutes get tight.
- `tools/device-test.mjs`: drives the web build through every screen on 12 screen sizes (Galaxy Fold folded 280 px to iPad Pro 13") in English and Hindi, and fails on anything spilling off screen, cut-off buttons or tab labels, tiny tap targets, or console errors.

## Notes

- `react-native-purchases` is pinned to 11.x: version 12 installs only through Swift Package Manager, which is still a preview in Expo SDK 58, so CocoaPods builds fail with it.

## Costs

Everything runs on free tiers except the AI calls. The default model is the lowest-cost current one (set `VISION_MODEL` on the server to change it). Free users get 3 AI scans; Premium users have a daily safety cap of 60.
