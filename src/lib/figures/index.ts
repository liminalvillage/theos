import type { Component } from "svelte";
import type { FigureName } from "./names";
import Boundary from "./Boundary.svelte";
import Cradle from "./Cradle.svelte";
import FoodWeb from "./FoodWeb.svelte";
import Holons from "./Holons.svelte";
import Loop from "./Loop.svelte";
import Needs from "./Needs.svelte";
import Peers from "./Peers.svelte";
import Price from "./Price.svelte";
import Recipes from "./Recipes.svelte";
import Reserve from "./Reserve.svelte";
import Reward from "./Reward.svelte";

type Entry = {
  component: Component;
  /** What the drawing shows, for people who cannot see it. */
  alt: string;
  /** The caption used when the markdown gives none. */
  caption: string;
};

export const FIGURES: Record<FigureName, Entry> = {
  peers: {
    component: Peers,
    alt: "Two diagrams. In the first, eight people are each joined only to a central hub. In the second, the same eight sit on a shared ring and are joined directly to one another.",
    caption:
      "Today most coordination passes through central institutions. A protocol lets people coordinate directly, under rules each of them has consented to.",
  },
  loop: {
    component: Loop,
    alt: "A loop of six steps: people publish their needs, shared needs set the reward, recipes link resources, prices count resources, stewards restore the commons, boundaries tune the incentives, and back to needs.",
    caption: "The protocol at a glance. Chapters IV to IX each take one step of this loop.",
  },
  "food-web": {
    component: FoodWeb,
    alt: "A web in four layers: sun, water and soil at the base, then plants, animals and people, each joined to the layer beneath. From people a second web, the economy, branches out and reaches back down to the lower layers.",
    caption:
      "Life builds upward from sun, water and soil. The economy is the part of this web that people have added to meet their own needs.",
  },
  needs: {
    component: Needs,
    alt: "A scatter of people. Three of them send out ripples labelled bread, a roof and care. Others nearby, who can meet those needs, are drawn towards them.",
    caption:
      "Each need is published with its place, so anyone who can meet it sees what is needed and where.",
  },
  reward: {
    component: Reward,
    alt: "Three needs, shared by nine, five and two people. Beside each is its reward, drawn as a circle: largest for the need shared by nine, smallest for the need shared by two.",
    caption:
      "The more widely a need is shared, the greater the reward for meeting it. The community sets the incentive, where today the supplier sets the price.",
  },
  recipes: {
    component: Recipes,
    alt: "A tree. One loaf of bread branches into 320 grams of flour, 375 millilitres of water and 2 grams of yeast. Flour branches again into wheat and milling, and the other branches continue.",
    caption:
      "A recipe names what a thing is made of, in physical units. Requesting a loaf requests its flour, and the flour its wheat and milling.",
  },
  price: {
    component: Price,
    alt: "The price of a loaf at the top is joined to flour, water and yeast beneath it. Each of those is joined in turn to two roots at the bottom: energy and human time.",
    caption:
      "A resource-based price is the sum of a thing's parts, followed down through every recipe to energy and human time.",
  },
  reserve: {
    component: Reserve,
    alt: "A round pool. Its upper part is free to allocate; its lower part is filled in and marked as the reserve, held back. An arrow marked regeneration refills the reserve.",
    caption:
      "Every resource keeps part of its pool in reserve. Stewards are rewarded for refilling it, and nothing is drawn unless the base has recovered.",
  },
  boundary: {
    component: Boundary,
    alt: "A chart. Along the bottom, the share of a resource in use, up to a dashed line marked boundary. The curve of the incentive to regenerate stays low at first and climbs steeply as use nears the boundary.",
    caption:
      "As use of a resource nears its boundary, the incentive to regenerate it climbs, and using it costs more.",
  },
  holons: {
    component: Holons,
    alt: "On the left, three separate circles, each holding a few people. On the right, the same three circles joined to one another inside one larger circle.",
    caption:
      "Communities can begin on their own and join others when they are ready. Each stays whole while becoming part of something larger.",
  },
  cradle: {
    component: Cradle,
    alt: "Above, a straight line: take, make, use, waste. Below, a closed loop: make, use, recover, match, and back to make.",
    caption:
      "A line ends in waste. In a loop, what one process leaves over is matched to another that needs it.",
  },
};
