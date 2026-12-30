/* global document, window */
/** Render a crowded four seconds of an actual battle at all three levels.
 * Local diagnostic. No pass threshold on hardware shared by many jobs.
 * node tools/crossing-detail.mjs [island seed] [directory for PNGs]
 */
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";
import { chromium, webkit } from "playwright";
import { webkitOptions } from "./cloud-webkit.mjs";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed) || seed < 0 || seed > 999999)
  throw Error("Use a playable six-digit seed");
const out = process.argv[3];
if (out) mkdirSync(out, { recursive: true });

const server = await createServer({
  root: "packages/app",
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
const tablet = !!process.env.WEBKIT;
let browser;
try {
  await server.listen();
  browser = tablet
    ? await webkit.launch(webkitOptions(webkit))
    : await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const page = await browser.newPage({
    viewport: { width: 1100, height: 732 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/scratch.html", (route) =>
    route.fulfill({
      body: '<!doctype html><html><body style="margin:0"><canvas></canvas></body></html>',
      contentType: "text/html",
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + "scratch.html");
  const setup = await page.evaluate(
    async ({ base, seed }) => {
      const load = (path) => import(base + path);
      const { CrossingView } = await load("/view/src/crossing/CrossingView.ts");
      const { Battle, TOWERS, generateCellIsland, TICK_HZ } = await load(
        "/engine/src/index.ts",
      );
      const { arsenalMap } = await load(
        "/harness/src/lab/crossingSweepArsenal.ts",
      );
      const island = generateCellIsland(seed);
      const map = arsenalMap(island);
      const battle = new Battle(island);
      const used = new Set();
      const order = [
        "tesla",
        "cannon",
        "frost",
        "gun",
        "missile",
        "pump",
        "laser",
        "mortar",
      ];
      const interval = TICK_HZ * 2;
      const send = (action) => {
        const problem = battle.command(action);
        if (problem) throw Error(problem);
      };
      const frames = [];
      let peak = 0,
        high = 0,
        count = 0;
      for (let t = 0; t < 300 * TICK_HZ; t++) {
        const f = battle.snapshot();
        if (f.phase === "lost" || f.phase === "won") break;
        if (t % interval === 0) {
          let cash = f.scrap;
          while (cash >= TOWERS[order[count % order.length]].cost) {
            const kind = order[count % order.length];
            const site = map
              .sites(kind, null)
              .find((p) => !p.prism && !used.has(p.cell));
            if (!site) break;
            const { cell, facing } = site;
            send({ type: "build", kind, cell, facing });
            used.add(cell);
            count++;
            cash -= TOWERS[kind].cost;
            if (count === 1) {
              const spare = map
                .sites(kind, null)
                .filter(
                  (p) =>
                    !p.prism && p.cell !== cell && map.adjacent(p.cell, cell),
                );
              for (const relic of ["power", "haste", "range"]) {
                const next = spare.pop();
                if (!next) break;
                send({ type: "relic", relic, cell: next.cell });
                used.add(next.cell);
              }
            }
          }
          if (t === 0) send({ type: "start" });
        }
        const score =
          f.enemies.length +
          f.guns.length * 2 +
          f.shots.length +
          f.projectiles.length;
        if (score > high) {
          high = score;
          peak = t;
        }
        frames.push(f);
        battle.step();
      }
      const start = Math.max(
        0,
        Math.min(peak - interval, frames.length - 2 * interval),
      );
      const sample = frames.slice(start, start + 2 * interval);
      const peakFrame = frames[peak];
      const canvas = document.querySelector("canvas");
      canvas.style.cssText = "width:1100px;height:732px";
      const view = new CrossingView(canvas, island);
      view.resize(1100, 732);
      const render = (f) =>
        view.render(f, (f.tick * 1000) / TICK_HZ, -1, -1, 0);
      window.measure = async (zoom) => {
        view.reset();
        const focus = peakFrame.guns[0].cell;
        const a = view.project(focus);
        view.zoom(zoom, a.x, a.y);
        if (zoom > 1) view.pan(550 - a.x, 366 - a.y);
        const t = performance.now();
        render(sample[0]);
        const response = performance.now() - t;
        while (view.sheets.worker)
          await new Promise((done) => setTimeout(done, 20));
        if (view.sheets.failed) throw Error("Terrain worker failed");
        render(sample[0]);
        const loadMs = performance.now() - t;
        const times = sample
          .map((f) => {
            const at = performance.now();
            render(f);
            return performance.now() - at;
          })
          .sort((x, y) => x - y);
        render(peakFrame);
        return {
          zoom,
          density: view.density,
          response: Math.round(response),
          loadMs: Math.round(loadMs),
          median: Math.round(times[Math.floor(times.length / 2)]),
          p95: Math.round(times[Math.floor(times.length * 0.95)]),
        };
      };
      return {
        seed,
        start,
        peak,
        enemies: peakFrame.enemies.length,
        guns: peakFrame.guns.length,
      };
    },
    { base: "/@fs/" + resolve("packages").replaceAll("\\", "/"), seed },
  );
  console.log(setup);
  for (const zoom of [1, 2.5, 3.6]) {
    const results = await page.evaluate((level) => window.measure(level), zoom);
    console.log(results);
    if (out)
      await page.screenshot({
        path: resolve(out, seed + "-" + results.density + ".png"),
      });
  }
  if (errors.length) throw Error(errors.join(" / "));
} finally {
  await browser?.close();
  await server.close();
}
