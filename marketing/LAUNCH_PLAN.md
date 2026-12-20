# Katori launch and growth plan (zero ad budget)

Goal: as many installs as possible, as fast as possible, and as many of them paying as possible, without spending money on ads. Every tactic below comes from the Starter Story founders (their own unchecked claims, cited by video number from `/mnt/project-files/starter-story-transcripts/`), adapted for India and for a ₹0 budget. Things I added that aren't in the videos are marked **(new)**.

Nothing here posts, pays or contacts anyone by itself. Every message is a draft for you to send.

## Why India, and why we can win

- **The gap.** Cal AI and other US apps don't know katoris, rotis, ghee or regional dishes. CalBuddy (video 038) copied Cal AI for one country's food and language and says it went from $1K to $81K a month. Its founder: "the real differentiation… is the brand and distribution."
- **Honest competition check.** Several small Indian clones exist (RotiCal, Khana, Calwise, Indian Calorie) and HealthifyMe is the big incumbent. None of them owns Hindi-first short-video content. That's the opening: distribution, not features.
- **Your edge.** You're in India and can make content in Hindi and Hinglish yourself, which is what CalBuddy did for Israel.
- **Unit economics.** Each AI scan costs a fraction of a US cent on the default model, so a ₹1,499 yearly plan stays profitable even for heavy users.

## Pricing and paywall (already built into the app)

| Decision | What the app does | Source |
|---|---|---|
| Personal plan right before the paywall | 8-step quiz ends with "Your plan is ready: 1,420 kcal, 110 g protein, reach 62 kg in 16 weeks", then the paywall | Glowy (037), State Shift (006) |
| Yearly first, with a 3-day trial on yearly only | ₹1,499/year with 3-day trial (shown as ₹125/month), ₹299/month without trial | Locked (065), Pepai (056), Stacker (007) |
| One-time discount on close | Closing the paywall shows ₹749/year (50% off) once | Locked (065): $40 → $20 a year |
| Let people feel the product before paying | 3 free AI scans plus free manual logging | Levla (005): core loop in onboarding raised day-1 retention 33% → 57% |
| Commitment and progress cues | Streak badge, weekly chart, weight log | Levla (005), Symmetry (029) |
| Attribution without paying for an MMP **(new)** | Onboarding asks "Where did you hear about Katori?" plus an optional creator code, saved to RevenueCat as `acquisition_source` and `creator_code` | Lets you pay creators revenue share like CalBuddy (038) with zero tooling cost |

Set the store prices: India ₹1,499/yr and ₹299/mo; let Apple and Google auto-convert other countries from the US tier closest to $17.99/yr and $3.49/mo, then raise the US, UK, UAE and Canada tiers to about $29.99/yr and $5.99/mo (the Indian diaspora pays more). Offer price: ₹749/yr.

## The 30-day plan

### Week 0: before the app is live
1. **Validate with faceless slideshows** (AbMax, video 023). Make 2 TikTok-style accounts (Instagram Reels and YouTube Shorts, since TikTok is blocked in India; also Moj and Josh). Post 3 slideshows a day from `content/slideshows.md`. End each with "Comment KATORI and I'll send you the app". Count comments: that's your waitlist.
2. **Waitlist** **(new)**: pin a comment and link-in-bio to the landing page. Collect handles in a sheet.
3. **Build in public** (Maxed AI, video 022 says X brings about a third of its revenue): post the 5 build-in-public drafts in `content/social-posts.md` on X and LinkedIn.

### Week 1-2: launch
4. **Post 3 times a day, every day, for 30 days** (Tone Adapt, video 051; Stacker, video 007). Mix: 1 slideshow, 1 face-on video from `content/video-scripts.md`, 1 "reply to a comment" video.
5. **Reply-to-comment videos** (Go Tall, video 043): when someone comments "do it for my lunch", scan their dish on screen. This is the most repeatable format.
6. **Remake winners 50 times** (Tone Adapt, video 051): any post above 2x your average views gets remade with a new hook, new dish and new account. Track every post in `content/tracker.csv`.
7. **Reddit and communities** (Levla, video 005; Harpagia, video 028): post the drafts in `content/social-posts.md` to r/IndianFood and Indian fitness and city subreddits, only where their rules allow self-promotion, and answer calorie questions with real help.
8. **ASO** (Pepai, video 056; habit tracker, video 017): the store copy in `/store` targets "calorie counter indian food", "roti calories", "indian diet". Ask happy users for a rating after their 7th logged day **(new; add in v1.1)**.

### Week 2-4: creators on revenue share (no cash)
9. **Micro-creators first** (AbMax, video 023; Cut Coach, video 063; Wrestle AI, video 008): message 20 Indian fitness and diet creators a day with 5K-100K followers, who show their face and post Indian meals. Templates in `content/creator-outreach.md`.
10. **Pay with revenue, not money.** Offer each creator a personal code (e.g. PRIYA10) and 30% of net revenue from users who enter it, for 12 months. RevenueCat shows revenue by `creator_code`. This is CalBuddy's 50/50 deal (video 038) scaled down for creators who haven't seen traction yet.
11. **Big influencers only after traction.** CalBuddy waited until about $20K a month before signing two big fitness influencers on 50/50 of local revenue, with contracts fixing content pieces and filming days. Do the same once Katori has numbers to show: the term sheet is in `content/creator-outreach.md`.
12. **Collab posts** (Wrestle AI, video 008): ask the first creators for Instagram collab posts so the brand looks established.

### Always on
13. **SEO pages** (PepIQ, video 011; Vaulter, video 019): one page a day like "How many calories in 1 roti with ghee?" built from the food database in the app. A free calorie calculator page works as a lead magnet. Start once the landing page is live.
14. **Get paid out early** (Stacker 007, Go Tall 043): turn on RevenueCat's expedited payouts if offered, so revenue can be reinvested.
15. **Win-back** (Snag, video 054): the app shows the discount once; in v1.1 add a push reminder before the trial ends, which also cuts refund requests.

## What to measure every day

| Metric | Where | Target to aim for |
|---|---|---|
| Views per post, by format | `content/tracker.csv` | Find 1 format above 2x average each week |
| Installs | App Store Connect, Play Console | |
| Onboarding completion | Add PostHog free tier in v1.1 | Above 70% |
| Trial start rate (installs → trial) | RevenueCat | 8-15% |
| Trial → paid | RevenueCat | Above 40% |
| Revenue by creator code | RevenueCat › Customers › filter by attribute | Pay creators monthly |

## When to add paid ads

Only after organic finds a winning format and there's revenue to reinvest: the founders' rule is to test a winning organic video at about $50 a day and raise spend no more than 20% every 3 days (Chart Detector AI, video 042; Glowy, video 037). India has some of the lowest ad prices in the world, which is exactly the low-cost-market advantage CalBuddy describes (video 038).
