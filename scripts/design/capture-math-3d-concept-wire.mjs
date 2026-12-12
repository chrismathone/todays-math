// node scripts/design/capture-math-3d-concept-wire.mjs
// HTML 한 장을 파일로 읽고, 수학 자료와 조작을 확인한 뒤 기기별 장면을 찍는다.
import assert from "node:assert/strict";
import { mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { require as loadTS } from "tsx/cjs/api";

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs/design/mockups/math-3d-concept-wire-20261212",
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
    for (const [j, box] of boxes.entries()) {
      check(volume(box) === [8, 18, 60, 60, 45, 24][j], "volume");
      const [r, h, k] = water[j];
      const base = Math.PI * r ** 2;
      check(
        Math.abs(cup(r, h, true) * 3 - base * h) < 1e-8 &&
          cup(r, h, false) === base * h,
        "water",
      );
      check(k > limits[1][j] || !j, "cone shortcut");
      const expect = [3140, 1570, 2512, 3768, 1884, 2826][j];
      check(rim(diam[j]) === expect, "rim");
      for (const delta of [-601, -1, 0, 1, 601])
        check(seam(diam[j], expect + delta) === delta, "seam");
    }
    for (let n = 3; n <= 9; n++)
      for (const peak of [true, false]) {
        const b = range(n),
          t = b.map((j) => (peak ? n : j + n));
        const faces = [
          b,
          ...(peak ? [] : [t]),
          ...b.map((j) => [...new Set([j, (j + 1) % n, t[(j + 1) % n], t[j]])]),
        ];
        const edges = new Set(
          faces.flatMap((f) =>
            f.map((v, j) => [v, f[(j + 1) % f.length]].sort().join()),
          ),
        );
        check(
          same(counts(n, peak), [
            faces.length,
            edges.size,
            new Set(faces.flat()).size,
          ]),
          "parts",
        );
      }
    for (let n = 3; n <= 6; n++)
      for (let k = 2; k <= 6; k++) {
        const key = [n, k],
          shape = meshes[key];
        check(
          folds(n, k) === !!shape && angle(n) === [60, 90, 108, 120][n - 3],
          "angle " + key,
        );
        if (!shape) continue;
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const panels = fan(n, k, t);
          for (const [j, vs] of panels.entries()) {
            for (const [i, v] of vs.entries())
              check(
                Math.abs(Math.hypot(...sub(v, vs[(i + 1) % n])) - 1) < 1e-7,
                "fold length",
              );
            if (j < k - 1 || t === 1)
              check(
                Math.hypot(...sub(vs.at(-1), panels[(j + 1) % k][1])) < 1e-7,
                "hinge",
              );
          }
        }
        const { faces, pts } = shape;
        check(
          faces.length ===
            { "3,3": 4, "3,4": 8, "3,5": 20, "4,3": 6, "5,3": 12 }[key],
          "face count",
        );
        check(
          pts.every((p) => faces.filter((f) => f.vs.includes(p)).length === k),
          "vertex",
        );
        const lengths = faces.flatMap(({ vs }) =>
          vs.map((p, j) => Math.hypot(...sub(p, vs[(j + 1) % n]))),
        );
        check(
          lengths.length === n * faces.length &&
            Math.max(...lengths) - Math.min(...lengths) < 1e-8,
          "regular",
        );
      }
    for (const g of range(5)) {
      preview(g);
      const s = panels[0];
      if (g === 3) {
        for (let j = 0; j < 3; j++) act(s, "plus");
        act(s, "fold");
        check(!s.opened && s.tone === "bad" && s.left === 12, "flat");
        for (let j = 0; j < 4; j++) {
          next(s);
          act(s, "fold");
        }
        check(s.phase === "fail", "out of paper");
        next(s);
        check(!s.seen.length, "new collection");
      }
      for (const state of [1, 2, 3, 4, 5]) {
        example(s, state);
        check(
          [
            null,
            s.discovered && s.feedback.startsWith("발견"),
            s.phase === "fail",
            s.phase === "recall",
            s.result === "G",
            s.prior === "G" && s.time === 45000,
          ][state],
          "scene " + g + "/" + state + " " + s.phase,
        );
      }
      act(s, "pause");
      tick(s, 46000);
      check(s.phase === "fail", "time");
      next(s);
      check(s.phase === "recall", "recall after loss");
      recall(
        s,
        sentences[g].slice(1).map((x) => x[0]),
      );
      check(s.result === "GA", "review loss");
      act(s, "compare");
      check(s.shown === "GG" && s.result === "GA", "compare");
      example(s, 3);
      recall(s, ["", ""]);
      check(s.phase === "recall", "empty");
      act(s, "give");
      check(s.result === "A", "give up");
      act(s, "review");
      check(s.prior === "A", "early");
    }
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
  for (const [sequence, { days, points }] of Object.entries(math)) {
    const p = [...sequence].reduce(
      (prev, k) =>
        applyFadingRating(
          prev,
          prev.step,
          k === "G" ? "good" : "again",
          prev.dueDay ?? 0,
        ),
      NEW_FADING_PROGRESS,
    );
    assert.equal(p.dueDay - p.reviewedDay, days);
    assert.deepEqual(
      points,
      Array.from({ length: 15 }, (_, j) =>
        fsrsRetrievability(j, p.memory.stability),
      ),
    );
  }
  console.log("geometry, loss, discovery, recall and FSRS passed");
  const overflow = () =>
    [...document.querySelectorAll(".device, .device *")]
      .filter(
        (el) =>
          el.clientWidth &&
          (el.scrollWidth > el.clientWidth + 1 ||
            el.scrollHeight > el.clientHeight + 1),
      )
      .map((el) => [
        el.className,
        el.scrollWidth,
        el.scrollHeight,
        el.clientWidth,
        el.clientHeight,
      ]);
  const verify = async (label) =>
    assert.deepEqual(await page.evaluate(overflow), [], label);
  const routes = [
    [
      "unit unit unit unit unit",
      "row row layer layer",
      "plus plus plus layer",
      "plus plus layer",
      "plus plus plus layer",
      "plus layer",
    ],
    [
      "cone cone cone",
      "cone cylinder cone",
      "cylinder cylinder cone cone",
      "cylinder cylinder cylinder cone cone",
      "cylinder cylinder cone",
      "cylinder cylinder cylinder cone",
    ],
    [
      "plus prism",
      "plus plus peak",
      "plus plus plus prism",
      "plus plus plus plus prism",
      "plus plus plus peak",
      "plus plus plus plus plus prism",
    ],
    [
      "fold next plus fold next plus plus fold",
      "fold",
      "shape shape shape fold",
      "shape shape shape fold",
      "plus plus fold",
      "minus fold",
    ],
    ["31.4", "15.7", "25.12", "37.68", "18.84", "28.26"],
  ];
  const answers = [["층수"], ["3"], ["3"], ["3", "360"], ["원주"]];
  for (const [id, device] of ["phone", "pc"].entries()) {
    const panel = page.locator("." + device);
    const hit = async (key) => {
      const button = panel.locator('[data-do="' + key + '"]:visible').first();
      if (id) await button.click({ timeout: 2000 });
      else await button.tap({ timeout: 2000 });
    };
    const result = () =>
      page.evaluate((id) => [panels[id].phase, panels[id].result], id);
    for (const [g, levels] of routes.entries()) {
      await page.evaluate((g) => preview(g), g);
      for (const [i, steps] of levels.entries()) {
        await verify([id, g, i].join("/"));
        for (const key of steps.split(" ")) {
          if (g === 4) {
            await panel.locator(".controls input").fill(key);
            await hit("wrap");
          } else await hit(key);
        }
        if (i === 3 || i === 4) {
          assert.equal((await result())[0], "rush");
          await verify("streak");
          await page.evaluate((id) => tick(panels[id], 900), id);
          await page.evaluate((id) => render(panels[id]), id);
          continue;
        }
        assert.equal((await result())[0], "pass", device + " " + g + " " + i);
        await hit("next");
        if (i >= 2) {
          assert.equal((await result())[0], "recall");
          for (const [j, value] of answers[g].entries())
            await panel.locator(".cover input").nth(j).fill(value);
          if (id) await page.keyboard.press("Enter");
          else await hit("submit");
          assert.deepEqual(await result(), ["end", i === 2 ? "G" : "GG"]);
          await verify("end");
          await hit("compare");
          await verify("compare");
          await hit("compare");
          if (i === 2) await hit("review");
          else {
            await hit("again");
            assert.deepEqual(
              await page.evaluate((id) => {
                const s = panels[id];
                act(s, "pause");
                tick(s, 46000);
                next(s);
                act(s, "give");
                return [s.previous, s.result];
              }, id),
              [3, "GG"],
            );
          }
        }
      }
    }
  }
  // 실제 CSS 배율에서 입체 회전과 띠 조작도 확인한다.
  const client = await page.context().newCDPSession(page);
  for (const [id, device] of ["phone", "pc"].entries()) {
    for (const g of [0, 2, 4]) {
      await page.evaluate((g) => preview(g), g);
      const rect = await page.locator("." + device + " canvas").boundingBox();
      const y = rect.y + (rect.height * (g === 4 ? 341 : 200)) / 400;
      const a = { x: rect.x + rect.width / 2 - 92, y },
        b = { x: rect.x + rect.width / 2, y };
      if (id) {
        await page.mouse.move(a.x, a.y);
        await page.mouse.down();
        await page.mouse.move(b.x, y, { steps: 3 });
        await page.mouse.up();
      } else
        for (const [type, touchPoints] of [
          ["touchStart", [a]],
          ["touchMove", [b]],
          ["touchEnd", []],
        ])
          await client.send("Input.dispatchTouchEvent", { type, touchPoints });
      if (g === 4) {
        const root = page.locator("." + device);
        assert.equal(await root.locator("input").inputValue(), "22.5");
        await root.locator("[data-do=fineUp]").click();
        assert.equal(await root.locator("input").inputValue(), "22.51");
      } else assert(await page.evaluate((i) => panels[i].spin > 0.5, id));
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    for (const g of range(5)) {
      preview(g, 5);
      const s = panels[0];
      act(s, "pause");
      tick(s, 60000);
      if (s.time !== 45000 || s.phase !== "play") throw Error("reduced motion");
    }
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const width of [320, 390, 768, 1280, 1536, 1800]) {
    await page.setViewportSize({ width, height: 1200 });
    await page.evaluate(() => {
      $("details").open = true;
      for (const g of range(5))
        for (const i of range(3)) {
          mode = i;
          preview(g);
          if (document.documentElement.scrollWidth > innerWidth)
            throw Error("width " + [g, i, innerWidth]);
        }
      mode = 0;
      $("details").open = false;
      preview();
    });
  }
  console.log(
    "phone touch, PC click and Enter, reduced motion and width passed",
  );
  const states = ["play", "discovery", "fail", "recall", "end", "review"];
  for (const [g, name] of [..."ABCDE"].entries())
    for (const [i, state] of states.entries()) {
      await page.evaluate(([g, i]) => preview(g, i), [g, i]);
      await verify(name + " " + state);
      for (const device of ["phone", "pc"]) {
        const clip = await page.locator("." + device).boundingBox();
        await page.screenshot({
          clip,
          path: join(out, [name, device, state].join("-") + ".png"),
        });
      }
    }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(
    "60 PNGs, no overflow, browser errors or external requests",
    statSync(doc).size,
    "bytes",
  );
} finally {
  await browser.close();
}
