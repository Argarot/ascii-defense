export function baseline(handoff) {
  const match = /\[([a-f0-9]{7,40})\]\(https:\/\/github\.com\/Argarot\/ascii-defense\/commit\/([a-f0-9]{40})\)/.exec(handoff);
  if (match && match[2].startsWith(match[1])) return match[2];
}

export const repository = 'Argarot/ascii-defense';
export const reviewEvery = 6;
export function reviewStatus(roadmap) {
  const marker = /\*\*Last design review: (\d{4}-\d{2}-\d{2}), after done row (\d+)\.\*\*/.exec(roadmap);
  if (!marker) return;
  const done = [...roadmap.matchAll(/^\| ~~(\d+)~~ \|/gm)].map(match => Number(match[1]));
  const last = done.indexOf(Number(marker[2]));
  if (last >= 0) return { date: marker[1], since: done.length - last - 1 };
}

const start = '<!-- generated:state -->';
const end = '<!-- /generated:state -->';
export function commissions(doc) {
  const section = doc.indexOf('## Active work\n');
  const first = doc.indexOf(start);
  const last = doc.indexOf(end);
  if (section < 0 || section > first || last < first) throw new Error('Missing active work table or state markers');
  const table = doc.slice(section, first);
  const assignments = [...table.matchAll(/^\| ([A-Z]+\.\d+) \| \[#(\d+)\]\(https:\/\/github\.com\/Argarot\/ascii-defense\/issues\/\2\) \|/gm)];
  if (!assignments.length || assignments.length !== table.split('\n').filter(line => /^\| [A-Z]+\./.test(line)).length)
    throw new Error('Expected one issue link per active plan ID');
  const seen = new Set();
  return assignments.map(([, id, number]) => {
    if (seen.has(id) || seen.has(number)) throw new Error('Duplicate plan ID or issue for ' + id);
    seen.add(id);
    seen.add(number);
    return { id, number };
  });
}

// Never infer closure from a missing or failed GitHub response.
export function updatePlan(doc, states) {
  const grouped = { OPEN: [], CLOSED: [] };
  for (const { id, number } of commissions(doc)) {
    const state = states.get(number);
    if (state !== 'OPEN' && state !== 'CLOSED') throw new Error('Unknown issue state for ' + id);
    grouped[state].push(id);
  }
  const block = [
    start,
    '*From GitHub via `node tools/plan-state.mjs`.*',
    '',
    '**Open** ' + (grouped.OPEN.join(' · ') || 'none'),
    '',
    '**Closed** ' + (grouped.CLOSED.join(' · ') || 'none'),
    end,
  ].join('\n');
  return doc.slice(0, doc.indexOf(start)) + block + doc.slice(doc.indexOf(end) + end.length);
}
