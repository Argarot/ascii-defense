// Pipe campaign.mjs --confirm --rows here. No second pass through combat.
import assert from 'node:assert/strict';
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline';

const groups = new Map();
for await (const line of createInterface({input:stdin})) {
  const {row,alternateRow} = JSON.parse(line);
  const r = row ?? alternateRow;
  if (!r) continue;
  const key = [r.seed,r.army,r.draw,r.arsenal].join('/');
  if (!groups.has(key)) groups.set(key,{});
  const set = groups.get(key);
  assert.ok(!set[r.name]);
  set[r.name] = r;
}

assert.equal(groups.size,240);
stdout.write('seed,layout,army,draw,arsenal,skipHP,commitHP,adaptHP,heavyHP,pivotHP,spamHP,' +
  'adaptLastWave,adaptSpent,adaptTopTwo,adaptFitted,heavyBoughtWave,pivotRecipeWave,pivotRecipe\n');
for (const {skip,commit,adapt,heavy,pivot,spam} of groups.values()) {
  const {seed,layout,army,draw,arsenal} = commit;
  const extra = draw >= 64000;
  for (const r of [skip,adapt,heavy,spam]) assert.equal(!r,extra);
  const cells = [
    seed,layout,army,draw,arsenal,skip?.hp,commit.hp,adapt?.hp,heavy?.hp,pivot.hp,spam?.hp,
    adapt?.last,adapt?.spend,adapt?.main.slice(0,2).join('+'),adapt?.used.length,
    heavy?.heavy,pivot.branch,pivot.pair?.join('+'),
  ];
  assert.ok(cells.every(v => !/[",\r\n]/.test(String(v))));
  stdout.write(cells.join(',')+'\n');
}
