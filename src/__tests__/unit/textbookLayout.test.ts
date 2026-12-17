// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  A4,
  blockWidthMm,
  paginateTextbookSections,
  alignTextbookSpreads,
  pageBudgetIssues,
  studentPageMapFromPages,
} from "@/lib/textbook/layout/paginate";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import {
  recallPieces,
  renderTextbookLabel,
  renderTextbookMarkdown,
} from "@/lib/textbook/render/markdown";
import { textbookFixture } from "../helpers/textbookFixture";

function fixture(sections = 1, problemHeight = 140) {
  const e = textbookFixture(sections),
    model = createTextbookRenderModel(e, "student");
  const measurements = model.sections.flatMap((s) =>
    s.blocks.map((b) => ({
      blockId: b.id,
      widthMm: blockWidthMm(e.config, b),
      heightMm: b.kind === "problem" ? problemHeight : 14,
    })),
  );
  return { e, model, measurements };
}
describe("measured semantic textbook pagination", () => {
  it("keeps verified student references while answers paginate from their own measured content", () => {
    const { e, model, measurements } = fixture(1);
    const student = paginateTextbookSections(
      model.sections,
      measurements,
      e.config,
      { includeCover: true },
    );
    alignTextbookSpreads(student.pages);
    const sourceMap = studentPageMapFromPages(
      model.sections,
      student.pages,
      e.config,
    );
    expect(sourceMap).toEqual(student.pageMap);
    const answers = createTextbookRenderModel(
        { ...e, pageMap: sourceMap },
        "answers",
      ),
      short = measurements.map((m) => ({
        ...m,
        heightMm: Math.min(m.heightMm, 30),
      }));
    const answerLayout = paginateTextbookSections(
      answers.sections,
      short,
      e.config,
      { includeCover: true },
    );
    expect(student.pages).toHaveLength(3);
    expect(answerLayout.pages).toHaveLength(2);
    expect(answerLayout.pageMap).not.toEqual(student.pageMap);
    expect(
      answers.sections[0].blocks
        .filter((b) => b.kind === "problem")
        .map((b) => b.sourcePageLabel),
    ).toEqual(["2", "2", "3", "3"]);
    expect(
      studentPageMapFromPages(model.sections, student.pages, e.config),
    ).toEqual(sourceMap);
    const long = short.map((m) => ({ ...m, heightMm: 300 }));
    expect(() =>
      paginateTextbookSections(answers.sections, long, e.config, {
        includeCover: true,
      }),
    ).toThrow(/BLOCK_OVERFLOW/);
  });
  it.each(["duplicate", "missing", "wrong-item", "bad-label", "bad-bounds"])(
    "rejects %s student carry before printing source references",
    (fault) => {
      const { e, model, measurements } = fixture();
      const { pages } = paginateTextbookSections(
        model.sections,
        measurements,
        e.config,
        { includeCover: true },
      );
      const item = pages[1].blocks.find((b) => b.itemId)!;
      if (fault === "duplicate") pages[1].blocks.push({ ...item });
      if (fault === "missing")
        pages[1].blocks = pages[1].blocks.filter((b) => b !== item);
      if (fault === "wrong-item") item.itemId = "wrong-item";
      if (fault === "bad-label") pages[1].printedPageLabel = "999";
      if (fault === "bad-bounds") item.heightMm = 300;
      expect(() =>
        studentPageMapFromPages(model.sections, pages, e.config),
      ).toThrow(/STUDENT_/);
    },
  );
  it("resumes answer chunks at their own page index while keeping later student page references", () => {
    const e = textbookFixture(2, 8);
    const studentModel = createTextbookRenderModel(e, "student");
    const measurements = studentModel.sections.flatMap((section) =>
      section.blocks.map((block) => ({
        blockId: block.id,
        widthMm: blockWidthMm(e.config, block),
        heightMm: block.kind === "problem" ? 90 : 14,
      })),
    );
    const student = paginateTextbookSections(
      studentModel.sections,
      measurements,
      e.config,
      { includeCover: true },
    );
    const answerMeasurements = measurements.map((m) => ({
      ...m,
      heightMm: m.heightMm === 90 ? 180 : 14,
    }));
    const firstAnswers = paginateTextbookSections(
      studentModel.sections.slice(0, 1),
      answerMeasurements,
      e.config,
      { includeCover: true },
    );
    expect(student.pages).toHaveLength(5);
    expect(firstAnswers.nextPhysicalPageIndex).toBe(6);
    const sourceMap = studentPageMapFromPages(
      studentModel.sections.slice(1),
      student.pages.slice(3),
      e.config,
    );
    const answerModel = createTextbookRenderModel(
      { ...e, pageMap: sourceMap },
      "answers",
    );
    const secondAnswers = paginateTextbookSections(
      answerModel.sections.slice(1),
      answerMeasurements,
      e.config,
      { firstPhysicalPageIndex: firstAnswers.nextPhysicalPageIndex },
    );
    expect(secondAnswers.pages[0].physicalPageIndex).toBe(6);
    expect(secondAnswers.nextPhysicalPageIndex).toBe(10);
    expect(sourceMap.map((p) => p.physicalPageIndex)).toEqual([
      4, 4, 4, 4, 5, 5, 5, 5,
    ]);
    expect(
      answerModel.sections[1].blocks
        .filter((block) => block.kind === "problem")
        .map((block) => block.sourcePageLabel),
    ).toEqual(sourceMap.map((p) => p.printedPageLabel));
  });
  it("starts majors on actual even pages and retains every item without filler", () => {
    const { e, model, measurements } = fixture(101),
      layout = paginateTextbookSections(
        model.sections,
        measurements,
        e.config,
        { includeCover: true },
      );
    alignTextbookSpreads(layout.pages);
    expect(layout.pages).toHaveLength(203);
    expect(layout.pageMap).toHaveLength(404);
    expect(new Set(layout.pageMap.map((p) => p.itemId)).size).toBe(404);
    for (let i = 1; i < layout.pages.length; i += 2) {
      const left = layout.pages[i],
        right = layout.pages[i + 1];
      expect(left.physicalPageIndex % 2).toBe(0);
      expect(left.blocks.find((b) => b.itemId)?.yMm).toBe(
        right.blocks.find((b) => b.itemId)?.yMm,
      );
    }
    expect(layout.pages.slice(1).every((p) => p.blocks.length > 0)).toBe(true);
  });
  it("reports the preceding section when an odd content count breaks parity", () => {
    const { e, model, measurements } = fixture(2, 30);
    expect(() =>
      paginateTextbookSections(model.sections, measurements, e.config, {
        includeCover: true,
      }),
    ).toThrow(/SECTION_PARITY[\s\S]*section-0/);
  });
  it("rejects missing measurements, block overflow and render-width drift", () => {
    const { e, model, measurements } = fixture();
    expect(() =>
      paginateTextbookSections(
        model.sections,
        measurements.slice(1),
        e.config,
        { includeCover: true },
      ),
    ).toThrow(/MISSING_MEASUREMENT/);
    measurements[1].heightMm = 300;
    expect(() =>
      paginateTextbookSections(model.sections, measurements, e.config, {
        includeCover: true,
      }),
    ).toThrow(/BLOCK_OVERFLOW/);
    measurements[1].heightMm = 140;
    measurements[1].widthMm += 2;
    expect(() =>
      paginateTextbookSections(model.sections, measurements, e.config, {
        includeCover: true,
      }),
    ).toThrow(/MEASUREMENT_WIDTH/);
  });
  it("keeps a unit intro on two actual manuscript pages and refuses missing right content", () => {
    const e = textbookFixture(1, 1);
    e.units[0].sections[0].templateKey = "unit-intro";
    const model = createTextbookRenderModel(e, "student"),
      measurements = model.sections[0].blocks.map((b) => ({
        blockId: b.id,
        widthMm: blockWidthMm(e.config, b),
        heightMm: 30,
      }));
    const layout = paginateTextbookSections(
      model.sections,
      measurements,
      e.config,
      { includeCover: true },
    );
    expect(layout.pages).toHaveLength(3);
    expect(layout.pages[1].blocks[0].heightMm).toBe(
      A4.bodyBottomMm - A4.bodyTopMm,
    );
    expect(layout.pageMap[0].physicalPageIndex).toBe(3);
    model.sections[0].blocks.pop();
    expect(() =>
      paginateTextbookSections(model.sections, measurements, e.config, {
        includeCover: true,
      }),
    ).toThrow(/UNIT_INTRO_CONTENT/);
  });
  it("continues in available space and treats page budget as an issue, not content removal", () => {
    const { e, model, measurements } = fixture(2, 25);
    model.sections[1].startPolicy = "continue";
    const layout = paginateTextbookSections(
      model.sections,
      measurements,
      e.config,
      { includeCover: true },
    );
    expect(layout.pages).toHaveLength(2);
    expect(layout.pageMap).toHaveLength(8);
    e.config.pageBudget = { target: 20, tolerance: 0, strict: true };
    expect(pageBudgetIssues(2, e.config)[0].severity).toBe("error");
    expect(layout.pageMap).toHaveLength(8);
  });
  it("student rendering uses an allowlist and explicit worked examples", () => {
    const e = textbookFixture(),
      student = createTextbookRenderModel(e, "student");
    expect(JSON.stringify(student)).not.toContain("비공개");
    expect(JSON.stringify(student)).not.toContain("rawSource");
    e.items[0].learningStage = "worked-example";
    expect(JSON.stringify(createTextbookRenderModel(e, "student"))).toContain(
      "비공개 정답 0",
    );
  });
  it("rejects executable math and raw HTML, and removes recall answers before HTML", () => {
    expect(renderTextbookMarkdown("<script>alert(1)</script>")).not.toContain(
      "<script>",
    );
    expect(() =>
      renderTextbookMarkdown("$\\href{javascript:alert(1)}{x}$"),
    ).toThrow();
    const pieces = recallPieces(
      "공통인 [[약수]]를 {{공약수라고 한다.}}",
      "sentences",
    );
    expect(JSON.stringify(pieces)).not.toContain("공약수라고 한다.");
  });
  it("reads two touching inline formulas as the bank pages do", () => {
    // remark-math reads `$10$$x$` as one formula «10$$x», which KaTeX refuses (10차 — the fill and
    // publish stopped on such bank texts). The bank pages space them apart (`canonicalizeMathSpans`).
    for (const [glued, spaced] of [
      [
        "$10$$x$와 $x$의 소수 부분이 같아서 $10$$x$에서 $x$를 빼면 없어진다",
        "$10$ $x$와 $x$의 소수 부분이 같아서 $10$ $x$에서 $x$를 빼면 없어진다",
      ],
      ["$\\overline{BD}\\,^{2}$$=7^{2}$", "$\\overline{BD}\\,^{2}$ $=7^{2}$"],
      ["$(k+2k)$$+\\square ~(k+1)$", "$(k+2k)$ $+\\square ~(k+1)$"],
      ["| 1 | $2$$a$ |\n|---|---|", "| 1 | $2$ $a$ |\n|---|---|"],
    ])
      expect(renderTextbookMarkdown(glued)).toBe(
        renderTextbookMarkdown(spaced),
      );
    // HWP-converted `\mathrm{\left\{ }` keeps its `\left` inside a group KaTeX closes first. The bank
    // pages draw it sized once the wrapper is gone, and with plain braces when the pair is split.
    expect(
      renderTextbookMarkdown(
        "$\\mathrm{\\left\\{ }\\frac{1}{2}\\times 4\\mathrm{\\right\\} }=2$",
      ),
    ).toBe(
      renderTextbookMarkdown("$\\left\\{ \\frac{1}{2}\\times 4\\right\\} =2$"),
    );
    expect(
      renderTextbookMarkdown(
        "$\\mathrm{\\left( }\\frac{1}{2}\\times 4$$\\mathrm{\\right) }=2$",
      ),
    ).toBe(renderTextbookMarkdown("$( \\frac{1}{2}\\times 4$ $) =2$"));
    // A `$` that is not a touching pair still stops the page: nothing is guessed.
    expect(() => renderTextbookMarkdown("$$a$b$$")).toThrow(
      /KaTeX parse error/,
    );
  });

  it("re-reads touching formulas only in a text that stops, and only inside those formulas", () => {
    // A text that renders keeps its bytes, even with a `$` inside one of its formulas.
    const kept = renderTextbookMarkdown("$$\\$5$$ 그리고 $$A$$$B$");
    expect(kept.match(/data-textbook-math/g)).toHaveLength(1);
    expect(kept).toContain(" 그리고 $$A$$$B$</p>");
    // Code beside a re-read formula keeps its bytes.
    for (const [glued, spaced] of [
      ["`$a$$b$` 와 $10$$x$", "`$a$$b$` 와 $10$ $x$"],
      ["```\n$a$$b$\n```\n\n$10$$x$", "```\n$a$$b$\n```\n\n$10$ $x$"],
    ]) {
      const html = renderTextbookMarkdown(glued);
      expect(html).toContain("<code>$a$$b$</code>");
      expect(html).toBe(renderTextbookMarkdown(spaced));
    }
    // Labels read touching formulas as their Markdown does.
    expect(renderTextbookLabel("$10$$x$의 값")).toBe(
      renderTextbookLabel("$10$ $x$의 값"),
    );
    expect(renderTextbookLabel("$$\\$5$$ 그리고 $$A$$$B$")).toContain(
      " 그리고 $$A$$$B$",
    );
  });

  it("draws an unwrapped `\\left` pair sized before it drops one, counting arrows as arrows", () => {
    expect(
      renderTextbookMarkdown(
        "$\\mathrm{\\left\\{ } a \\rightarrow b \\right.$",
      ),
    ).toBe(renderTextbookMarkdown("$\\left\\{ a \\rightarrow b \\right.$"));
    expect(
      renderTextbookMarkdown("$\\mathrm{\\left( } a \\rightarrow b$"),
    ).toBe(renderTextbookMarkdown("$( a \\rightarrow b$"));
    // `\left.` · `\right.` are invisible fences: dropping the command drops its `.` too.
    expect(renderTextbookMarkdown("$\\left. x$")).toBe(
      renderTextbookMarkdown("$x$"),
    );
    expect(
      renderTextbookMarkdown(
        "$\\left. x \\right|_{0}^{1} \\leftarrow \\left( y$",
      ),
    ).toBe(renderTextbookMarkdown("$x |_{0}^{1} \\leftarrow ( y$"));
    // A repair that still fails reports the formula's own error.
    expect(() => renderTextbookMarkdown("$\\mathrm{\\left( } x^{$")).toThrow(
      "Expected '\\right', got 'EOF' at position 16",
    );
  });
});
