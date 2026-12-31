// Frozen study rules. Count six-pick plans even if their execution ends early.
const waves = 6, health = 10, draftSize = 4;

export function audit(game, map, deal) {
  const g = game.create(map, deal);
  const depths = Array.from({ length: waves }, (_, i) => ({
    depth: i + 1, lists: 0, reached: 0, alive: 0, viable: 0, terminal: 0, forced: 0,
  }));
  const offers = [];
  let fork = null;

  function choices(path) {
    const ids = g.offer(path).choices.map(choice => choice.id);
    const d = path.length;
    const expected = offers[d] ??= new Set(ids);
    const validSize = d === 0 ? [2, 3].includes(ids.length)
      : ids.length === draftSize && ids.includes('plain');
    if (!validSize || new Set(ids).size !== ids.length || expected.size !== ids.length ||
        ids.some(id => typeof id !== 'string' || !expected.has(id))) {
      throw Error(`Invalid or path-dependent offer at ${JSON.stringify(path)}`);
    }
    return ids;
  }

  function visit(path, hp) {
    const d = path.length;
    if (hp <= 0) return { lists: draftSize ** (waves - d), wins: 0, clean: 0 };
    if (d === waves) return { lists: 1, wins: 1, clean: Number(hp === health), win: path };

    const row = depths[d];
    const children = choices(path).map((id, i) => {
      const next = [...path, id];
      const { damage } = g.battle(next, false);
      if (!Number.isSafeInteger(damage) || damage < 0) {
        throw Error(`Invalid core damage at ${JSON.stringify(next)}`);
      }
      row.reached++;
      if (damage < hp) row.alive++;
      return { id, index: i + 1, damage, ...visit(next, hp - damage) };
    });

    // A choice can close the last route to victory before it costs the last HP.
    // Never count a descendant of an already unwinnable prefix as another trap.
    const viable = children.filter(child => child.wins);
    row.viable += viable.length;
    if (viable.length) {
      row.terminal += children.length - viable.length;
      if (d && viable.length === 1) depths[d - 1].forced++;
      if (viable.length < children.length && (!fork || d < fork.pick)) {
        const bad = children.find(child => !child.wins);
        fork = { pick: d, win: viable[0].win, id: bad.id };
      }
    }
    const sum = key => children.reduce((n, child) => n + child[key], 0);
    return {
      lists: sum('lists'), wins: sum('wins'), clean: sum('clean'),
      win: viable[0]?.win, children,
    };
  }

  const root = visit([], health);
  const starters = root.children.map(({ id, lists, wins, clean }) => ({ id, lists, wins, clean }));
  for (const row of depths) row.lists = starters.length * draftSize ** (row.depth - 1);

  // Use the original option indices for replay. Never add a digit after death.
  function example(path) {
    let node = root, digits = '';
    const damage = [];
    for (const id of path) {
      if (!node.children) break;
      node = node.children.find(child => child.id === id);
      digits += node.index;
      damage.push(node.damage);
    }
    return { path, damage, code: [game.id, map, deal, digits].join('.') };
  }

  const win = fork?.win ?? root.win;
  const loss = fork ? win.with(fork.pick, fork.id)
    : root.wins ? null : [starters[0].id, ...Array(waves - 1).fill('plain')];
  return {
    map, deal, lists: root.lists, wins: root.wins, clean: root.clean,
    starters, viableStarters: depths[0].viable, depths,
    earliestTerminal: fork ? fork.pick + 1 : null,
    earliestLoss: depths.find(row => row.alive < row.reached)?.depth ?? null,
    win: win ? example(win) : null, loss: loss ? example(loss) : null,
  };
}
