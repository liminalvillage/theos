# THΞOS website

The website of THΞOS, the Holonic Earth Operating System: an open source
proposal for a prosocial coordination protocol. It shows the whole text of
the proposal and its twelve sectors, which are written in the GitBook at
docs.theos.io.

Built with SvelteKit and prerendered to plain HTML, so any static file host
can serve it.

## Run it

```sh
pnpm install
pnpm dev        # fetches the text, then http://localhost:5173
pnpm build      # fetches the text, then writes the site to build/
pnpm preview    # serves build/
pnpm check      # type-check
pnpm test       # the backdrop's geometry and the GitBook reader
```

Deploy by uploading the contents of `build/`. The build needs `git` and
access to GitHub. The site changes only when it is built again, so a change
in the GitBook reaches it at the next build.

## Where the text lives

The GitBook is the only source of the text and its images. GitBook keeps it
in step with the repository
[liminalvillage/theosdocs](https://github.com/liminalvillage/theosdocs), in
both directions: an edit made in GitBook is committed there, and a commit
there appears in GitBook.

`pnpm content` (run by `pnpm dev` and `pnpm build`) fetches that repository
into `content/`, which this repository ignores. The site reads from it:

- `SUMMARY.md` gives the titles and the order. Its first group is the
  proposal, shown as chapters on the home page. Its second group opens with
  the essay shown on the sectors page, followed by the sectors.
- Each page's address here is made from its title, so renaming a page in the
  GitBook changes its address. `/contribute.md` links to the last chapter, The
  Invitation, at `/#invitation`: if that chapter is renamed, change the link in
  `src/lib/server/llm.ts` too.
- The line under a chapter's or a sector's title, and under the essay's, is
  that page's description in GitBook. A sector page with no text shows as
  "not written yet".
- Images and files come from the GitBook's `.gitbook/assets`. Only the ones
  a page uses are copied into the built site.

To try out a change before it is published, edit the files in `content/`.
While `content/` has uncommitted edits or is on a branch other than `main`,
`pnpm content` leaves it alone.

`src/lib/content/manifest.ts` holds only the site's own name, description
and links.

## Diagrams

The line drawings that explain the proposal are Svelte components in
`src/lib/figures`, drawn in the skin's colours so they follow day and night.

Each one is also stored in the GitBook as an image, `figure-<name>.svg`, so
that the GitBook shows it and decides where it goes and what its caption
says. When this site meets an image with such a name, it draws the live
diagram in its place.

To add or change a diagram: write the component, list it in `names.ts` and
`index.ts` (its default caption and its description for screen readers), run
`pnpm figures` to write the image files into `content/`, and commit them to
the GitBook's repository. In GitBook, insert the image where it belongs.

## Work: the plan people and AI assistants join

`/work/` shows everything THΞOS still needs as **quests**: the twelve tools,
the open protocol questions, writing, and this site. The same plan is
published for AI assistants, so that one prompt, shown on `/work/`, is enough
for any person to take part with theirs:

- `/llms.txt` is the way in, in the [llmstxt.org](https://llmstxt.org) format.
- `/contribute.md` holds the steps an assistant follows, and the five rules.
- `/next.json` lists what can be done now, best first, with what each move
  needs, the person's half and the assistant's half.
- `/work.json` lists every quest, and `/work/<id>.md` gives each one in
  Markdown with its claim links and a prompt to paste.
- `/llms-full.txt` is the whole proposal in one Markdown file.

The quests are [Holons](https://github.com/liminalvillage/holons) quests,
kept in the THΞOS holon on the Nostr relays. `pnpm work`, which `pnpm dev`
and `pnpm build` run, reads them into `generated/work.json` (ignored by git):

- With `THEOS_HOLON` set to the holon's id, it reads the holon, with no key
  needed. If the relays cannot be reached the build fails, so an old plan is
  never published as the current one.
- Without it, it builds a **preview** from `scripts/work-seed.yaml`, and
  every page and file says so.

The THΞOS holon is `holon_pzgrdvjwaeacvqxcmmyvdt8z49ehes`, founded on 25 December
2026 together with its sectors, as described below. `netlify.toml` sets it for the
published site. To see the same quests on your machine, run
`THEOS_HOLON=holon_pzgrdvjwaeacvqxcmmyvdt8z49ehes pnpm dev`.

`pnpm work:seed` prints the first quests made from `scripts/work-seed.yaml`
and from the "Build this first" section of each sector. To write them to
the holon once, as a member, run
`HOLOSPHERE_NSEC=… pnpm work:seed --holon <id> --write`. Keep the key out of
the repository. After that the holon is the source of truth: change quests
in a Holons app, or from an AI assistant connected
to `https://mcp.holons.io/mcp`, not in the YAML. Signing in there goes
through Holons ID (id.holons.io), by email or a Google, Microsoft or
Telegram account; the founding key can be the one Holons ID keeps for you,
which `/account` lets you save. A member writes only after a steward admits
their npub to the holon.

The links on each quest open an issue in the GitBook's repository, filled in with
a title and a `Quest: <id>` line, and the bridge carries it into the holon. Set
`SITE_URL` when building anywhere other than Netlify (Netlify provides `URL`), so that the files for LLMs
carry absolute links.

### One prompt for whatever a person has

The prompt on `/work/` (`entryPrompt` in `src/lib/work/moves.ts`) names no
quest. The assistant starts from what it already knows of its person and
makes two lists: **competences**, what they can do, and **resources**, what
they have or can reach. It shows them both lists, which stay in the
conversation. Then it holds them against what is needed:

- Every move in `/next.json` has `needs`, in the same two lists (`needsOf`).
  The competences are the quest's `skills`. The resources are the quest's own
  `resources`, when it names any (a field, a printer, a van), then the time
  and, for a tool, a place with people to try it.
- `/next.json` also gives the `purpose` and, for each of the twelve lines,
  how far it has come and how many projects its sector hosts.
- Where nothing needs what the person brings, the assistant helps them
  propose what is missing (`create` in `/next.json`): a quest, which is work
  with an end, or a project, which goes on in a place.

Whatever is found, the answer is one of the issues below, sent by the person
under their own name. So anything someone has reaches anything that is needed
by the same road: two lists in, one issue out.

### Where things are

A place is an [H3](https://h3geo.org) cell, the hexagons Holons places holons
on, so a quest, a build and a project are found on the same ground as any
holon. `src/lib/place.js` holds the rules, and every file for assistants
tells a place the same way, as `where`: the cell (`hex`), the wider cells it
lies in (`within`), and its centre (`at`).

- No cell finer than a town is published: resolution 6, about 7 km across. A
  finer one is replaced by its ancestor at that size, so a place never points
  at a household. The wider cells are resolutions 4 and 2. All three are rungs
  of Holons' scale ladder.
- A **project** is where its holon's home cell is, `settings.hex`, as for any
  holon. `pnpm theos:project` sets it from `hex` or `at: [latitude, longitude]`
  in the project's file; a Holons app can set it too.
- A **build** gets its cell from the bridge, when the town's coordinates follow
  its name in the issue (`Lamu, -2.27, 40.90`).
- A **quest** needed in one place carries `hex`, or Holons' own `where`. Most
  have neither: a tool is needed everywhere.

On the pages a place is a link to a map; the cell itself is in the JSON files.
An assistant compares `at` with where its person lives, to start from what is near.

### The map

`/map/` shows the places on a tilted globe, drawn with Mapbox GL as the Holons
kiosk draws its dock map (`src/lib/map/EarthMap.svelte`). Each town-sized cell
stands up as a hexagonal column in its sector's colour, higher the more there
is in it, with the wider cells it lies in outlined round it.

The map stands on THΞOS's roots: the places it grows from, in the valley of
the Tronto. They are listed in `scripts/roots.yaml`, each a holon of its own.
The build reads each root's home cell from its holon (`settings.hex`); the
cell in the file is used in the preview, and when a holon cannot be read.

The lines between places are worked out, never stored (`src/lib/map/model.ts`):

- The roots are one ground: each is joined to the nearest other.
- The same tool in two places: each is joined to the nearest that has it,
  however far.
- The same sector in two places within 100 km. The line is broken where one
  takes from the sector what the other gives, as a garden that draws on the
  well beside the cisterns that fill it.

The map needs a Mapbox public token at build time, in `VITE_MAPBOX_TOKEN`, the
name the kiosk uses; set it in Netlify and in `.env.local`. Without a token,
without WebGL, or when the token is refused, the page shows only its list of
places, which says the same in words. A few examples in
`scripts/projects-seed.yaml` carry coordinates in the same valley, beside the
roots but never in a root's own cell, so the preview has a map.

The small lights are works of regeneration elsewhere, each with a film about
it: the map Spherical keeps at [regen.earth](https://regen.earth).
`scripts/elsewhere.yaml` holds each one's name, its town-sized cell, its films
and one link, not its text. To bring it up to date, export that map as KML and
run `pnpm theos:elsewhere <file.kml>`.

### Drafts: projects that have not joined

The roots and the works elsewhere are projects like any other: each has its
own effect, from -3 to 3, on the twelve sectors. None has joined yet, so each
one's effects are a **draft**: read from outside, from what the project says
of itself in public, and kept modest where little is said. The roots' drafts
are in `scripts/roots.yaml`, the works' in `scripts/elsewhere.yaml`, both in
the shape `pnpm theos:project --file` takes. A correction made there is kept
when the regen.earth map is brought in again; a new work gets a draft from a
file passed as `pnpm theos:elsewhere <file.kml> <drafts.json>`.

The build gathers them in `generated/drafts.json`, and the site shows them as
drafts wherever it shows them (`src/lib/server/drafts.ts`):

- `/projects/drafts/` lists each with its effects and the reason for each.
- On the map a root stands as a column and a work elsewhere as a light, each
  in the colour of the sector it helps most. Roots are tied to their
  neighbours by sector, as hosted projects are; works elsewhere are tied to
  nothing until they join.
- `/projects.json` carries them as `drafts`, apart from `projects`.
- A sector's page counts the works that would belong to it.

The navigator and the count of projects in `/next.json` hold only what the
sectors host. A draft gives way when its people speak: a root the sectors host
(`pnpm theos:project --file <entry> --holon <its holon> --write`) shows the
profile in its own holon, and a work elsewhere that joins under its name
leaves the drafts and stands among the projects.

### The bridge from GitHub

`scripts/bridge.mjs` reads the issues of `theosdocs`, works out what each quest
should say (`src/lib/work/bridge.js`), writes the difference to the holon, answers
each issue in one comment it keeps up to date, and has Netlify rebuild the site.
The workflow `bridge.yml` in `theosdocs` runs it when an issue changes and once a
day. Without `--write` it prints what it would do.

| Issue | What happens |
|---|---|
| Claim | The person's GitHub name goes on the quest, one quest at a time. Closing the issue lets it go. |
| Blocked | The quest shows as stuck until the issue is closed. Only for someone on it, or a steward. |
| Build | The quest shows as ready to be tried. The repository and place, with its cell, join the plan once accepted. |
| Tried, Offer | Whoever holds the quest is told. Nothing is written. |
| Proposal | Becomes a quest once accepted and labelled `tool`, `protocol`, `writing` or `site`. |
| Project | A steward is told. Nothing is written: the steward founds its holon with `pnpm theos:project`, as below. |

A steward accepts by adding the label `accepted`. It counts only from the GitHub
names in the variable `STEWARDS`, and only for the text as it stood then. This is
the rule to keep: AI assistants read these pages and the holon keeps its history,
so nothing a stranger writes gets there before a steward has read it.

It is set up in the settings of `theosdocs`:

- Secret `BRIDGE_NSEC`: the bridge's own key, seated in the holon as a member. It
  refuses to run with a key that speaks for the holon, so never give it the
  founding key. If it leaks, remove that member and seat a new one.
- Secret `NETLIFY_BUILD_HOOK`: the address of a build hook on Netlify.
- Variable `STEWARDS`: GitHub names, separated by commas.
- Variable `BRIDGE`: `on` to run it. Anything else stops it.

### What to do next

`src/lib/work/moves.ts` turns the quests into **moves**, and every surface reads
them from there: the finder on `/work/`, `/next.json` and each quest's page.

- There are four kinds: `unblock` a quest someone is stuck on, `try` one in
  review, `start` one that is free, and `spread` a tool that works to another
  place. A finished tool stays on the list as `spread`, so the list renews itself.
- What is stuck comes first, then what needs trying, then new work by priority
  and by how many quests wait for it.
- The home page ends with the twelve sectors' descriptions from the GitBook, told
  as if they were so. A line counts as begun only where a build is reported on
  its sector's tool, whatever the quest's status says.

## The holons: THΞOS, its sectors, their projects

THΞOS is a master holon. Each of the twelve sectors is a holon linked to it,
and each project is a holon hosted by a sector.

- The master's settings hold the `framework`: the sectors in order, each with
  its key (its file's name in the GitBook) and its holon's id.
- A project's holon holds its profile, a record in the `projects` lens with
  its `effects`: a whole number from -3 to 3 for each sector it changes.
- The project is labelled with, and hosted by, the sector it helps most. A
  tie goes to the first sector in order, and `sector` in the profile can
  choose another one it helps. The label is worked out, not stored.
- Every sector a project affects points to its profile, so a farm that feeds
  people and drains the well is hosted by Food and also seen by Water.

```sh
pnpm theos:found                                   # shows the plan
HOLOSPHERE_NSEC=… pnpm theos:found --write         # founds all thirteen
pnpm theos:project --file farm.yaml                # shows label and effects
HOLOSPHERE_NSEC=… THEOS_HOLON=… pnpm theos:project --file farm.yaml --write
HOLOSPHERE_NSEC=… THEOS_HOLON=… pnpm theos:project --admit <holon> --write
```

THΞOS itself is founded already: running this again without `--master` would
found a second one. `--master <id>` adds the sectors to a holon you already
founded, or finishes a run that stopped. The key in `HOLOSPHERE_NSEC` becomes
the anchor of every holon it founds: whoever holds it speaks for them, so keep
it in a password manager or the system keychain. A project can be founded with
its own people's key; a steward of THΞOS then hosts it with `--admit`. An entry
in `scripts/projects-seed.yaml` shows the shape of the file.

`pnpm work` also reads the projects, into `generated/projects.json`. The site
shows them at `/projects/`, in the zoomable `/navigator/`, on each sector's page and in `/projects.json`.
Each sector has one colour (`--sector-1` to `--sector-12` in `src/app.css`), and its links use it.
Without `THEOS_HOLON` it shows the examples in `scripts/projects-seed.yaml`.

## The backdrop

The background is the Seed of Life skin from kronOS, drawn on a canvas behind
the page: seed, flower and Metatron's cube nested inside one another, each
cube carrying one of the five Platonic solids.

- `src/lib/backdrop/seed-of-life.ts` is the renderer, ported unchanged from
  kronOS (`apps/kronos/src/lib/themes/backdrop/skins/seed-of-life.ts`), with
  its tests. It is © Rigenerativa SRL and marked proprietary in its header.
- `src/lib/components/Backdrop.svelte` drives it. In kronOS the skin follows
  the Flow dial; here the page is the camera. Scrolling down zooms out through
  the figures, and each of the twelve sectors turns them 30°.
- `src/lib/backdrop/camera.svelte.ts` holds where each route rests.

The colours are that skin's day and night palettes, set as CSS variables in
`src/app.css`; the canvas reads them from there. With reduced motion the
figure rests still, and without JavaScript a CSS version of it shows instead.
