# Forge Workshop integration contract

D138, base 01aa7ef. Default at the existing Pages root. Earlier battle available secondarily.
Build experiments from scratch. Exclude all old weapons, Hinge, fixed upgrades, relics, Frost
and Missile Rack from every workshop path (including controls and lab). Distinguish a loss
from broken input. Each playable choice must change a decision, not just a number.
Lead owns Git, shared files, gate and release. Use Node ESM .mjs in this directory, no DOM
in rules, no imports required in weapon modules. No external assets. Seeded deterministic 20 Hz.
Use sh tools/cloud.sh node for local checks at repo root. Avoid prose colons and semicolons.

## File contracts

- weapons/{kinetic,industry,wild,signal,space}.mjs each named export families, array of two
  objects {id,name,glyph,color,description,range,period,parts,fire}. Lowercase unique short slugs,
  one printable ASCII glyph, hex #rrggbb, player-facing descriptions under ~90 chars. Range
  3.5–6.5 grid tiles, period 10–42 ticks. Each family 4 unique parts {id,name,description},
  2 meaningful distinct pairs per family [0,1] and [2,3], also combine freely. Use family id
  as slug prefix for part ids. Each family also supplies builds:[{name,tip},{name,tip}]
  corresponding to those pairs, tips should suggest placement or tactics. No fixed branches.
  Combat baseline ~14 raw damage per second per tower against individuals, more situationally.
  Attack immediately when ready with ANY in range. fire(c,t,e) called on each shot, e is
  live lead in range. Mutate t.memory (fresh {} per wave) and e.tags (fresh {}) for custom state.
  Support multiple copies. No direct assignment to health, position or tick.
- simulation.mjs (lead) exports createBattle({map,army,wave,towers,hp=15,visual=true}),
  step(b) mutates one tick, finish(b) returns completed b. b={map,army,wave,hp,tick,done,
  enemies,towers,events,kills,leaks,stats,...}. 1-based wave 1..6. Towers input
  {family:slug,site:index,parts:[partIds]} output t also {x,y,id,memory,ready}. Enemy
  e={id:number,kind:slug,hp,maxHp,lane:0|1,p,x,y,speed,tags,...}, p=path progress in
  tiles (0 at entrance), speed in tiles per tick, x,y in board space (tile centres are
  integer coords). c={b, enemies, towers, tick, has(id),hit(e,damage),push(e,tiles),
  move(e,lane,p),slow(e,ticks),near(point,radius),dist(a,b),fx(type,from,to,glyph,color),
  later(ticks,fn),mark(id)}. enemies includes all on field, always check hp>0 for followups.
  hit returns true on kill. push positive toward spawn. slow half speed. near returns live enemies
  in radius sorted by furthest progress first. fx types shot,beam,arc,burst,ring,link,trail
  points {x,y}. Use explicit animated effects per attack (optional glyph,color). later callback
  fn(c) gets fresh context same owner. mark(partId) on meaningful activation increments b.stats.
  Other families can cooperate via movement, nearby kills, health, t.ready (next absolute fire tick)
  or marks. No infinite feedback. Limit recurring effects. b.events is current tick only, each
  {type,x,y,tx,ty,glyph,color,tick}. Kill burst automatic. tick timeout 1200.
- islands.mjs exports island(seed) -> {width:23,height:13,roads:[[{x,y},...],...],
  sites:[{x,y,terrain:slug},...],tiles:[string rows],name}, terrain array of
  {id,name,glyph,description}, point(map,lane,p) interpolated {x,y}, applyTerrain(c,t,e)
  before fire. Two winding approaches of similar length (25–32 Manhattan tile steps) left
  toward shared right core. 10-14 numbered selectable sites meaningful placement, consistent
  coverage, 6 distinct working terrain effects. c has all methods above. No tower cost differences.
- enemies.mjs exports foes array of {id,name,glyph,color,description,hp,speed} base hp 12–32,
  speed .065–.13. exports formation(army,wave) -> [{at:tick,kind:slug,lane:0|1},...] sorted.
  Aim 10,14,18,23,29,36 enemies over ~10–17s per wave. Scale hp via exported
  health(kind,wave) -> integer. Design 16 distinct foes, 6+ identifiable armies cycling by
  seed. Export armyName(army), onTick(c,e), onHit(c,e,damage) returns adjusted damage,
  onDeath(c,e). c same methods as above except no tower owner, use c.mark if useful.
  Lead handles movement, damage and spawning. Notify lead of special hooks needed.
- catalog.mjs (lead) reexports families and parts (arrays, parts include family slug),
  family(id), part(id), builds (array of {id,name,tip,family,parts:[ids]}). rng.mjs (lead)
  exports rng(seed,stream) -> function () => [0,1), shuffle(items,seed,stream) -> copy.
- forge.mjs exports modes array of {id,name,description}, initial({seed,army,draw,mode,starter})
  -> s={seed,army,draw,mode,starter,wave:1,hp:15,scrap:100,towers:[],known:[],...}.
  starter is family id. All families available at 50 each. Each tower up to 3 parts. Export
  buy(s,site,family), sell(s,site), fit(s,site,partId), choose(s,index), advance(s,battle).
  Commands return new s, unchanged reference if invalid. advance once after done, update hp,
  income, wave++ (wave 7 complete), set s.draft true after each won wave except last.
  offers(s) -> array of {name,description,parts:[ids],...} when draft true. index -1 skip.
  fit toggles known compatible part free incl later towers. Ensure current purchases have
  interesting offers. s.known array ids. Import catalog/terrain/army as needed. No simulation
  import. Beam of research is different discovery systems, all feed same simulation.
- ui/board.mjs exports render(canvas,b,opts) supports idle and fighting b. opts={selected:site
  index or -1,range:number (selected family),events:recent events array,now:fractional tick,
  reduced:boolean}. siteAt(canvas,map,clientX,clientY) returns site index or -1. No listeners.
  board art, own sizing via CSS clientWidth and pixel ratio. 23:13 ratio. Renderer glyphs,
  shot/death effects, terrain, towers, threats. Use catalog.mjs, islands.mjs, enemies.mjs.
- ui/main.mjs and ui/style.css own interactive presentation. Lead owns entrypoint,
  replay.mjs, root integration, QA, balancing and evidence. Tests in *.test.mjs using node:test.

## Replay and versions

- replay.mjs exports start(config), act(s,action), encode(s) -> '#forge1....',
  decode(hash) -> s or null. config={seed,army,draw,mode,starter,build,version}, first 3
  integers 1..999999. version=1,2,3, export LATEST from replay.mjs (1 initially).
  build='' for a natural run or build id (family id + 1 or 2, e.g. 'wheel1') for sandbox.
  start natural empty board, start sandbox preplaces the build pair on one tower with a
  partner of same family, all parts known and 300 scrap. Sandbox wave=5, single wave.
  start returns s with s.config, s.actions. act returns new s or same if rejected.
  actions ['buy',site,familyId], ['sell',site], ['fit',site,partId], ['choose',index],
  ['wave'] (recompute headless), ['clear'] (sandbox strip parts), ['reset'] (sandbox empty sites).
  act(s,['wave'],b) accepts b done from UI. Replay with start + repeated act or use
  replay(s.config,s.actions) -> s (throws on invalid action). Sandbox wave ends s.complete=true,
  same for natural death/win. UI feeds createBattle({map:island(s.seed),...s,version:s.config.version})
  BEFORE act wave. b.defeated object counts by kind. Scripts can call act(s,['wave']).
  All public app links use root plus hash. Previous game is ?classic=1, bare ?seed= links
  retain The Crossing for compatibility. Use relative ./?classic=1 and ./rosters/ in workshop.
