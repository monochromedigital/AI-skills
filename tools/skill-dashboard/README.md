# Slate

Slate is Monochrome's skills dashboard, one of three internal platforms with
Carbon and Graphite, and styled like them (see **Design** below). It was
called "the console" until December 2026; see **Moving from the console**.

A local page that lists every skill on this Mac, counts how often each one is
used across all Claude Code sessions (and in which projects and sessions),
groups skills (SEO, Front-end, Marketing, ...), shows the most recently added
ones, flags skills and plugins with a newer version, and shows every MCP
server's connection status. From the page you can update, uninstall or install
skills one at a time or in bulk, move them between groups, check all MCP
servers and sign in to one again.

```bash
python3 tools/skill-dashboard/server.py
```

Then open http://127.0.0.1:4477. Python 3 standard library only; nothing to install.

Two pages, switched by the tabs at the top (and the address's `#/` or `#/skills`):

- **Overview**: cost first (tiles for the last 7 days, this month against your
  plan, all time and cloud sessions, then the Period picker and its panels),
  then a skills snapshot (counts, anything waiting, uses per day, most used)
  with **Manage skills** to open the Skills page.
- **Skills**: everything for managing them: counts, updates, MCP servers,
  projects, recently added, recent activity, trash, and the full table with
  bulk editing. Clicking a project anywhere opens this page filtered to it.

## What it counts

- **Uses**: every time the model calls a skill, plus every `/skill-name` you type.
  Read from Claude Code's session transcripts in `~/.claude/projects`, including
  subagents, desktop-app sessions and terminal sessions, in every project.
- **Not counted**: cloud sessions (claude.ai/code, `claude --cloud`) and
  claude.ai chats. They run on Anthropic's machines and leave no transcript here.

Claude Code deletes terminal transcripts after 30 days, so each use is copied
into `~/.claude/skill-usage/events.jsonl`, which nothing prunes. The copy
happens whenever the page loads, and at every session start once the hook
below is installed.

## Projects, sessions and groups

- **Projects**: the folder each session ran in. The Projects card lists them;
  click one to filter the table to the skills used there.
- **Sessions**: click a skill's name (or "View details" in its ⋯ menu) to see
  the projects it was used in and its recent sessions, named by the title you
  gave the session or the one Claude Code generated.
- **Groups**: every skill starts in a group from the rules in `config.json`
  (`groups`, first matching pattern wins). Move skills with ⋯ → Move to group,
  or select several and use Move to group in the bulk bar; "New group…" makes
  your own. Your choices are saved in `~/.claude/skill-usage/groups.json`, so
  new default rules never overwrite them.
- **Recently added**: the first date each skill was seen, seeded from its
  folder's creation date or its plugin's install date, kept in `seen.json`.

## Where each skill's updates come from

| Source | Folder | Update check |
|---|---|---|
| Plugin | `~/.claude/plugins` | Installed version vs the marketplace on GitHub (and the local copy) |
| Personal | `~/.claude/skills` | This repo's copy of the same skill, or a GitHub path listed in `updates.upstream` |
| claude.ai | `~/.claude/skills/synced` | Synced by Claude Code itself; compared with this repo only |
| This repo | `skills/` | Listed as "Not installed" when nothing installed shares its name |

To track a hand-installed skill against its GitHub source, add it to
`config.json`:

```json
"upstream": {
  "skill-name": { "repo": "owner/repo", "path": "skills/skill-name/SKILL.md" }
}
```

## Actions and what they do

| Button | Runs |
|---|---|
| Update (plugin) | `claude plugin marketplace update <marketplace>` then `claude plugin update <plugin>@<marketplace>` |
| Remove plugin | `claude plugin uninstall <plugin>@<marketplace>` (removes all of that plugin's skills) |
| Uninstall (personal skill) | Moves the folder to `~/.claude/skill-usage/trash`; Restore puts it back |
| Update from repo | Moves the installed copy to the trash, then copies `skills/<name>` in |
| Install | Copies `skills/<name>` into `~/.claude/skills` |
| Check all | `claude mcp list` (health-checks every server, takes a few seconds) |
| Sign in | `claude mcp login <server>` (opens your browser) |

Select rows with the checkboxes (or a whole group with its header checkbox)
to update, install, move or uninstall them together. A plugin can't lose a
single skill, so selected plugin skills become one update or removal per
plugin, and the confirmation names every plugin it would remove.

Skills synced from claude.ai can only be turned off on claude.ai, so they get a
link instead. Plugin changes take effect in new Claude Code sessions.

The server listens on 127.0.0.1 only, rejects other hostnames and origins, and
every action needs a token that only the dashboard page receives.

## Cost

The cost panels show what your Claude Code replies (this Mac's and cloud
sessions') would cost at Anthropic API list prices (`pricing` in
`config.json`, dated). You pay a flat plan fee, so read it as a way to compare
projects and sessions, not a bill. Claude.ai chats in the browser aren't
stored anywhere this can read, so they never appear.

How it's worked out: `cost.py` sums token counts per day, project, session,
model and source; the page prices those rows with `web/cost-model.js`. The
online page gets rows of the same shape live from its database
(`cloud/src/cost.js`), so both price the same way, and Slate's online cost is
current without this Mac: cloud sessions as they report, each Mac as of its
last sync.

The **Period** menu at the top of the section switches between months (bars
per day) and All time (bars per month); the projects, sessions and cost
breakdown follow it. `plan.monthlyFee` in `config.json` (now $100) is what you
pay each month, so the heading can say how the API-price figure compares. The
"Last 7 days" tile counts today and the six calendar days before it.

`costLeaveOut` in `config.json` lists folders whose token cost is someone
else's: now `~/Desktop/Code/CRK` (Crackwits client work, which Crackwits pays
for). Replies from those folders and their subfolders are left out of every
cost figure, and their token rows are never uploaded to Slate online.
Skill uses there still count everywhere else on the page. Add a folder to the
list to leave it out too.

## Cloud sessions

Claude Code cloud sessions (claude.ai/code, `claude --cloud`, the mobile Code
tab) run on Anthropic's servers, so nothing about them is on this Mac. Claude
Code can report each request it makes over OpenTelemetry, and the Slate
Worker receives those reports (`cloud/src/cloud.js`): it keeps the model,
token counts, session and time of every request, and the name of each skill
used. Prompts and replies are not sent. The daily sync (and **Check for
updates** on the local page) pulls the rows down with `cloud_pull.py`, so they
show up in cost and skill counts as "Cloud sessions". Claude.ai chats can't be
counted this way; claude.ai's Settings > Usage shows your plan limits instead.

To turn it on, edit your cloud environment at claude.ai/code (any browser):

1. **Environment variables**: paste the lines in
   `~/.claude/skill-usage/cloud-environment.env` (made for you, owner-only).
   They switch on the reporting and carry the cloud key. Change the last line's
   `CHANGE-TO-ENVIRONMENT-NAME` to the environment's name (no spaces): the
   **Cloud environments** panel lists each environment by it, with its cost and
   its last report, so one that stops reporting stands out.
2. **Network access**: choose **Custom**, add
   `monochrome-slate.monochrome-digital.workers.dev`, and tick **Also include
   default list of common package managers** so sessions keep working as before.

It counts from then on; earlier cloud sessions can't be recovered. Do this only
on the environment you use for your own work: an environment used for Crackwits
stays uncounted. The reports don't say which repository a session worked on
unless `OTEL_METRICS_INCLUDE_REPOSITORY=true` is set (it is in the lines above): then each cloud row is
filed under `cloud/<environment>/<repository>` and shows as "<repository> (cloud)".
There is no way to give new environments these settings automatically on a
personal plan; add them each time you make one, then check the panel. The
panel's **How to add one** button shows the steps, and on this Mac the
personal skill `cloud-env-tracking` (`~/.claude/skills/cloud-env-tracking`)
does them in the browser when you ask Claude to "set up cloud tracking for
<environment>": it checks each environment, adds only what's missing, and
never types the key (it puts it on your clipboard for you to paste).

**The cloud key** (`cloudIngestToken` in `secrets.json`, `CLOUD_INGEST_TOKEN`
on the Worker) can only add cloud rows; it can't read anything. Anthropic's
docs advise against credentials in environment variables because anyone using
the environment can read them; this environment is yours alone, and the
alternative (organization-managed settings) needs a Team or Enterprise plan.
To replace the key: make a new one, `npx wrangler secret put CLOUD_INGEST_TOKEN`
in `cloud/`, and paste the new lines into the environment.

## Slate online: https://slate.monochrome.digital

A read-only copy of the dashboard on Cloudflare (account "Monochrome"), built
from three parts in `cloud/`:

- **D1 database** `monochrome-console` (its first name: D1 databases can't be
  renamed, and the Worker finds it by id): skill uses, token usage per reply
  (Macs and cloud sessions), session titles and the latest dashboard snapshot
  per Mac. Tables are in `cloud/migrations/`. The page's cost comes live from
  here (`/api/cost-rows`); the rest of the page from the latest snapshot.
- **Worker** `monochrome-slate` (`cloud/src/worker.js`) with two addresses:
  - `slate.monochrome.digital` serves the page and its data. Data is only
    served to people Cloudflare Access has signed in; until Access is set up
    (the `ACCESS_*` vars in `wrangler.jsonc`), every data request is refused.
  - `monochrome-slate.monochrome-digital.workers.dev` only accepts uploads
    (`POST /api/ingest/<kind>`) carrying the upload key. Nothing is readable there.
- **Cloudflare Access** in front of `slate.monochrome.digital` (the Access app
  is still named "Monochrome Console"). Sign-in is
  either your Cloudflare account or a one-time code emailed to you, but only
  addresses in the policy **Monochrome console - Johnny only** get in. To let a
  teammate in, add their email to that policy (Zero Trust → Access controls →
  Policies); the emailed code is how they sign in.

Day to day:
- `python3 tools/skill-dashboard/cloud_sync.py` sends new rows and a fresh
  snapshot; the Claude app's scheduled task **Monochrome Slate: daily sync**
  runs it every morning (or at the app's next launch). Re-sending is harmless:
  the database ignores rows it already has.
- **Deploys happen on their own**: Cloudflare Workers Builds watches `main` on
  GitHub (root `tools/skill-dashboard/cloud`, build `python3 ../build_site.py`,
  deploy `npx wrangler deploy`), so merging a pull request publishes it, from
  a cloud session as well as from this Mac. `npm run deploy` in `cloud/` still
  works for a manual deploy. `npm run migrate` applies new database migrations
  and stays manual (the build's key can't change the database).
- The upload key is in `~/.claude/skill-usage/secrets.json` (owner-only) and
  set on the Worker as the `INGEST_TOKEN` secret. It is never in the repo.

### Database write limit

D1's free plan allows 100,000 written rows a day (reset at midnight UTC), and
each index on a table adds one more write per row. A normal day is a few
thousand. The risk is a Mac's first upload, which sends its whole history: if
it hits the limit, the sync stops with "exceeded D1's free tier daily row
write limit" and carries on from where it stopped the next day
(`cloud-state.json` records each batch sent). Session titles are only sent
when new or renamed, for the same reason.

`migrations/0002_fewer_token_indexes.sql` dropped three indexes nothing read
(applied 9 Nov 2026).

### Working on the dashboard from a cloud session

Open a cloud session at claude.ai/code on **monochromedigital/AI-skills**
(the Claude GitHub App needs access to the repository). A cloud machine has no
Claude Code history to show, so preview with made-up data:

```bash
python3 tools/skill-dashboard/server.py --sample
```

It serves `fixtures/sample-report.json` read-only at port 4477 (the
`skill-dashboard-sample` entry in `.claude/launch.json`). The sample comes from
`fixtures/make_sample.py`, run on this Mac: it scrambles every project,
session, title, environment, repository and MCP server name, scales the
numbers, and refuses to write if a real name survives. Re-run it when the
report's shape changes. Push and merge as usual; the merge deploys.

### Add your other laptop

Each Mac uploads under its own id and name (`~/.claude/skill-usage/machine.json`,
created on the first sync). On the other Mac:

1. **Get the code.** Clone this repo (the dashboard lives on the
   `skill-dashboard` branch until it's merged), or copy the
   `tools/skill-dashboard` folder across. It needs only `python3` and Claude
   Code; `cloud/` and `npm` are only for deploying, which one Mac is enough for.
2. **Copy the upload key.** AirDrop `~/.claude/skill-usage/secrets.json` from
   this Mac into the same folder there, then lock it to your user:
   `chmod 600 ~/.claude/skill-usage/secrets.json`. Don't send it by email or chat.
3. **First sync.** `python3 tools/skill-dashboard/cloud_sync.py`. It reads that
   Mac's transcripts and uploads its history; a long history may take two days
   because of the write limit above.
4. **Daily sync.** In the Claude app there: Scheduled → New task, every day,
   with the prompt `cd "<repo>/tools/skill-dashboard" && python3 cloud_sync.py`.
5. **Optional:** the session-start hook below, so nothing is lost to the
   30-day transcript cleanup.

Slate online opens on the Mac that synced most recently. A **Mac** picker in the
header lists **All Macs** and then each Mac with its last sync; choosing a Mac
loads that Mac's snapshot. The list comes from `/api/machines` (behind the same
sign-in), and the page only reads it online, so the local dashboard never shows
the picker.

**All Macs** fetches every Mac's snapshot and adds them up in the page
(`web/combine.js`). Each Mac's own sessions add up exactly. Cloud sessions are
pulled by every Mac, so each report carries a `cloudShare` (the cloud part of
its counts, from `report.py`) and the combined view keeps cloud usage from the
first Mac only. What a Mac has installed doesn't add up across Macs, so in this
view the Updates and MCP panels, their tiles and the trash are hidden, with a
note to pick one Mac. Cost totals appear only when every Mac's snapshot has
cost data, never a total covering some of them. `make check` runs
`tests/combine.test.mjs` against these rules.

## Where the data lives

No database. Everything is plain files on this Mac in `~/.claude/skill-usage/`,
written by `ledger.py` from Claude Code's own transcripts:

| File | Holds |
|---|---|
| `events.jsonl` | One line per skill use: skill, time, project, session, how it was called |
| `tokens.jsonl` | One line per Claude reply: model, input/output/cache tokens, project, session (for the cost view) |
| `cloud-tokens.jsonl`, `cloud-events.jsonl` | Cloud-session requests and skill uses pulled from Slate online (never uploaded again) |
| `cloud-environment.env` | The lines to paste into your cloud environment (owner-only; holds the cloud key) |
| `sessions.json` | Session titles (yours, else the generated one) |
| `seen.json` | The date each skill was first seen ("Recently added") |
| `groups.json` | Your own groups and group moves |
| `state.json` | How far each transcript has been read, so syncs only read new lines |
| `remote-cache.json`, `mcp-status.json` | Last GitHub update check and MCP health check |
| `trash/` | Uninstalled personal skills, restorable from the page |
| `machine.json` | This Mac's id and name for Slate online |
| `cloud-state.json` | How many rows have already been sent to Slate online |
| `secrets.json` | The upload key for Slate online (owner-only, never in git) |

Each Mac also sends its rows to Slate's online database (Cloudflare D1,
see above), which is what lets two Macs, and later teammates, share one history.

## Keep the history while the page is closed (optional)

Add this entry to the `SessionStart` list in `~/.claude/settings.json` (done
on the main Mac on 8 Nov 2026). It copies new uses in the background each time
a session starts:

```json
{
  "hooks": [
    {
      "type": "command",
      "command": "f=\"/Users/johnny/Desktop/Code/Monochrome/Claude/AI-skills/tools/skill-dashboard/ledger.py\"; [ -f \"$f\" ] && python3 \"$f\" --quiet; exit 0",
      "async": true,
      "timeout": 120
    }
  ]
}
```

Change the path if the repo moves. Without the hook, uses are still copied
each time you open the page; you only lose terminal sessions older than 30
days that happened while the page was never opened.

## Files

| File | Job |
|---|---|
| `config.json` | Every path, port, window and threshold |
| `ledger.py` | Copies skill uses and session titles out of transcripts (`--quiet` for the hook) |
| `inventory.py` | Lists skills by source and checks for updates |
| `mcp.py` | Parses `claude mcp list`; runs `claude mcp login` |
| `groups.py` | Group rules and your own group choices |
| `usage.py` | Per-project and per-session breakdowns |
| `actions.py` | The page's actions (single, bulk, groups), each re-checked against a fresh listing |
| `cost.py` | Token usage summed per day, project, session, model and source; applies `costLeaveOut` |
| `web/cost-model.js` | Prices those rows into the cost section (local page and Slate online alike) |
| `web/combine.js` | Adds every Mac's snapshot into one report for Slate online's All Macs view |
| `cloud/src/cost.js` | The same rows, live from Slate's online database |
| `fixtures/` | Made-up sample data for previews (`make_sample.py` regenerates it) |
| `report.py` | Joins it all into the JSON the page renders |
| `server.py` | Local server, security checks, background jobs |
| `export.py` | Builds the read-only snapshot and the page without data |
| `cloud_sync.py` | Sends new rows and the snapshot to Slate online |
| `cloud_pull.py` | Pulls cloud-session rows down from Slate online |
| `web/pages/` | The two pages: `overview.js` and `skills.js` |
| `build_site.py` | Writes the page into `cloud/public` for deploys |
| `cloud/` | The Cloudflare Worker, its config and database migrations |
| `web/` | The page: `tokens.css` (and `fonts/`) → `ui.js`, `popover.js`, `controls.js` (dropdowns, menus), `overlays.js`, `charts.js` → `features/dashboard/` → `app.js` + `handlers.js`; all text in `content.js` and `copy-table.js` |

## Design

Slate, Graphite and Carbon share one look: black, white and neutral greys,
with colour only for status (red error, green success, blue info, orange
warning), Inter for text and Geist Mono for code, 12px cards and a sidebar.
`web/tokens.css` holds every raw value. Its palette and semantic tiers are
copied, same names and values, from Graphite's `src/tokens/tokens.css`
(repo `monochromedigital/graphite`), so a change there is a copy here; the
third tier is Slate's own sizes. `app.css` draws Graphite's shadcn/ui shapes
(card, button, badge, table, sidebar, sheet, dialog) from those tokens with no
build step, and both the local page and Slate online use the same files. The
fonts are bundled in `web/fonts/` (latin subset, SIL Open Font License, see
the licence files there), so the page needs no font service.
Screenshots of both pages, light and dark, are in `docs/screenshots/`.

## Moving from the console

The rename changed the Worker's name, so Cloudflare treats `monochrome-slate`
as a new Worker. The old `monochrome-console` Worker keeps running untouched,
on `console.monochrome.digital` and its own upload address, and writes to the
same database, so nothing stops syncing while you move. Once every step below
is done and a day's syncs have reached Slate, delete the old Worker.

1. **Workers Builds.** In Cloudflare, connect the repo to the new Worker (root
   `tools/skill-dashboard/cloud`, build `python3 ../build_site.py`, deploy
   `npx wrangler deploy`), or deploy once by hand with `npm run deploy` in
   `cloud/`. The build connected to `monochrome-console` should refuse the
   merge (Workers Builds stops when the config's name doesn't match its
   Worker); disconnect it before merging so it can't deploy anything.
2. **Secrets.** `npx wrangler secret put INGEST_TOKEN` and
   `npx wrangler secret put CLOUD_INGEST_TOKEN` in `cloud/`, with the same
   values as before (`secrets.json` on the Mac).
3. **Access.** Add `slate.monochrome.digital` to the Access app "Monochrome
   Console" (Zero Trust → Access → Applications). Until then Slate online
   refuses every data request: it fails closed.
4. **Every Mac.** `git pull` so `config.json` names the new upload address,
   and rename the scheduled task to **Monochrome Slate: daily sync**.
5. **Cloud environments.** In each tracked environment at claude.ai/code,
   swap `monochrome-console.monochrome-digital.workers.dev` for
   `monochrome-slate.monochrome-digital.workers.dev` in both the network
   allow-list and the OpenTelemetry endpoint line. Make the same swap in
   `~/.claude/skill-usage/cloud-environment.env` on the Mac and in the
   personal skill `cloud-env-tracking`.
6. **The old address.** Remove `console.monochrome.digital` (delete the old
   Worker, or its custom domain) when nothing uses it any more.

`python3 ~/.claude/skills/atomic-design/scripts/check_atomic.py tools/skill-dashboard`
checks the page code against the atomic-design rules (`atomic.config.json`
maps the folders).
