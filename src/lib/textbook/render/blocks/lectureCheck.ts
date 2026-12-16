import type { LectureMaterial } from "@/contracts/textbookLectureCheck.contract";
import type { RenderBlock, RenderLectureCheck } from "../model";
import {
  escapeHtml as esc,
  renderTextbookLabel as label,
  renderTextbookMarkdown as md,
} from "../markdown";
import { attrUrl, imageHtml, qrHtml, type RenderResources } from "./shared";

type Problem = Extract<RenderBlock, { kind: "problem" }>;

/** 다른 칸과 같은 수식 판독기를 쓴다. 표의 윗첨자와 아래첨자만 속성 없는 태그로 되살린다. */
function cell(markdown: string) {
  return label(markdown).replace(
    /&lt;(sup|sub)&gt;([^<>]*?)&lt;\/\1&gt;/g,
    "<$1>$2</$1>",
  );
}

function materialHtml(
  material: LectureMaterial,
  block: Problem,
  resources: RenderResources,
) {
  const caption = material.caption?.problemNumbers.includes(
    block.lectureCheck!.ordinal,
  )
    ? `<p>${label(material.caption.markdown)}</p>`
    : "";
  if (material.kind === "figure") {
    const figure = block.figures.find((f) => f.assetId === material.assetId)!;
    return (
      caption +
      imageHtml(
        resources,
        figure.assetId,
        figure.altText ?? "공통 그림",
        figure.sourceWidthMm ?? undefined,
      )
    );
  }
  if (material.kind !== "table") return caption + md(material.markdown);
  const rows = material.rows
    .map(
      (row, index) =>
        "<tr>" +
        row
          .map((value) => {
            const tag = (value.heading ?? index === 0) ? "th" : "td";
            return `<${tag} rowspan="${value.rowSpan ?? 1}" colspan="${value.colSpan ?? 1}">${cell(value.markdown)}</${tag}>`;
          })
          .join("") +
        "</tr>",
    )
    .join("");
  return caption + `<table><tbody>${rows}</tbody></table>`;
}

/** 한 쪽에서 먼저 쓴 공통 자료는 다음 문항에 반복하지 않는다. 쪽이 바뀔 때만 다시 읽는다. */
function sharedHtml(
  block: Problem,
  check: RenderLectureCheck,
  resources: RenderResources,
) {
  return check.materials
    .filter((m) => m.problemNumbers[0] === check.ordinal || block.continuedPage)
    .map(
      (m) =>
        `<div class="tb-lecture-material" data-material="${esc(m.id)}">${materialHtml(m, block, resources)}</div>`,
    )
    .join("");
}

function header(
  block: Problem,
  check: RenderLectureCheck,
  resources: RenderResources,
) {
  const name = "<h4>강의와 함께 풀기</h4>";
  if (block.continuedPage)
    return `<header class="tb-lecture-head tb-lecture-continued">${name}<small>계속</small></header>`;
  if (check.ordinal !== 1) return "";
  if (block.answer !== undefined)
    return `<header class="tb-lecture-head">${name}</header>`;
  const code = block.qr
    ? qrHtml(resources, block.qr.id, block.qr.url, "강의와 함께 풀기")
    : '<div class="tb-lecture-preview" aria-label="발행 때 강의 연결 코드가 들어갈 자리">강의</div>';
  return `<header class="tb-lecture-head"><div>${name}<p><b>${label(check.title)}</b> · ${Math.floor(check.seconds / 60)}분 ${check.seconds % 60}초</p><p>찍으면 이 문제를 풀어 주는 강의가 열립니다.</p></div>${code}</header>`;
}

function promptHtml(
  block: Problem,
  check: RenderLectureCheck,
  resources: RenderResources,
) {
  const number = check.displayNumber
    ? `<strong class="tb-lecture-number">${esc(check.displayNumber)}</strong>`
    : "";
  const prompt = block.figures.filter(
    (figure) =>
      figure.choiceIndex === 0 &&
      !check.materials.some(
        (m) => m.kind === "figure" && m.assetId === figure.assetId,
      ),
  );
  const figures = prompt
    .map((f) => {
      const overlay = check.teacherOverlay;
      const layer =
        overlay?.targetAssetId === f.assetId
          ? `<span class="tb-lecture-overlay">${imageHtml(resources, overlay.assetId, "정답", f.sourceWidthMm ?? undefined)}</span>`
          : "";
      return `<figure>${imageHtml(resources, f.assetId, f.altText ?? "문제 그림", f.sourceWidthMm ?? undefined)}${layer}</figure>`;
    })
    .join("");
  const choices =
    check.choicePresentation === "inline"
      ? ""
      : check.choices
          .map((choice, i) => {
            const f = choice.figureAssetId
              ? block.figures.find((f) => f.assetId === choice.figureAssetId)
              : undefined;
            const image = f
              ? imageHtml(
                  resources,
                  f.assetId,
                  f.altText ?? "보기 그림",
                  f.sourceWidthMm ?? undefined,
                )
              : "";
            return `<span data-lecture-choice="${i + 1}">${choice.label ? esc(choice.label) + " " : ""}${label(choice.markdown)}${image}</span>`;
          })
          .join("");
  const choiceGrid = choices
    ? `<div class="tb-lecture-choices">${choices}</div>`
    : "";
  return (
    `<div class="tb-lecture-prompt">${number}<div class="tb-lecture-stem"><div>${md(block.content)}</div>${figures}</div></div>` +
    (choices && check.choicePresentation === "box"
      ? `<fieldset class="tb-lecture-choice-box"><legend>〈보기〉</legend>${choiceGrid}</fieldset>`
      : choiceGrid)
  );
}

function workHtml(
  block: Problem,
  check: RenderLectureCheck,
  resources: RenderResources,
) {
  // 별책은 전용 조판을 쓰고, 종전 두 지면 계약의 해설판도 확정된 답과 풀이를 읽을 수 있다.
  if (block.answer !== undefined)
    return (
      '<div class="tb-answer">' +
      md(block.answer) +
      (check.answerFigures ?? [])
        .map((f) => imageHtml(resources, f.assetId, f.altText, f.sourceWidthMm))
        .join("") +
      (block.solution ? md(block.solution) : "") +
      "</div>"
    );
  const answer = check.teacherOverlay
    ? ""
    : check.answerFigures?.length
      ? check.answerFigures
          .map((f) => {
            const url = attrUrl(resources.assetUrl(f.assetId));
            return `<span class="tb-lecture-complete" style="width:${f.sourceWidthMm}mm;height:${(f.sourceWidthMm * f.heightPx) / f.widthPx}mm;mask-image:url(&quot;${url}&quot;)" role="img" aria-label="${esc(f.altText)}"></span>`;
          })
          .join("")
      : block.teacherAnswer?.trim()
        ? label(block.teacherAnswer)
        : "";
  const lines = '<div class="tb-lecture-work-line"></div>'.repeat(
    block.layout.preferredWorkLines,
  );
  return `<div class="tb-lecture-work" data-writing-space="work" aria-label="풀이 공간"${check.workHeightMm ? ` style="min-height:${check.workHeightMm}mm"` : ""}>${lines}${answer ? `<div class="tb-teacher-answer" aria-label="정답">${answer}</div>` : ""}</div>`;
}

export function renderLectureCheck(
  block: Problem,
  check: RenderLectureCheck,
  resources: RenderResources,
) {
  const start = check.ordinal === 1 || block.continuedPage;
  return `<section class="tb-lecture-box${start ? " tb-lecture-start" : ""}${check.displayNumber ? "" : " tb-lecture-single"}">${header(block, check, resources)}${sharedHtml(block, check, resources)}<div class="tb-lecture-question">${promptHtml(block, check, resources)}${workHtml(block, check, resources)}</div></section>`;
}
