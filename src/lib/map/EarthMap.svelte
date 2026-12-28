<!--
  The Earth with what has a place on it, drawn with Mapbox GL as the Holons
  kiosk draws its dock map: H3 cells as map layers over satellite ground.
  The grid is always drawn, at the scale in view: cells as wide as a continent
  from far out, down to a town's close in. A cell that holds something is lit,
  in the colour of the sector that weighs most in it. Here the globe is tilted,
  each town-sized cell stands up as a hexagonal column, and the lines between
  places follow the curve of the Earth. Works of regeneration elsewhere
  (regen.earth) are small lights on the same globe, each in the colour of the
  sector it is read as helping most.

  The map is the ground of its whole page: it fills the window and stays put
  while the text moves over it. What nothing lies over is its window (.pane):
  beside the text on a wide screen, a gap in the text on a narrow one. The
  buttons, the credits and the hint are set in the window, and a place that is
  shown comes to rest in it.

  It needs a Mapbox token at build time (VITE_MAPBOX_TOKEN, the kiosk's name
  for it) and WebGL. Without either it shows nothing, and the page's list of
  places says the same in words.

  The places' own outlines come ready from the server. The grid needs the H3
  library, which is large, so it is loaded with the map and not before (grid.ts).
  The map is always in the night palette, which reads on dark ground.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { camera } from "$lib/backdrop/camera.svelte";
  import type { Link, Spot } from "./model";

  type Ring = [number, number][];
  let {
    spots,
    links,
    elsewhere = [],
    sectors = [],
    live = $bindable(false),
  }: {
    spots: (Spot & { label: string; ring: Ring })[];
    links: (Link & { path: [number, number][] })[];
    /** Works that have not joined: each with its drafted effects as [sector, value], its films (YouTube ids) and its links. */
    elsewhere?: {
      /** Its town-sized cell. */
      hex: string;
      land: string | null;
      name: string;
      at: [number, number];
      sector: number;
      effects: [number, number][];
      films: string[];
      site: string | null;
      profile: string;
    }[];
    /** The sectors' names, for telling effects in words. */
    sectors?: { number: number; title: string }[];
    /** Whether the map is drawn, so the page can offer to fly to a place. */
    live?: boolean;
  } = $props();

  const TOKEN: string = import.meta.env.VITE_MAPBOX_TOKEN ?? "";
  /** Each thing in a cell adds this much to its column, in metres. */
  const STOREY = 900;

  let wrap: HTMLDivElement;
  let container = $state<HTMLDivElement>();
  /** The map's window: the part of it nothing lies over. */
  let pane = $state<HTMLDivElement>();
  /** No WebGL, or the library did not load: the page's list stands alone. */
  let failed = $state(false);
  let map: any = null;
  let popup: any = null;
  let mapboxgl: any = null;
  /** The ground an open card points at. */
  let ground: [number, number] | null = null;
  /** What had the focus before the first card opened, which gets it back when the last one closes. */
  let opener: HTMLElement | null = null;
  /** The last touch came from the keyboard, so focus may bring its target into view. */
  let keyed = false;
  /** Someone has touched the map, so it no longer turns by itself. */
  let touched = false;
  let carded = $state(false);
  /** Seen from far enough out for the works elsewhere to be in view. */
  let far = $state(false);
  /** The grid's own code, which brings the H3 library: loaded with the map. */
  let h3: typeof import("./grid") | null = null;
  /** The whole Earth's grid as last drawn, and the size of the cells last lit: neither is drawn twice. */
  let whole = "";
  let litRes = -1;
  /** A redrawing of the grid that is waiting its turn. */
  let due = 0;

  const KIND: Record<Spot["things"][number]["kind"], string> = {
    root: "where THΞOS is rooted",
    project: "a project",
    build: "a tool that works here",
    need: "a tool needed here",
  };

  // The map lies over the site's own figure, which rests meanwhile.
  $effect(() => {
    camera.covered = !!TOKEN && !failed;
    return () => {
      camera.covered = false;
    };
  });

  /** A sector's colour in the night palette, as the wrapper wears it. */
  function colour(sector: number | null): string {
    const style = getComputedStyle(wrap);
    return style.getPropertyValue(sector ? `--sector-${sector}` : "--accent").trim() || "#e3bf6a";
  }

  const collection = (features: object[]) => ({ type: "FeatureCollection", features });

  function data() {
    return {
      cells: collection(
        spots.map((s) => ({
          type: "Feature",
          properties: { hex: s.hex, color: colour(s.sector), height: STOREY * s.things.length },
          geometry: { type: "Polygon", coordinates: [s.ring] },
        })),
      ),
      points: collection(
        spots.map((s) => ({
          type: "Feature",
          properties: { hex: s.hex, color: colour(s.sector), name: s.label, count: s.things.length },
          geometry: { type: "Point", coordinates: [s.at[1], s.at[0]] },
        })),
      ),
      elsewhere: collection(
        elsewhere.map((w, i) => ({
          type: "Feature",
          properties: { i, name: w.name, color: colour(w.sector) },
          geometry: { type: "Point", coordinates: [w.at[1], w.at[0]] },
        })),
      ),
      links: collection(
        links.map((l) => ({
          type: "Feature",
          properties: { color: colour(l.sector), kind: l.kind, strain: l.strain, offset: beside(l) },
          geometry: { type: "LineString", coordinates: l.path.map(([lat, lng]) => [lng, lat]) },
        })),
      ),
    };
  }

  /** Two places can be tied through several sectors: their lines run side by side, this many pixels off the middle. */
  function beside(link: Link): number {
    const same = links.filter((l) => l.from === link.from && l.to === link.to);
    return (same.indexOf(link as (typeof links)[number]) - (same.length - 1) / 2) * 3.2;
  }

  /** The grid at the scale in view, and in it the cells that hold something. */
  function grid() {
    if (!map || !h3) return;
    const bounds = map.getBounds();
    if (!bounds) return;
    const view = { west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() };
    const { res, cells, whole: all } = h3.gridFor(view, map.getZoom());
    // Seen whole, the Earth has the same cells however it is turned.
    const key = all ? `${res}` : "";
    if (!key || key !== whole) {
      map.getSource("grid")?.setData(
        collection(cells.map((c) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: h3!.edge(c) } }))),
      );
    }
    whole = key;
    if (res === litRes) return;
    litRes = res;
    const placed = [
      ...spots.map((s) => ({ hex: s.hex, sector: s.sector, weight: s.things.length })),
      ...elsewhere.map((w) => ({ hex: w.hex, sector: w.sector, weight: 1 })),
    ];
    map.getSource("lit")?.setData(
      collection(
        h3.litAt(placed, res).flatMap((l) => {
          const ring = h3!.ring(l.hex);
          return ring
            ? [{ type: "Feature", properties: { hex: l.hex, count: l.count, color: colour(l.sector) }, geometry: { type: "Polygon", coordinates: [ring] } }]
            : [];
        }),
      ),
    );
  }

  /** While the view moves the grid follows it, a few times a second. */
  function soon() {
    if (due) return;
    due = window.setTimeout(() => {
      due = 0;
      grid();
    }, 120);
  }

  /** Goes into a lit cell: a town opens what is in it, a wider cell comes to fill the view. */
  function enter(hex: string) {
    if (!map || !h3) return;
    if (spots.some((s) => s.hex === hex)) return show(hex);
    const here = elsewhere.filter((w) => w.hex === hex);
    if (here.length) return showElsewhere(here);
    // Not marked essential, so someone who asked for less motion is taken there at once.
    map.fitBounds(h3.boxOf(h3.edge(hex)), { padding: 40, pitch: map.getPitch(), bearing: map.getBearing(), duration: 1400 });
  }

  /** A card's title, which stays put, and the rest, which scrolls under it when there is not the room. */
  function sheet(title: string): { el: HTMLElement; body: HTMLElement } {
    const el = document.createElement("div");
    el.className = "sheet";
    el.appendChild(document.createElement("h3")).textContent = title;
    const body = el.appendChild(document.createElement("div"));
    body.className = "body";
    return { el, body };
  }

  /** What is in a cell, as the popup shows it. Built as nodes, so no name is ever read as markup. */
  function card(spot: (typeof spots)[number]): HTMLElement {
    const { el, body } = sheet(spot.label);
    const list = body.appendChild(document.createElement("ul"));
    for (const t of spot.things) {
      const item = list.appendChild(document.createElement("li"));
      const a = item.appendChild(document.createElement("a"));
      a.href = t.href;
      a.textContent = t.title;
      if (t.kind === "root") a.rel = "noopener";
      item.append(`, ${t.what ? `${t.what}; ` : ""}${KIND[t.kind]}`);
      if (t.kind === "root" && t.touches.length) {
        item.appendChild(told(t.touches.map((e) => [e.sector, e.value])));
        if (t.profile) item.appendChild(more(t.profile, t.draft ? "A draft, read from outside: see why" : "See why"));
      }
    }
    return el;
  }

  const signed = (v: number) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`);

  /** Effects in words, each in its sector's colour. */
  function told(effects: [number, number][]): HTMLElement {
    const p = document.createElement("p");
    effects.forEach(([n, value], i) => {
      if (i) p.append(" · ");
      const span = p.appendChild(document.createElement("span"));
      span.style.color = colour(n);
      span.textContent = `${sectors.find((s) => s.number === n)?.title ?? ""} ${signed(value)}`;
    });
    return p;
  }

  function more(href: string, text: string): HTMLElement {
    const small = document.createElement("small");
    const a = small.appendChild(document.createElement("a"));
    a.href = href;
    a.textContent = text;
    return small;
  }

  /** Works elsewhere, as the popup shows them: a work's name, its land, its films and its link. Two in one town share a card. */
  function elsewhereCard(works: typeof elsewhere): HTMLElement {
    const [first] = works;
    if (works.length === 1) {
      const { el, body } = sheet(first.name);
      if (first.land) body.appendChild(document.createElement("p")).textContent = first.land;
      about(body, first);
      return el;
    }
    const { el, body } = sheet(works.every((w) => w.land === first.land) && first.land ? first.land : `${works.length} works here`);
    for (const work of works) {
      body.appendChild(document.createElement("h4")).textContent = work.name;
      about(body, work);
    }
    return el;
  }

  /** A work's effects and where to learn more of it. */
  function about(body: HTMLElement, work: (typeof elsewhere)[number]) {
    body.appendChild(told(work.effects));
    const links = body.appendChild(document.createElement("p"));
    const link = (href: string, text: string) => {
      if (links.childNodes.length) links.append(" · ");
      const a = links.appendChild(document.createElement("a"));
      a.href = href;
      a.rel = "noopener";
      a.textContent = text;
    };
    work.films.forEach((id, i) => link(`https://www.youtube.com/watch?v=${id}`, work.films.length > 1 ? `Film ${i + 1}` : "Watch the film"));
    if (work.site) link(work.site, "More about it");
    body.appendChild(more(work.profile, "A draft, read from outside: see why"));
  }

  /** From a card to the place it points at, tip and gap together, in pixels. */
  const STEM = 24;

  /** A part of the map, in its own pixels, which are the screen's. */
  type Box = { left: number; top: number; right: number; bottom: number };

  /** How far down the screen the page's header reaches, with a little air. */
  const covered = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  /** Whether the window is a gap in the text and moves with it, or stands beside the text. */
  const inFlow = () => getComputedStyle(pane!).position !== "fixed";
  /** The window where it lies on the map: all of it beside the text, the part on the screen where it is a gap in the text. */
  function part(): Box {
    const r = pane!.getBoundingClientRect();
    if (!inFlow()) return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    return { left: r.left, right: r.right, top: Math.max(r.top, covered()), bottom: Math.min(r.bottom, window.innerHeight) };
  }
  /** Whether too little of the window is on the screen to show a place in. */
  function away(): boolean {
    const here = part();
    return inFlow() && here.bottom - here.top < 0.7 * pane!.clientHeight;
  }

  /** The window as the map has it, or as it will once reveal() has brought it under the header. */
  function seen(): Box {
    if (!away()) return part();
    const r = pane!.getBoundingClientRect();
    const top = covered();
    return { left: r.left, right: r.right, top, bottom: Math.min(window.innerHeight, top + r.height) };
  }

  /** The padding that sets the middle of the map in the middle of its window. */
  function around(box: Box = seen()) {
    return {
      top: Math.max(0, box.top),
      left: Math.max(0, box.left),
      right: Math.max(0, container!.clientWidth - box.right),
      bottom: Math.max(0, container!.clientHeight - box.bottom),
    };
  }

  /** Sets the tallest a card may be, and answers how far down the window its place must lie for it to fit. */
  function fit(box: Box): number {
    const tall = box.bottom - box.top;
    // The strip kept free under a place, for its name and, in a narrow window, the buttons.
    const lowest = tall - (box.right - box.left < 640 ? 88 : 56);
    wrap.style.setProperty("--card-room", `${lowest - STEM - 10}px`);
    const card = popup?.getElement()?.offsetHeight ?? 0;
    return Math.min(lowest, Math.max(tall / 2, card + 20));
  }

  /** The camera that brings a place to rest in the window, low enough for its card. The padding is for this move only. */
  function resting(at: [number, number], box: Box = seen(), down = fit(box)) {
    const off = 2 * (box.top + down) - container!.clientHeight;
    return { center: at, padding: { ...around(box), top: Math.max(0, off), bottom: Math.max(0, -off) }, retainPadding: false };
  }

  /** Brings the window into view where it is a gap in the text: by its top, under the header. */
  function reveal() {
    if (away()) wrap.scrollIntoView({ block: "start" });
  }

  function open(at: [number, number], content: HTMLElement) {
    const from = document.activeElement;
    if (!popup || (from instanceof HTMLElement && from !== document.body && !popup.getElement()?.contains(from))) {
      opener = from instanceof HTMLElement ? from : null;
    }
    const last = popup;
    popup = null;
    last?.remove();
    // The card always opens above the place, no wider than the screen.
    const mine = new mapboxgl.Popup({ offset: 14, anchor: "bottom", maxWidth: "min(18rem, calc(100vw - 3rem))", focusAfterOpen: false })
      .setLngLat(at)
      .setDOMContent(content)
      .addTo(map);
    popup = mine;
    ground = at;
    carded = true;
    mine.on("close", () => {
      if (popup !== mine) return;
      popup = null;
      ground = null;
      carded = false;
      // Focus that went down with the card returns to where it was; focus already elsewhere is left alone.
      const lost = !document.activeElement || document.activeElement === document.body;
      if (lost) opener?.focus({ preventScroll: !keyed });
      opener = null;
    });
    // Focus goes to the card itself, so its title is read first. The page is not
    // scrolled for it, because the place may still be off the edge of the map.
    const box: HTMLElement = content.parentElement!;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", content.querySelector("h3")?.textContent ?? "");
    box.querySelector(".mapboxgl-popup-close-button")?.setAttribute("aria-label", "Close");
    box.tabIndex = -1;
    box.focus({ preventScroll: true });
  }

  /** Turns the view to a place and opens what is there. */
  export function show(hex: string) {
    const spot = spots.find((s) => s.hex === hex);
    if (!map || !spot) return;
    const at: [number, number] = [spot.at[1], spot.at[0]];
    touched = true;
    open(at, card(spot));
    // The place comes to rest low enough for the whole card to stand above it.
    // Not marked essential, so someone who asked for less motion is taken there at once.
    map.flyTo({ ...resting(at), zoom: 9.2, pitch: 58, bearing: -18, duration: 2600 });
    reveal();
  }

  /** Opens the works elsewhere of one town where they lie, and moves the view only when the card would be cut by an edge. */
  function showElsewhere(works: typeof elsewhere) {
    const at: [number, number] = [works[0].at[1], works[0].at[0]];
    open(at, elsewhereCard(works));
    const box = seen();
    const down = fit(box);
    const { x, y } = map.project(at);
    const { offsetWidth: wide, offsetHeight: tall } = popup.getElement();
    const cut = y - box.top < tall + 10 || y > box.bottom - 24 || x - box.left < wide / 2 || box.right - x < wide / 2;
    if (cut) map.easeTo({ ...resting(at, box, down), duration: 700 });
    reveal();
  }

  function escape(e: KeyboardEvent) {
    keyed = true;
    if (e.key === "Escape" && !e.defaultPrevented) popup?.remove();
  }

  onMount(() => {
    if (!TOKEN) {
      if (import.meta.env.DEV) console.info("The map is not drawn: set VITE_MAPBOX_TOKEN to a Mapbox public token.");
      return;
    }
    let alive = true;
    void (async () => {
      try {
        const [{ default: gl }, cells] = await Promise.all([import("mapbox-gl"), import("./grid"), import("mapbox-gl/dist/mapbox-gl.css")]);
        if (!alive || !container || !pane) return;
        if (!gl.supported()) {
          failed = true;
          return;
        }
        mapboxgl = gl;
        h3 = cells;
        gl.accessToken = TOKEN;
        map = new gl.Map({
          container,
          // The kiosk's ground.
          style: "mapbox://styles/mapbox/satellite-streets-v12",
          projection: "globe",
          center: [12, 28],
          zoom: 1.5,
          pitch: 0,
          // Where the window is a gap in the text, one finger or the wheel moves the page and
          // not the map. Beside the text the map is moved as any map is.
          cooperativeGestures: inFlow(),
          attributionControl: false,
        });
        // The buttons, the credits and the word on how to move the map stand in the window,
        // since text may lie over the rest.
        pane.append(...container.querySelectorAll(".mapboxgl-control-container, .mapboxgl-touch-pan-blocker, .mapboxgl-scroll-zoom-blocker"));
        // In a narrow window the credits fold into a button, so they do not run under Mapbox's name.
        map.addControl(new gl.AttributionControl({ compact: pane.clientWidth < 540 || undefined }), "bottom-right");
        map.addControl(new gl.NavigationControl({ visualizePitch: true }), "bottom-right");
        map.on("load", () => drawn(gl));
        // A phone turned on its side has another height to fit an open card in.
        map.on("resize", () => {
          map.setPadding(around());
          if (popup && ground) map.easeTo({ ...resting(ground), duration: 0 });
        });
        // A token that is refused leaves nothing to draw on: step aside for the list.
        map.on("error", (e: any) => {
          if (live || ![401, 403].includes(e?.error?.status)) return;
          failed = true;
          map?.remove();
          map = null;
        });
      } catch (err) {
        console.warn("The map could not be drawn.", err);
        failed = true;
      }
    })();
    return () => {
      alive = false;
      clearTimeout(due);
      map?.remove();
      map = null;
    };
  });

  function drawn(gl: any) {
    if (!map) return;
    // Space and air in the site's night colours.
    map.setFog({ range: [0.8, 8], color: "#2a2142", "high-color": "#3d2f6b", "horizon-blend": 0.08, "space-color": "#0b0817", "star-intensity": 0.55 });
    // Hills and valleys stand up, so a tilted view shows the ground a place lies on.
    map.addSource("relief", { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 });
    map.setTerrain({ source: "relief", exaggeration: 1.3 });

    const d = data();
    for (const [id, value] of Object.entries(d)) map.addSource(id, { type: "geojson", data: value });

    // The grid at the scale in view, quiet; over it the cells that hold something, lit
    // in their sector's colour, a little more the more they hold. Both are filled in by grid().
    for (const id of ["grid", "lit"]) map.addSource(id, { type: "geojson", data: collection([]) });
    // A dark line under the light one, so the grid reads on sand and snow as on the sea.
    map.addLayer({ id: "grid-shade", type: "line", source: "grid", paint: { "line-color": "#0b0817", "line-width": 3.2, "line-opacity": 0.2 } });
    map.addLayer({ id: "grid", type: "line", source: "grid", paint: { "line-color": "#ffffff", "line-width": 1.2, "line-opacity": 0.34 } });
    map.addLayer({
      id: "lit",
      type: "fill",
      source: "lit",
      paint: { "fill-color": ["get", "color"], "fill-opacity": ["interpolate", ["linear"], ["get", "count"], 1, 0.2, 12, 0.36] },
    });
    map.addLayer({
      id: "lit-edge",
      type: "line",
      source: "lit",
      layout: { "line-join": "round" },
      paint: { "line-color": ["get", "color"], "line-width": 1.8, "line-opacity": 0.95 },
    });

    // Works elsewhere: small lights, under everything that has joined.
    map.addLayer({
      id: "elsewhere",
      type: "circle",
      source: "elsewhere",
      paint: {
        "circle-color": ["get", "color"],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 2.6, 5, 4, 10, 6.5],
        "circle-opacity": 0.9,
        "circle-stroke-color": "#0b0817",
        "circle-stroke-width": 0.6,
      },
    });
    map.addLayer({
      id: "elsewhere-names",
      type: "symbol",
      source: "elsewhere",
      minzoom: 5.5,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["DIN Pro Italic", "Arial Unicode MS Regular"],
        "text-size": 11.5,
        "text-offset": [0, 0.9],
        "text-anchor": "top",
        "text-max-width": 9,
        "text-optional": true,
      },
      paint: { "text-color": "#d3c8b0", "text-halo-color": "#0b0817", "text-halo-width": 1.2 },
    });

    // The lines between places: a soft glow under a fine line, broken where there is a strain.
    map.addLayer({
      id: "links-glow",
      type: "line",
      source: "links",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "color"], "line-width": 7, "line-opacity": 0.22, "line-blur": 5, "line-offset": ["get", "offset"] },
    });
    for (const strain of [false, true]) {
      map.addLayer({
        id: strain ? "links-strain" : "links",
        type: "line",
        source: "links",
        filter: ["==", ["get", "strain"], strain],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["==", ["get", "kind"], "sector"], 1.6, 2.4],
          "line-opacity": 0.9,
          "line-offset": ["get", "offset"],
          ...(strain ? { "line-dasharray": [1.2, 1.6] } : {}),
        },
      });
    }

    // Each town-sized cell as a column, higher the more there is in it.
    map.addLayer({
      id: "cells",
      type: "fill-extrusion",
      source: "cells",
      minzoom: 4.5,
      paint: {
        "fill-extrusion-color": ["get", "color"],
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-opacity": 0.78,
      },
    });
    // From far out a town is too small to see, so each place is also a light.
    map.addLayer({
      id: "points-glow",
      type: "circle",
      source: "points",
      paint: {
        "circle-color": ["get", "color"],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 9, 6, 16, 10, 4],
        "circle-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.3, 7, 0.22, 10, 0],
        "circle-blur": 0.8,
      },
    });
    map.addLayer({
      id: "points",
      type: "circle",
      source: "points",
      paint: {
        "circle-color": ["get", "color"],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 3.5, 6, 5.5, 10, 3],
        "circle-stroke-color": "#0b0817",
        "circle-stroke-width": 1.2,
        "circle-opacity": ["interpolate", ["linear"], ["zoom"], 7, 1, 10, 0],
        "circle-stroke-opacity": ["interpolate", ["linear"], ["zoom"], 7, 1, 10, 0],
      },
    });
    map.addLayer({
      id: "names",
      type: "symbol",
      source: "points",
      minzoom: 3,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
        "text-size": 13,
        "text-offset": [0, 1.1],
        "text-anchor": "top",
        "text-optional": true,
      },
      paint: { "text-color": "#f4eedd", "text-halo-color": "#0b0817", "text-halo-width": 1.4 },
    });

    map.on("click", "elsewhere", (e: any) => {
      // A place of THΞOS's own under the same finger comes first.
      if (map.queryRenderedFeatures(e.point, { layers: ["points", "cells"] }).length) return;
      const work = elsewhere[e.features?.[0]?.properties?.i];
      // Two works of one town lie under one light.
      if (work) showElsewhere(elsewhere.filter((w) => w.hex === work.hex));
    });
    map.on("click", "lit", (e: any) => {
      // What lies in the cell under the same finger comes first.
      if (map.queryRenderedFeatures(e.point, { layers: ["points", "cells", "elsewhere"] }).length) return;
      const hex = e.features?.[0]?.properties?.hex;
      if (typeof hex === "string") enter(hex);
    });
    for (const layer of ["points", "cells", "elsewhere", "lit"]) {
      if (layer !== "elsewhere" && layer !== "lit") {
        map.on("click", layer, (e: any) => {
          const hex = e.features?.[0]?.properties?.hex;
          if (typeof hex === "string") show(hex);
        });
      }
      map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
    }

    // The middle of the map is the middle of its window, from here on.
    map.setPadding(around());
    // Start on the whole Earth, turned to THΞOS's own places, so all that is known is in view
    // at once. The globe is drawn larger the further its middle is from the equator, so the
    // zoom that fits it to the window depends on the latitude.
    const bounds = new gl.LngLatBounds();
    for (const s of spots) bounds.extend([s.at[1], s.at[0]]);
    const home = spots.length ? bounds.getCenter() : map.getCenter();
    const box = seen();
    const across = 1.05 * Math.min(box.right - box.left, box.bottom - box.top);
    const zoom = Math.log2((across * Math.PI * Math.cos((home.lat * Math.PI) / 180)) / 512);
    map.jumpTo({ center: home, zoom: Math.min(3, Math.max(0.5, zoom)), pitch: 0 });
    // From far out a tilt pushes the globe off the stage, so it is laid flat again on the way out.
    map.on("zoomend", () => {
      if (map && map.getZoom() < 3.5 && map.getPitch() > 0) map.easeTo({ pitch: 0, duration: 600 });
    });
    const height = () => (far = map.getZoom() < 4);
    map.on("zoom", height);
    height();
    map.on("move", soon);
    map.on("moveend", grid);
    grid();
    turn();
    live = true;
  }

  /** While nobody has touched it, the Earth turns slowly when seen from far out. */
  function turn() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const step = () => {
      if (touched || !map || map.getZoom() > 3) return;
      const centre = map.getCenter();
      centre.lng -= 1.5;
      map.easeTo({ center: centre, duration: 1000, easing: (n: number) => n });
    };
    // A pointer, a key or focus anywhere on the map counts, its buttons and cards included.
    const touch = () => {
      if (touched) return;
      touched = true;
      map?.stop();
    };
    for (const event of ["pointerdown", "keydown", "focusin", "wheel"]) wrap.addEventListener(event, touch, { capture: true, passive: true });
    map.on("moveend", step);
    step();
  }
</script>

<svelte:window onkeydown={escape} onpointerdowncapture={() => (keyed = false)} />

<div class="earth" data-theme="dark" bind:this={wrap}>
  {#if TOKEN && !failed}
    <div class="map" bind:this={container} role="region" aria-label="The Earth, with the places that have a project or a tool"></div>
    <div class="pane" bind:this={pane}>
      {#if live && elsewhere.length && !far && !carded}
        <p class="hint">Zoom out to see {elsewhere.length} works of regeneration elsewhere on the Earth.</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  /* The gap in the text through which the map is seen and touched. */
  .earth {
    display: none;
    position: relative;
    /* The floor is for a phone on its side, where most of the height would go to the header. */
    height: max(15rem, min(72svh, 46rem));
    pointer-events: none;
  }
  /* Without a map there is no gap: the list below already says it all. */
  .earth:has(.map) {
    display: block;
  }
  /*
    The ground of the page: under the washes behind the text (-1) and over the
    site's figure, in the layer that main makes. The large viewport, so a
    phone's collapsing toolbar never resizes it.
  */
  .map {
    position: fixed;
    z-index: -2;
    top: 0;
    left: 0;
    width: 100%;
    height: 100vh;
    height: 100lvh;
    background: var(--paper-deep);
    pointer-events: auto;
  }
  .pane {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  /* A wide screen has room beside the text: the window stands there, and the text closes up. */
  @media (min-width: 70rem) {
    .earth {
      height: 0;
    }
    .pane {
      position: fixed;
      inset: var(--head) 0 0 calc(var(--gutter) + var(--measure) + 4rem);
    }
  }
  /* What the map shows no other way: that there is more further out. */
  .hint {
    position: absolute;
    z-index: 1;
    top: 0.6rem;
    left: 0.6rem;
    max-width: min(30rem, calc(100% - 1.2rem));
    padding: 0.3rem 0.75rem 0.35rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--paper-deep) 78%, transparent);
    color: var(--ink);
    font-size: var(--text-note);
    line-height: 1.35;
    pointer-events: none;
  }

  /* Mapbox brings its own face; everything it sets in words is in the site's. */
  .earth :global(:is(.mapboxgl-map, .mapboxgl-touch-pan-blocker, .mapboxgl-scroll-zoom-blocker)) {
    font-family: var(--font);
  }

  /* ── Cards ── */

  .earth :global(.mapboxgl-popup-content) {
    display: flex;
    max-height: var(--card-room, none);
    padding: 0;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--card);
    color: var(--ink);
    font-family: var(--font);
    font-size: var(--text-s);
    line-height: 1.35;
  }
  .earth :global(.mapboxgl-popup-content:focus-visible) {
    outline-offset: -1px;
    border-radius: var(--radius);
  }
  .earth :global(.sheet) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }
  .earth :global(.sheet h3) {
    padding: 0.5rem 2.6rem 0.4rem 1rem;
    font-size: var(--text-lede);
    line-height: 1.2;
  }
  .earth :global(.sheet .body) {
    min-height: 0;
    overflow-y: auto;
    padding: 0 1rem 0.8rem;
    scrollbar-width: thin;
    scrollbar-color: var(--muted) transparent;
  }
  .earth :global(.mapboxgl-popup-tip) {
    border-top-color: var(--card);
    border-bottom-color: var(--card);
  }
  .earth :global(.mapboxgl-popup-close-button) {
    width: 2rem;
    height: 2rem;
    padding: 0;
    border-radius: 0 calc(var(--radius) - 1px) 0 var(--radius);
    color: var(--ink-soft);
    font-family: var(--font);
    font-size: var(--text-h3);
    line-height: 1;
  }
  .earth :global(.mapboxgl-popup-close-button:hover) {
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--ink);
  }
  .earth :global(.mapboxgl-popup-close-button:focus-visible) {
    outline-offset: -2px;
  }
  .earth :global(.sheet ul) {
    margin: 0;
    padding-left: 1.1rem;
  }
  .earth :global(.sheet a) {
    color: var(--accent-ink);
  }
  .earth :global(.sheet p) {
    margin: 0.3rem 0 0;
  }
  .earth :global(.sheet h4) {
    margin-top: 0.8rem;
    font-size: var(--text-s);
  }
  .earth :global(.sheet h4:first-child) {
    margin-top: 0;
  }
  .earth :global(.sheet .body > p:first-child) {
    margin-top: 0;
  }
  .earth :global(.sheet small) {
    display: block;
    margin-top: 0.5rem;
    font-size: var(--text-note);
    color: var(--muted);
  }

  /* ── Controls ── */

  .earth :global(.mapboxgl-ctrl-group) {
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--card);
    box-shadow: none;
  }
  .earth :global(.mapboxgl-ctrl-group button) {
    border-radius: 0;
  }
  .earth :global(.mapboxgl-ctrl-group button + button) {
    border-top: 1px solid var(--line);
  }
  .earth :global(.mapboxgl-ctrl-group button:not(:disabled):hover) {
    background: color-mix(in srgb, var(--accent) 18%, transparent);
  }
  .earth :global(.mapboxgl-ctrl-group button:focus:focus-visible),
  .earth :global(.mapboxgl-ctrl-attrib-button:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
    box-shadow: none;
  }
  /* The icons are drawn dark for a white ground. */
  .earth :global(.mapboxgl-ctrl-group .mapboxgl-ctrl-icon) {
    filter: invert(1) sepia(0.35);
  }
  /* Mapbox asks that its credits stay in sight: quiet, but always legible. */
  .earth :global(.mapboxgl-ctrl-attrib) {
    background-color: color-mix(in srgb, var(--paper-deep) 75%, transparent);
    color: var(--ink-soft);
    font-size: 0.72rem;
    line-height: 1.5;
  }
  .earth :global(.mapboxgl-ctrl-attrib a) {
    color: var(--ink-soft);
  }
  .earth :global(.mapboxgl-ctrl-attrib a:hover) {
    color: var(--ink);
  }
  .earth :global(.mapboxgl-ctrl-attrib-button) {
    filter: invert(1) sepia(0.35);
  }

  @media (pointer: coarse) {
    .earth :global(:is(.mapboxgl-ctrl-group button, .mapboxgl-popup-close-button)) {
      width: 44px;
      height: 44px;
    }
    .earth :global(.sheet h3) {
      padding: 0.7rem 3rem 0.5rem 1rem;
    }
  }

  /* On a narrow map the buttons lie in one row along the foot, clear of the cards. */
  @media (max-width: 40rem) {
    .earth :global(.mapboxgl-ctrl-bottom-right) {
      display: flex;
      flex-wrap: wrap-reverse;
      justify-content: flex-end;
      align-items: center;
      max-width: calc(100% - 6.5rem);
    }
    .earth :global(.mapboxgl-ctrl-bottom-right .mapboxgl-ctrl) {
      margin: 0 0.5rem 0.5rem 0;
    }
    .earth :global(.mapboxgl-ctrl-group) {
      display: flex;
    }
    .earth :global(.mapboxgl-ctrl-group button + button) {
      border-top: 0;
      border-left: 1px solid var(--line);
    }
  }
</style>
