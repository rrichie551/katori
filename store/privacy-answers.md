# Privacy questionnaires

These answers match what the code does today (see /landing/privacy.html). Re-check them if you add analytics, accounts or crash reporting.

## App Store Connect › App Privacy

Tracking: **No**, the app does not track users.

| Data type | Collected? | Linked to the user? | Used for tracking? | Purpose |
|---|---|---|---|---|
| Photos or videos (meal photos) | Yes | No | No | App functionality. Sent to the server to estimate the meal, not stored. |
| Other user content (typed meal descriptions) | Yes | No | No | App functionality |
| Purchases (purchase history) | Yes | No | No | App functionality (RevenueCat checks the subscription) |
| Identifiers (user ID) | Yes | No | No | App functionality (random RevenueCat ID used for free-scan counting) |
| Health and fitness data | No. Profile, weight and meals stay on the device. | | | |

## Google Play Console › App content › Data safety

- Does your app collect or share any of the required user data types? **Yes**
- Is all user data encrypted in transit? **Yes** (HTTPS only; make sure the server URL is https)
- Do you provide a way for users to request that their data be deleted? **Yes** (Settings › Delete all my data, plus email)

| Data type | Collected | Shared | Optional? | Purpose | Processed ephemerally? |
|---|---|---|---|---|---|
| Photos | Yes | Yes, with the AI provider as a service provider | Optional (user chooses to scan) | App functionality | Yes |
| Other in-app messages / user-generated content (typed meals) | Yes | Yes, AI provider | Optional | App functionality | Yes |
| Purchase history | Yes | No (RevenueCat is a service provider) | Required for Premium | App functionality | No |
| App info: other user IDs (RevenueCat app user ID) | Yes | No | Required | App functionality, fraud prevention | No |

Also in App content: Health apps declaration (choose "Nutrition and weight management"), Ads: **No ads**, Target audience: **18 and over** (simplest for a diet app), Government app: No, Financial features: No.
