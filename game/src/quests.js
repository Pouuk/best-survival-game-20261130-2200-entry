// The daily quest chain: one visible goal per day, a checkmark when
// done, and +2 ember for finishing it — the game's sense of goals and
// progression, readable in the HUD and in every screenshot. Each day
// names the thing the valley asks of the keeper next.
import { DAYS_TO_WIN, SCORE } from './config.js';

export const QUEST_REWARD_EMBER = 2;

const QUESTS = [
  { day: 1, goal: 'campfire', label: 'Build a campfire', target: 1 },
  { day: 2, goal: 'deer', label: 'Hunt a deer', target: 1 },
  { day: 3, goal: 'brazier', label: 'Build a brazier', target: 1 },
  { day: 4, goal: 'fish', label: 'Catch a fish', target: 1 },
  { day: 5, goal: 'survive', label: 'Survive the final night', target: 1 },
];

export function createQuests() {
  return { done: {} }; // day number -> true once its reward was paid
}

export function questForDay(day) {
  return QUESTS[Math.min(Math.max(day, 1), DAYS_TO_WIN) - 1];
}

// How far along the keeper is on this day's quest, right now.
export function questProgress(state) {
  const quest = questForDay(state.clock.day);
  if (quest.goal === 'campfire') return state.structures.filter((s) => s.kind === 'campfire').length;
  if (quest.goal === 'brazier') return state.structures.filter((s) => s.kind === 'brazier').length;
  if (quest.goal === 'deer') return state.deerHunted;
  if (quest.goal === 'fish') return state.fishCaught;
  return state.clock.day > DAYS_TO_WIN ? 1 : 0; // survive: done at the win
}

export function questDone(state) {
  return questProgress(state) >= questForDay(state.clock.day).target;
}

// The HUD line: "Quest: Build a campfire (0/1)" or, once done,
// "✓ Build a campfire — done · +2 ember". The check and the reward
// are part of the pill's own text — the done state lives inside the
// HUD panel, never as a floating label over the world.
export function questLine(state) {
  const quest = questForDay(state.clock.day);
  const progress = Math.min(questProgress(state), quest.target);
  const done = progress >= quest.target || state.quests.done[state.clock.day];
  if (done) return `✓ ${quest.label} — done · +${QUEST_REWARD_EMBER} ember`;
  return `Quest: ${quest.label} (${progress}/${quest.target})`;
}

// Pay the reward once, the first step the quest reads as done. Returns
// true when the reward was paid this step (the loop shows the floater).
export function stepQuests(state) {
  const day = state.clock.day;
  if (day > DAYS_TO_WIN || state.quests.done[day]) return false;
  if (!questDone(state)) return false;
  state.quests.done[day] = true;
  state.inventory.ember += QUEST_REWARD_EMBER;
  state.score += SCORE.perQuest;
  return true;
}
