export const waves = 6,
  health = 10;

export function resolve(g, path, id, capture = false) {
  const { forecast, choices } = g.offer(path);
  const i = choices.findIndex((c) => c.id === id);
  if (i < 0 || path.length >= waves) throw Error('Unavailable purchase');
  const next = [...path, id];
  const { damage, kills, spawned, ticks, stats, frames } = g.battle(next, capture);
  return {
    id,
    index: i + 1,
    name: choices[i].name,
    forecast,
    damage,
    kills,
    spawned,
    ticks,
    stats,
    frames: capture ? frames : undefined,
  };
}

export function encode(game, map, deal, results) {
  return [game.id, map, deal, results.map((r) => r.index).join('')].join('.');
}

export function decode(games, code) {
  const [id, a, b, digits, extra] = code.trim().split('.');
  const game = games.find((g) => g.id === id);
  if (
    !game ||
    !/^[1-9]\d{0,6}$/.test(a) ||
    !/^[1-9]\d{0,6}$/.test(b) ||
    !/^[1234]{0,6}$/.test(digits) ||
    extra !== undefined
  )
    throw Error('Use a run code from a trial or the results table.');
  const g = game.create(+a, +b);
  const path = [];
  for (const c of digits) {
    const option = g.offer(path).choices[+c - 1];
    if (!option) throw Error('Invalid loadout for this trial.');
    path.push(option.id);
  }
  return { game, map: +a, deal: +b, path };
}
