// Saved actions from lab/spam.mjs gun 33105 split corrosive W16.
// Keep a static record of the purchases and offers, independent of the bot.
const config = { seed: 31702, army: 32102, draw: 33105, arsenal: 'full' };
const sites = [180, 198, 164, 217, 218, 219, 220, 235, 232, 199, 200, 202, 126, 211, 140, 236, 237, 238];
const buy = (...cells) => cells.map(site => ['buy', site, 'gun']);
const fit = (cells, ...parts) => cells.flatMap(site => parts.map(part => ['fit', site, part]));
const first = (n, ...parts) => fit(sites.slice(0, n), ...parts);
const repeat = [
  ...buy(180, 198), ['wave'],
  ['choose', 0], ...buy(164, 217), ...first(4, 'optic'), ['wave'],
  ...buy(218), ...fit([218], 'optic'), ['wave'],
  ['choose', 0], ...buy(219), ...first(5, 'smart'), ...fit([219], 'optic', 'smart'), ['wave'],
  ...buy(220), ...fit([220], 'optic', 'smart'), ['wave'],
  ['choose', 2], ...buy(235), ...first(7, 'explosive'), ...fit([235], 'explosive', 'optic', 'smart'), ['wave'],
  ...buy(232), ...fit([232], 'explosive', 'optic', 'smart'), ['wave'],
  ['choose', 2], ...buy(199), ...first(9, 'smart', 'corrosive'), ...fit([199], 'explosive', 'corrosive', 'optic'), ['wave'],
  ...buy(200, 202), ...fit([200, 202], 'explosive', 'corrosive', 'optic'), ['wave'],
  ['choose', -1], ...buy(126), ...fit([126], 'explosive', 'corrosive', 'optic'), ['wave'],
  ...buy(211), ...fit([211], 'explosive', 'corrosive', 'optic'), ['wave'],
  ['choose', 2], ...buy(140), ...first(14, 'optic', 'split'), ...fit([140], 'explosive', 'split', 'corrosive'), ['wave'],
  ...buy(236), ...fit([236], 'explosive', 'split', 'corrosive'), ['wave'],
  ['choose', 0], ...buy(237), ...first(16, 'corrosive', 'burst'), ...fit([237], 'explosive', 'split', 'burst'), ['wave'],
  ['choose', -1], ...buy(238), ...fit([238], 'explosive', 'split', 'burst'),
];

const spamExamples = {
  repeat: [config, repeat],
  refit: [config, [...repeat, ...first(1, 'split', 'corrosive')]],
};

// Hare Point. The shop and all offers match. Both take Burst fire at
// the wave 10 draft. From wave 11 onward only one buys more Machine guns.
const hare={seed:61019,army:62021,draw:63047,arsenal:'rotating'};
const wave=['wave'];
const shop=(site,id)=>['buy',site,id];
const choice=[
  shop(169,'gun'),shop(168,'mg'),wave,
  ['choose',1],shop(188,'grenade'),...fit([169,168],'split'),wave,
  shop(187,'gun'),...fit([187],'split'),wave,
  ['choose',0],...fit([169,168,187],'ap'),wave,
  shop(171,'acid'),shop(190,'gun'),...fit([190],'split','ap'),wave,
  ['choose',0],...fit([188],'tandem'),wave,
  shop(189,'mg'),...fit([189],'split','ap'),wave,
  ['choose',1],shop(170,'grenade'),...fit([169,168,188,187,190,189],'optic'),...fit([170],'tandem','optic'),wave,
  shop(239,'gun'),...fit([239],'split','ap','optic'),wave,
];
const common=[
  ...choice,['choose',1],shop(172,'mg'),...fit([169,168],'optic','burst'),...fit([188],'burst'),
  ...fit([187,190,189],'optic','burst'),...fit([170],'burst'),...fit([239],'optic','burst'),
];
const ordinary=site=>fit([site],'split','ap','burst');
const refocus=site=>fit([site],'ap','burst','split');
const commit=[
  ...common,...ordinary(172),wave,
  shop(173,'grenade'),...fit([173],'burst','tandem','optic'),wave,
  ['choose',2],shop(235,'gun'),...fit([171],'corrosive'),...ordinary(235),wave,
  shop(174,'acid'),...fit([174],'corrosive'),wave,
  ['choose',2],shop(166,'gun'),...fit([171,174],'conductor'),...ordinary(166),wave,['choose',1],
];
const pivot=[
  ...common,...refocus(172),wave,
  shop(173,'mg'),...refocus(173),wave,
  ['choose',2],shop(234,'mg'),...fit([171],'corrosive'),...refocus(234),wave,wave,
  ['choose',2],shop(191,'mg'),...fit([171],'conductor'),...refocus(191),wave,
  ['choose',1],shop(167,'mg'),...refocus(167),
];
export const examples={...spamExamples,choice:[hare,choice],commit:[hare,commit],pivot:[hare,pivot]};
