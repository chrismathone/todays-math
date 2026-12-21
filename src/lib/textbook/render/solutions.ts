import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import { studentPageMapFromPages, type TextbookPage } from "../layout/paginate";
import { academyLatinLine, textbookAcademyOf } from "../academy";
import { ACTIVITY_LABELS } from "../activities";
import { createTextbookRenderModel, type RenderBlock } from "./model";
import {
  bindMathPunctuation,
  escapeHtml as esc,
  renderTextbookLabel as label,
  renderTextbookMarkdown as md,
} from "./markdown";
import {
  editorialImage,
  imageHtml,
  type RenderResources,
} from "./blocks/shared";
import { textbookFooterLabel } from "./html";

export interface StudentSolutionChunk {
  sectionIndices: readonly number[];
  pages: readonly TextbookPage[];
}

const STAGE_LABELS: Record<string, string> = {
  "worked-example": "대표예제",
  "concept-check": "확인문제",
  "type-practice": "유형 연습",
  "cumulative-review": "누적 복습",
  "unit-assessment": "단원 평가",
  written: "서술형",
  basic: "기본 확인",
  application: "적용",
  "error-check": "오류 점검",
  preparation: "준비",
};
const BODY_MM = 249;
const NARROW_MM = 86;
const WIDE_MM = 180;

type Atom = { key: string; html: string; wide?: boolean };
type Lesson = {
  unitKey: string;
  unitTitle: string;
  title: string;
  keys: Atom[];
  lectureAnswers: { number: string | null; page: string; text: string }[];
  rows: Atom[];
};
interface Reference {
  label: string;
  number: string;
}
export interface SolutionsSheet {
  page: TextbookPage;
  html: string;
}
export interface SolutionsMeasurement {
  height: number;
  overflow: boolean;
}

function verifiedReferences(
  exchange: TextbookExchange,
  chunks: readonly StudentSolutionChunk[],
) {
  const student = createTextbookRenderModel(exchange, "student");
  const items = new Map<string, Reference>();
  const blocks = new Map<string, string>();
  let expectedIndex = 0;
  let expectedPage = exchange.config.print.firstPhysicalPageIndex;
  for (const chunk of chunks) {
    const sections = chunk.sectionIndices.map((index) => {
      if (index !== expectedIndex++ || !student.sections[index])
        throw new Error("학생용 조판 구획 순서가 맞지 않습니다.");
      return student.sections[index]!;
    });
    const placements = studentPageMapFromPages(
      sections,
      chunk.pages,
      exchange.config,
    );
    const numbers = new Map(
      sections.flatMap((section) =>
        section.blocks.flatMap((block) =>
          block.kind === "problem"
            ? [[block.itemId, block.displayNumber] as const]
            : [],
        ),
      ),
    );
    const labels = new Map<number, string>();
    for (const page of chunk.pages) {
      if (page.physicalPageIndex !== expectedPage++)
        throw new Error("학생용 조판 쪽 순서가 맞지 않습니다.");
      if (page.kind !== "content") continue;
      const printed = textbookFooterLabel(page, student);
      labels.set(page.physicalPageIndex, printed);
      for (const block of page.blocks)
        if (!blocks.has(block.blockId)) blocks.set(block.blockId, printed);
    }
    for (const placement of placements) {
      const number = numbers.get(placement.itemId);
      const pageLabel = labels.get(placement.physicalPageIndex);
      if (!number || !pageLabel || items.has(placement.itemId))
        throw new Error("학생용 문항의 인쇄 쪽을 확인할 수 없습니다.");
      items.set(placement.itemId, { label: pageLabel, number });
    }
  }
  if (!expectedIndex || expectedIndex !== student.sections.length)
    throw new Error("학생용 전권 조판이 필요합니다.");
  return { items, blocks };
}

function conceptAnswer(
  block: Extract<RenderBlock, { kind: "recall" }>,
  pageLabel: string,
) {
  const activity = block.semantic?.activity;
  if (activity && activity !== "clozeRecall" && activity !== "sentenceRecall")
    return "";
  const blankRows =
    block.displayRows?.flatMap((row) => {
      const keys = row.pieces.flatMap((piece) =>
        piece.kind === "blank" && piece.teacherAnswer
          ? [piece.teacherAnswer]
          : [],
      );
      return keys.length
        ? [
            "<li><b>" +
              label(row.label) +
              "</b> " +
              keys.map(label).join(" · ") +
              "</li>",
          ]
        : [];
    }) ?? [];
  const examples =
    block.questionRows?.flatMap((row) =>
      row.answer
        ? [
            '<div class="tb-solutions-concept-example">' +
              md(row.prompt) +
              "<b>참고 답</b> " +
              md(row.answer) +
              "</div>",
          ]
        : [],
    ) ?? [];
  const sentences =
    block.displayRows?.flatMap((row) =>
      row.teacherAnswer ? [md(row.teacherAnswer)] : [],
    ) ?? [];
  const legacy = block.pieces.flatMap((piece) =>
    piece.kind === "blank" && piece.teacherAnswer
      ? [md(piece.teacherAnswer)]
      : [],
  );
  if (
    !blankRows.length &&
    !examples.length &&
    !sentences.length &&
    !legacy.length
  )
    return "";
  const title = block.phase === "keywords" ? "빈칸 문항" : "책 없이 답 쓰기";
  return bindMathPunctuation(
    '<section class="tb-solutions-concept"><h3>' +
      title +
      "<small>학생용 " +
      esc(pageLabel) +
      "쪽</small></h3>" +
      (blankRows.length ? "<ol>" + blankRows.join("") + "</ol>" : "") +
      examples.join("") +
      sentences.join("") +
      legacy.join("") +
      "</section>",
  );
}

function problemAnswer(
  block: Extract<RenderBlock, { kind: "problem" }>,
  source: Reference,
  resources: RenderResources,
) {
  const activity = block.learningStage
    ? STAGE_LABELS[block.learningStage]
    : undefined;
  const lecture = block.lectureCheck;
  const number = lecture ? (lecture.displayNumber ?? "") : source.number;
  const title = lecture
    ? "강의와 함께 풀기"
    : (activity ??
      (block.semantic?.activity
        ? ACTIVITY_LABELS[block.semantic.activity]
        : undefined) ??
      "문항");
  const example = block.learningStage === "worked-example";
  const head =
    "<h3><strong>" +
    esc(number) +
    "</strong><b>" +
    esc(title) +
    "</b><small>학생용 " +
    esc(source.label) +
    "쪽</small></h3>";
  const figures = (
    lecture
      ? (lecture.answerFigures ?? []).map((f) => ({ ...f, choiceIndex: 0 }))
      : block.figures
  )
    .map(
      (figure) =>
        "<figure>" +
        imageHtml(
          resources,
          figure.assetId,
          figure.altText ?? "문제 그림",
          figure.sourceWidthMm ??
            resources.figureWidthMm?.(figure.assetId) ??
            undefined,
        ) +
        (figure.choiceIndex
          ? "<figcaption>" + figure.choiceIndex + "번 보기</figcaption>"
          : "") +
        "</figure>",
    )
    .join("");
  const body = example
    ? ""
    : '<div class="tb-solutions-answer"><b>정답</b>' +
      md(block.answer ?? "") +
      "</div>" +
      (block.solution?.trim()
        ? '<div class="tb-solutions-explanation">' +
          solutionMarkdown(block.solution) +
          "</div>"
        : "") +
      (figures
        ? '<div class="tb-solutions-figures' +
          (lecture ? " tb-solutions-lecture-figure" : "") +
          '">' +
          figures +
          "</div>"
        : "");
  const html =
    '<section class="tb-solutions-problem" data-solution-item="' +
    esc(block.itemId) +
    '" data-student-label="' +
    esc(source.label) +
    '">' +
    head +
    body +
    "</section>";
  const key =
    "<tr><td>" +
    esc(title + " " + source.number) +
    "</td><td>" +
    esc(source.label) +
    "쪽</td><td>" +
    (example ? "—" : label(block.answer ?? "")) +
    "</td></tr>";
  return {
    html: bindMathPunctuation(html),
    key: bindMathPunctuation(key),
    wide: lecture
      ? lecture.solutionLayout === "full-width"
      : !example && (block.learningStage === "written" || Boolean(figures)),
  };
}

function solutionMarkdown(source: string): string {
  // 저장된 풀이에 붙어 있는 두 인라인 수식은 각각의 경계를 살린다.
  return md(
    source.replace(
      /(?<![\\$])\$(?!\$)([^$\n]+)\$\$(?!\$)([^$\n]+)\$(?!\$)/g,
      "$$$1$$ $$$2$$",
    ),
  );
}

/** 칠판의 표시 번호를 가로로 읽고, 쪽이 갈렸으면 실제로 찍힌 쪽을 모두 적는다. */
function lectureTable(lesson: Lesson): Atom {
  const answers = lesson.lectureAnswers;
  const pages = [...new Set(answers.map((entry) => entry.page + "쪽"))].join(
    " · ",
  );
  const headers = answers
    .map(
      (entry) =>
        "<th>" +
        (entry.number ? esc(entry.number.replace(/\.$/, "번")) : "정답") +
        "</th>",
    )
    .join("");
  const cells = answers
    .map((entry) => "<td>" + label(entry.text) + "</td>")
    .join("");
  return {
    key: "lecture-" + lesson.rows[0].key,
    wide: true,
    html: bindMathPunctuation(
      '<table class="tb-solutions-table tb-solutions-lecture"><thead><tr><th>차시 · 묶음</th><th>학생용 쪽</th>' +
        headers +
        "</tr></thead><tbody><tr><td>" +
        label(lesson.title) +
        "<br>강의와 함께 풀기</td><td>" +
        esc(pages) +
        "</td>" +
        cells +
        "</tr></tbody></table>",
    ),
  };
}

export function createSolutionsBook(
  exchange: TextbookExchange,
  chunks: readonly StudentSolutionChunk[],
  resources: RenderResources,
) {
  const references = verifiedReferences(exchange, chunks);
  const answers = createTextbookRenderModel(exchange, "answers");
  const teacher = createTextbookRenderModel(exchange, "teacher");
  const lessons: Lesson[] = [];
  let nextId = 0;
  teacher.sections.forEach((section, index) => {
    const prior = lessons.at(-1);
    const sameLesson =
      prior?.unitKey === section.unitKey && prior.title === section.title;
    const lesson: Lesson = sameLesson
      ? prior
      : {
          unitKey: section.unitKey,
          unitTitle: section.unitTitle,
          title: section.title,
          keys: [],
          lectureAnswers: [],
          rows: [],
        };
    const problems = new Map(
      answers.sections[index]!.blocks.flatMap((block) =>
        block.kind === "problem" ? [[block.itemId, block] as const] : [],
      ),
    );
    const rows = [];
    for (const source of section.blocks) {
      if (source.kind === "recall") {
        const printed = references.blocks.get(source.id);
        const html = printed && conceptAnswer(source, printed);
        if (html) rows.push({ key: String(nextId++), html, wide: true });
      }
      if (source.kind !== "problem") continue;
      const block = problems.get(source.itemId);
      if (!block) throw new Error("별책 문항의 정답 자료를 찾을 수 없습니다.");
      const reference = references.items.get(block.itemId);
      if (!reference)
        throw new Error("별책 문항에 검증한 학생용 쪽이 없습니다.");
      if (block.learningStage !== "worked-example" && !block.answer?.trim())
        throw new Error(
          "별책 정답을 확인하세요. 학생용 " +
            reference.label +
            "쪽 " +
            reference.number +
            "번",
        );
      const problem = problemAnswer(block, reference, resources);
      const id = String(nextId++);
      if (block.lectureCheck)
        lesson.lectureAnswers.push({
          number: block.lectureCheck.displayNumber,
          page: reference.label,
          text: block.answer!,
        });
      else lesson.keys.push({ key: id, html: problem.key });
      rows.push({ key: id, html: problem.html, wide: problem.wide });
    }
    if (!rows.length) return;
    lesson.rows.push(...rows);
    if (!sameLesson) lessons.push(lesson);
  });
  const tables = lessons.flatMap((lesson) => {
    const result: Atom[] = lesson.lectureAnswers.length
      ? [lectureTable(lesson)]
      : [];
    for (let start = 0; start < lesson.keys.length; start += 8) {
      const caption = esc(lesson.title) + (start ? " · 계속" : "");
      result.push({
        key: "key-" + lesson.keys[start]!.key,
        ...(lesson.lectureAnswers.length ? { wide: true } : {}),
        html:
          '<table class="tb-solutions-table"><caption>' +
          caption +
          "</caption><thead><tr><th>활동 · 번호</th><th>학생용</th><th>정답</th></tr></thead><tbody>" +
          lesson.keys
            .slice(start, start + 8)
            .map((row) => row.html)
            .join("") +
          "</tbody></table>",
      });
    }
    return result;
  });
  return { lessons, tables };
}
type SolutionsBook = ReturnType<typeof createSolutionsBook>;

const col = (contents: string[]) => "<div>" + contents.join("") + "</div>";
const columns = (left: string[], right: string[]) =>
  '<div class="tb-solutions-columns">' + col(left) + col(right) + "</div>";
const heading = (unit: string, title: string) =>
  '<header class="tb-solutions-heading"><div class="tb-kicker">' +
  esc(unit) +
  "</div><h2>" +
  esc(title) +
  "</h2></header>";
const probe = (key: string, mm: number, html: string) =>
  '<div data-solution-measure="' +
  esc(key) +
  '" style="width:' +
  mm +
  'mm">' +
  html +
  "</div>";

export function measureSolutionsHtml(book: SolutionsBook) {
  return (
    '<main class="tb-paper tb-solutions tb-solutions-measure">' +
    [
      probe("key-heading", WIDE_MM, heading("문항 답", "빠른 정답표")),
      ...book.tables.flatMap((row) => [
        probe(row.key, NARROW_MM, row.html),
        probe("w-" + row.key, WIDE_MM, row.html),
      ]),
      ...book.lessons.flatMap((lesson, index) => [
        probe(
          "heading-" + index,
          WIDE_MM,
          heading(lesson.unitTitle, lesson.title),
        ),
        probe(
          "continued-" + index,
          WIDE_MM,
          heading(lesson.unitTitle, lesson.title + " · 계속"),
        ),
        ...lesson.rows.flatMap((row) => [
          ...(!row.wide ? [probe("n-" + row.key, NARROW_MM, row.html)] : []),
          probe("w-" + row.key, WIDE_MM, wideRow(row)),
        ]),
      ]),
    ].join("") +
    "</main>"
  );
}

function wideRow(row: Atom) {
  return row.html.startsWith('<section class="tb-solutions-concept">')
    ? row.html
    : '<div class="tb-solutions-wide">' + row.html + "</div>";
}

function takeColumns(
  rows: readonly Atom[],
  height: (row: Atom) => number,
  available: number,
) {
  let count = 0,
    split = 0,
    left = 0,
    right = 0;
  for (const row of rows) {
    const h = height(row);
    if (split === count && left + h <= available) {
      left += h;
      split++;
    } else if (right + h <= available) right += h;
    else break;
    count++;
  }
  while (split > 1) {
    const h = height(rows[split - 1]!);
    if (
      right + h > available ||
      Math.max(left - h, right + h) > Math.max(left, right)
    )
      break;
    left -= h;
    right += h;
    split--;
  }
  return { count, split, height: Math.max(left, right) };
}

/** 정답과 해설 별책의 앞표지 — 별책 PDF 와 표지 펼침(`binding/spread.ts`)이 같이 쓴다 */
export function renderSolutionsCoverHtml(
  config: Pick<
    TextbookExchange["config"],
    "displayCode" | "title" | "volume" | "academy"
  >,
  resources: RenderResources,
): string {
  const academy = textbookAcademyOf(config);
  const latinLine = academyLatinLine(academy);
  return (
    '<article class="tb-paper tb-cover tb-solutions-cover" data-textbook-page="1"><div class="tb-cover-top">' +
    // 영문이 없으면 줄 높이만 남긴다(맨 위 금은 그대로)
    (latinLine ? esc(latinLine) : "&nbsp;") +
    '</div><div class="tb-cover-title"><p>' +
    esc(academy.name) +
    '</p><h1>정답과 해설</h1><div class="tb-cover-code">' +
    esc(config.displayCode) +
    '</div><p class="tb-cover-sub">' +
    esc(config.title) +
    " · " +
    config.volume +
    '권</p></div><figure class="tb-cover-art">' +
    editorialImage(resources, "cover.png", "수학 조형물") +
    '</figure><div class="tb-cover-bottom"><b>' +
    // 영문이 없으면 줄 높이만 남긴다(맨 아래 금이 올라가지 않게 — 이 줄에는 다른 글이 없다)
    (academy.latin ? esc(academy.latin) : "&nbsp;") +
    "</b></div></article>"
  );
}

export function paginateSolutions(
  exchange: TextbookExchange,
  book: SolutionsBook,
  measurements: ReadonlyMap<string, SolutionsMeasurement>,
  resources: RenderResources,
): SolutionsSheet[] {
  const sheets: SolutionsSheet[] = [];
  const config = exchange.config;
  const academy = textbookAcademyOf(config);
  const height = (key: string) => {
    const measured = measurements.get(key);
    if (!measured || measured.overflow)
      throw new Error("별책 지면의 폭을 넘는 수식 또는 그림을 확인하세요.");
    return measured.height + 0.15;
  };
  const cover: TextbookPage = {
    physicalPageIndex: 1,
    printedPageLabel: "",
    unitKey: "solutions",
    sectionKey: "cover",
    unitTitle: "정답과 해설",
    sectionTitle: "표지",
    kind: "cover",
    blocks: [],
  };
  sheets.push({
    page: cover,
    html: renderSolutionsCoverHtml(config, resources),
  });
  function page(unit: string, title: string, body: string) {
    const physical = sheets.length + 1;
    const printed = "A" + String(physical - 1).padStart(3, "0");
    const parity = physical % 2 ? "odd" : "even";
    sheets.push({
      page: {
        physicalPageIndex: physical,
        printedPageLabel: printed,
        unitKey: "solutions",
        sectionKey: printed,
        unitTitle: unit,
        sectionTitle: title,
        kind: "content",
        blocks: [],
      },
      html:
        '<article class="tb-paper tb-solutions tb-page-' +
        parity +
        '" data-textbook-page="' +
        physical +
        '"><header class="tb-header"><strong class="tb-running-brand"><i></i>' +
        esc(academy.name) +
        "</strong><span>" +
        esc(config.displayCode) +
        ' · 정답과 해설</span></header><aside class="tb-edge-tab">정답과 해설</aside><main class="tb-solutions-content">' +
        heading(unit, title) +
        body +
        '</main><footer class="tb-footer"><strong>' +
        printed +
        '</strong><span>정답과 해설</span><span class="tb-footer-brand">' +
        esc(academy.latin ?? "") +
        "<i></i></span></footer></article>",
    });
  }
  if (!book.tables.length)
    page("문항 답", "빠른 정답표", "<p>수록한 문항이 없습니다.</p>");
  for (let offset = 0; offset < book.tables.length;) {
    const tables = book.tables.slice(offset, offset + 4);
    const room = BODY_MM - height("key-heading") - 1;
    const wide = tables.findIndex(
      (row) => row.wide || measurements.get(row.key)?.overflow,
    );
    const title = offset ? "빠른 정답표 · 계속" : "빠른 정답표";
    if (wide === 0) {
      const table = tables[0]!;
      if (height("w-" + table.key) > room)
        throw new Error("빠른 정답표의 한 구획이 쪽을 넘습니다.");
      const contents = [table.html];
      let used = height("w-" + table.key);
      offset++;
      while (table.wide && book.tables[offset]?.wide) {
        const following = book.tables[offset]!;
        const h = height("w-" + following.key);
        if (used + h > room) break;
        contents.push(following.html);
        used += h;
        offset++;
      }
      page("문항 답", title, contents.join(""));
      continue;
    }
    const placement = takeColumns(
      wide > 0 ? tables.slice(0, wide) : tables,
      (row) => height(row.key),
      room,
    );
    if (!placement.count)
      throw new Error("빠른 정답표의 한 구획이 쪽을 넘습니다.");
    const visible = tables.slice(0, placement.count);
    page(
      "문항 답",
      title,
      columns(
        visible.slice(0, placement.split).map((row) => row.html),
        visible.slice(placement.split).map((row) => row.html),
      ),
    );
    offset += placement.count;
  }
  for (const [index, lesson] of book.lessons.entries()) {
    let body: string[] = [];
    let title = lesson.title;
    let available = BODY_MM - height("heading-" + index);
    function flush() {
      page(lesson.unitTitle, title, body.join(""));
      title = lesson.title + " · 계속";
      body = [];
      available = BODY_MM - height("continued-" + index);
    }
    const isWide = (row: Atom) =>
      row.wide ||
      measurements.get("n-" + row.key)?.overflow ||
      height("n-" + row.key) > BODY_MM - 35;
    const rows = lesson.rows;
    for (let offset = 0; offset < rows.length;) {
      const row = rows[offset]!;
      if (isWide(row)) {
        const h = height("w-" + row.key);
        if (h > available && body.length) flush();
        if (h > available)
          throw new Error("별책 풀이 한 항목이 본문 한 쪽을 넘습니다.");
        body.push(wideRow(row));
        available -= h;
        offset++;
        continue;
      }
      const remaining = rows.slice(offset);
      const stop = remaining.findIndex(isWide);
      const narrow = stop === -1 ? remaining : remaining.slice(0, stop);
      const placed = takeColumns(
        narrow,
        (part) => height("n-" + part.key),
        available,
      );
      if (!placed.count) {
        if (!body.length)
          throw new Error("별책 풀이 한 항목이 본문 한 쪽을 넘습니다.");
        flush();
        continue;
      }
      const visible = narrow.slice(0, placed.count);
      body.push(
        columns(
          visible.slice(0, placed.split).map((part) => part.html),
          visible.slice(placed.split).map((part) => part.html),
        ),
      );
      available -= placed.height;
      offset += placed.count;
      if (placed.count < narrow.length) flush();
    }
    if (body.length) flush();
  }
  return sheets;
}
