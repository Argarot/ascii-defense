import { expect, it } from 'vitest';
import { WAVE_TICKS } from '@ascii-defense/engine';
import { board } from './board';
import { encounter } from './encounter';
import { forgeTrial, salvage, type Plan } from './trial';

it('replays the same earned choices at wave starts while the defence survives', () => {
  const map = board(8), scenario = encounter('swarm', 8);
  const drops = salvage(8, 1, 2);
  const play = (offers: Plan['salvage']) => forgeTrial(map, scenario, {
    opening: ['tesla', 'gun'], repeat: ['gun'], salvage: offers,
    choose: ([recipe], learned) => ({ make: { family: learned.length ? 'tesla' : 'gun', recipe } }),
  });
  const scheduled = drops.map(({ choices }, i) => ({ choices, at: (1 + 2 * i) * WAVE_TICKS }));
  const waves = play(scheduled), kills = play(drops);
  expect(waves.assembled).toEqual([WAVE_TICKS, 3 * WAVE_TICKS]);
  expect(waves.learned).toEqual(kills.learned);
  expect(kills.assembled[0]).toBeLessThan(WAVE_TICKS);
  expect(play([{ ...scheduled[0], at: waves.tick + 10000 }])).toEqual(play([]));
});
