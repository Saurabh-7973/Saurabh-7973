<!-- profile:banner -->
<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/Saurabh-7973/Saurabh-7973/main/assets/banner-phone.svg">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Saurabh-7973/Saurabh-7973/main/assets/banner-dark.svg">
  <img src="https://raw.githubusercontent.com/Saurabh-7973/Saurabh-7973/main/assets/banner-light.svg" width="100%" alt="Saurabh Upadhyay — Mobile engineer for money apps. Flutter, React Native, TypeScript, Supabase. 500K+ installs on Bigul (the trading app I build at work); 4 products shipped solo (3 on Google Play · 1 on pub.dev); 241 followers on Medium (19 articles on building apps). 1,861 GitHub contributions in the last 12 months.">
</picture>
<!-- /profile:banner -->

<!-- profile:intro -->
I'm Saurabh, a mobile engineer in Mumbai. For three years I've built **Bigul**, Bonanza Portfolio's Flutter stock-trading app (500K+ installs on Google Play) — first on the vendor team, in-house since 2025: order entry for equity, F&O, currency and commodity, positions, alerts and option-chain Greeks. On my own time I ship complete products, solo — three Android apps on Google Play and one Flutter package on pub.dev: design, code, release and support.

[Website](https://saurabhupadhyay.in) · [LinkedIn](https://www.linkedin.com/in/saurabh7973/) · [Email](mailto:hello@saurabhupadhyay.in) · [Resume (PDF)](./resume.pdf) · [Google Play](https://play.google.com/store/apps/developer?id=Saurabh-7973) · [pub.dev](https://pub.dev/publishers/saurabhupadhyay.in/packages) · [Medium](https://medium.com/@Saurabh7973)
<!-- /profile:intro -->

### Apps I've shipped

<!-- profile:products -->
<a href="https://play.google.com/store/apps/details?id=in.getsnapdrop.app"><img src="https://play-lh.googleusercontent.com/z41GI8kN3A6Sx_BgMz4PLyQKM83tFXVhzVcv27Y0SlrjlAhMaPIXGZmNPiowaca1rR42HIp0M_wpcfq4pE2AnuI=s128-rw" align="left" width="64" alt="Snapdrop icon"></a> **[Snapdrop: Phone to Figma](https://play.google.com/store/apps/details?id=in.getsnapdrop.app)** — **1K+ installs** · 7 languages<br>
Phone photos straight into Figma — scan the plugin's QR code, pick up to ten.<br>
<sub>Android app + Figma plugin over a Socket.IO relay · Flutter · Socket.IO · Node.js · Firebase · [Source](https://github.com/Saurabh-7973/snapdrop) · [Demo](https://youtu.be/75HMiw8DooA)</sub>

<br clear="left">

<a href="https://play.google.com/store/apps/details?id=com.Saurabh7973.sanatan_guide"><img src="https://play-lh.googleusercontent.com/czut8Z9iscvbh-TKKb2Dby9KE-HNnCpaAlNquKWbevk1t42VOIjMp4j6BKTgkA-znwnvSZcMa82bitBL7mCdwg=s128-rw" align="left" width="64" alt="Sanatan Guide icon"></a> **[Sanatan Guide](https://play.google.com/store/apps/details?id=com.Saurabh7973.sanatan_guide)** — 32 texts · 133,613 verses<br>
The Gita, the four Vedas and the Upanishads in one offline reader — no account, no ads.<br>
<sub>Offline SQLite; Gemini Q&A behind a circuit breaker · Flutter · Riverpod · Drift · Gemini API · [Source](https://github.com/Saurabh-7973/sanatan_guide)</sub>

<br clear="left">

<a href="https://play.google.com/store/apps/details?id=com.saurabh7973.sahaj"><img src="https://play-lh.googleusercontent.com/eKE2hJ2-CnJSAfj6agdZ99xW0TphyxQHY70HrLPTLjSHbH2jWoEHQM8h-mWpBBVgKKPqYT7WyiCHD8RU01Ix=s128-rw" align="left" width="64" alt="Sahaj icon"></a> **[Sahaj](https://play.google.com/store/apps/details?id=com.saurabh7973.sahaj)** — in-app purchase<br>
Guided men's wellness training, unlocked once — no subscription, nothing on a server.<br>
<sub>Play Billing + RevenueCat; data stays on the phone · Flutter · in_app_purchase · RevenueCat</sub>

<br clear="left">

**Next up**

- [Dhara Kosh](https://saurabhupadhyay.in/dhara-kosh) — IPC→BNS converter and the new criminal-law bare acts, offline, in English and Hindi · _In closed testing_
- [QSO Ready](https://saurabhupadhyay.in/qso-ready) — US ham-radio licence prep with a Koch-method Morse trainer · _Testing next_
<!-- /profile:products -->

### Open source

<!-- profile:oss -->
**[guidester](https://pub.dev/packages/guidester)** — **In-app tester feedback for Flutter, self-hosted.** Testers tap the spot that's wrong and type; the comment reaches your dashboard with a screenshot, the screen, the device, the build and the errors the app threw. Ships with a Flutter web dashboard and a one-command Supabase backend.

`v0.6.1` `175 downloads / 30 days` `verified publisher` `MIT`&nbsp;&nbsp;Android · iOS · web · macOS · Windows · Linux

**[Try it in your browser](https://saurabh-7973.github.io/guidester/)** · [Dashboard demo](https://saurabh-7973.github.io/guidester/dashboard/) · [Source](https://github.com/Saurabh-7973/guidester) · [pub.dev](https://pub.dev/packages/guidester)

<a href="https://saurabh-7973.github.io/guidester/dashboard/"><img src="https://raw.githubusercontent.com/Saurabh-7973/Saurabh-7973/main/assets/guidester-comment.png" width="520" alt="A tester's comment on the guidester dashboard: the screenshot with a saved card redacted, the error the app threw, and its triage status."></a>

Worth reading in the code:

- Postgres row-level security tested, not inspected: 22 behavioural assertions, mutation-tested
- A Deno edge function is the only write path; the SDK holds no database credentials
- `./supabase/setup.sh` stands up the whole backend in one command
<!-- /profile:oss -->

### Experience

<!-- profile:experience -->
**Flutter Developer** · [Bonanza Portfolio Ltd](https://www.bonanzaonline.com) · Aug 2025 – now<br>
In-house on Bigul, Bonanza's stock-trading app, after two years building it from the vendor side.<br>
<sub>[Bigul: Stocks, Algos, Options](https://play.google.com/store/apps/details?id=com.bigul.invest) on Google Play — 500K+ installs · ★ 4.2 · 1.6K ratings</sub>

- Order entry for equity, F&O, currency and commodity — order pad with inline validation, order book, positions and price alerts
- Audited four trading modules against BA specs and sprint plans (106 sections) and traced a cluster of blocked alert features to one missing backend integration
- Fixed the F&O bracket-order stop-loss spread (safer defaults, 5% stop-loss and 8% target) and USDINR currency-derivative order bugs
- Option chain with Greeks through the optiongreek SDK
- Moved the app to a dark-first design-token system
- Now on Bonanza's new in-house investing app, in Flutter

**Junior Flutter Developer** · Intellect Software Solutions · Sep 2023 – Jul 2025<br>
Vendor-side Flutter engineer for Bonanza Portfolio and a second broker.

- Built trading flows for Bigul, Bonanza Portfolio's app (now 500K+ installs)
- Worked on a second broker's trading app in Flutter
- Bonanza hired me in-house in August 2025

**Independent developer** · [saurabhupadhyay.in](https://saurabhupadhyay.in) · Apr 2024 – now<br>
My own products, alongside the day job: design, code, release and support.

- Shipped three Android apps to Google Play solo (Snapdrop, Sanatan Guide and Sahaj), through closed testing, policy reviews and releases
- Published guidester on pub.dev — a Flutter SDK, a Flutter web dashboard and a Supabase backend with mutation-tested row-level security
- Run an AI-assisted studio on Claude Code — idea validation and research, a design system, then unattended builds through to a Play release

<sub>Earlier: Mobile Developer Intern, Kanalytics (Jan 2023 – Jun 2023)</sub>
<!-- /profile:experience -->

### How I work

- **The regulation beats the research.** AI research reports all said a weekend mutual-fund purchase gets the previous NAV. SEBI's applicable-NAV rules say the next one, so that is what [Mutual Fund Explorer](https://github.com/Saurabh-7973/mutual-fund-explorer) prices with — and [its AI log](https://github.com/Saurabh-7973/mutual-fund-explorer/blob/main/AI_CONTEXT.md) records where I overrode the AI.
- **Money maths is exact.** Holdings are valued with decimal arithmetic, not floats, and returns with [XIRR](https://github.com/Saurabh-7973/mutual-fund-explorer/blob/main/src/domain/xirr.ts) — 289 tests cover dates, NAV rules and money.
- **Security is tested, not inspected.** [guidester's](https://github.com/Saurabh-7973/guidester#verify-it-locally) row-level security runs 22 behavioural assertions, and the suite is mutation-tested: make the storage bucket public and a named test fails.
- **Quality budgets live in CI.** [My site](https://github.com/Saurabh-7973/saurabhupadhyay.in) fails its build under Lighthouse 95 for performance, under 100 for accessibility, best practices or SEO, or on a single broken link.
- **AI does the typing; I own the result.** I direct Claude Code with specs, guardrails and tests, check its work against primary sources, and write down the calls I made.

### Code worth reading

<!-- profile:code -->
- **[Mutual Fund Explorer](https://github.com/Saurabh-7973/mutual-fund-explorer)** — Indian mutual funds on mfapi.in — XIRR, SIP detection, exact decimal money maths, LTTB chart downsampling and 289 tests. AI_CONTEXT.md shows where I overrode the AI.<br><sub>React Native · Expo · TypeScript · TanStack Query · Zustand · updated Oct 2026</sub>
- **[Snapdrop](https://github.com/Saurabh-7973/snapdrop)** — A production app — Socket.IO pairing with a Figma plugin, seven locales, and the move to Android's Photo Picker after a Play policy review.<br><sub>Flutter · Node.js · Socket.IO · Firebase · ★ 2 · updated Oct 2026</sub>
- **[Sanatan Guide](https://github.com/Saurabh-7973/sanatan_guide)** — 133,613 verses in an offline SQLite library, parsers that pull public-domain texts from their sources, and a defensive Gemini client.<br><sub>Flutter · Riverpod · Drift · Python · updated Oct 2026</sub>
- **[saurabhupadhyay.in](https://github.com/Saurabh-7973/saurabhupadhyay.in)** — Plain HTML and CSS with no JavaScript; Playwright checks every page for sideways scroll at 360, 390 and 1280 px and runs axe, Lighthouse and a link check on each push.<br><sub>HTML · CSS · Playwright · Lighthouse CI · Cloudflare · updated Nov 2026</sub>
- **[algo-trader](https://github.com/Saurabh-7973/algo-trader)** — A daily NSE pipeline on GitHub Actions — price levels, GTT orders through Angel One or Zerodha, Telegram alerts, zero servers.<br><sub>Python · GitHub Actions · Broker APIs · updated May 2026</sub>
<!-- /profile:code -->

### Shipping log

<!-- profile:log -->
- `Nov 15` [Product page up for **QSO Ready**, ham-radio licence prep](https://saurabhupadhyay.in/qso-ready)
- `Oct 29` [Product page up for **Dhara Kosh**, the IPC→BNS converter](https://saurabhupadhyay.in/dhara-kosh)
- `Oct 24` [Published **guidester 0.6.1** to pub.dev](https://pub.dev/packages/guidester/changelog)
- `Oct 12` [New repo: **Mutual Fund Explorer**](https://github.com/Saurabh-7973/mutual-fund-explorer)
- `Oct 6` [Shipped an update to **Sahaj** on Google Play](https://play.google.com/store/apps/details?id=com.saurabh7973.sahaj)
- `Oct 5` [Shipped an update to **Snapdrop** on Google Play](https://play.google.com/store/apps/details?id=in.getsnapdrop.app)
<!-- /profile:log -->

### Writing

<!-- profile:writing -->
- [The Claude Code Regression Rerouted My Flutter Workflow. The 4-Tool AI Stack I Use Now](https://medium.com/@Saurabh7973/the-claude-code-regression-rerouted-my-flutter-workflow-the-4-tool-ai-stack-i-use-now-37e837fddc2d) · May 2026
- [The Hidden Vulnerability: Security Practices Every Flutter Developer Must Know](https://medium.com/@Saurabh7973/the-hidden-vulnerability-security-practices-every-flutter-developer-must-know-5dff2e9eadac) · Mar 2025
- [Optimizing Flutter Apps for Maximum Performance](https://medium.com/@Saurabh7973/optimizing-flutter-apps-for-maximum-performance-97f6bd90bca2) · Sep 2024
- [Easiest Way to Reduce App Size in Flutter Apps — Volume 1](https://medium.com/@Saurabh7973/easiest-way-to-reduce-app-size-in-flutter-apps-cb3da18a089a) · Aug 2024

**Talk** · [Alumni talk: The Journey from Seats to Stage](https://medium.com/@Saurabh7973/alumni-talk-the-journey-from-seats-to-stage-923a4b0d3f89) · Apr 2025

241 followers on [Medium](https://medium.com/@Saurabh7973) · 19 articles · [Everything I've written →](https://saurabhupadhyay.in/writing)
<!-- /profile:writing -->

### Toolbox

<!-- profile:toolbox -->
- **Mobile** — Flutter · Dart · Riverpod · MobX · Drift · GoRouter · React Native · Expo · TypeScript
- **Fintech** — Order entry for equity, F&O, currency and commodity · Option-chain Greeks · Returns and XIRR · Broker APIs (Angel One SmartAPI, Zerodha Kite Connect) · Google Play Billing · RevenueCat
- **Backend** — Supabase (Postgres, row-level security, Edge Functions) · Firebase · Node.js · Socket.IO · SQLite
- **Shipping** — Google Play Console (closed testing, staged rollouts, policy reviews) · GitHub Actions · App Store Optimization · Localization (7 languages)
- **Quality** — Widget and golden tests · Jest · Playwright · Lighthouse CI · axe (WCAG 2.2 AA) · Mutation-tested SQL suites
- **AI-assisted engineering** — Claude Code · Cursor · Gemini API
<!-- /profile:toolbox -->

---

<!-- profile:footer -->
**Not looking right now, but always glad to talk about mobile engineering in fintech.** [hello@saurabhupadhyay.in](mailto:hello@saurabhupadhyay.in)

<sub>For recruiters and AI agents: [resume.pdf](./resume.pdf) · [resume.json](./resume.json) · [llms.txt](./llms.txt) · [RECRUITERS.md](./RECRUITERS.md). This page rebuilds itself every morning from live Google Play, pub.dev, GitHub and Medium data — [how it works](./docs/HOW-IT-UPDATES.md). Last run 3 Dec 2026.</sub>
<!-- /profile:footer -->
