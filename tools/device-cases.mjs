import { parseArgs } from 'node:util';

const groups = {
  'phone-laptop': [
    ['laptop', 1366, 768, true],
    ['phone', 390, 844, true],
    ['phone', 844, 390],
    ['phone', 390, 664],
  ],
  tablet: [
    ['tablet', 1180, 820, true],
    ['tablet', 820, 1180],
    ['tablet', 1024, 768],
    ['tablet', 768, 1024],
    ['tablet', 744, 1133],
  ],
};

export function deviceRun(args, env) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { webkit: { type: 'boolean' }, group: { type: 'string', default: 'all' } },
  });
  const group = values.group;
  if (positionals.length > 1 || (group !== 'all' && !Object.hasOwn(groups, group))) {
    throw new Error('Usage: node tools/crossing-tablet.mjs [URL] [--webkit] [--group=all|phone-laptop|tablet]');
  }
  return {
    url: positionals[0],
    useWebKit: values.webkit || env.WEBKIT === '1',
    cases: group === 'all' ? Object.values(groups).flat() : groups[group],
  };
}
