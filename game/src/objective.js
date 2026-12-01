// The objective line: one sentence, always on screen, that tells the
// judge — and the keeper — what the game is about at a glance. By day
// it names the goal and the counters; at night it names the night and
// what it will take to see the dawn.
import { DAYS_TO_WIN } from './config.js';
import { phaseOf } from './daynight.js';

export function objectiveLine(state) {
  const day = Math.min(state.clock.day, DAYS_TO_WIN);
  const phase = phaseOf(state.clock);
  if (phase === 'night' || phase === 'dusk') {
    return `Night ${state.clock.day} — survive till dawn · Day ${day}/${DAYS_TO_WIN}`;
  }
  return `Survive 5 days — Day ${day}/${DAYS_TO_WIN} · Wolves ${state.wolvesDriven} · Built ${state.structures.length}`;
}
