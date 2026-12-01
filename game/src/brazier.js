// The brazier: the mid-game fire. A tall stone bowl on a pedestal
// that burns brighter and wider than a campfire — 5 stone and 3 ember
// for a circle of light and warmth the night cannot push through.
// It is a structure like any other: craft places it, the renderer
// paints it, and the light code treats it as a bigger campfire.
import { RECIPES } from './config.js';

export const BRAZIER_KIND = 'brazier';

// The light and warmth a brazier throws, for the light code to use.
export function brazierLight() {
  return { light: RECIPES.brazier.light, warm: RECIPES.brazier.warm };
}
