// The day-night clock and the weather. A day is DAY_LENGTH seconds of
// warm light, then NIGHT_LENGTH seconds of cold dark; the fifth dawn is
// the win. Rain comes in showers that drift across the valley.
import { DAY_LENGTH, DAYS_TO_WIN, NIGHT_LENGTH } from './config.js';

export const PHASE_DAY = 'day';
export const PHASE_DUSK = 'dusk';
export const PHASE_NIGHT = 'night';
export const PHASE_DAWN = 'dawn';

export function createDayNight(rng) {
  return {
    day: 1,
    time: 0, // seconds into the current day+night cycle
    rain: 0, // 0..1 shower strength
    rainTimer: rng.range(25, 60),
    fog: rng.range(0.1, 0.35),
  };
}

export function cycleLength() {
  return DAY_LENGTH + NIGHT_LENGTH;
}

export function phaseOf(clock) {
  const t = clock.time;
  if (t < DAY_LENGTH - 8) return PHASE_DAY;
  if (t < DAY_LENGTH) return PHASE_DUSK;
  if (t < DAY_LENGTH + NIGHT_LENGTH - 8) return PHASE_NIGHT;
  return PHASE_DAWN;
}

export function isNight(clock) {
  const phase = phaseOf(clock);
  return phase === PHASE_NIGHT || phase === PHASE_DUSK;
}

// 0 at noon, 1 at midnight: how dark the world is right now.
// Lifted a touch in the v5-fix (Bos: "terangin dkit"): night peaks
// at 0.68 instead of 0.80 and the day floor sits at 0.05, so the
// night reads brighter but still clearly night.
export function darkness(clock) {
  const t = clock.time;
  if (t < DAY_LENGTH - 8) return 0.05;
  if (t < DAY_LENGTH) return 0.05 + ((t - (DAY_LENGTH - 8)) / 8) * 0.45;
  if (t < DAY_LENGTH + NIGHT_LENGTH - 8) return 0.50 + 0.18 * Math.sin(((t - DAY_LENGTH) / (NIGHT_LENGTH - 8)) * Math.PI);
  return 0.50 - ((t - (DAY_LENGTH + NIGHT_LENGTH - 8)) / 8) * 0.45;
}

// Position of the sun (day) or moon (night) on the HUD clock dial, 0..1.
export function skyDial(clock) {
  return clock.time / cycleLength();
}

export function stepDayNight(clock, dt, rng) {
  clock.time += dt;
  if (clock.time >= cycleLength()) {
    clock.time -= cycleLength();
    clock.day += 1;
  }
  clock.rainTimer -= dt;
  if (clock.rainTimer <= 0) {
    // Showers come by day: rain soaks the valley while the sun is up
    // and leaves it wet for the night. Nights stay dry and cold.
    if (clock.rain > 0.4) {
      clock.rain = 0;
      clock.rainTimer = rng.range(30, 70);
    } else if (phaseOf(clock) === PHASE_DAY || phaseOf(clock) === PHASE_DUSK) {
      clock.rain = rng.range(0.5, 1);
      clock.rainTimer = rng.range(12, 26);
    } else {
      clock.rainTimer = rng.range(20, 40);
    }
  }
  clock.fog += (rng.range(0.08, 0.3) - clock.fog) * dt * 0.02;
}

export function hasWon(clock) {
  return clock.day > DAYS_TO_WIN;
}

export function dayLabel(clock) {
  return `Day ${Math.min(clock.day, DAYS_TO_WIN)} / ${DAYS_TO_WIN}`;
}
