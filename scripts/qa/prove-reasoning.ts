// Run with npx tsx scripts/qa/prove-reasoning.ts. No application server,
// teacher credentials, database writes, external assets or physical printer.
import assert from "node:assert/strict";
import path from "node:path";
import { mkdir, writeFile, realpath } from "node:fs/promises";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, type Browser } from "@playwright/test";
import { getExamStudyCatalog } from "@/lib/examStudy/registry";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { REASONING_STUDY_FAMILIES as families } from "@/lib/examStudy/families/reasoning";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import type {
  ExamStudyDraft,
  ExamStudyItem,
  ExamStudyCourse,
} from "@/contracts/examStudy.contract";

async function prepare(q: ExamStudyDraft) {
  if (!q.figureSpec) return { ok: true as const, figureSvg: null };
  const result = await renderFigureSpec(q.figureSpec, { strict: true });
  if (!result.ok || result.droppedDimensions?.length)
    throw Error("Strict rendering failed");
  return { ok: true as const, figureSvg: result.svg };
}

async function largest(course: ExamStudyCourse) {
  const rows: ExamStudyItem[] = [];
  for (const family of families.filter((f) => f.course === course)) {
    if (family.paramDomain.kind !== "finite")
      throw Error("Expected finite domain");
    const recipe = {
      course,
      count: 1,
      familyIds: [family.id],
      seed: 0,
      format: "서술형",
    };
    const opts = { families: [family], prepare };
    const size = family.paramDomain.size;
    const first = (await generateExamStudy(recipe, opts)).questions[0];
    let best = 0,
      score = -1;
    for (let k = 0; k < size; k++) {
      const draft = family.generate(first.seed, k);
      const length =
        draft.solution.length +
        draft.content.length +
        (draft.rubric?.criteria.reduce((s, c) => s + c.expected.length, 0) ??
          0);
      if (length > score) {
        best = k;
        score = length;
      }
    }
    const item = best
      ? (await generateExamStudy({ ...recipe, seed: best }, opts)).questions[0]
      : first;
    assert.equal(item.content, family.generate(first.seed, best).content);
    rows.push(item);
  }
  return rows;
}

async function main() {
  const root = process.cwd();
  const quick = process.argv.includes("--quick");
  const output = path.join(root, ".qa-artifacts/reasoning");
  await mkdir(output, { recursive: true });
  const catalog = getExamStudyCatalog();
  const server = await createServer({
    configFile: false,
    envDir: false,
    root,
    mode: "test",
    define: { "process.env": "{}" },
    cacheDir: path.join(output, "vite-cache"),
    optimizeDeps: { entries: ["scripts/qa/reasoning-fixture.tsx"] },
    plugins: [
      react(),
      {
        name: "reasoning-qa",
        configureServer(vite) {
          vite.middlewares.use((req, res, next) => {
            if (req.url !== "/") return next();
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            void vite
              .transformIndexHtml(
                "/",
                '<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>심화 서술형</title></head><body><div id="root"></div><script type="module" src="/scripts/qa/reasoning-fixture.tsx"></script></body></html>',
              )
              .then((html) => res.end(html));
          });
        },
      },
    ],
    resolve: { alias: { "@": path.join(root, "src") } },
    server: {
      host: "127.0.0.1",
      port: 0,
      fs: { allow: [root, await realpath(path.join(root, "node_modules"))] },
    },
  });
  const evidence: unknown[] = [];
  const errors: string[] = [];
  let browser: Browser | undefined;
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${(server.httpServer!.address() as { port: number }).port}`;
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1190 },
    });
    page.setDefaultTimeout(35_000);
    page.on("pageerror", (err) => {
      errors.push(err.message);
      console.error(err.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 260));
    });
    const generated: ExamStudyItem[][] = [];
    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname !== "/api/exam/practice") return route.continue();
      if (request.method() === "GET") {
        const course = url.searchParams.get("course");
        return route.fulfill({
          json: {
            data: {
              ...catalog,
              families: catalog.families.filter((f) => f.course === course),
              profiles: catalog.profiles.filter((p) => p.course === course),
            },
          },
        });
      }
      const result = await generateExamStudy(request.postDataJSON(), {
        prepare,
      });
      generated.push(result.questions);
      return route.fulfill({ json: { data: result } });
    });
    await page.goto(origin);
    await page
      .getByRole("button", { name: "심화 서술형", exact: true })
      .click();
    const grades = [...new Set(families.map((f) => f.course))].sort().reverse();
    const targets = quick
      ? grades.filter((g) => g === "중3" || g === "초4")
      : grades;
    for (const course of targets) {
      const group = families.filter((f) => f.course === course);
      await page.getByLabel("학년·과목").selectOption(course);
      await page.getByRole("list", { name: "심화 서술형 유형" }).waitFor();
      const create = page.getByRole("button", {
        name: "연습 문제 만들기",
        exact: true,
      });
      await create.click();
      const result = page.getByRole("heading", {
        name: `만든 연습 ${group.length}문항`,
        exact: true,
      });
      await result.waitFor();
      const first = generated.at(-1)!;
      assert.equal(first.length, group.length);
      assert.equal(await page.locator("details[open]").count(), 0);
      for (const toggle of await page
        .getByText("정답·풀이 보기", { exact: true })
        .all())
        await toggle.click();
      await page.evaluate(async () => {
        await document.fonts.ready;
        scrollTo(0, 0);
      });
      assert.equal(
        await page.getByText(/채점 기준 · 총/).count(),
        first.length,
      );
      for (const width of course === "중3"
        ? [1920, 1440, 1280, 1050, 768, 760, 390, 320]
        : [1280, 390]) {
        await page.setViewportSize({ width, height: 940 });
        const metrics = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          katexErrors: document.querySelectorAll(".katex-error").length,
          cut: [
            ...document.querySelectorAll<HTMLElement>(
              "details[open] div,details[open] li,ol>li>header,button",
            ),
          ]
            .filter(
              (e) =>
                e.clientWidth &&
                e.scrollWidth > e.clientWidth + 3 &&
                /hidden|clip/.test(getComputedStyle(e).overflowX),
            )
            .map((e) => e.className),
        }));
        evidence.push({ course, width, ...metrics });
        if (metrics.overflow > 1 || metrics.katexErrors || metrics.cut.length)
          errors.push(JSON.stringify({ course, width, ...metrics }));
        if ([1280, 390].includes(width))
          await page.screenshot({
            path: path.join(output, `${course}-${width}.png`),
          });
      }
      await page.setViewportSize({ width: 1440, height: 1190 });
      await page
        .getByRole("button", { name: "다른 조건으로 다시 만들기", exact: true })
        .click();
      await page
        .locator('[aria-labelledby="study-result-title"][aria-busy="false"]')
        .waitFor();
      const next = generated.at(-1)!;
      assert.equal(next.length, group.length);
      assert.ok(
        next.every((q) => !first.some((p) => p.logicalKey === q.logicalKey)),
      );
      console.log("Workspace", course, group.length);
    }

    const templates = [
      "workbook",
      "jeongtong",
      "yuhyung",
      "jaseup",
      "modern",
      "pyeongga",
    ] as const;
    for (const course of targets) {
      const questions = await largest(course);
      for (const template of quick ? templates.slice(0, 1) : templates)
        for (const columns of [1, 2] as const)
          for (const showAnswers of [false, true]) {
            const options = { template, columns, showAnswers };
            const key = [
              course,
              template,
              columns,
              showAnswers ? "교사" : "학생",
            ].join("-");
            await page.evaluate((input) => {
              const { questions, options, course } = JSON.parse(input) as {
                questions: ExamStudyItem[];
                options: Parameters<typeof window.showReasoningPaper>[1];
                course: string;
              };
              document
                .querySelector("[data-fixture-ready]")
                ?.removeAttribute("data-fixture-ready");
              window.showReasoningPaper(
                questions,
                options,
                course + " 심화 서술형",
              );
            }, JSON.stringify({ questions, options, course }));
            await page.waitForFunction(
              () =>
                document.querySelector(
                  '[data-fixture-ready="true"],[data-fixture-ready] [role="alert"]',
                ),
              null,
              { timeout: 45_000 },
            );
            await page.evaluate(async () => {
              await document.fonts.ready;
              await new Promise((r) => setTimeout(r, 90));
            });
            const report = await page.evaluate(() => {
              const doc = document.querySelector<HTMLElement>(
                "[data-mathgen-document]",
              )!;
              const papers =
                doc?.querySelectorAll<HTMLElement>("[data-unified-paper]") ??
                [];
              const alerts = Array.from(
                document.querySelectorAll('[role="alert"]'),
              ).map((e) => e.textContent);
              const outside: string[] = [];
              for (const [i, p] of Array.from(papers).entries()) {
                const b = p.getBoundingClientRect();
                const a4 = p.querySelector<HTMLElement>("[data-print-page]");
                if (
                  a4 &&
                  p.hasAttribute("data-page-kind") &&
                  p.dataset.pageKind?.startsWith("descriptive-")
                ) {
                  const footer = a4
                    .querySelector("footer")
                    ?.getBoundingClientRect();
                  const bounds = a4.getBoundingClientRect();
                  const offending = Array.from(
                    a4.querySelectorAll<HTMLElement>("*"),
                  ).filter((node) => {
                    if (node.closest(".katex-mathml, defs,symbol,clipPath"))
                      return false;
                    if (
                      node.matches(".katex .hide-tail svg path") &&
                      getComputedStyle(node.closest(".hide-tail")!)
                        .overflowX === "hidden"
                    )
                      return false;
                    const r = node.getBoundingClientRect();
                    if (!r.width && !r.height) return false;
                    return (
                      r.left < bounds.left - 1 ||
                      r.right > bounds.right + 1 ||
                      r.bottom > bounds.bottom + 1 ||
                      (!!footer &&
                        !node.closest("footer") &&
                        r.bottom > footer.top + 1) ||
                      (/hidden|clip|auto|scroll/.test(
                        getComputedStyle(node).overflowY,
                      ) &&
                        node.scrollHeight > node.clientHeight + 1)
                    );
                  });
                  for (const el of offending.slice(0, 3)) {
                    const r = el.getBoundingClientRect();
                    outside.push(
                      [
                        i + 1,
                        el.tagName,
                        String(el.className).slice(0, 35),
                        el.textContent?.slice(0, 22),
                        Math.round(r.bottom - (footer?.top ?? bounds.bottom)),
                        Math.round(r.right - bounds.right),
                        el.scrollHeight - el.clientHeight,
                      ].join(" "),
                    );
                  }
                }
                for (const el of p.querySelectorAll<HTMLElement>(
                  "table,.katex-html,[data-writing-area],svg:not(.katex svg),[data-descriptive-rubrics] section",
                )) {
                  const r = el.getBoundingClientRect();
                  if (
                    r.width > 1 &&
                    (r.left < b.left - 2 ||
                      r.right > b.right + 2 ||
                      r.bottom > b.bottom + 2 ||
                      r.top < b.top - 2)
                  )
                    outside.push(
                      [i + 1, el.tagName, el.textContent?.slice(0, 30)].join(
                        " ",
                      ),
                    );
                }
              }
              return {
                alerts,
                outside,
                pages: papers.length,
                ready: !!document.querySelector('[data-fixture-ready="true"]'),
                writing:
                  doc?.querySelectorAll("[data-writing-area]").length ?? 0,
                rubrics:
                  doc?.querySelectorAll("[data-descriptive-rubrics] section")
                    .length ?? 0,
                criteria: doc?.querySelectorAll("[data-criterion]").length ?? 0,
                katexErrors: doc?.querySelectorAll(".katex-error").length ?? 0,
              };
            });
            evidence.push({ key, ...report });
            const criteria = questions.reduce(
              (n, q) => n + (q.rubric?.criteria.length ?? 0),
              0,
            );
            if (
              !report.ready ||
              report.alerts.length ||
              report.outside.length ||
              report.katexErrors ||
              report.writing < questions.length ||
              report.rubrics !== (showAnswers ? questions.length : 0) ||
              report.criteria !== (showAnswers ? criteria : 0)
            ) {
              errors.push(JSON.stringify({ key, ...report }));
              console.error(errors.at(-1));
              if (errors.length < 4)
                await page.screenshot({
                  path: path.join(output, key + "-failure.png"),
                });
            }
            if (template === "workbook" && columns === 1 && showAnswers) {
              const sheets = page.locator(
                "[data-mathgen-document] [data-unified-paper]",
              );
              const inspectionStyle = await page.addStyleTag({
                content:
                  "[data-mathgen-document]{position:fixed!important;display:block!important;left:0!important;top:0!important;visibility:visible!important;transform:none!important;opacity:1!important;z-index:2147483647!important;}",
              });
              for (const i of [
                ...new Set([
                  0,
                  report.pages - questions.length + 1,
                  report.pages - 1,
                ]),
              ]) {
                if (i < 0) continue;
                await sheets.evaluateAll(
                  (els, j) =>
                    els.forEach((el, i) => {
                      (el as HTMLElement).style.display = i === j ? "" : "none";
                    }),
                  i,
                );
                await page.screenshot({
                  path: path.join(output, key + "-" + (i + 1) + ".png"),
                  clip: { x: 0, y: 0, width: 796, height: 1124 },
                });
              }
              await inspectionStyle.evaluate((node) =>
                node.parentNode?.removeChild(node),
              );
            }
          }
      console.log("Paper", course, questions.length);
    }
    assert.deepEqual(errors, []);
  } finally {
    await writeFile(
      path.join(output, "report.json"),
      JSON.stringify({ evidence, errors }, null, 2),
    );
    await browser?.close();
    await server.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
