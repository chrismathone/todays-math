// node scripts/design/capture-math-3d-concept-hifi.mjs
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { require as loadTS } from "tsx/cjs/api";
import sharp from "sharp";

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs/design/mockups/math-3d-concept-hifi-20261212",
);
const file = out + ".html",
  url = pathToFileURL(file).href;
assert(statSync(file).size < 4000000);
const browser = await chromium.launch();
const errors = [],
  requests = [];
let shots = 0;
async function open(phone, reducedMotion = "no-preference") {
  const page = await browser.newPage({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion,
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 250));
  });
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 250)));
  page.on("request", (r) => {
    if (!/^(data|file):/.test(r.url())) requests.push(r.url().slice(0, 100));
  });
  await page.route(/^https?:/, (route) => route.abort());
  page.setDefaultTimeout(6000);
  return page;
}
async function verify(p, label) {
  const issues = await p.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth)
      issues.push("document");
    for (const el of document.querySelectorAll(".device, .device *, button")) {
      if (!el.clientWidth) continue;
      if (
        (el.scrollWidth > el.clientWidth + 1 ||
          el.scrollHeight > el.clientHeight + 1) &&
        !(el instanceof SVGElement)
      )
        issues.push([
          el.className,
          el.scrollWidth,
          el.clientWidth,
          el.scrollHeight,
          el.clientHeight,
        ]);
      if (el.tagName === "BUTTON" && el.getBoundingClientRect().height < 44)
        issues.push(el.innerText);
    }
    return issues;
  });
  assert.deepEqual(issues, [], label + JSON.stringify(issues));
}
async function select(p, h, g, scene, mode) {
  await p.evaluate(
    ({ h, g, scene, mode }) => {
      $("#theme").selectedIndex = h - 1;
      $("#game").selectedIndex = Number(g === "A");
      $("#device").selectedIndex = mode;
      menu(scene);
    },
    { h, g, scene, mode },
  );
  if (h === 2)
    await p.waitForFunction(() => panels.every((s) => !s.gl || s.engine));
  await p.evaluate(() => document.fonts.ready);
}
async function checkMath(p) {
  const samples = await p.evaluate(() => {
    function check(v) {
      if (!v) throw new Error("수학 검산");
    }
    boxes.forEach((box, i) => {
      const [x, y, z] = box;
      check(volume(box) === [8, 18, 60, 60, 45, 24][i]);
      check(x * y * z === volume(box));
      const [r, h, k] = water[i],
        V = Math.PI * r * r * h;
      check(cup(r, h, false) === V && Math.abs(cup(r, h, true) * 3 - V) < 1e-8);
      const solutions = [];
      for (let a = 0; a <= limits[1][i]; a++)
        for (let b = 0; b <= (i ? limits[1][i] - a : 0); b++) {
          if (Math.abs(a * cup(r, h, true) + b * V - (k * V) / 3) < 1e-7)
            solutions.push([a, b]);
        }
      check(
        JSON.stringify(solutions) ===
          JSON.stringify(
            [[[3, 0]], [[2, 1]], [[2, 2]], [[2, 3]], [[1, 2]], [[1, 3]]][i],
          ),
      );
      const s = { b: true };
      reset(s);
      setup(s, i);
      const { T, R, H } = geometry(s);
      check(Math.abs(T * T * H - (R * R * H * k) / 3) < 1e-7);
    });
    return samples;
  });
  const { applyFadingRating, NEW_FADING_PROGRESS } = loadTS(
    "../../src/lib/fading/schedule.ts",
    import.meta.url,
  );
  const { fsrsRetrievability } = loadTS(
    "../../src/lib/fading/fsrs.ts",
    import.meta.url,
  );
  assert.equal(Object.keys(samples).length, 6);
  for (const [sequence, { days, points }] of Object.entries(samples)) {
    const memory = [...sequence].reduce(
      (p, k) =>
        applyFadingRating(
          p,
          p.step,
          k === "G" ? "good" : "again",
          p.dueDay ?? 0,
        ),
      NEW_FADING_PROGRESS,
    );
    assert.equal(days, memory.dueDay - memory.reviewedDay);
    assert.deepEqual(
      points,
      Array.from({ length: 15 }, (_, j) =>
        fsrsRetrievability(j, memory.memory.stability),
      ),
    );
  }
  console.log(
    "Geometry, unique orders, FSRS samples",
    Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, v.days])),
  );
}
async function capture(p, phone) {
  const mode = phone ? 0 : 1;
  for (let h = 1; h <= 5; h++)
    for (const g of ["B", "A"]) {
      const scenes =
        g === "B"
          ? ["play", "found", "recall", "end", "review"]
          : ["play", "end"];
      if (h === 5 && g === "B") scenes.push("entry");
      if (h === 4 && g === "B") scenes.push("book");
      for (const scene of scenes) {
        const label = ["H" + h, g, scene, phone ? "phone" : "pc"].join("-");
        await select(p, h, g, scene, mode);
        await verify(p, label);
        const device = p.locator(".device");
        const rect = await device.boundingBox();
        assert.equal(rect.width, phone ? 390 : 1280, label);
        assert.equal(
          rect.height,
          phone ? 844 : 800,
          label + " / " + rect.height,
        );
        const shot = await device.screenshot();
        await sharp(shot)
          .webp({ quality: 87 })
          .toFile(join(out, label + ".webp"));
        shots++;
      }
    }
}
async function checkWidths(p) {
  for (const width of [320, 390, 768, 1280, 1536]) {
    await p.setViewportSize({ width, height: 850 });
    for (let h = 1; h <= 5; h++)
      for (const mode of [0, 1, 2]) {
        await select(p, h, "B", "play", mode);
        await verify(p, [width, h, mode]);
      }
  }
}
async function play(p, phone) {
  const click = async (key) => {
    const button = p.locator('[data-do="' + key + '"]:enabled').first();
    if (phone) await button.tap();
    else await button.click();
  };
  const check = async (expected) =>
    assert.deepEqual(
      await p.evaluate(
        (keys) => Object.fromEntries(keys.map((k) => [k, panels[0][k]])),
        Object.keys(expected),
      ),
      expected,
    );
  const run = async (keys) => {
    for (const key of keys.split(" ")) {
      await click(key);
      await check({ anim: 0 });
    }
  };
  const answer = async (value) => {
    await p.locator("input").fill(value);
    await p.locator("input").press("Enter");
  };
  const mode = phone ? 0 : 1;
  for (const h of [1, 2, 3, 4, 5]) {
    await select(p, h, "B", "play", mode);
    await p.click("#reset");
    await check({ sound: false, i: 0 });
    await click("skip");
    await run("cone cone cone next cylinder");
    await check({ found: true });
    await run("cone cone next");
    await check({ i: 2, left: 4 });
    await run("cylinder cylinder cylinder");
    await check({ phase: "fail" });
    await run("next cylinder cylinder cone cone next");
    await check({ phase: "recall" });
    await answer("3");
    await check({ result: "G" });
    await run("compare");
    await check({ result: "G", shown: "A" });
    await run("review skip");
    await p.evaluate(() => tick(panels[0], 46000));
    await check({ phase: "play", time: 45000 });
    await run("cylinder cylinder cylinder cone cone");
    await check({ phase: "rush", streak: 1 });
    await p.evaluate(() => tick(panels[0], 900));
    await run("cylinder cylinder cone");
    await p.evaluate(() => tick(panels[0], 900));
    await run("cylinder cylinder cylinder cone next");
    await answer("삼");
    await check({ result: "GG", streak: 3 });
    await run("again skip");
    await check({ previous: 3, locked: "GG" });
    await run("cone cone cone cone cone next give");
    await check({ result: "GG", streak: 0 });
    await verify(p, "record");
    await select(p, h, "A", "play", mode);
    await check({ count: 12, extra: 1 });
    await run("plus plus plus plus layer");
    await check({ phase: "fail" });
    assert.match(
      await p.locator(".note").innerText(),
      /이미 놓인 1층.*6층.*5층/,
    );
    await p.click("#reset");
    await run(
      "skip unit unit unit unit unit next row row layer layer next plus plus plus layer next",
    );
    await answer("층수");
    await check({ result: "G" });
    await run("review skip plus plus layer");
    await p.evaluate(() => tick(panels[0], 900));
    await run("plus plus plus layer");
    await p.evaluate(() => tick(panels[0], 900));
    await run("plus layer next give");
    await check({ streak: 3, result: "GA" });
    if (h === 4) {
      await run("book");
      await check({ phase: "book" });
      if (phone) await run("turn turn");
      await run("back");
    }
  }
  await select(p, 5, "B", "entry", mode);
  if (phone) await run("turn turn");
  await run("start skip cone cone cone cone cone next");
  await answer("3");
  await check({ result: "GG", streak: 0 });
  await run("card");
  await answer("3");
  await check({ phase: "recall", error: true });
  await answer("원주율");
  await check({ result: "GA" });
  await run("finish");
  await check({ complete: true });
  await verify(p, "entry done");
  console.log(
    phone ? "touch" : "click",
    "five variants: levels, replay, recall, book & queue passed",
  );
}
async function timed(p) {
  await select(p, 3, "B", "review", 0);
  await p.click('[data-do="sound"]');
  await p.click('[data-do="cone"]');
  assert(await p.evaluate(() => panels[0].sound && panels[0].anim > 0));
  await p.waitForFunction(() => !panels[0].anim);
  await p.click('[data-do="pause"]');
  await p.evaluate(() => tick(panels[0], 46000));
  assert.equal(await p.evaluate(() => panels[0].phase), "play");
  await p.click(".cover button");
  await p.evaluate(() => tick(panels[0], 46000));
  await p.click('[data-do="next"]');
  await p.fill("input", "3");
  await p.press("input", "Enter");
  assert.equal(await p.evaluate(() => panels[0].result), "GG");
  await p.click('[data-do="again"]');
  await p.waitForFunction(() => panels[0].started);
  assert.equal(await p.evaluate(() => panels[0].locked), "GG");
}
async function weight() {
  for (const g of ["B", "A"]) {
    const runs = [];
    for (let n = 0; n < 3; n++) {
      const p = await open(true);
      await p.goto(url + "?h=2&g=" + g + "&mode=0");
      await p.waitForFunction(() => !!panels[0].firstFrame);
      const r = await p.locator(".drawing").boundingBox();
      await p.mouse.move(r.x + 100, r.y + 150);
      await p.mouse.down();
      await p.mouse.move(r.x + 170, r.y + 170, { steps: 5 });
      await p.mouse.up();
      assert(await p.evaluate(() => panels[0].spin > 0 && panels[0].tilt > 0));
      runs.push(
        await p.evaluate(async () => {
          const s = panels[0],
            gl = s.engine.renderer.getContext(),
            debug = gl.getExtension("WEBGL_debug_renderer_info");
          const gpu = debug
            ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
            : "unknown";
          const frame = () => new Promise(requestAnimationFrame);
          const start = await frame();
          let now = start,
            count = 0;
          while (now - start < 1500) {
            s.spin += 0.04;
            s.tilt = 0.08 * Math.sin(s.spin);
            paint(s);
            now = await frame();
            count++;
          }
          return {
            draw: Math.round(s.firstDraw),
            frame: Math.round(s.firstFrame),
            fps: +((count * 1000) / (now - start)).toFixed(1),
            gpu,
          };
        }),
      );
      await p.close();
    }
    console.log("WebGL", g, runs);
  }
}
try {
  for (const phone of [true, false]) {
    const page = await open(phone);
    await page.goto(url + "?mode=" + (phone ? 0 : 1));
    if (phone) await checkMath(page);
    await capture(page, phone);
    if (phone) await timed(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await play(page, phone);
    if (!phone) await checkWidths(page);
    await page.close();
  }
  await weight();
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log({ shots, bytes: statSync(file).size, errors, requests });
} finally {
  await browser.close();
}
