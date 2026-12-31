// Produce a browsable snapshot of the joint screen after running "screen".
// Print to stdout so reruns never overwrite the historical study by accident.
export function catalogue({ weapons, soldiers, casings, fillings, TOWERS, screen }) {
  const { tests, bare } = screen;
  const stock = Object.keys(weapons).filter(k => Object.hasOwn(TOWERS, k));
  const families = Object.keys(weapons).length;
  const conditions = Object.keys(casings).length;
  const payloads = Object.keys(fillings).length;
  const by = (field) => Object.groupBy(tests, (t) => t[field]);
  const key = (row) => [row.kind, row.army, row.seed].join('/');
  const control = new Map(bare.map((r) => [key(r), r.hp]));
  const label = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function changed(rows) {
    const recovered = rows.filter((r) => r.hp && !control.get(key(r))).length;
    const lost = rows.filter((r) => !r.hp && control.get(key(r))).length;
    const idle = rows.filter((r) => r.triggers === 0).length;
    return [recovered, lost, idle];
  }
  function table(head, data) {
    console.log('\n| ' + head.join(' | ') + ' |');
    console.log('| ' + head.map(() => '---').join(' | ') + ' |');
    for (const cells of data)
      console.log('| ' + cells.map((v) => String(v).replaceAll('|', '\\|')).join(' | ') + ' |');
  }
  console.log('# Weapons, enemies and parts in the Forge experiment\n');
  console.log(
    '[Findings and limitations](forge-joint.md) · [Weapons](#weapons) · [Enemies](#enemies) · [Casings](#casings) · [Payloads](#payloads)\n',
  );
  console.log(
    'Reference for a single offline screen. Only the first ' + stock.length + ' weapons and first column of enemies are playable. The numbers describe this sample.\n',
  );
  console.log(
    'Each test starts with Tesla and Gunner. Compare the same follow-up order and encounter with and without a guaranteed assembly at kill ten. **Saved** counts defeats that became wins. **Lost** counts wins that became defeats. **Idle** counts battles with no payload release, including early defeats. The sections regroup the same fights. Never add their totals together.\n',
  );
  console.log(
    '## Weapons\n\nEach weapon received every combination once on rotating encounters. The 24 control encounters per weapon reuse the same opening. Each appears 24 times in the ' + (conditions * payloads) + ' comparisons. A high raw win count leaves few opportunities to save a loss.',
  );
  const per = by('kind');
  table(
    ['Family', 'Scrap', 'Delivery', 'Bare wins / 24', 'Saved', 'Lost', 'Idle'],
    Object.entries(weapons).map(([k, w]) => [
      TOWERS[k]?.name ?? label(k),
      w.cost,
      w.description,
      bare.filter((b) => b.kind === k && b.hp).length,
      ...changed(per[k]),
    ]),
  );
  console.log(
    '\n## Enemies\n\nEach pack uses one behaviour. The four variants of each enemy keep its route, bounty and breach cost. Each row below shows one alternative to the base body.',
  );
  table(
    ['Base body', 'Variant', 'Change'],
    Object.entries(soldiers).flatMap(([k, g]) =>
      Object.entries(g)
        .filter(([id]) => id !== k)
        .map(([id, d]) => [label(k), label(id), d]),
    ),
  );
  const groups = by('casing'),
    loads = by('filling');
  console.log(
    '\n## Casings\n\nA casing controls when to redirect half a hit. Each condition was tried with ' + payloads + ' payloads on ' + families + ' families for ' + (payloads * families) + ' battles. Check the Idle column for triggers that require an absent enemy or setup.',
  );
  table(
    ['Casing', 'Opens on', 'Charge', 'Saved', 'Lost', 'Idle'],
    Object.entries(casings).map(([id, [gain, rule]]) => [
      label(id),
      rule,
      gain + '×',
      ...changed(groups[id]),
    ]),
  );
  console.log('\n## Payloads\n\nEach filling was tried with ' + conditions + ' conditions on ' + families + ' families for ' + (conditions * families) + ' battles.');
  table(
    ['Payload', 'Effect', 'Saved', 'Lost', 'Idle'],
    Object.entries(fillings).map(([id, rule]) => [label(id), rule, ...changed(loads[id])]),
  );
  console.log(
    '\nTo repeat, run `node tools/crossing-forge.mjs screen` followed by `node tools/crossing-forge.mjs catalogue` on one revision. Earlier screens used a different roster.',
  );
}
