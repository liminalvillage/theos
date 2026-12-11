// SPDX-FileCopyrightText: 2026 Rigenerativa SRL
// SPDX-License-Identifier: LicenseRef-Proprietary
//
// The backdrop contract, as in kronOS (apps/kronos/src/lib/themes/backdrop/
// types.ts): a renderer is a pure function of the frame's `travel`/`days`
// (plus a slow idle `time`), so scrolling back always retraces the same
// picture.

export interface BackdropPalette {
  dark: boolean;
  paper: string;
  paperDeep: string;
  card: string;
  ink: string;
  inkSoft: string;
  accent: string;
  accentDeep: string;
  line: string;
  /** The solid tones the backdrop spans: ground, centre glow, lower glow. */
  tones: string[];
}

export interface BackdropFrame {
  /** Seconds since the backdrop started, for idle drift only. Frozen at 0 under reduced motion. */
  time: number;
  /**
   * Distance travelled along the zoom, in log2 units. Grows zooming in,
   * shrinks zooming out. Here: the page's scroll (see camera.svelte.ts).
   */
  travel: number;
  /** `travel` normalised to 0..1. Unused by seed-of-life. */
  depth: number;
  /** Sideways position; one unit turns the figure 30°. Here: the sector. */
  days: number;
  /** Smoothed velocities, per second. */
  vTravel: number;
  vDays: number;
  /** The centre of the zoom on the canvas, in CSS px. */
  cx: number;
  cy: number;
  /** CSS pixel size of the canvas and the device pixel ratio it is backed at. */
  width: number;
  height: number;
  dpr: number;
  palette: BackdropPalette;
  reducedMotion: boolean;
}

export interface BackdropRenderer {
  /** Set up on the canvas. Return false when unsupported: the CSS backdrop shows instead. */
  init(canvas: HTMLCanvasElement): boolean;
  /** Draw one frame. The canvas backing store is already sized (width*dpr × height*dpr). */
  draw(frame: BackdropFrame): void;
  dispose(): void;
  /** Optional cap on the backing resolution (device pixels per CSS px). */
  maxDpr?: number;
}

export type BackdropFactory = () => BackdropRenderer;
