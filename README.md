# THΞOS website

The website of THΞOS, the Holonic Earth Operating System: an open source
proposal for a prosocial coordination protocol. It carries the whole text of
the proposal (previously the GitBook at docs.theos.io) and its twelve sectors.

Built with SvelteKit and prerendered to plain HTML, so any static file host
can serve it.

## Run it

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # writes the site to build/
pnpm preview    # serves build/
pnpm check      # type-check
pnpm test       # the backdrop's geometry tests
```

Deploy by uploading the contents of `build/`.

## Edit the text

All of the text is markdown in `src/lib/content`:

- `chapters/<slug>.md`: the ten chapters of the proposal, shown on the home
  page in the order listed in `manifest.ts`.
- `sectors/<slug>.md`: the twelve sectors. A sector whose file is empty shows
  as "not written yet" and invites a first draft; write in the file and the
  page appears.
- `sectors/_slicing-the-pie.md`: the essay on the sectors page.
- `manifest.ts`: titles, order, and the site's name and description.

Images used by the text live in `static/images/docs`.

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
