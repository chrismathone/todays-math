import {
  hasUnlinkedFigureChoices,
  UNLINKED_FIGURE_CHOICES_NOTICE,
} from "@/lib/problem/choiceFigureIndex";
import {
  extractFigureSlots,
  SLOT_TOKEN_CLOSE,
  SLOT_TOKEN_OPEN,
  slottedProblem,
} from "@/lib/problem/figureSlots";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { FIGURE_MARKER, hideFigureMarker } from "@/lib/problem/figureMarker";
import { BODY_CHOICE_CLASS } from "@/lib/math/circledNumber";
import {
  TEXTBOOK_FIGURE_GAP_MM,
  splitTextbookChoiceLines,
  textbookChoiceLineWidthMm,
  textbookFigurePlace,
  textbookFigureTextWidthMm,
} from "../figurePlacement";
import type { EditorialBlock } from "../editorial";
import { textbookSlotCut } from "../slotCut";
import {
  bindMathPunctuation,
  escapeHtml as esc,
  renderTextbookMarkdown as md,
} from "../markdown";
import type { RenderBlock } from "../model";
import { imageHtml, qrHtml, type RenderResources } from "./shared";
import { ANSWER_CASE_GRID_STYLE } from "../answerLayout";
import { dialogueMarkdownHtml, v15DisplayMarkdown } from "./dialogue";
import { fractionChoiceRows, levelChoiceFractions } from "./fractionChoiceRows";
import { renderSourceFragments } from "./semantic";
import { renderLectureCheck } from "./lectureCheck";

/** 자리표 한 줄(`figureSlots.ts` 가 자리 줄을 바꿔 넣은 것) — 가운데 글자가 자리의 차례다. */
const SLOT_TOKEN_LINE = new RegExp(
  `^${SLOT_TOKEN_OPEN}([\\uE700-\\uE7FF])${SLOT_TOKEN_CLOSE}$`,
);

type PromptPart =
  | { kind: "text"; text: string }
  | { kind: "figures"; items: { index: number; caption: string | null }[] };

/**
 * 그림 자리 `[그림:n]`(D-164 ③④)이 든 본문을 **원문 마크다운 그대로의** 글 조각과 그림 묶음으로 가른다.
 *
 * 어느 자리가 그림으로 서는지는 은행 지면과 **같은 판정**(`slottedProblem`)이다. 교재는 원문을 제 렌더러로 그리므로
 * 파서가 다시 쓴 발문이 아니라 원문 줄을 가른다 — 그림으로 못 서는 자리 줄은 원문 그대로 글로 남는다.
 * 번호는 이 블록의 그림 배열 차례다(`model.ts` 가 스냅샷의 엔진 SVG 자리만큼 옮겨 둔다 — `snapshotSlots.ts`).
 * 자리가 없으면(또는 하나도 그림으로 안 서면) null — 그 문항은 오늘의 바이트 그대로다.
 */
function promptParts(
  content: string,
  figures: readonly { choiceIndex: number | null }[],
): {
  parts: PromptPart[];
  used: ReadonlySet<number>;
  choices: string[];
} | null {
  if (!content.includes("[그림:")) return null;
  const slotted = slottedProblem(
    content,
    figures.length,
    figures.map((figure) => figure.choiceIndex),
    figures.length > 0,
  );
  if (slotted.slots.placed.size === 0) return null;
  // 교재 렌더러는 GFM 까지 읽는다 — 자리가 그 마디(양끝 `|` 없는 표 · 지운 줄 …)를 가르면 원문 그대로(Codex 5차)
  if (textbookSlotCut(content, slotted.marks, slotted.slots.placed))
    return null;
  const parts: PromptPart[] = [];
  let text: string[] = [];
  for (const line of extractFigureSlots(content).content.split("\n")) {
    const token = SLOT_TOKEN_LINE.exec(line);
    const k = token ? token[1]!.charCodeAt(0) - 0xe700 : -1;
    const mark = slotted.marks[k];
    if (!mark || !slotted.slots.placed.has(k)) {
      text.push(mark ? mark.source : line);
      continue;
    }
    // 이어진 자리는 한 묶음 — 사이가 빈 줄뿐이면 이어진 것이다(은행 지면 `layoutFigureSlots` 와 같다)
    const pending = text.join("\n").trim() !== "";
    if (pending) parts.push({ kind: "text", text: text.join("\n") });
    text = [];
    const item = { index: mark.number - 1, caption: mark.caption };
    const last = parts[parts.length - 1];
    if (!pending && last?.kind === "figures") last.items.push(item);
    else parts.push({ kind: "figures", items: [item] });
  }
  if (text.join("\n").trim() !== "")
    parts.push({ kind: "text", text: text.join("\n") });
  return { parts, used: slotted.slots.used, choices: slotted.choices };
}

/**
 * 그림 자리 묶음 — 은행 지면과 같은 꼴(가로로 늘어서 가운데 · 쪽 사이에서 안 갈린다)에 그림마다 캡션을 바로 아래에.
 * 🔴 스타일은 요소에 직접 단다 — 교재 문서의 스타일시트에 규칙을 더하면 자리 없는 교재까지 문서 바이트가 바뀐다.
 */
const SLOT_GROUP_STYLE =
  "display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:4mm;margin:2mm 0;break-inside:avoid";
const SLOT_ITEM_STYLE =
  "margin:0;display:flex;flex-direction:column;align-items:center;max-width:100%;break-inside:avoid";
const SLOT_CAPTION_STYLE = "margin-top:1mm;text-align:center";

/**
 * 객관식 발문 그림의 자리(① 보기 오른쪽 · 아니면 아래) — 차례와 상수는 `../figurePlacement.ts` 한 곳.
 * 자리는 계산으로 정하고 줄 넘김(flex-wrap)을 쓰지 않는다: 칸 배치의 등급 재기와 지면이 같아야 한다.
 * 글 칸은 남는 폭을 다 갖고(넘치면 칸 안에서 줄을 바꾼다 · 그림 위로 넘지 않는다), 그림은 제 폭 그대로다.
 * 🔴 스타일은 요소에 직접 단다 — 스타일시트에 규칙을 더하면 해당 없는 교재까지 문서 바이트가 바뀐다(자리 그림과 같은 까닭).
 */
const FIGURE_ROW_STYLE = `display:flex;align-items:flex-start;column-gap:${TEXTBOOK_FIGURE_GAP_MM}mm`;
const FIGURE_ROW_TEXT_STYLE = "flex:1 1 0;min-width:0";
const FIGURE_CHOICES_RIGHT_STYLE = "flex:0 0 auto;margin:0";

const CHOICE_LINE = new RegExp(`^[ \\t]*[${BODY_CHOICE_CLASS}]`);
/**
 * 발문에 남은 «[그림]» 자국을 가린다 — 학습지 지면과 **같은 함수**(`hideFigureMarker`)를 줄마다 쓴다.
 * 그림이 있을 때만 · 보기 줄(원문자로 시작)은 안 건드린다(«① [그림]»은 어느 그림이 ①인지 모른다는 표시).
 * 자국이 없으면 원문 바이트 그대로다.
 */
export function hideTextbookFigureMarker(
  content: string,
  hasFigure: boolean,
): string {
  if (!hasFigure || !content.includes(FIGURE_MARKER)) return content;
  const out: string[] = [];
  for (const line of content.split("\n")) {
    if (!line.includes(FIGURE_MARKER) || CHOICE_LINE.test(line)) {
      out.push(line);
      continue;
    }
    const hidden = hideFigureMarker(line, true);
    if (hidden !== "") out.push(hidden);
  }
  return out.join("\n");
}

/**
 * 교재 문항 블록 — 강의 확인 문제 상자도. 수식 뒤 부호는 수식에 붙든다(조판기 v6 · `bindMathPunctuation`).
 * `widthMm` 은 이 블록이 놓이는 폭(`blockWidthMm` — 쪽 배치와 재기가 같은 값을 준다). 객관식 그림 자리를 그 판의
 * 실제 글 폭으로 판정하는 데만 쓴다. 모르면(옛 호출) 칸 글 폭으로 판정한다.
 */
export function renderProblemHtml(
  block: Extract<EditorialBlock, { kind: "problem" }>,
  resources: RenderResources,
  widthMm?: number,
): string {
  return bindMathPunctuation(problemHtml(block, resources, widthMm));
}

function problemHtml(
  block: Extract<EditorialBlock, { kind: "problem" }>,
  resources: RenderResources,
  widthMm: number | undefined,
): string {
  if (block.lectureCheck)
    return renderLectureCheck(block, block.lectureCheck, resources);
  const source = block.semantic?.source;
  const prose = source
    ? (text: string) => dialogueMarkdownHtml(v15DisplayMarkdown(text))
    : md;
  const stored = hideTextbookFigureMarker(
    block.content,
    block.figures.length > 0,
  );
  // 정답만 큰 분수로 저장된 보기를 같은 크기로 — 분수 보기 줄과 같은 범위(옛 교재 · 원본 재현은 그대로)
  const content =
    block.semantic && !source ? levelChoiceFractions(stored) : stored;
  // 엔진 SVG(스냅숏 폭 없음)는 렌더 자원의 라벨 기준 폭을 쓴다 — 스캔 그림은 원본 mm 그대로
  const widthOf = (f: (typeof block.figures)[number]) =>
    f.sourceWidthMm ?? resources.figureWidthMm?.(f.assetId) ?? undefined;
  const slotted = promptParts(content, block.figures);
  // 보기는 은행 지면과 같은 차례로 읽는다 — 자리 줄의 캡션 «⑴» 이 보기 판정에 섞이지 않게(자리가 없으면 예전 그대로).
  const { choices } = slotted ?? parseProblemContent(content);
  // Classify with the shared parser, but render the original Markdown.
  // Its normalized output has no source offsets, so place the one notice
  // before the whole prose rather than reconstructing or splitting it.
  const figureNotice = hasUnlinkedFigureChoices(
    block.figures.length,
    block.figures.map((f) => f.choiceIndex),
    choices,
  )
    ? `<p class="tb-choice-figure-notice">${esc(UNLINKED_FIGURE_CHOICES_NOTICE)}</p>`
    : "";
  // Only a new semantic bank problem marks its choice rows; saved legacy and original-source
  // problems keep their bytes.
  const rows = (html: string) =>
    block.semantic && !source ? fractionChoiceRows(html, choices.length) : html;
  const lastText = slotted
    ? slotted.parts.findLastIndex((part) => part.kind === "text")
    : -1;
  const prompt = slotted
    ? slotted.parts
        .map((part, i) =>
          part.kind === "text"
            ? // 보기 줄은 마지막 글 조각에 있다 — 분수 보기 줄 표시는 거기에만(자리는 발문의 것이다)
              i === lastText
              ? rows(prose(part.text))
              : prose(part.text)
            : `<div class="tb-figure-slots" data-figure-slots="" style="${SLOT_GROUP_STYLE}">${part.items
                .map((item) => {
                  const f = block.figures[item.index]!;
                  return `<figure class="tb-problem-figure" data-figure-slot="${item.index + 1}" data-choice-index="${f.choiceIndex ?? "unknown"}" style="${SLOT_ITEM_STYLE}">${imageHtml(resources, f.assetId, f.altText ?? "문제 그림", widthOf(f))}${item.caption ? `<figcaption style="${SLOT_CAPTION_STYLE}">${prose(item.caption)}</figcaption>` : ""}</figure>`;
                })
                .join("")}</div>`,
        )
        .join("")
    : rows(prose(content));
  // Answer variant: an ordinary one-column problem keeps its question in a student column and
  // sets the answer in the column beside it (see answerLayout).
  const beside =
    block.answer !== undefined &&
    (block as RenderBlock & { answerPlacement?: string }).answerPlacement ===
      "beside";
  // In a linked group the writer names the solved example; every other member is an unsolved
  // confirmation, whatever stage its parent activity gave it.
  const group =
    block.semantic?.node?.kind === "exampleGroup"
      ? block.semantic.node
      : undefined;
  const role = !group
    ? undefined
    : block.itemId === group.exampleItemId
      ? "example"
      : group.confirmItemIds.includes(block.itemId)
        ? "confirm"
        : undefined;
  const worked = role
    ? role === "example"
    : Boolean(
        block.publicWorkedExample ||
        (block as RenderBlock & { learningStage?: string }).learningStage ===
          "worked-example",
      );
  // 객관식 + 발문 그림 하나 → 자리 차례(① 보기 오른쪽 → ③ 아래). 보기 그림 · 자리 그림 · 원본 재현 문항은 오늘 그대로.
  // 글 폭은 그 판의 실제 발문 칸 — 블록 안의 틀(대표예제 여백 · 강의 뒤 번호 열)과 문항 QR 열을 뺀다 · 정답 옆 배치는 학생 단.
  // 넓은 대표예제(두 단)는 발문이 `1fr 1.15fr` 격자의 왼쪽 칸이라 늘 아래로 보낸다(재검수 12-17).
  const wideWorked = worked && block.layout.columnSpan === 2 && !beside;
  const single =
    !source &&
    !slotted &&
    !figureNotice &&
    !wideWorked &&
    block.questionType === "객관식" &&
    block.figures.length === 1 &&
    block.figures[0]!.choiceIndex === 0;
  const split = single ? splitTextbookChoiceLines(content) : null;
  const place = single
    ? textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: widthOf(block.figures[0]!) ?? null,
        longestChoiceMm: split
          ? Math.max(...split.choices.map(textbookChoiceLineWidthMm))
          : null,
        textWidthMm: textbookFigureTextWidthMm({
          hasQr: block.qr !== null,
          layoutTextWidthMm: resources.figureTextWidthMm,
          columnWidthMm: widthMm,
          frame: {
            worked: !worked ? "none" : role === "example" ? "pair" : "plain",
            afterLecture: Boolean(block.afterLecture),
            answerBeside: beside,
          },
        }),
      })
    : "below";
  const placeStyle =
    place === "choices-right" ? FIGURE_CHOICES_RIGHT_STYLE : null;
  // 제자리에 그린 그림은 뒤 모음에서 뺀다(은행 지면과 같다).
  const figures = block.figures
    .map((f, index) =>
      slotted?.used.has(index)
        ? ""
        : `<figure class="tb-problem-figure" data-choice-index="${f.choiceIndex ?? "unknown"}"${placeStyle ? ` style="${placeStyle}"` : ""}>${f.choiceIndex && f.choiceIndex > 0 ? `<span class="tb-choice-label">${f.choiceIndex}번 보기</span>` : ""}${imageHtml(resources, f.assetId, f.altText ?? "문제 그림", widthOf(f))}</figure>`,
    )
    .join("");
  const question =
    place === "choices-right" && split
      ? `<div class="tb-problem-question" data-figure-place="choices-right"><div class="tb-prose">${prose(split.prompt)}</div><div data-figure-choices="" style="${FIGURE_ROW_STYLE}"><div class="tb-prose" style="${FIGURE_ROW_TEXT_STYLE}">${rows(prose(split.choices.join("\n")))}</div>${figures}</div></div>`
      : `<div class="tb-problem-question">${figureNotice}<div class="tb-prose">${prompt}</div>${figures}</div>`;
  const answer =
    block.answer !== undefined
      ? `<section class="tb-answer"${beside ? ' style="margin-top:0"' : ""}><h4>정답${block.sourcePageLabel ? ` · 문제 ${esc(block.sourcePageLabel)}쪽` : ""}</h4>${prose(block.answer)}${block.solution !== null && block.solution !== undefined ? `<div>${prose(block.solution)}</div>` : ""}</section>`
      : block.publicWorkedExample
        ? `<section class="tb-worked"><h4>${source ? "풀이" : "함께 풀어 보기 · 풀이"}</h4>${block.publicWorkedExample.solution ? `<div class="tb-worked-solution">${prose(block.publicWorkedExample.solution)}</div>` : ""}<div class="tb-worked-answer"><b>답</b>${prose(block.publicWorkedExample.answer)}</div></section>`
        : "";
  const lines =
    block.answer === undefined && !block.publicWorkedExample
      ? source
        ? (block.sourceWorkLines ?? block.layout.preferredWorkLines)
        : block.layout.preferredWorkLines
      : 0;
  const teacherAnswer = block.teacherAnswer?.trim()
    ? `<div class="tb-teacher-answer" aria-label="정답">${md(block.teacherAnswer)}</div>`
    : "";
  const qr = block.qr ? qrHtml(resources, block.qr.id, block.qr.url) : "";
  // The QR sits beside the prompt: the ruled space below keeps the full column width.
  const html = `<section class="tb-problem${source ? " tb-source-problem" : ""}${worked ? " tb-problem-worked" : ""}${role === "confirm" ? " tb-problem-confirm" : ""}${block.layout.columnSpan === 2 && !beside ? " tb-problem-wide" : ""}${beside ? " tb-problem-answer-beside" : ""}${qr ? " tb-problem-has-qr" : ""}"${source ? ` data-source-kind="${esc(source.kind)}"` : ""}${worked ? ' aria-label="대표예제"' : ""}${block.semantic ? ` data-activity="${block.semantic.activity}"` : ""}${group && role ? ` data-example-group="${esc(group.groupId)}" data-example-role="${role}"${role === "confirm" ? ` data-confirm-index="${block.exampleConfirmIndex ?? group.confirmItemIds.indexOf(block.itemId)}"` : ""}` : ""}${beside ? ' data-answer-placement="beside"' : ""}>${beside ? `<div class="tb-answer-case" style="${ANSWER_CASE_GRID_STYLE}"><div class="tb-answer-case-question${qr ? " tb-problem-has-qr" : ""}">` : ""}<header class="tb-problem-head" data-anchor="problem-head"><strong>${esc(block.displayNumber)}</strong>${worked ? '<span class="tb-example-label">대표예제</span>' : ""}${role === "confirm" ? '<span class="tb-confirm-label">확인문제</span>' : ""}${block.questionType && !source ? `<span>${esc(block.questionType)}</span>` : ""}${lines ? "" : teacherAnswer}</header><div class="tb-problem-main"><div class="tb-problem-body">${question}${beside ? "" : answer}</div>${qr}</div>${beside ? `</div>${answer}</div>` : ""}<div class="tb-work-area" style="min-height:${lines * 7}mm"${!lines ? " data-empty-work" : ""}>${lines ? `<div class="tb-work-lines" data-writing-space="work" aria-label="풀이 공간" style="min-height:${lines * 7}mm">${'<div class="tb-work-line"></div>'.repeat(lines)}</div>` : ""}${lines ? teacherAnswer : ""}</div></section>`;
  if (!source) return html;
  const allocatedHtml = html
    .replace(/^(<section\s[^>]*)(>)/, (_, opening: string, closing: string) =>
      block.sourceQuestionMinHeightMm === undefined
        ? opening + closing
        : `${opening} style="min-height:${block.sourceQuestionMinHeightMm}mm"${closing}`,
    )
    .replace(
      '<div class="tb-work-area" style="',
      `<div class="tb-work-area" style="${block.sourceWorkMarginTopMm === undefined ? "" : `margin-top:${block.sourceWorkMarginTopMm}mm;`}`,
    );
  const header = block.semantic?.sourceQuestionHeader;
  const headStyle =
    block.sourceQuestionHeadHeightMm === undefined
      ? ""
      : ` style="height:${block.sourceQuestionHeadHeightMm}mm"`;
  let sourceHtml = allocatedHtml.replace(
    /<header class="tb-problem-head" data-anchor="problem-head">([\s\S]*?)<\/header>/,
    (_, contents: string) =>
      `<header class="tb-problem-head" data-anchor="problem-head"${headStyle}>${header ? renderSourceFragments(header, resources) : contents}</header>`,
  );
  if (block.sourceQuestionPromptMinHeightMm !== undefined)
    sourceHtml = sourceHtml.replace(
      '<div class="tb-prose">',
      `<div class="tb-prose" style="min-height:${block.sourceQuestionPromptMinHeightMm}mm">`,
    );
  if (block.sourceQuestionMainMinHeightMm !== undefined)
    sourceHtml = sourceHtml.replace(
      '<div class="tb-problem-main">',
      `<div class="tb-problem-main" style="min-height:${block.sourceQuestionMainMinHeightMm}mm">`,
    );
  return sourceHtml;
}
