// node scripts/design/capture-math-3d-wire.mjs
// HTML 한 장을 파일로 읽고, 수학 자료와 조작을 확인한 뒤 기기별 장면을 찍는다.
import assert from "node:assert/strict";
import { mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs/design/mockups/math-3d-wire-20261212",
);
const doc = out + ".html";
assert(statSync(doc).size < 1500000);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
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
  console.log(
    "Geometry",
    await page.evaluate(() => {
      function verify(test, detail) {
        if (!test) throw Error(detail);
      }
      // 직접 쌓은 좌표를 사용하는 화면과 달리, 각 방향 열의 최대 높이로 검산한다.
      for (const h of levels) {
        const front = [3, 2, 1].map((z) =>
          [0, 1, 2].map((x) => +(Math.max(...h.map((row) => row[x])) >= z)),
        );
        const side = [3, 2, 1].map((z) => h.map((row) => +(Math.max(...row) >= z)));
        const above = h
          .slice()
          .reverse()
          .map((row) => row.map((v) => +(v > 0)));
        verify(same(views(h), [front, side, above]), "projection");
        verify(cubes(h).length === sum(h.flat()), "count");
        verify(new Set(cubes(h).map(String)).size === sum(h.flat()), "repeated cell");
      }
      // 투영만 같은 서로 다른 답을 실제 채점 함수에 넣는다.
      preview(0);
      const a = panels[0];
      // 서로 다른 높이의 예를 따로 구성한다.
      a.goal = [
        [2, 2, 0],
        [2, 1, 0],
        [0, 0, 0],
      ];
      a.blocks = [
        [2, 2, 0],
        [2, 2, 0],
        [0, 0, 0],
      ];
      check(a);
      verify(a.result === "right", "alternate construction");
      // 접힘 결과의 좌표를 용접해 닫힌 정육면체의 모서리 12개와 꼭짓점 8개를 검사한다.
      const results = nets.map((net, i) => {
        const faces = fold(net, 1),
          edges = new Map(),
          verts = new Map(),
          centers = new Set();
        for (const f of faces) {
          centers.add(key(f.c));
          f.points.forEach((p, j) => {
            const v = key(p),
              q = f.points[(j + 1) % 4];
            verify(Math.abs(Math.hypot(...add(p, mult(q, -1))) - 1) < 1e-6, "unit edge");
            const edge = [v, key(q)].sort().join("/");
            edges.set(edge, (edges.get(edge) || 0) + 1);
            verts.set(v, (verts.get(v) || 0) + 1);
          });
        }
        const sealed =
          edges.size === 12 &&
          [...edges.values()].every((n) => n === 2) &&
          verts.size === 8 &&
          [...verts.values()].every((n) => n === 3);
        verify(sealed === (i === 1) && sealed === closed(net), "closure");
        verify(
          sealed ? centers.size === 6 : centers.size === 5 && key(faces[4].c) === key(faces[5].c),
          "overlap",
        );
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const parts = fold(net, t);
          for (let j = 0; j < 6; j++)
            for (let k = j + 1; k < 6; k++) {
              if (Math.abs(net[j][0] - net[k][0]) + Math.abs(net[j][1] - net[k][1]) !== 1) continue;
              const matches = parts[j].points.filter((p) => parts[k].points.map(key).includes(key(p)));
              verify(matches.length === 2, "hinge");
            }
        }
        return [sealed, centers.size, edges.size, verts.size];
      });
      verify(same(range(6).map(opposite), [2, 3, 0, 1, 5, 4]), "opposite faces");
      for (const [i, p] of profiles.entries()) {
        const axial = section(p, false),
          cross = section(p, true);
        verify(solidName(p) === ["원뿔", "원기둥", "구"][i], "solid");
        verify(cutName(axial) === ["삼각형", "직사각형", "원"][i], "axial section");
        verify(cutName(cross) === "원", "cross section");
        for (const [x, y, z] of cross) {
          verify(
            Math.abs(z - [1.75, 1.75, 1.6][i]) < 1e-7 &&
              Math.abs(Math.hypot(x, y) - [0.75, 1.35, 1.6][i]) < 1e-7,
            "radius",
          );
        }
        for (const [x, y, z] of axial) {
          verify(y === 0, "axis plane");
          const r = [1.5 * (1 - z / 3.5), 1.35, Math.sqrt(Math.max(0, 1.6 ** 2 - (z - 1.6) ** 2))][i];
          verify(Math.abs(Math.abs(x) - r) < 1e-6, "meridian");
        }
      }
      for (let n = 15; n <= 85; n += 5) {
        const cut = section(profiles[0], true, n / 100);
        verify(
          cut.every(
            ([x, y, z]) =>
              Math.abs(z - (3.5 * n) / 100) < 1e-7 &&
              Math.abs(Math.hypot(x, y) - 1.5 * (1 - n / 100)) < 1e-7,
          ),
          "moving cut",
        );
      }
      for (let w = 1; w <= 4; w++)
        for (let d = 1; d <= 3; d++)
          for (let h = 1; h <= 3; h++) {
            const boxCells = box(w, d, h);
            verify(
              cubes(boxCells).length === w * d * h && surface(boxCells) === 2 * (w * d + d * h + h * w),
              "box",
            );
          }
      return { projections: levels.length * 3, nets: results, sections: profiles.length * 2, boxes: 36 };
    }),
  );
  // 모든 라운드에서 보기의 유일성, 시작 상태, 채점, 틀과 글의 넘침 확인
  await page.emulateMedia({ reducedMotion: "reduce" });
  const audit = await page.evaluate(() => {
    window.measure = (el) => {
      const r = el.getBoundingClientRect(),
        problems = [];
      for (const node of [el, ...el.querySelectorAll("*:not(svg *)")]) {
        const b = node.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        if (
          node.scrollWidth > node.clientWidth + 1 ||
          node.scrollHeight > node.clientHeight + 1 ||
          b.left < r.left - 1 ||
          b.top < r.top - 1 ||
          b.bottom > r.bottom + 1 ||
          b.right > r.right + 1
        ) {
          problems.push([node.tagName, String(node.className), node.textContent.slice(0, 24)]);
        }
      }
      return problems;
    };
    const issues = [];
    let samples = 0;
    for (let g = 0; g < 5; g++) {
      preview(g);
      for (const s of panels)
        for (let k = 0; k < 6; k++) {
          start(s, k);
          const n = s.choices.length;
          if (n && s.choices.filter((c) => same(c, s.answer)).length !== 1)
            throw Error("ambiguous answer");
          if (s.blocks.flat().some((h) => h < 0 || h > 3)) throw Error("invalid height");
          if (!n && same(views(s.goal), views(s.blocks))) throw Error("already solved");
          for (let i = -1; i < (n || 2); i++) {
            start(s, k);
            if (i >= 0) {
              if (!n && i === 1) s.blocks = structuredClone(s.goal);
              check(s, i);
              if ((s.result === "right") !== (n ? same(s.choices[i], s.answer) : i === 1))
                throw Error("grade");
            }
            if (s.anim || s.auto) throw Error("reduced motion");
            const bad = window.measure(s.el);
            if (bad.length) issues.push([g, k, i, bad]);
            samples++;
          }
        }
    }
    return { samples, issues };
  });
  console.log("Round layouts", audit);
  assert.deepEqual(audit.issues, []);
  // 실제 드래그, 탭과 키보드, 단면 높이, 애니메이션 검사
  const phone = page.locator(".phone");
  const doPhone = (id) =>
    phone
      .locator('[data-do="' + id + '"]')
      .first()
      .click();
  const selectGame = (g) => page.locator("nav button").nth(g).click();
  const state = () => page.evaluate(() => panels[0].result);
  for (let g = 0; g < 5; g++) {
    await selectGame(g);
    const r = await phone.locator("canvas").boundingBox();
    const az = await page.evaluate(() => panels[0].az);
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width / 2 + 70, r.y + r.height / 2 + 15, { steps: 5 });
    await page.mouse.up();
    assert.notEqual(await page.evaluate(() => panels[0].az), az);
    await doPhone("home");
    if (g === 0) {
      await doPhone("over");
      const target = await page.evaluate(() => {
        const s = panels[0],
          r = s.el.querySelector("canvas").getBoundingClientRect();
        const hit = s.hits.findLast((h) => h.x === 1 && h.y === 2);
        return [r.x + sum(hit.coords.map((c) => c[0])) / 4, r.y + sum(hit.coords.map((c) => c[1])) / 4];
      });
      await page.mouse.click(...target);
      await doPhone("check");
      assert.equal(await state(), "right");
    } else {
      if (g === 3) {
        await doPhone("change");
        const before = await phone.locator("canvas").screenshot();
        await phone.locator("input").press("ArrowRight");
        assert.equal(await phone.locator("output").textContent(), "55%");
        assert(!(await phone.locator("canvas").screenshot()).equals(before));
      }
      if (g === 4) {
        await doPhone("layer");
        assert.equal(await page.evaluate(() => cubes(panels[0].blocks).length), 12);
      }
      const correct = await page.evaluate(() =>
        panels[0].choices.findIndex((c) => same(c, panels[0].answer)),
      );
      await page.keyboard.press(String(correct + 1));
      assert.equal(await page.evaluate(() => panels[1].result), "right");
      await phone
        .locator(".choice")
        .nth(correct === 0 ? 1 : 0)
        .click();
      assert.equal(await state(), "wrong");
      await doPhone("retry");
      await phone.locator(".choice").nth(correct).click();
      assert.equal(await state(), "right");
      await doPhone("next");
      assert.equal(await state(), "");
    }
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await selectGame(1);
  const initial = await page.evaluate(() => panels[0].az);
  await page.waitForFunction((a) => panels[0].az !== a, initial);
  await doPhone("auto");
  assert.equal(await page.evaluate(() => panels[0].auto), false);
  for (const g of [2, 3]) {
    await selectGame(g);
    if (g === 2) await phone.locator(".choice").nth(1).click();
    else {
      await doPhone("answer");
      await doPhone("next");
      await doPhone("change");
    }
    await page.waitForFunction(() => panels[0].t > 0 && panels[0].t < 1);
    await page.waitForFunction(() => panels[0].t === 1);
  }
  for (const width of [390, 768, 1280, 1536, 1800]) {
    await page.setViewportSize({ width, height: 1200 });
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "outer width " + width,
    );
  }
  // 정상 모션의 단추를 유지하고 캡처 시점만 고정한다.
  await page.clock.install({ time: new Date("2026-12-12T01:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-12T01:00:02Z"));
  let shots = 0;
  for (let g = 0; g < 5; g++)
    for (const [i, name] of ["play", "right", "wrong"].entries()) {
      await page.evaluate(([g, i]) => preview(g, i), [g, i]);
      for (const device of ["phone", "pc"]) {
        const el = page.locator("." + device);
        const { width, height } = await el.boundingBox();
        assert.deepEqual([width, height], device === "phone" ? [390, 844] : [1280, 800]);
        assert.deepEqual(await el.evaluate((el) => window.measure(el)), []);
        await el.screenshot({
          path: join(out, "ABCDE"[g] + "-" + device + "-" + name + ".png"),
          timeout: 5000,
        });
        shots++;
      }
    }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log({
    shots,
    overflow: 0,
    external: external.length,
    errors: errors.length,
    bytes: statSync(doc).size,
  });
} finally {
  await browser.close();
}
