import { academyLatinLine, textbookAcademyOf } from "../../academy";
import type { TextbookPage } from "../../layout/paginate";
import {
  EDITORIAL_STAGES,
  editorialUnitAsset,
  editorialUnitNumber,
  sourceStageLabel,
  sourceProgressTab,
  type EditorialBlock,
  type EditorialStage,
} from "../editorial";
import {
  escapeHtml as esc,
  renderTextbookLabel as label,
  renderTextbookMarkdown as md,
} from "../markdown";
import type { RenderBlock, TextbookRenderModel } from "../model";
import {
  editorialImage,
  progressHtml,
  qrHtml,
  type RenderResources,
} from "./shared";

export function renderUnitIntroHtml(
  block: Extract<EditorialBlock, { kind: "unit-intro" }>,
  resources: RenderResources,
): string {
  return `<section class="tb-unit-intro">${unitHeading(block, resources)}<div class="tb-unit-goals"><h3>이 단원의 학습 목표</h3><ul>${block.goals.map((goal) => `<li>${md(goal)}</li>`).join("")}</ul>${block.prerequisites.length ? `<h3>학습의 연결 · 준비할 개념</h3><ul>${block.prerequisites.map((goal) => `<li>${md(goal)}</li>`).join("")}</ul>` : ""}</div></section>`;
}

export function renderHeadingHtml(
  block: Extract<EditorialBlock, { kind: "heading" }>,
  resources: RenderResources,
  stage: EditorialStage,
): string {
  if (block.afterLecture)
    return `<h4 class="tb-lecture-general">${esc(block.title)}</h4>`;
  if (block.lectureLesson)
    return `<h2 class="tb-lecture-lesson">${label(block.title)}</h2>`;
  if (stage === "unit") return unitHeading(block, resources);
  const heading = block as EditorialBlock & {
    subtitle?: string;
    stageNumber?: string | number;
  };
  const meta = EDITORIAL_STAGES[stage];
  const rawNumber = heading.stageNumber ?? meta.number;
  const number = rawNumber === "" ? "" : String(rawNumber).padStart(2, "0");
  const sourceKind = block.semantic?.source?.kind;
  const progress =
    sourceKind && sourceKind !== "fullmaster"
      ? [
          "answers",
          "opening",
          "toc",
          "guide",
          "studyplan",
          "conceptindex",
          "typeindex",
        ].includes(sourceKind)
        ? ""
        : progressHtml(
            stage,
            undefined,
            undefined,
            sourceProgressTab(block, stage),
          )
      : progressHtml(stage, block.progressSteps, block.semantic?.activity);
  const qr = block.lectureQrUrl
    ? qrHtml(resources, block.id, block.lectureQrUrl, "강의 보기", "lesson")
    : "";
  return `<section class="tb-stage-heading"><header class="tb-stage-head${qr ? " tb-stage-head-lecture-qr" : ""}"><div class="tb-kicker">${esc(sourceStageLabel(block, stage))}</div><h2 class="tb-section-heading">${esc(block.title)}</h2>${block.continuedPage ? '<small class="tb-continuation-label" data-continuation>계속</small>' : ""}<p class="tb-stage-subtitle">${esc(heading.subtitle ?? meta.subtitle)}</p>${number.trim() ? `<span class="tb-stage-number" aria-hidden="true">${esc(number)}</span>` : ""}${qr}${stage === "rest" ? `<figure class="tb-rest-sprout">${editorialImage(resources, "learning-sprout.png", "책에서 자라는 배움의 새싹")}</figure>` : ""}</header>${progress}</section>`;
}

export function renderInlineHeadingHtml(
  block: Extract<RenderBlock, { kind: "heading" }>,
  pageStage?: EditorialStage,
): string {
  const activity = block.semantic?.activity;
  const instruction =
    activity === "conceptStudy" ||
    activity === "clozeRecall" ||
    activity === "sentenceRecall"
      ? block.subtitle
      : block.semantic?.subtitle;
  const stage = block.editorialStage;
  const stageLabel =
    stage && stage !== pageStage
      ? `<small data-inline-stage="${stage}" style="margin-left:3mm;font-size:7.5pt;color:var(--tb-accent)">${esc(EDITORIAL_STAGES[stage].label)}</small>`
      : "";
  return `<section class="tb-inline-heading${stage ? ` tb-stage-${stage}` : ""}"><h3 style="margin:0;box-sizing:border-box;min-height:8mm;padding-left:3mm;font:700 12pt/7mm TextbookPretendard;color:var(--tb-dark);border-left:1.25pt solid var(--tb-accent)">${esc(block.title)}${stageLabel}</h3>${instruction ? `<p style="margin:1mm 0 0;font-size:8.5pt;line-height:1.5">${esc(instruction)}</p>` : ""}</section>`;
}

function unitHeading(
  block: EditorialBlock & { title: string },
  resources: RenderResources,
): string {
  const number = String(editorialUnitNumber(block)).padStart(2, "0");
  return `<section class="tb-unit-heading"><div class="tb-unit-number"><small>UNIT</small><b>${number}</b></div><h2 class="tb-unit-title">${esc(block.title)}</h2><p class="tb-unit-question">이번 단원에서 무엇을 배우게 될까?</p><figure class="tb-unit-art">${editorialImage(resources, editorialUnitAsset(block), "종이와 유리 조형으로 표현한 수학 단원 삽화")}</figure><div class="tb-unit-key"><i aria-hidden="true"></i>개념을 읽고, 풀이를 설명하다</div></section>`;
}

/** 앞표지가 읽는 것만 — 표지 펼침(`binding/spread.ts`)이 발행 모델 없이 같은 표지를 그린다 */
export type CoverRenderModel = Pick<
  TextbookRenderModel,
  "title" | "variant"
> & {
  config: Pick<
    TextbookRenderModel["config"],
    "schoolLevel" | "displayCode" | "grade" | "semester" | "volume" | "academy"
  >;
};

export function renderCoverHtml(
  page: Pick<TextbookPage, "physicalPageIndex">,
  model: CoverRenderModel,
  resources: RenderResources,
): string {
  const school = {
    elementary: "초등수학",
    middle: "중등수학",
    high: "고등수학",
  }[model.config.schoolLevel];
  const titleSize =
    model.title.length <= 7
      ? 68
      : model.title.length <= 18
        ? 40
        : model.title.length <= 40
          ? 30
          : 22;
  const codeSize = model.config.displayCode.length > 12 ? 24 : 45;
  const edition =
    model.variant === "teacher"
      ? '<p class="tb-cover-edition tb-cover-teacher">교사용</p>'
      : model.variant === "answers"
        ? '<p class="tb-cover-edition">정답과 해설</p>'
        : "";
  const academy = textbookAcademyOf(model.config);
  const latinLine = academyLatinLine(academy);
  // 영문이 없으면 빈 자리표 — 학교급 글은 오른쪽에, 줄 높이는 그대로
  const top = latinLine ? esc(latinLine) : '<i aria-hidden="true">&nbsp;</i>';
  return `<article class="tb-paper tb-cover" data-textbook-page="${page.physicalPageIndex}" style="--tb-cover-title-size:${titleSize}pt;--tb-cover-code-size:${codeSize}pt"><div class="tb-cover-top">${top}<span>${school}</span></div><div class="tb-cover-title"><p>${esc(academy.name)}</p><h1>${esc(model.title)}</h1><div class="tb-cover-code">${esc(model.config.displayCode)}</div><p class="tb-cover-sub">${model.config.grade}학년 · ${model.config.semester}학기 · ${model.config.volume}권</p>${edition}</div><figure class="tb-cover-art">${editorialImage(resources, "cover.png", "종이와 유리 재질의 수학 조형 정원")}</figure><div class="tb-cover-equations"><span>개념 · 유형 · 설명</span><i aria-hidden="true"></i><span>${esc(model.config.displayCode)}</span></div><div class="tb-cover-bottom"><span>개념을 읽고, 풀이를 설명하다</span><b>${esc(academy.latin ?? "")}</b></div></article>`;
}
