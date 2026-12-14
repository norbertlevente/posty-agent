# Changelog

All notable changes to the Posty CLI are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.6.2] - 2026-12-14

### Changed
- YouTube is back in the docs, skills and examples. A YouTube post made through
  the CLI or the API is saved as a draft; the answer's notices link to it in
  Posty, where the user publishes it.
- Google Business Profile and LinkedIn company pages are listed as live.

## [1.6.1] - 2026-12-14

### Removed
- YouTube was removed from the docs, skills and examples.

## [1.6.0] - 2026-11-11

### Added
- **Change posts after they are made.** `posts:get <id>` shows one channel's
  post in full: every part with its media, the alt text of each file, the
  video cover, the settings, the tags, the state, the publish time and, for a
  failed post, the reason. `posts:update <id>` changes a scheduled, draft or
  failed post: send every part as `-c` like `posts:create` (or `--json` with
  `{date, type, settings, parts:[{content, attachments, altText, cover}]}`);
  without `-s` it keeps the post's time, and without `-t` a draft stays a
  draft and anything else is scheduled. Media keep their alt text and cover
  unless new ones are given; tags are kept; a published post is refused;
  saving a failed post schedules it again. `posts:reschedule <id...> -s
  <date>` changes only the time. `posts:retry <id...> [-s date]
  [--confirmed]` tries failed posts again, and Posty decides per post without
  ever risking a second copy: at once only when nothing can have reached the
  platform (media never arrived, a disconnected channel once reconnected, a
  limit once passed); content the platform refused is not retried (fix it
  with `posts:update`); a failure that may have come after the platform took
  the post needs `--confirmed` after the user checked. Answers quote the
  platform's exact message and raw response.
- **Alt text.** `--alt <text>` (repeatable) on `posts:create` and
  `posts:update` gives alt text to the media of the post itself (the first
  `-c`), in order. In `--json`, `alt` on the media item.
- **`skills/posty-writing`**, a writing skill: post ideas, hooks and
  headlines, opening lines, formatting, threads, each network's writing rules
  (Pinterest included) and a check before publishing. It writes in the user's
  language. Shipped in the `posty-cli`, `posty-cursor` and `posty-grok`
  plugins.
- **`scripts/check-skills.mjs`** checks that the copies of each skill match
  their source under `skills/`, that no skill uses a dash, and that every
  relative link resolves; `--sync` makes the copies first.

### Changed
- **`SKILL.md` rewritten** (about 700 lines instead of 1100). The workflow
  has a Confirm step: show the user, per channel, the account, the text, the
  media and the local publish time, and wait for a yes (or save a draft). The
  channel table has a Status column: Pinterest is live for everyone since
  2026-10-27, Mastodon, Pixelfed, Tumblr, WordPress, Ghost, Dev.to, Google
  Chat and Microsoft Teams are in beta, Google Business Profile and LinkedIn
  Pages are coming soon, and `integrations:list` may show a newer channel.
  New in "Behaviours that surprise people": X posts lose their links, read
  `notices` (links removed, the 24 hour caps of YouTube and TikTok), and HTTP
  402 means the monthly X quota is used up. Video covers (`--cover-frame`,
  `--cover-image`, and `thumbnailTimestamp` / `thumbnail` in `--json`) are
  documented. Fixed examples: no more `PATH=` (it overwrote the shell's
  path), no comment after a line continuation, no truncating a long text
  (rewrite it and show the user), no past dates, the real `integration` /
  `value` keys in the JSON example, and Pinterest `boards` in the tools
  table. FotoAI, billing, account creation, key scopes, rate limits and the
  analytics repair moved to `reference/details.md` (shipped in the package).
- **The MCP plugin's skill** lists `read_settings`, `update_settings`,
  `open_posty`, `get_post`, `update_post`, `reschedule_post` and `retry_post`,
  `altText` and `cover` on post entries, the rule to save a missing timezone
  with `update_settings`, the X link rule, the monthly X quota and the 24
  hour caps. It says plainly that the MCP server has no analytics. The
  ChatGPT, Cursor and Grok skills change a post with `update_post`.
- **`PROVIDER_SETTINGS.md` and `HOW_TO_RUN.md`:** Pinterest is no longer
  beta; the beta and coming soon channels are listed.

## [1.5.0] - 2026-11-11

### Added
- **Video covers.** `posts:create --cover-frame <seconds>` picks the frame of
  the post's first video to show as the cover (Instagram and TikTok), and
  `--cover-image <url>` sets a separate cover picture (Instagram). The same
  fields (`thumbnailTimestamp` in milliseconds, `thumbnail`) work on media
  items in `--json`.

## [1.4.1] - 2026-11-02

### Changed
- **The licence is easier to detect.** `LICENSE` now holds only the verbatim
  AGPL-3.0 text, so GitHub and npm show the licence. The copyright line and the
  Postiz attribution are in the new `NOTICE` file. `package.json` now says
  `AGPL-3.0-or-later`, as the notice always did.

### Fixed
- **API errors print the server's sentence, not its JSON.** A refusal used to
  read `API Error (402): {"statusCode":402,"message":"…","url":"…"}`; it now
  reads `API Error (402): The monthly limit is 100 X posts and 100 are
  already used. The count resets on 2026-11-03. You can still save it as a
  draft.` The same applies to `auth:status` when it cannot verify a key. The
  raw body is unchanged on `ApiError.body` for scripts.

## [1.4.0] - 2026-09-28

### Added
- **FotoAI (fotoai.hu) commands.** `fotoai:status`, `fotoai:models`,
  `fotoai:generate` and `fotoai:get` generate images and videos with the key
  owner's own FotoAI account and credits and save them into the workspace's
  media library, ready for `posts:create`. `fotoai:generate` only prices the
  job unless `--yes` is given, and never spends more than the price it
  quoted; `--wait` returns the media paths in the same call. A key whose
  owner has not connected FotoAI gets the link to connect it. Needs the
  Posty API with `/public/v1/fotoai/*` (media:write). On a Posty server
  where FotoAI is not switched on yet, the commands say "FotoAI is not
  available on this Posty server yet" instead of printing a raw 404.

### Changed
- **Pinterest is a live BETA channel** in `SKILL.md`, `HOW_TO_RUN.md` and
  `PROVIDER_SETTINGS.md`: a pin is visible only to the account that created
  it until Pinterest grants Standard access. `PROVIDER_SETTINGS.md` has its
  settings (`board` required, from `integrations:trigger <id> boards`;
  optional `title` up to 100 characters and `link`). Only Google Business
  Profile and LinkedIn company pages are still pending.

## [1.3.0] - 2026-09-25

### Fixed
- **`auth:status` for a key that has no plan yet.** The probe is now
  `GET /public/v1/subscription`, which answers for any valid credential. A
  fresh `auth:signup` key was reported as "expired or invalid" because the
  old probe (`GET /public/v1/integrations`) is plan-gated. A valid key of an
  unpaid workspace now answers `authenticated: true, apiAccess: false,
  reason: "no-plan"` (exit 0). The method label follows the credential
  (`psty_` key or `pos_` OAuth token), not the file it is stored in; it said
  "OAuth2" for every stored key. The output also carries `source`,
  `plan` and `subscriptionState`.
- **`auth:signup` off a terminal** prints a second command that keeps every
  option of the first run (`--api-url`, `--language`, `--workspace-name`,
  `--timezone`). The timezone defaults to the one saved by `config:set`,
  then to this machine's own zone (`Intl`).
- **A 403 scope refusal** no longer says "credentials rejected, run
  auth:login": it names the missing permission and the key owner's role. A
  401 for a workspace without a plan with API access points at
  `billing:plans` instead of `auth:login`.
- **`billing:status`** names the pending checkout by plan, start time and
  expiry, not by its session id.
- **Any other 403** (for example a scoped key on `billing:manage` or
  `billing:subscribe`) no longer adds "Your credentials were rejected. Run
  posty auth:login". Only a 401 means rejected credentials; a 403 now says
  the credential is valid but not allowed to do this, and the server's
  message says why.
- **`auth:signup --help`** says `--timezone` defaults to the zone saved by
  `config:set`, else the system time zone, as the code does.
- **`billing:subscribe` and `billing:manage` print their note once**, on
  stderr. The JSON on stdout no longer repeats it as `note`;
  `billing:subscribe` keeps `apiAndMcpAccess` for a script to act on. The
  Alap warning names `posty billing:plans`, not the MCP tool `get_plans`.
- **A 403 on `posts:create`** for a channel outside a scoped key's channels
  goes through the same rule: it says the credential is valid but not
  allowed, never "run auth:login". Checked for every command: they all
  report failures through the one `fail()` helper.
- **`posts:connect`** gets a clean answer from the server for an unknown or
  another workspace's post (404) and for a post that is already connected
  (409), where it used to be a 500.
- **`posts:delete <id>` deletes one post.** Only that channel's post, with
  its thread or comments, is deleted and only its publishing workflow is
  stopped; the other channels of the same group stay scheduled. It used to
  delete the whole group. It prints `{ "deleted": true, "id": "...",
  "count": 1 }` and fails with a 404 for an unknown or already deleted id.
  (The server used to answer a successful delete with `{ "error": true }`.)

### Added
- **`posts:delete-group <group>`** deletes a whole group: the post on every
  channel it went to (`DELETE /public/v1/posts/group/{group}`). The group ID
  is the `group` field of `posts:list`. Prints `{ "deleted": true, "group":
  "...", "count": n }`.
- **`posts:create` sends an `Idempotency-Key`** (a new UUID per run) and,
  after a network failure or a 5xx, retries once with the same key, so a
  lost answer cannot create the post twice.
- `billing:subscribe` says so on stderr when the chosen plan has no API or
  MCP access (`apiAndMcpAccess: false`, Alap): after the payment the key
  still reaches only the billing commands.


### Added
- **Subscription.** `posty billing:plans` (the four plans, prices in forint,
  limits, the trial rule, the current tier), `posty billing:subscribe --tier
  <alap|pro|kreator|csapat> --period <monthly|yearly> [--open]` (a Stripe
  Checkout link; nothing is charged, the person pays with their own Link
  wallet or card), `posty billing:status` (none, trialing, active, past_due,
  read_only, cancelled, plus any unpaid checkout) and `posty billing:manage
  [--open]` (the Stripe billing portal). Backed by `GET /public/v1/plans`,
  `POST /public/v1/subscriptions/checkout`, `GET /public/v1/subscription`
  and `GET /public/v1/subscription/portal`, all of which answer before the
  workspace has a plan with API access. The checkout and the portal need a
  full-workspace key or an OAuth token of the payer.
- **Account sign-up.** `posty auth:signup --email <address> [--code <code>]
  [--accept-terms] [--workspace-name <name>] [--timezone <IANA>]
  [--language hu|en|de|cs]` creates a new Posty account with a one-time code
  e-mailed to the address (`POST /public/v1/signup/start`, then
  `POST /public/v1/signup/complete`) and stores its full-workspace key like
  `auth:login` does (0600, never printed). The person must accept the terms
  and the privacy notice: `--accept-terms`, or a yes on the terminal. Accounts
  created this way have **no free trial**; the next step is
  `billing:plans` and `billing:subscribe`. Off a terminal the first run only
  sends the code and prints the command to run next. The workspace name flag
  is `--workspace-name` because `--workspace` is the global workspace id.

## [1.2.0] - 2026-09-16

### Added
- **Workspaces.** `posty workspaces:list` shows every workspace the
  credential can act on (`GET /public/v1/workspaces`, new), with `current`
  marking the active one; `posty workspaces:use <id>` stores the choice and
  the CLI sends it as the `showorg` header on every request;
  `posty workspaces:current` prints it. `--workspace <id>` (global) and
  `POSTY_WORKSPACE` override it for one command or one shell.
- `posty auth:login` asks which workspace to use when the new key spans
  several (the approval page can now grant "All my workspaces"), and stores
  the id when it spans one. `auth:status` reports the workspace.
- `config:set workspace <id>` is the home of the choice for a key that comes
  from `POSTY_API_KEY` rather than from a device login.

## [1.1.0] - 2026-09-08

### Added
- `posty upload:link` and `posty upload:files <id>`: a browser upload link for
  a file that is not on this machine. The person opens the link signed out,
  drops the files, and `upload:files` returns what arrived with the `path` to
  pass to `posts:create -m`. Backed by `POST /public/v1/upload-link` and
  `GET /public/v1/upload-link/:id`.

## [1.0.0] - 2026-08-11

First public release.

### Added
- **Explicit timezones, no guessing.** The backend reads a
  `--date`/`--startDate`/`--endDate` value without a timezone designator in
  the server's clock (UTC), silently shifting a Hungarian "12:00" by one or
  two hours. The CLI now refuses that ambiguity instead of assuming a zone
  (an earlier draft defaulted to Europe/Budapest; the owner rejected any
  silent assumption). A date is resolved in priority order: an explicit
  offset in the string (`Z`, `+01:00`) → the new `--timezone <IANA name>`
  flag on `posts:create`/`posts:list` → `POSTY_TIMEZONE` → the `timezone`
  saved in `~/.posty/config.json` → otherwise a naive date is a **hard
  error** whose message names all four remedies. Conversion is DST-aware and
  the resolved UTC instant is echoed on stderr whenever a timezone is
  applied. Numeric offsets (`+02:00`, `UTC+2`, `Etc/GMT+2`) are rejected as
  timezone *values* — LLMs and humans must not hand-compute DST; offsets
  belong inside the date string. An invalid timezone at any rung is an
  error, not a fall-through.
- `posty config:set timezone <IANA>` / `posty config:get [key]` — persistent
  CLI settings in `~/.posty/config.json` (kept separate from
  `credentials.json`; survives `auth:logout`). On a TTY, `posty auth:login`
  now detects the machine's timezone after a successful login and asks the
  user to confirm saving it; off-TTY it never prompts.
- `posts:create --type now` publishes immediately; `--date` becomes optional.
- `posts:find-slot <integration-id>` — the next free publishing slot for a
  channel (`GET /public/v1/find-slot/:id`), usable directly as a
  `posts:create --date`.

### Changed
- **Strict output contract.** Results are JSON on stdout and nothing else;
  status lines ("✅ Post created…", "📋 Posts:") moved to stderr. The
  documented `posty upload … | jq -r '.path'` pattern previously failed
  because the decorative header made stdout invalid JSON.
- Unknown flags and commands are now an error (yargs `.strict()`) instead of
  being silently ignored — a typoed `--comments` used to post with the
  comments missing and no warning.
- Auth failures (401/403) now tell the user to run `posty auth:login` or check
  `POSTY_API_KEY`; 429 answers explain the per-key/per-route/per-hour bucket.
- `analytics:*` look-back flag is `--days` (the old `-d`/`--date` spellings
  still work); the value is validated as a positive whole number.
- Dropped the `node-fetch` dependency in favour of Node's built-in fetch —
  the ESM-only `node-fetch@3` could not be `require`d from the CJS build on
  Node 18/20 — and removed the stray `@types/pg` runtime dependency left over
  from the deleted auth server.
- The stale `--client-id`/`--client-secret` mention in the "no authentication
  found" error is gone; those flags never existed.

### Removed
- `server/` — the standalone device-flow auth server that was never deployed
  and had been superseded by the flow inside Posty's backend.
- The working-note markdown files (`SUMMARY.md`, `SYNTAX_UPGRADE.md`,
  `FEATURES.md`, `QUICK_START.md`, `PROJECT_STRUCTURE.md`,
  `PROVIDER_SETTINGS_SUMMARY.md`, `INTEGRATION_SETTINGS_DISCOVERY.md`,
  `INTEGRATION_TOOLS_WORKFLOW.md`). What they said that mattered lives in
  `SKILL.md`, `HOW_TO_RUN.md`, `PROVIDER_SETTINGS.md` and
  `SUPPORTED_FILE_TYPES.md`.
- The `agent-media` recommendation from `--help` — its removal from the docs
  was already recorded below, but it had survived in the epilogue.

### Fixed
- `SKILL.md`: the multi-platform JSON example used a made-up
  `{"integrations": …, "provider": …}` shape the API rejects; it now shows the
  real request body. A thread example passed `-d 2000` (2000 **minutes** — the
  delay unit is minutes, not milliseconds). The rate-limit table and the
  "what Posty does not do" section still described the deleted AI-video
  routes.

---

## Pre-release development history

Nothing below was ever published to npm. These headings describe builds that
existed only in development, before the package was first released as 1.0.0
above -- including a 2.x line that no user could ever have installed. They are
kept because they are an accurate record of what changed, and rewriting them
to look tidy would be the dishonest option.

## Earlier development work

### Changed
- **The npm package is now `posty-cli`.** It was `posty`, which on npmjs.com is
  an unrelated UK-postcode library by another author — so `npm install -g posty`
  installed that package, successfully and silently, and publishing under that
  name could never have succeeded. `posty-cli` was confirmed available.
  **The command is still `posty`**: it comes from `bin`, not from `name`, and
  the command name was never the source of the conflict. Nothing a user types
  changes.
- **Documentation now describes Posty, not upstream Postiz.** Every markdown
  file claimed "28+ channels" including Reddit, Mastodon, Discord, Slack,
  Telegram, Kick, Twitch, Lemmy, Farcaster, Nostr, VK, Medium, Dev.to,
  Hashnode, WordPress and ListMonk. The supported set is X, Facebook,
  Instagram (and Instagram standalone), Threads and Bluesky, with YouTube
  coming and LinkedIn, TikTok and Google Business Profile blocked on those
  platforms' own approval. The other providers' code is untouched on the
  server; it is simply no longer documented or offered.
- Provider settings are transcribed from the server's validation DTOs rather
  than invented. Corrections include TikTok's `privacy_level` (documented as
  `privacy`, which is silently ignored), YouTube's 500-character total tag
  budget, and the absence of `playlistId` and `companyId`.
- Rate limits documented for the first time: per key, per route, per hour —
  600 reads, 60 publish/delete, 30 analytics and uploads, 10 for the video
  routes.
- Authentication documented for the first time: named, scoped, hashed,
  show-once keys whose permissions are re-checked against their owner's current
  role on every request, and the device flow behind `posty auth:login`.
- `api.posty.hu` is live. `docs.posty.hu`, `cdn.posty.hu` and `mcp.posty.hu`
  are not, and no longer appear.

### Removed
- Claims of AI video generation. The routes exist and are rate-limited; the
  feature does not work and is not offered.
- A recommendation to generate media with a third-party `agent-media` CLI.
- `examples/reddit-post.json`.
- `npm install -g posty` from every install instruction. That name on npmjs.com
  belongs to an unrelated UK-postcode library by another author, and installing
  it succeeds silently.
- `--image` and `--comments` from every example. Neither is a registered
  option; yargs ignores unknown flags, so commands using them posted with the
  comments and the media missing and no error.

### Fixed
- `server/SERVER.md` is marked superseded. That standalone device-flow service
  was never deployed; the flow lives in Posty's own backend.
- `SUPPORTED_FILE_TYPES.md` had promised PDF, DOC, MP3, SVG, MOV, MKV, WEBM and
  AVI. The server accepts eight MIME types, sniffed from magic bytes.

## [2.0.15-dev] (never published)

### Fixed
- `auth:login` pointed at `cli-auth.posty.hu`, a service that was never deployed
  and whose hostname does not resolve, so the device flow could not work at all.
  It now points at Posty's own backend, which serves the same wire contract.

## [1.0.0-dev] - 2026-02-13 (never published)

### Added
- Initial release of the Posty CLI, forked from Postiz's agent.
- `posts:create`, `posts:list`, `posts:delete`
- `integrations:list`
- `upload`
- Configuration via `POSTY_API_KEY` and `POSTY_API_URL`
- `SKILL.md` for AI-agent usage
