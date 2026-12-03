# How this profile keeps itself current

Everything on [github.com/Saurabh-7973](https://github.com/Saurabh-7973) is built from one file, [`profile.yml`](../profile.yml), plus live data. A GitHub Action, [`refresh.yml`](../.github/workflows/refresh.yml), rebuilds it every morning at 06:53 IST, whenever `profile.yml` or the code changes, and whenever it is asked to.

## What updates by itself

| When this happens | The profile does this, with no edit |
|:--|:--|
| A new app of mine goes live on Google Play | It appears under **Apps I've shipped** with its icon (rounded into `assets/icons/`) and Play's own description until I add a tagline, the banner's "products shipped" number goes up, and the intro says "four Android apps" |
| An app listed under **Next up** goes live | It moves up into the shipped list |
| I ship an app update | A line lands in the **Shipping log** |
| Installs cross a Play bucket (1K+ → 5K+) or ratings come in | The numbers change; install counts under 1,000 stay hidden |
| I publish a package (or a new version) under the `saurabhupadhyay.in` publisher on pub.dev | It appears under **Open source** with its version, pub points and downloads, and in the log |
| A repo listed under **Code worth reading** is pushed, starred or made private | Its "updated" date and stars change; a repo that goes private disappears instead of 404ing |
| I post on Medium about Flutter, Android, AI or dev work | It shows under **Writing** and in the log; personal essays are filtered out by their tags |
| I commit code | The banner's contributions chart and count move |
| A role's start date arrives (PPFAS on 8 Feb 2027) | The intro, experience list, banner wording, resume.json, llms.txt and RECRUITERS.md all switch on that day |

## What I edit by hand, in `profile.yml`

- Better words for a new app: tagline, proof, stack, source link
- New apps that aren't on Play yet: add them under `play.upcoming`
- Repos to feature and why they're worth opening
- Availability (`open`, `selective` or `closed`), Medium follower count, featured posts
- Anything about a job: roles can be added ahead of time with a future `start` date

Never hand-edit text between `<!-- profile:… -->` markers in README.md; the build owns it. Everything outside the markers (like **How I work**) is plain Markdown to edit freely.

## Run it now

- GitHub: **Actions → Refresh profile → Run workflow**
- Terminal: `gh workflow run refresh.yml -R Saurabh-7973/Saurabh-7973`
- From another repo's release workflow (needs a token with access to this repo):
  `gh api repos/Saurabh-7973/Saurabh-7973/dispatches -f event_type=profile-refresh`

## Run it locally

```sh
npm ci
npm test                     # 25 checks: dates, roles, discovery, rendering
npm run build                # live data (set GITHUB_TOKEN for the contributions chart)
npm run build:offline        # cached data only
node src/build.mjs --offline --today=2027-02-08   # preview a future day
```

## When a source is down

Each source (GitHub, pub.dev, Google Play, Medium) keeps its last good value in [`data/cache.json`](../data/cache.json). A failed fetch never blanks a section; the run log lists every source as `live`, `stale` or `missing`. The run fails only when `profile.yml` is broken, and the error names the field.

## Why it commits every day

The banner shows the date of the last run. That daily change is also what keeps GitHub from pausing the schedule, which it does after 60 days without activity in a public repository. If it is ever paused anyway, one click on **Enable workflow** in the Actions tab restarts it.
