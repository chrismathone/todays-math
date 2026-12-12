// node scripts/design/capture-math-3d-game-wire.mjs
// HTML 한 장을 파일로 읽고, 수학 자료와 조작을 확인한 뒤 기기별 장면을 찍는다.
import assert from "node:assert/strict";
import { mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs/design/mockups/math-3d-game-wire-20261212",
);
const doc = out + ".html";
assert(statSync(doc).size < 1500000);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1800, height: 1200 },
  });
  const errors = [],
    external = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (req) => {
    if (!/^(file|data):/.test(req.url())) external.push(req.url());
  });
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(pathToFileURL(doc).href);
  await page.evaluate(() => document.fonts.ready);

  const math = await page.evaluate(() => {
    function check(t, msg) {
      if (!t) throw Error(msg);
    }
    const game = (g) => {
      preview(g);
      const s = panels[0];
      s.active = true;
      return s;
    };
    const won = (s) =>
      check(s.end === "모두 해냈어요", "round " + current + " " + s.done);
    const lost = (s) =>
      check(s.end && s.end !== "모두 해냈어요", "loss " + current);
    let s = game(0);
    for (const pair of stacks) {
      for (const h of pair) {
        const front = [3, 2, 1].map((z) =>
          range(3).map((x) => +(Math.max(...h.map((row) => row[x])) >= z)),
        );
        const side = [3, 2, 1].map((z) =>
          h.map((row) => +(Math.max(...row) >= z)),
        );
        const top = h
          .slice()
          .reverse()
          .map((row) => row.map((v) => +(v > 0)));
        check(same(views(h), [front, side, top]), "projections");
      }
      for (const [x, y, z] of cubes(pair[1])) {
        if (s.blocks[y][x] <= z) {
          s.cursor = [x, y];
          stack(s, false);
        }
      }
      check(s.hold, "shadow lock");
      tick(s, 1400);
    }
    won(s);
    s = game(0);
    tick(s, 60001);
    lost(s);
    // Independently follow the face that was on top, bottom and each side.
    s = game(1);
    for (const path of routes) {
      let [east, north, top, west, south, bottom] = initial;
      for (const i of path) {
        const expected = [west, north, east, south][i];
        if (i === 0) [west, top, east, bottom] = [top, east, bottom, west];
        if (i === 2) [west, top, east, bottom] = [bottom, west, top, east];
        if (i === 1) [north, top, south, bottom] = [top, south, bottom, north];
        if (i === 3) [north, top, south, bottom] = [bottom, north, top, south];
        const dest = add(s.p, steps[i]),
          gate = cell(s, dest);
        check(gate !== "#" && (!+gate || +gate === expected), "door " + gate);
        action(s, arrows[i]);
        check(
          same(s.p, dest) &&
            same(s.dice, [east, north, top, west, south, bottom]),
          "roll " + i,
        );
      }
      check(cell(s, s.p) === "F", "flag");
      tick(s, 1400);
    }
    won(s);
    s = game(1);
    for (let i = 0; i < 7; i++) action(s, "ArrowUp");
    check(same(s.p, [0, 0]) && same(s.dice, initial), "denied");
    tick(s, 1400);
    lost(s);
    let slices = 0;
    for (const [body, axial] of [
      ["원뿔", "삼각형"],
      ["원기둥", "직사각형"],
      ["구", "원"],
    ]) {
      const order = { body, shape: axial };
      for (const i of range(17)) {
        const y = (i - 8) / 10,
          r =
            body === "구"
              ? Math.sqrt(1 - y * y)
              : body === "원뿔"
                ? (1 + y) / 2
                : 1;
        for (const a of [-0.4, 0, 0.4]) {
          const h = slice(order, [-1, y - a], [1, y + a]),
            v = slice(order, [-a, -1], [a, 1]);
          check(
            h.shape === "원" && Math.abs(h.r - r) < 1e-9 && v.ok,
            "slice " + body,
          );
          slices += 2;
        }
      }
      check(
        !slice(order, [-1, -1], [1, 1]) &&
          !slice(order, [0.6, -1], [0.6, 1]) &&
          !slice(order, [-1, -1], [1, -1]),
        "miss",
      );
    }
    check(
      !slice(orders[3], [-1, 0.2], [1, 0.2]).ok &&
        !slice(orders[2], [-1, 0.8], [1, 0.8]).ok,
      "size",
    );
    s = game(2);
    for (const keys of [["tilt"], ["tilt"], [], ["ArrowUp"]]) {
      for (const k of [...keys, "Space"]) action(s, k);
      tick(s, 1400);
    }
    won(s);
    check(s.best === 4, "combo");
    s = game(2);
    for (let i = 0; i < 3; i++) {
      tick(s, 10000);
      tick(s, 1400);
    }
    lost(s);
    const full = cubes(range(3).map(() => [2, 2, 2]));
    check(
      same(sweep([...full, [1, 1, 2]]), { full: [0, 1], rest: [[1, 1, 0]] }),
      "clear two",
    );
    check(!sweep(full.slice(0, 8)).full.length, "gap");
    for (const piece of pieces) {
      let r = piece;
      for (let i = 0; i < 4; i++) r = rotate(r, false);
      check(same(piece, r), "rotation");
    }
    s = game(3);
    action(s, "KeyT");
    check(s.piece[1][2] === 1, "stand");
    action(s, "KeyT");
    action(s, "Space");
    tick(s, 1300);
    for (const lvl of [1, 2]) {
      for (const [turns, x, y] of [
        [lvl - 1, 0, 0],
        [0, 1, 0],
        [0, 0, 2],
        [3, 1, 1],
      ]) {
        for (let i = 0; i < turns; i++) action(s, "KeyR");
        if (!x) action(s, "ArrowLeft");
        if (y !== 1) action(s, y === 0 ? "ArrowDown" : "ArrowUp");
        action(s, "Space");
        if (s.hold) tick(s, 1300);
      }
      check(s.done === lvl + 1, "pit " + s.done);
    }
    won(s);
    s = game(3);
    for (let i = 0; i < 10 && !s.end; i++) {
      action(s, "Space");
      tick(s, 1200);
    }
    lost(s);
    const areas = [32, 27 + (9 * Math.sqrt(3)) / 2, 2 * PI * 1.4 * 4.4, 52];
    goods.forEach((item, i) => {
      const net = material(item);
      check(Math.abs(net.area - areas[i]) < 1e-9, "area " + i);
      goods.forEach((b, j) => check(wraps(net, b) === (i === j), "pair"));
      const solid = folded(item, 1);
      const edges = solid.slice(0, -2);
      const dist = (a, b) => Math.hypot(...add(a, mult(b, -1)));
      for (const [j, f] of edges.entries()) {
        const next = edges[(j + 1) % edges.length];
        check(dist(f[1], next[0]) < 1e-8 && dist(f[2], next[3]) < 1e-8, "seam");
        check(
          dist(f[0], solid.at(-2)[j]) < 1e-8 &&
            dist(f[3], solid.at(-1)[j]) < 1e-8,
          "base",
        );
      }
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        folded(item, t)
          .slice(0, -2)
          .forEach((f, j) =>
            check(
              Math.abs(dist(f[0], f[3]) - item.h) < 1e-8 &&
                Math.abs(dist(f[0], f[1]) - dist(edges[j][0], edges[j][1])) <
                  1e-8,
              "hinge",
            ),
          );
      }
    });
    for (const reverse of [false, true]) {
      s = game(4);
      for (let i = 0; i < 6; i++) {
        const j = reverse ? s.queue.length - 1 : 0;
        const k = tray(s).indexOf(s.queue[j]);
        check(k >= 0, "paper");
        wrap(s, k, j);
        tick(s, 1000);
      }
      won(s);
    }
    s = game(4);
    tick(s, 6000);
    tick(s, 6000);
    lost(s);
    return { slices, games: "all win/lose" };
  });
  console.log(math);

  // Touch points are in viewport pixels after the mock device's CSS transform.
  const client = await page.context().newCDPSession(page);
  async function gesture(phone, start, end = start) {
    const r = await page
      .locator(phone ? ".phone canvas" : ".pc canvas")
      .boundingBox();
    const coord = ([x, y]) => ({
      x: r.x + (r.width * x) / (phone ? 360 : 496),
      y: r.y + (r.height * y) / 400,
    });
    const a = coord(start),
      b = coord(end);
    if (phone) {
      const touch = (type, touchPoints) =>
        client.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [a]);
      await touch("touchMove", [b]);
      await touch("touchEnd", []);
    } else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 3 });
      await page.mouse.up();
    }
  }
  for (const phone of [true, false]) {
    const id = phone ? 0 : 1,
      m = phone ? 180 : 248;
    const state = () =>
      page.evaluate((i) => {
        const s = panels[i];
        return {
          done: s.done,
          position: s.p,
          origin: s.origin,
          tone: s.tone,
          az: s.az,
        };
      }, id);
    await page.evaluate(() => preview(0));
    await gesture(phone, [m - 28, 342]);
    assert.equal((await state()).done, 1, "place cube");
    await page.evaluate(() => preview(0));
    await gesture(phone, [m, 280], [m + 90, 280]);
    assert((await state()).az > 1.5);
    await page.evaluate(() => preview(1));
    await gesture(phone, [m, 260], [m + 60, 260]);
    assert.deepEqual((await state()).position, [1, 0]);
    await page.evaluate(() => preview(2));
    await gesture(phone, [m, 157], [m, 340]);
    assert.equal((await state()).done, 1, "cut");
    await page.evaluate(() => preview(3));
    await gesture(phone, [m, 270], [m - 80, 270]);
    assert.equal((await state()).origin[0], 0);
    await page.evaluate(() => preview(4));
    await gesture(phone, [m * 1.61, 294], [m * 0.39, 102]);
    assert.equal((await state()).done, 1, "wrap");
  }
  for (const [g, keys] of [
    ["Space"],
    ["ArrowRight", "ArrowRight", "ArrowUp", "ArrowUp"],
    ["ArrowLeft", "Space"],
    ["Space"],
    ["ArrowLeft", "ArrowUp"],
  ].entries()) {
    await page.evaluate((g) => preview(g), g);
    for (const key of keys) await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => panels[1].done), 1, "keyboard " + g);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.deepEqual(
    await page.evaluate(() => {
      preview(0);
      const s = panels[1],
        time = s.time;
      preview(2);
      const y = centerY(s);
      s.active = true;
      tick(s, 7900);
      const held = y === centerY(s) && s.lives === 3;
      action(s, "pause");
      const phase = s.phase;
      tick(s, 10000);
      const paused = s.phase === phase;
      preview(3);
      s.active = true;
      tick(s, 2000);
      const high = s.origin[2];
      preview(4);
      s.active = true;
      tick(s, 6100);
      return [time, held, paused, high, s.queue.length];
    }),
    [180000, true, true, 4, 2],
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const width of [320, 390, 768, 1280, 1536, 1800]) {
    await page.setViewportSize({ width, height: 1200 });
    const clipped = await page.evaluate(() => {
      let count = 0;
      for (const g of range(5))
        for (const m of range(3)) {
          mode = m;
          preview(g);
          if (document.documentElement.scrollWidth > innerWidth) count++;
        }
      mode = 0;
      preview();
      return count;
    });
    assert.equal(clipped, 0, "document " + width);
  }
  console.log("touch, mouse, keyboard, reduced motion, width checks passed");
  const gamesList = "ABCDE";
  const states = ["play", "success", "fail", "end"];
  const overflow = () =>
    [...document.querySelectorAll(".device, .device *")]
      .filter(
        (el) =>
          el.clientWidth &&
          (el.scrollWidth > el.clientWidth + 1 ||
            el.scrollHeight > el.clientHeight + 1),
      )
      .map(
        (el) =>
          el.className +
          " " +
          el.scrollWidth +
          "×" +
          el.scrollHeight +
          " " +
          el.clientWidth +
          "×" +
          el.clientHeight,
      );
  for (let g = 0; g < 5; g++)
    for (let i = 0; i < 4; i++) {
      const o = await page.evaluate(
        ([g, i]) => {
          preview(g, i);
          return panels[0].end;
        },
        [g, i],
      );
      if (i === 3) assert(o, gamesList[g]);
      const bad = await page.evaluate(overflow);
      assert.deepEqual(bad, [], "overflow " + g + " " + i + " " + bad);
      for (const name of ["phone", "pc"]) {
        const el = page.locator("." + name);
        const clip = await el.boundingBox();
        await page.screenshot({
          path: join(out, gamesList[g] + "-" + name + "-" + states[i] + ".png"),
          clip,
        });
      }
    }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log("40 PNGs", statSync(doc).size);
} finally {
  await browser.close();
}
