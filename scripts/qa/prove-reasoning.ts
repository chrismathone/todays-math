// Run with npx tsx scripts/qa/prove-reasoning.ts. No application server,
// teacher credentials, database writes, external assets or physical printer.
// --grades=초5,중2 scopes the workspace and papers. --paper-ids=id1,id2
// additionally restricts the paper pass and rejects any unmatched family.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attachStudyConcepts } from "@/lib/examStudy/textbookConcepts";
import { createHash } from "node:crypto";
import path from "node:path";
import { mkdir, writeFile, realpath } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, type Browser, type Page } from "@playwright/test";
import { getExamStudyCatalog } from "@/lib/examStudy/registry";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { REASONING_STUDY_FAMILIES as families } from "@/lib/examStudy/families/reasoning";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import type {
  ExamStudyDraft,
  ExamStudyItem,
  ExamStudyCourse,
} from "@/contracts/examStudy.contract";
import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import type { Edition } from "./reasoning-fixture";

async function prepare(q: ExamStudyDraft) {
  if (!q.figureSpec) return { ok: true as const, figureSvg: null };
  const result = await renderFigureSpec(q.figureSpec, { strict: true });
  if (!result.ok || result.droppedDimensions?.length)
    throw Error("Strict rendering failed");
  return { ok: true as const, figureSvg: result.svg };
}

function paperBatches(targets: readonly ExamStudyCourse[]) {
  const ids = process.argv
    .find((arg) => arg.startsWith("--paper-ids="))
    ?.slice("--paper-ids=".length)
    .split(",");
  const requested = ids ? new Set(ids) : undefined;
  const selected = families.filter(
    (f) => targets.includes(f.course) && (!requested || requested.has(f.id)),
  );
  if (requested) {
    assert.equal(ids!.length, requested.size, "Duplicate requested family");
    assert.deepEqual(
      new Set(selected.map((f) => f.id)),
      requested,
      "Unknown or excluded family",
    );
  }
  const limit = EXAM_STUDY_LIMITS.maxQuestions;
  const batches = targets.flatMap((course) => {
    const group = selected.filter((f) => f.course === course);
    return Array.from({ length: Math.ceil(group.length / limit) }, (_, i) => ({
      course,
      label: group.length > limit ? `${course}-${i + 1}` : course,
      part: group.slice(i * limit, (i + 1) * limit),
    }));
  });
  assert.ok(batches.length > 0);
  assert.equal(batches.flatMap((b) => b.part).length, selected.length);
  return batches;
}
async function largest(course: ExamStudyCourse, part: typeof families) {
  const rows: ExamStudyItem[] = [];
  for (const family of part) {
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
      longest = -1,
      score = -1;
    for (let k = 0; k < size; k++) {
      const draft = family.generate(first.seed, k);
      const length =
        draft.solution.length +
        draft.content.length +
        (draft.rubric?.criteria.reduce((s, c) => s + c.expected.length, 0) ??
          0);
      if (
        draft.solution.length > longest ||
        (draft.solution.length === longest && length > score)
      ) {
        longest = draft.solution.length;
        best = k;
        score = length;
      }
    }
    const item = best
      ? (await generateExamStudy({ ...recipe, seed: best }, opts)).questions[0]
      : first;
    assert.equal(item.content, family.generate(first.seed, best).content);
    assert.equal(item.solution.length, longest);
    rows.push(item);
  }
  return rows;
}

type Content = ReturnType<Window["reasoningReference"]>;

function summarize(content: Content) {
  const rows = content.flatMap((q) => q.criteria);
  const scores = rows.flatMap((row) => row.lines);
  return {
    rubrics: content.length,
    paragraphs: content.flatMap((q) => q.paragraphs).length,
    criteria: rows.length,
    scoreLines: scores.length,
    partial: scores.length - 2 * rows.length,
    boxes: rows.flatMap((row) => row.boxes).length,
    notes: rows.flatMap((row) => row.notes).length,
    totals: content.flatMap((q) => q.totals).length,
    sha256: createHash("sha256").update(JSON.stringify(content)).digest("hex"),
  };
}

/** Compare the vertical position of every visible paragraph and row to the
 * unscaled A4, including fractional scales in the mobile strip and dialog. */
async function readPreview(expanded: boolean) {
  await document.fonts.ready;
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  const selector = expanded ? "dialog" : "[data-strip-key]";
  const preview = Array.from(
    document.querySelectorAll(selector + " [data-descriptive-rubrics]"),
  );
  const source = Array.from(
    document.querySelectorAll(
      "[data-mathgen-document] [data-descriptive-rubrics]",
    ),
  );
  const clipped = preview.flatMap((body, i) => {
    const paper = body.closest("[data-print-page]")!;
    const number = paper.getAttribute("data-page-number");
    if (!source[i]) return [number];
    const bottom = paper.querySelector("footer")!.getBoundingClientRect().top;
    const bounds = paper.getBoundingClientRect();
    const original = source[i]
      .closest("[data-print-page]")!
      .getBoundingClientRect();
    const scale = bounds.height / original.height;
    const blocks =
      "[data-reasoning-paragraph],[data-criterion],[data-reasoning-total]";
    const unscaled = source[i].querySelectorAll(blocks);
    const scaled = Array.from(body.querySelectorAll(blocks));
    return !scale ||
      body.lastElementChild!.getBoundingClientRect().bottom > bottom + 1 ||
      unscaled.length !== scaled.length ||
      scaled.some((block, j) => {
        const rect = block.getBoundingClientRect();
        const ref = unscaled[j].getBoundingClientRect();
        return (
          Math.abs(rect.top - bounds.top - (ref.top - original.top) * scale) >
            1 || Math.abs(rect.height - ref.height * scale) > 1
        );
      })
      ? [number]
      : [];
  });
  return {
    clipped,
    same:
      (expanded ||
        document.querySelectorAll("[data-strip-key]").length ===
          document.querySelectorAll(
            "[data-mathgen-document] [data-unified-paper]",
          ).length) &&
      preview.length === source.length &&
      source.every((body, i) => body.textContent === preview[i].textContent),
    overflow: document.documentElement.scrollWidth - innerWidth,
  };
}

async function checkPaper(
  page: Page,
  questions: ExamStudyItem[],
  reference: Content,
  options: Parameters<Window["showReasoningPaper"]>[1],
  edition: Edition,
  mobilePreview?: string,
) {
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(
    ({ json, options, edition }) => {
      const questions: ExamStudyItem[] = JSON.parse(json);
      document
        .querySelectorAll("[data-fixture-ready],[data-answer-layout-ready]")
        .forEach((el) => {
          el.removeAttribute("data-fixture-ready");
          el.removeAttribute("data-answer-layout-ready");
        });
      window.showReasoningPaper(
        questions,
        options,
        questions[0].course + " 서술형 추론",
        edition,
      );
    },
    { json: JSON.stringify(questions), options, edition },
  );
  await page.waitForFunction(
    () =>
      document.querySelector(
        '[data-fixture-ready="true"],[data-answer-layout-ready="true"],[role="alert"]',
      ),
    null,
    { timeout: 45_000 },
  );
  const preview = await page.evaluate(readPreview, false);
  const expanded = [];
  if (mobilePreview && !(await page.locator('[role="alert"]').count())) {
    await page
      .locator('[data-strip-key^="descriptive-rubric-"] [data-paper-enlarge]')
      .last()
      .click();
    const zoom = page.getByLabel("미리보기 확대");
    for (const scale of ["page", "width", "1.25"]) {
      await zoom.selectOption(scale);
      expanded.push({ scale, ...(await page.evaluate(readPreview, true)) });
      if (scale === "page") await page.screenshot({ path: mobilePreview });
    }
    await page.getByRole("button", { name: "닫기", exact: true }).click();
  }
  await page.emulateMedia({ media: "print" });
  const { contents, questionInk, ...report } = await page.evaluate(
    ({ worksheet, showAnswers }) => {
      const doc = document.querySelector<HTMLElement>(
        worksheet ? "[data-mathgen-document]" : "[data-answer-layout-ready]",
      )!;
      const papers = doc.querySelectorAll<HTMLElement>(
        worksheet ? "[data-unified-paper]" : "[data-print-page]",
      );
      const audit = window.readReasoningPrint(doc);
      const issues = audit.issues;
      const alerts = Array.from(
        document.querySelectorAll('[role="alert"]'),
        (node) => node.textContent,
      );
      if (
        !showAnswers &&
        document.querySelector(
          "[data-reasoning-rubric],[data-criterion],[data-reasoning-answer],[data-descriptive-rubrics],[data-answer-page]",
        )
      )
        issues.push("학생용 정답 누출");
      const writing = Array.from(
        doc.querySelectorAll<HTMLElement>(
          "[data-descriptive-answer] [data-writing-area]",
        ),
        (node) => Math.round((node.getBoundingClientRect().height * 25.4) / 96),
      );
      const outside: string[] = [];
      for (const [i, p] of Array.from(papers).entries()) {
        const b = p.getBoundingClientRect();
        const a4 = worksheet
          ? p.querySelector<HTMLElement>("[data-print-page]")
          : p;
        if (!p.textContent?.trim() || b.height < 1)
          issues.push("빈 지면 " + (i + 1));
        if (
          a4 &&
          (!worksheet || p.dataset.pageKind?.startsWith("descriptive-"))
        ) {
          if (a4.dataset.pageNumber !== String(i + 1))
            issues.push("쪽 번호 " + (i + 1));
          const footer = a4.querySelector("footer")?.getBoundingClientRect();
          const bounds = a4.getBoundingClientRect();
          const offending = Array.from(
            a4.querySelectorAll<HTMLElement>("*"),
          ).filter((node) => {
            if (node.closest(".katex-mathml, defs,symbol,clipPath"))
              return false;
            const r = node.getBoundingClientRect();
            if (!r.width && !r.height) return false;
            // Check the visible ink of the KaTeX arrow/radical and its
            // SVG viewport. Never skip a formula, wrapper or figure.
            let { left, right } = r;
            if (node.matches(".katex svg[width='400em'] > path")) {
              const clip = node.closest(
                ".hide-tail,.halfarrow-left,.halfarrow-right",
              );
              if (
                clip &&
                /^(hidden|clip)$/.test(getComputedStyle(clip).overflowX)
              ) {
                const bounds = clip.getBoundingClientRect();
                left = Math.max(left, bounds.left);
                right = Math.min(right, bounds.right);
              }
            }
            return (
              left < bounds.left - 1 ||
              right > bounds.right + 1 ||
              r.top < bounds.top - 1 ||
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
              [i + 1, el.tagName, el.textContent?.slice(0, 30)].join(" "),
            );
        }
      }

      return {
        ...audit,
        alerts,
        outside,
        pages: papers.length,
        writing,
        ready: !!document.querySelector(
          '[data-fixture-ready="true"],[data-answer-layout-ready="true"]',
        ),
        katexErrors: doc.querySelectorAll(".katex-error").length,
        criteriaCount: doc.querySelectorAll("[data-criterion]").length,
      };
    },
    { worksheet: edition === "worksheet", showAnswers: !!options.showAnswers },
  );
  const expected = options.showAnswers ? reference : [];
  for (const q of reference) {
    const teacherOnly = [
      ...q.paragraphs,
      ...q.criteria.flatMap((c) => [...c.lines, ...c.notes]),
    ];
    if (
      teacherOnly.some(
        (line) => line.length >= 16 && questionInk.includes(line),
      )
    )
      report.issues.push(q.number + "번 문제지에 풀이 또는 채점 기준 노출");
  }
  const expectedHeights =
    edition === "worksheet" ? reference.map((q) => 16 * q.criteria.length) : [];
  const printed = summarize(contents);
  if (
    !preview.same ||
    preview.clipped.length ||
    expanded.some((p) => !p.same || p.clipped.length) ||
    (edition === "worksheet" && preview.overflow > 1)
  )
    report.issues.push("미리보기 불일치 또는 가로 넘침");
  if (
    !report.ready ||
    report.alerts.length ||
    report.outside.length ||
    report.katexErrors ||
    !report.pages
  )
    report.issues.push("지면 또는 출력 준비 오류");
  if (JSON.stringify(report.writing) !== JSON.stringify(expectedHeights))
    report.issues.push("답란 수 또는 물리 높이 불일치");
  if (
    report.criteriaCount !== printed.criteria ||
    JSON.stringify(expected) !== JSON.stringify(contents)
  ) {
    report.issues.push("원문과 인쇄 내용 불일치");
    for (const [i, q] of expected.entries()) {
      for (const field of Object.keys(q) as (keyof typeof q)[]) {
        if (JSON.stringify(q[field]) !== JSON.stringify(contents[i]?.[field]))
          report.issues.push(String(i + 1) + "번 " + field);
      }
    }
  }
  return {
    ...report,
    preview,
    expanded,
    printed,
    sourceMatched: JSON.stringify(expected) === JSON.stringify(contents),
  };
}

/** A second pass on emitted PDF pages. KaTeX fractions are painted out of
 * source order, so compare the Korean prose and marked scores per page here.
 * The print DOM check above separately compares all math and text in order. */
async function checkPdf(
  page: Page,
  output: string | undefined,
  key: string,
  domPages: number,
) {
  const sheets = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "[data-mathgen-document] [data-print-page], [data-answer-layout-ready] [data-print-page]",
      ),
    )
      .filter((p) => p.querySelector("[data-descriptive-rubrics]"))
      .map((p) => {
        const copy = p.cloneNode(true) as Element;
        copy.querySelectorAll(".katex-mathml").forEach((e) => e.remove());
        const text = copy.textContent!;
        // KaTeX numerals in e.g. “평균 $36$점” are not rubric weights.
        // Chromium paints those in another text layer, after the Korean unit.
        copy.querySelectorAll(".katex").forEach((e) => e.replaceWith(" "));
        return {
          number: Number(p.getAttribute("data-page-number")),
          text,
          plain: copy.textContent!,
          records: Array.from(
            p.querySelectorAll("[data-criterion] td:last-child"),
            (cell) => cell.textContent,
          ).join(" "),
        };
      }),
  );
  const bytes = await page.pdf({
    path: output && path.join(output, key + ".pdf"),
    preferCSSPageSize: true,
    printBackground: true,
  });
  const pdf = await getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
  }).promise;
  const issues: string[] = [];
  const prose = (text: string) => text.replace(/[^가-힣]/g, "");
  const marks = (text: string) => text.replace(/\s/g, "").match(/□\d+/g) ?? [];
  const points = (text: string) =>
    text.replace(/\s/g, "").match(/\d+점/g) ?? [];
  // Include every numeral, even the expressions outside the plain text layer.
  // Full sequence and formula equivalence are checked in the source DOM.
  const digits = (text: string) => (text.match(/[0-9]/g) ?? []).sort().join("");
  const pdfPages = pdf.numPages;
  let boxes = 0;
  try {
    if (pdfPages !== domPages) issues.push("PDF 쪽 수 불일치");
    for (let i = 1; i <= pdfPages; i++) {
      const sheet = await pdf.getPage(i);
      const { items } = await sheet.getTextContent();
      const actual = items
        .map((item) => ("str" in item ? item.str : ""))
        .join("");
      const expected = sheets.find((s) => s.number === i);
      if (!actual.trim()) issues.push("빈 PDF " + i);
      if (!expected) {
        if (/교사용서술형채점표|서술형합계|점수별기준/.test(prose(actual)))
          issues.push("문제지에 채점표 " + i);
        continue;
      }
      // KaTeX draws the unknown in e.g. △ = 5 × □ + 15 as its
      // own glyph, sometimes followed by unrelated numbers in the PDF
      // paint order. A physical record cell prints the box and its score
      // together. Keep runs separate and count every square independently.
      const actualRecords = items.flatMap((item) =>
        "str" in item ? marks(item.str) : [],
      );
      boxes += actualRecords.length;
      if (
        (actual.match(/□/g) ?? []).length !==
        (expected.text.match(/□/g) ?? []).length
      )
        issues.push("PDF 빈칸 또는 기록칸 도형 불일치 " + i);
      if (prose(actual) !== prose(expected.text)) {
        const a = prose(actual);
        const b = prose(expected.text);
        const j = Array.from(b).findIndex((c, index) => c !== a[index]);
        issues.push(
          "PDF 한글 불일치 " +
            i +
            " " +
            a.slice(j, j + 20) +
            " / " +
            b.slice(j, j + 20),
        );
      }
      if (actualRecords.join() !== marks(expected.records).join())
        issues.push("PDF 점수 기록칸 불일치 " + i);
      if (points(actual).join() !== points(expected.plain).join())
        issues.push(
          "PDF 배점 불일치 " +
            i +
            " PDF=" +
            points(actual).join(",") +
            " DOM=" +
            points(expected.plain).join(","),
        );
      if (digits(actual) !== digits(expected.text))
        issues.push(
          "PDF 숫자 불일치 " +
            i +
            " PDF=" +
            digits(actual).length +
            " DOM=" +
            digits(expected.text).length,
        );
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
  return { key, pdfPages, domPages, rubricPages: sheets.length, boxes, issues };
}

async function main() {
  const root = process.cwd();
  const quick = process.argv.includes("--quick");
  const output = path.join(root, ".qa-artifacts/reasoning");
  await mkdir(output, { recursive: true });
  const catalog = attachStudyConcepts(
    getExamStudyCatalog(),
    (grade) =>
      JSON.parse(
        readFileSync(
          path.join(
            root,
            "data/concept-blank",
            grade.replace("초", "e").replace("중", "m") + ".json",
          ),
          "utf8",
        ),
      ).concepts,
  );
  const server = await createServer({
    configFile: false,
    envDir: false,
    root,
    mode: "test",
    define: { "process.env": "{}" },
    cacheDir: path.join(output, "vite-cache"),
    optimizeDeps: {
      entries: ["scripts/qa/reasoning-fixture.tsx"],
      include: ["next/link"],
    },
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
                '<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>서술형 추론</title></head><body><div id="root"></div><script type="module" src="/scripts/qa/reasoning-fixture.tsx"></script></body></html>',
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
      watch: null,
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
    const generated: ExamStudyItem[][] = [];
    const openPage = async () => {
      const page = await browser!.newPage({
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
      await page.waitForFunction(
        () => typeof window.reasoningReference === "function",
      );
      return page;
    };
    let page = await openPage();
    await page
      .getByRole("button", { name: "서술형 추론", exact: true })
      .click();
    const grades = [...new Set(families.map((f) => f.course))].sort().reverse();
    assert.deepEqual(grades, ["초6", "초5", "초4", "초3", "중3", "중2", "중1"]);
    const focus = process.argv
      .find((s) => s.startsWith("--grades="))
      ?.slice(9)
      .split(",");
    const targets = focus
      ? grades.filter((g) => focus.includes(g))
      : quick
        ? grades.filter((g) => g === "중3" || g === "중2" || g === "초4")
        : grades;
    assert.ok(targets.length > 0);
    for (const course of targets) {
      const group = families.filter((f) => f.course === course);
      await page.getByLabel("학년·과목").selectOption(course);
      await page.getByRole("list", { name: "서술형 추론 유형" }).waitFor();
      const create = page.getByRole("button", {
        name: "연습 문제 만들기",
        exact: true,
      });
      const labels = page.getByLabel("교재 개념", { exact: true });
      const sample = catalog.families.find(
        (f) => f.course === course && f.concepts?.length,
      )!.concepts![0];
      await labels.selectOption(sample.id);
      const choices = page
        .getByRole("list", { name: "서술형 추론 유형" })
        .getByRole("checkbox");
      assert.equal(
        await choices.count(),
        catalog.families.filter(
          (f) =>
            f.course === course && f.concepts?.some((c) => c.id === sample.id),
        ).length,
      );
      await labels.selectOption("");
      const level = page.getByLabel("난이도", { exact: true });
      assert.equal(await level.locator('option[value="연산"]').count(), 0);
      for (const difficulty of REASONING_DIFFICULTIES) {
        await level.selectOption(difficulty);
        const relevant = group.filter((f) =>
          f.difficulties.includes(difficulty),
        );
        assert.ok(relevant.length > 0);
        assert.equal(await choices.count(), relevant.length);
      }
      await level.selectOption("");
      const expected = Math.min(30, group.length);
      if (group.length > 30) {
        assert.equal(
          await choices.evaluateAll(
            (nodes) =>
              nodes.filter((n) => (n as HTMLInputElement).checked).length,
          ),
          10,
        );
        assert.ok(await create.isEnabled());
      }
      if (group.length >= 10) {
        await page
          .getByRole("button", { name: "10문항 골고루", exact: true })
          .click();
        assert.equal(
          await page
            .getByRole("list", { name: "서술형 추론 유형" })
            .getByRole("checkbox", { checked: true })
            .count(),
          10,
        );
        await page
          .getByRole("button", {
            name: group.length > 30 ? "30문항 골고루" : "전체 선택",
            exact: true,
          })
          .click();
      }
      await create.click();
      const result = page.getByRole("heading", {
        name: `만든 연습 ${expected}문항`,
        exact: true,
      });
      await result.waitFor();
      const first = generated.at(-1)!;
      assert.equal(first.length, expected);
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
      assert.equal(next.length, expected);
      assert.ok(
        next.every((q) => !first.some((p) => p.logicalKey === q.logicalKey)),
      );
      console.log("Workspace", course, expected, "of", group.length);
    }

    // Use the same locally served paper font as Next, with no external assets.
    const addPaperFonts = () =>
      page.addStyleTag({
        content: `
      @font-face{font-family:"Paper Noto";src:url(/fonts/NotoSerifKR-subset.woff2);font-weight:100 900}
      @font-face{font-family:Pretendard;src:url(/fonts/PretendardVariable.woff2);font-weight:45 920}
      :root{--font-noto-serif-kr:"Paper Noto";--font-pretendard:Pretendard}
    `,
      });
    const templates = [
      "workbook",
      "jeongtong",
      "yuhyung",
      "jaseup",
      "modern",
      "pyeongga",
    ] as const;
    for (const { course, label, part } of paperBatches(targets)) {
      // Release the DOM after each actual maximum-size classroom paper.
      await page.close();
      page = await openPage();
      await addPaperFonts();
      const questions = await largest(course, part);
      const reference = await page.evaluate(
        (json) => window.reasoningReference(JSON.parse(json)),
        JSON.stringify(questions),
      );
      evidence.push({
        course,
        batch: label,
        source: summarize(reference),
        families: questions.map((q, i) => ({
          id: q.familyId,
          version: part[i].version,
          number: i + 1,
          title: q.title,
          characters: q.solution.length,
          ...summarize([reference[i]]),
        })),
      });
      let partition: string | undefined;
      const record = async (
        key: string,
        report: Awaited<ReturnType<typeof checkPaper>>,
        width: number,
        savePdf: boolean,
      ) => {
        if (report.printed.rubrics) {
          const current = JSON.stringify(
            report.distribution.map((sheet) => sheet.parts),
          );
          partition ??= current;
          if (current !== partition)
            report.issues.push("별책과 인쇄 문서의 쪽 나눔 불일치");
        }
        evidence.push({ key, ...report });
        if (report.issues.length) {
          errors.push(JSON.stringify({ key, ...report }));
          console.error(errors.at(-1));
          if (errors.length < 4)
            await page.screenshot({
              path: path.join(output, key + "-failure.png"),
            });
        }
        // Exercise every A4 export once. Keep representative PDFs on disk.
        if (width === 1440) {
          const pdf = await checkPdf(
            page,
            savePdf ? output : undefined,
            key,
            report.pages,
          );
          if (pdf.boxes !== report.printed.boxes)
            pdf.issues.push("PDF 기록칸 개수 불일치");
          evidence.push(pdf);
          if (pdf.issues.length) errors.push(JSON.stringify(pdf));
        }
      };
      for (const width of [1440, 390]) {
        await page.setViewportSize({
          width,
          height: width === 390 ? 844 : 1190,
        });
        for (const template of quick ? templates.slice(0, 1) : templates)
          for (const columns of [1, 2] as const)
            for (const showAnswers of [false, true]) {
              const key = [
                label,
                template,
                columns,
                showAnswers ? "교사" : "학생",
                width,
              ].join("-");
              const report = await checkPaper(
                page,
                questions,
                reference,
                { template, columns, showAnswers },
                "worksheet",
                template === "workbook" &&
                  columns === 1 &&
                  width === 390 &&
                  showAnswers
                  ? path.join(output, key + "-preview.png")
                  : undefined,
              );
              await record(
                key,
                report,
                width,
                (template === "workbook" && columns === 1) ||
                  (template === "pyeongga" && columns === 2),
              );
              if (template === "workbook" && columns === 1 && width === 1440) {
                const sheets = page.locator(
                  "[data-mathgen-document] [data-unified-paper]",
                );
                for (let i = 0; i < report.pages; i++) {
                  if (
                    i === 0 ||
                    (await sheets.nth(i).getAttribute("data-page-kind")) ===
                      "descriptive-rubric"
                  )
                    await sheets.nth(i).screenshot({
                      path: path.join(output, key + "-" + (i + 1) + ".png"),
                    });
                }
              }
            }
        for (const edition of ["test", "past"] as const) {
          const key = [label, edition, "교사", width].join("-");
          const report = await checkPaper(
            page,
            questions,
            reference,
            { template: "workbook", columns: 1, showAnswers: true },
            edition,
          );
          await record(key, report, width, true);
        }
      }
      console.log("Paper", label, questions.length, summarize(reference));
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
