// @vitest-environment node
import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { launchExportBrowser } from "@/lib/export/pdfServer";
import { contentHash, snapshotHash } from "@/lib/textbook/hash.server";
import {
  inlineBundleCss,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import { textbookHtmlDocument } from "@/lib/textbook/render/html";
import {
  renderTextbookChunk,
  renderSolutionsPdf,
} from "@/lib/textbook/render/server";
import { SYNTHETIC_ORIGIN, textbookFixture } from "../helpers/textbookFixture";

it("권두 정답표와 본문의 쪽 참조는 배치 ID를 따르고 대표예제 풀이와 QR은 싣지 않는다", async () => {
  const browser = await launchExportBrowser();
  try {
    const exchange = textbookFixture(2, 2);
    exchange.units[0]!.sections[1]!.startPolicy = "continue";
    exchange.items[0]!.learningStage = "worked-example";
    exchange.items[2]!.learningStage = "written";
    exchange.items[3]!.snapshotId = exchange.items[1]!.snapshotId;
    exchange.items[3]!.displayNumber = exchange.items[1]!.displayNumber;
    const snapshot = exchange.snapshots[1]!;
    snapshot.payload.solution = String.raw`$\frac{17}{22}$$=0.7\dot{7}\dot{2}$이므로 순환소수입니다.`;
    snapshot.contentHash = contentHash(snapshot.payload);
    snapshot.snapshotHash = snapshotHash(snapshot);
    const sectionIndices = [0, 1];
    const base = {
      exchange,
      browser,
      officialOrigin: SYNTHETIC_ORIGIN,
      readAsset: async () => {
        throw new Error("그림이 없는 표본입니다.");
      },
      mode: "draft" as const,
      draftPageFlow: false,
    };
    const student = await renderTextbookChunk({
      ...base,
      sectionIndices,
      firstPhysicalPageIndex: 1,
      variant: "student",
    });
    const options = {
      ...base,
      studentChunks: [{ sectionIndices, pages: student.pages }],
    };
    const result = await renderSolutionsPdf(options);
    expect(result.pages[0]?.kind).toBe("cover");
    expect(result.pages[1]?.sectionTitle).toBe("빠른 정답표");
    expect(result.qrChecks).toEqual([]);
    expect(result.html).not.toContain("data-qr-id=");
    expect(result.html).not.toContain("비공개 해설 0");
    expect(result.html).not.toContain("비공개 정답 0");
    expect(result.html).toContain('class="tb-solutions-wide"');
    expect(result.html).toContain("이므로 순환소수입니다.");
    for (const { itemId, printedPageLabel } of student.pageMap) {
      const item = result.html.match(
        new RegExp('data-solution-item="' + itemId + '"[^>]*'),
      );
      expect(item?.[0]).toContain(
        'data-student-label="' + printedPageLabel + '"',
      );
    }
    await expect(
      renderSolutionsPdf({
        ...options,
        studentChunks: [{ sectionIndices, pages: student.pages.slice(0, 1) }],
      }),
    ).rejects.toThrow();
  } finally {
    await browser.close();
  }
}, 60_000);

const repeatedCalculation =
  String.raw`$5.\overline{3}=\dfrac{16}{3}$, $3.\overline{4}=\dfrac{31}{9}$이다.` +
  "\n" +
  String.raw`$\dfrac{16}{3}-\dfrac{31}{9}=\dfrac{17}{9}$이다.` +
  "\n" +
  String.raw`$6.\overline{2}=\dfrac{56}{9}$이다.`;

async function renderNotationFixture(
  browser: Awaited<ReturnType<typeof launchExportBrowser>>,
) {
  const exchange = textbookFixture(1, 3);
  exchange.snapshots[0]!.payload.content = String.raw`$0.6\overline{371}$과 선분 $\overline{AB}$을 읽으시오.`;
  exchange.snapshots[0]!.payload.answer = String.raw`$0.\overline{5}$`;
  exchange.snapshots[0]!.payload.solution = repeatedCalculation;
  exchange.snapshots[1]!.payload.answer = repeatedCalculation;
  exchange.items[1]!.layout.minWorkLines = 4;
  exchange.items[1]!.layout.preferredWorkLines = 4;
  exchange.items[1]!.layout.maxWorkLines = 4;
  exchange.snapshots[2]!.payload.content = "$0.2\u0304$의 순환마디를 쓰시오.";
  exchange.snapshots[2]!.payload.solution = repeatedCalculation;
  exchange.items[2]!.learningStage = "worked-example";
  for (const snapshot of exchange.snapshots) {
    snapshot.contentHash = contentHash(snapshot.payload);
    snapshot.snapshotHash = snapshotHash(snapshot);
  }
  const sectionIndices = [0];
  const input = {
    exchange,
    browser,
    sectionIndices,
    firstPhysicalPageIndex: 1,
    mode: "draft" as const,
    draftPageFlow: false,
    officialOrigin: SYNTHETIC_ORIGIN,
    readAsset: async () => {
      throw new Error("그림이 없는 표본입니다.");
    },
  };
  const student = await renderTextbookChunk({ ...input, variant: "student" });
  const teacher = await renderTextbookChunk({
    ...input,
    variant: "teacher",
    studentPages: student.pages,
  });
  const solutions = await renderSolutionsPdf({
    ...input,
    studentChunks: [{ sectionIndices, pages: student.pages }],
  });
  return { student, teacher, solutions };
}

it("세 지면은 순환마디 첫·끝에만 점을 찍고 선분 막대를 보존한다", async () => {
  const browser = await launchExportBrowser();
  try {
    const { student, teacher, solutions } =
      await renderNotationFixture(browser);
    const page = await browser.newPage();
    await page.emulateMediaType("print");
    const bundle = await loadTextbookLocalBundle();
    for (const variant of [student, teacher]) {
      await page.setContent(variant.html);
      expect(
        await page.$$eval(".tb-problem-question .repeat-dot", (dots) =>
          dots.map((dot) => dot.textContent),
        ),
      ).toEqual(["3", "1", "2"]);
      expect(
        await page.$$eval(".tb-problem-question .katex-overline", (bars) =>
          bars.map((bar) => bar.textContent),
        ),
      ).toEqual(["AB"]);
    }
    expect(
      await page.$eval(
        ".tb-teacher-answer .repeat-dot",
        (dot) => dot.textContent,
      ),
    ).toBe("5");
    await page.setContent(
      textbookHtmlDocument(
        "별책 시험",
        solutions.sheets
          .slice(1)
          .map((sheet) => sheet.html)
          .join(""),
        inlineBundleCss(bundle.fontCss, bundle.resources),
        inlineBundleCss(bundle.katexCss, bundle.resources),
      ),
    );
    for (const selector of [
      ".tb-solutions-table",
      ".tb-solutions-answer",
      ".tb-solutions-explanation",
    ]) {
      expect(
        await page.$$eval(`${selector} .repeat-dot`, (dots) => dots.length),
      ).toBeGreaterThan(0);
      expect(
        await page.$$eval(`${selector} .katex-overline`, (bars) => bars.length),
      ).toBe(0);
    }
    expect(
      await page.$eval(
        ".tb-solutions-table .repeat-dot",
        (dot) => getComputedStyle(dot, "::before").content,
      ),
    ).toBe('\"\"');
  } finally {
    await browser.close();
  }
}, 60_000);

it("세 지면에서 연속된 분수 줄이 겹치지 않는다", async () => {
  const browser = await launchExportBrowser();
  try {
    const { student, teacher, solutions } =
      await renderNotationFixture(browser);
    const page = await browser.newPage();
    await page.emulateMediaType("print");
    const bundle = await loadTextbookLocalBundle();
    const gaps = async (paragraph: string) => {
      await page.evaluate(() => document.fonts.ready);
      return page.$eval(paragraph, (element) => {
        const lines: DOMRect[][] = [[]];
        for (const child of element.children) {
          if (child.tagName === "BR") lines.push([]);
          for (const numeratorOrDenominator of child.querySelectorAll(
            ".mfrac .mord",
          )) {
            if (
              !numeratorOrDenominator.childElementCount &&
              /^\d+$/.test(numeratorOrDenominator.textContent ?? "")
            ) {
              const range = document.createRange();
              range.selectNodeContents(numeratorOrDenominator);
              lines.at(-1)!.push(range.getBoundingClientRect());
            }
          }
        }
        return lines
          .slice(1)
          .map(
            (line, index) =>
              Math.min(...line.map((box) => box.top)) -
              Math.max(...lines[index]!.map((box) => box.bottom)),
          );
      });
    };
    await page.setContent(
      textbookHtmlDocument(
        "별책 시험",
        solutions.sheets
          .slice(1)
          .map((sheet) => sheet.html)
          .join(""),
        inlineBundleCss(bundle.fontCss, bundle.resources),
        inlineBundleCss(bundle.katexCss, bundle.resources),
      ),
    );
    const checkGaps = async (selector: string) => {
      const measured = await gaps(selector);
      expect(measured).toHaveLength(2);
      expect(measured.every(Number.isFinite)).toBe(true);
      expect(Math.min(...measured)).toBeGreaterThanOrEqual(0);
    };
    await checkGaps(".tb-solutions-explanation p:has(.mfrac)");
    await page.setContent(teacher.html);
    await checkGaps(".tb-teacher-answer p:has(.mfrac)");
    await checkGaps(".tb-worked-solution p:has(.mfrac)");
    await page.setContent(student.html);
    await checkGaps(".tb-worked-solution p:has(.mfrac)");
  } finally {
    await browser.close();
  }
}, 60_000);
