import { ENEMY, MAX_HP, START_SCRAP, TICK_HZ, WAVE_INCOME, WAVE_TICKS, type Population } from '@ascii-defense/engine';
import { UNITS, advanceEnemies, offspring, recover, spawn, type Enemy } from '../../../../engine/src/crossing/foes';
import { bounty, formation, type Schedule } from './formations';
import { deploy, type Board, type Links, type Order } from './positions';
import { Volley } from './weapons';

export interface Rules {
  schedule: Schedule;
  links: Links;
  // Potential Scrap per wave. Zero retains the live kill rewards.
  purse: number;
  waves: number;
  // Isolate one weapon or a group bought at the start, with no later shopping.
  budget?: number;
  strength?: number;
  split?: number;
  signal?: 0 | 1 | 2 | 'shield';
  ammo?: number;
  // Number of complete wave intervals spent buying unbranched towers.
  wait?: number;
  twin?: boolean;
}

export function trial(map: Board, population: Population, plan: Order[], rules: Rules) {
  const { island } = map;
  const guns = deploy(map, plan, rules.links, rules.split, rules.twin);
  const enemies: Enemy[] = [];
  const volley = new Volley(island.width, enemies, rules.ammo);
  const arrivals = Array.from({ length: rules.waves }, (_, w) => {
    const rows = formation(population, w, rules.schedule);
    const share = rules.purse ? rules.purse / bounty(rows) : 1;
    return rows.map(a => ({ ...a, share }));
  }).flat();

  let tick = 0, cursor = 0, count = 0, id = 0;
  let scrap = rules.budget ?? START_SCRAP;
  const pending: number[] = [];
  let earned = 0, leaked = 0, firstLeak = 0, kills = 0;
  const share: number[] = [];
  const hp: number[] = [];
  const passed = new WeakSet<Enemy>();
  let calls = 0;

  function buy() {
    // In order, with no credit for income that hasn't arrived yet.
    for (;;) {
      if (pending.length && tick >= (rules.wait ?? 0) * WAVE_TICKS) {
        const gun = guns[pending[0]];
        if (scrap + 1e-8 < gun.extra) break;
        scrap -= gun.extra;
        gun.active = true;
        gun.loadAt = tick;
        pending.shift();
      } else {
        if (count >= guns.length) break;
        const gun = guns[count];
        if (scrap + 1e-8 < gun.cost) break;
        scrap -= gun.cost;
        if (gun.extra > 0) pending.push(count);
        count++;
      }
    }
  }

  buy();
  for (;;) {
    if (tick > 0) {
      volley.beforeMove(tick);
      const damage = advanceEnemies(enemies, tick, island.width);
      if (rules.signal && population === 'raid') {
        // One visible signal halfway down each route. No bounty for
        // reinforcements, or deliberately letting them through pays.
        for (const e of enemies) {
          if (e.body.kind !== 'courser' || passed.has(e) ||
              e.progress * 2 < (e.route.length - 1) * UNITS) continue;
          passed.add(e);
          if (!e.body.sprinting) continue;
          calls++;
          if (rules.signal === 'shield') {
            // Borrow the Guard's starting value only. The Courser has
            // zero innate shield capacity, so recover() cannot refill it.
            e.body.shield = ENEMY.guard.shield;
            continue;
          }
          for (let i = 0; i < rules.signal; i++) {
            const scout = spawn('scout', ++id, e.route, island.width, tick, e.progress - i * UNITS / 2);
            share[scout.body.id] = 0;
            enemies.push(scout);
          }
        }
      }
      if (damage && !firstLeak) firstLeak = tick;
      leaked += damage;
      if (leaked >= MAX_HP && rules.budget === undefined) break;
      if (tick % WAVE_TICKS === 0 && tick < rules.waves * WAVE_TICKS) {
        hp.push(MAX_HP - leaked);
        scrap += WAVE_INCOME;
      }
    }
    while (cursor < arrivals.length && arrivals[cursor].at <= tick) {
      const a = arrivals[cursor++];
      const e = spawn(a.kind, ++id, island.routes[a.lane], island.width, tick);
      e.body.hp = e.body.maxHp *= rules.strength ?? 1;
      share[e.body.id] = a.share;
      enemies.push(e);
    }
    if (tick > 0) {
      volley.land(tick);
      for (let i = 0; i < count; i++) volley.fire(guns[i], tick);
      let kept = 0;
      const children: Enemy[] = [];
      for (const enemy of enemies) {
        const body = enemy.body;
        if (body.hp > 0) {
          enemies[kept++] = enemy;
          continue;
        }
        const gain = ENEMY[body.kind].bounty * share[body.id];
        earned += gain;
        scrap += gain;
        kills++;
        if (body.kind === 'carrier') {
          for (const child of offspring(enemy, island.width, tick, () => ++id)) {
            share[child.body.id] = share[body.id];
            children.push(child);
          }
        }
      }
      enemies.length = kept;
      enemies.push(...children);
      recover(enemies, tick);
      if (rules.budget === undefined && tick % (2 * TICK_HZ) === 0) buy();
      if (cursor === arrivals.length && enemies.length === 0) break;
    }
    tick++;
    if (tick > rules.waves * WAVE_TICKS + 120 * TICK_HZ) throw new Error('Trial did not terminate');
  }
  hp.push(Math.max(0, MAX_HP - leaked));
  return { calls, won: leaked < MAX_HP, tick, earned, leaked, firstLeak, kills, hp, count, scrap,
    shots: guns.slice(0, count).map(g => g.shots), sites: guns.slice(0, count).map(g => g.site.cell) };
}
