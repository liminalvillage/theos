// What the backdrop follows on this site. In kronOS the seed-of-life skin is
// driven by the Flow dial's camera; here the page is the camera:
//
//   travel = base − (scroll in screens) × TRAVEL_PER_SCREEN
//   days   = the sector being read (each one turns the figure 30°, twelve
//            sectors a full circle)
//
// Scrolling down zooms OUT, so each cube that comes in from the edges brings
// the next Platonic solid, lit as the renderer intends while travelling
// outward.

export const camera = $state({
  /** Where the route rests, in the renderer's travel units (2.5 = one stage). */
  base: 0,
  /** Sideways position: 0 on the proposal, 1–12 on the sector pages. */
  days: 0,
  /** Something lies over the whole figure (the map, on its page), so it need not be drawn. */
  covered: false,
});

/** Travel per screen height scrolled (0.4 stage: about 1.55× zoom). */
export const TRAVEL_PER_SCREEN = 1;

/** Where the figure rests on the sector pages: half a stage in from the proposal. */
export const SECTORS_BASE = 1.25;
