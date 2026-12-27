import { island, record } from '../battle-reel';

// Same island, towers, relics and camera. Omit the parked family at
// spawn time so towers never appear to shoot an invisible target.
const groups = [
  ['scout', 'guard', 'drummer', 'heavy', 'scout', 'carrier', 'courser', 'guard', 'scout'],
  ['heavy', 'guard', 'carrier', 'courser', 'guard', 'drummer', 'scout', 'courser', 'scout'],
];
const arrivals = [];
for (const [lane, train] of groups.entries()) {
  let at = lane ? 6 : 0;
  for (let n = 0; n < 46; n++) {
    const kind = train[n % train.length];
    arrivals.push({ at, lane, kind });
    at += { scout: 9, heavy: 18, drummer: 17, carrier: 18 }[kind] ?? 13;
  }
}
export { island };
export const loadout = (kit, linked) => record(arrivals.slice(), kit, linked);
export const { first, last, sample, duration } = record(arrivals);
