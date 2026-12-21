/**
 * 제본소용 표지 펼침 — 뒷표지 | 책등 | 앞표지 한 장(재단 여백 포함).
 *
 * 화면의 미리보기(«제본소 파일» 창)와 서버의 PDF(`bundle.server.ts`)가 이 파일의 함수를 같이 쓴다 — 그래서 `server-only` 가 아니다.
 * 앞표지는 지금 표지 함수(`renderCoverHtml` · `renderSolutionsCoverHtml`)를 그대로 부른다 — 발행본을 다시 조판하지 않는다.
 * 원장님 결정(2026-12-21 · Hi-fi H1 확정판): 책등 꼴 넷 · 눕힌 글 / 세운 글 · 뒷표지 항목 켜고 끄기 · 5mm 미만은 글자 없음.
 */
import type { TextbookAcademyConfig } from "@/contracts/textbookAcademy.contract";
import type {
  BindingEdition,
  BindingSpineStyle,
  BindingTextDirection,
  TextbookBindingSettings,
} from "@/contracts/textbookBinding.contract";
import { academyLatinLine, textbookAcademyOf } from "../academy";
import { escapeHtml as esc } from "../render/markdown";
import { renderCoverHtml } from "../render/blocks/front";
import type { RenderResources } from "../render/blocks/shared";
import { TEXTBOOK_CSS } from "../render/html";
import { renderSolutionsCoverHtml } from "../render/solutions";
import { spineCarriesText, spreadGeometry } from "./geometry";
import { BINDING_SPEC } from "./spec";
import { verticalLengthEm, verticalTextHtml } from "./verticalText";

/** 표지 펼침이 읽는 교재 설정 — 화면은 판본 상세의 `config`, 서버는 `textbook_edition.config` 에서 */
export interface BindingCoverFields {
  title: string;
  displayCode: string;
  schoolLevel: "elementary" | "middle" | "high";
  grade: number;
  semester: 1 | 2;
  volume: number;
  /**
   * 판본 설정의 학원 이름(없으면 기본 이름 — `academy.ts`). 키는 꼭 적는다 —
   * 표지 펼침 필드를 짓는 곳이 판본의 이름을 빠뜨리면 다른 학원 이름이 찍힌다.
   */
  academy: TextbookAcademyConfig | undefined;
}

/** 앞표지와 같은 글자(`render/blocks/front.ts`) — 학원 이름은 판본의 것(`academy.ts`) */
const SLOGAN = "개념을 읽고, 풀이를 설명하다";
/** 앞표지 색(`render/editorialCss.ts` 의 `.tb-cover`) — 사용자 지면 색은 표지에 닿지 않는다 */
const COLOR = {
  bg: "#073f3b",
  lime: "#d6ed75",
  ink: "#f7f5e9",
  soft: "#dceac0",
  brick: "#8a3b12",
  white: "#ffffff",
} as const;
/** 판 색 띠 — [바탕, 글] */
const EDITION_BAND: Record<BindingEdition, readonly [string, string]> = {
  student: [COLOR.lime, COLOR.bg],
  teacher: [COLOR.brick, COLOR.white],
  solutions: [COLOR.soft, COLOR.bg],
};
export const BINDING_EDITION_LABEL: Record<BindingEdition, string> = {
  student: "학생용",
  teacher: "교사용",
  solutions: "정답과 해설",
};

/** 내려받는 묶음의 이름 — 파일 이름에 못 쓰는 글자는 빈칸으로 */
export function bindingZipName(
  displayCode: string,
  edition: BindingEdition,
): string {
  const code = displayCode
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${code} ${BINDING_EDITION_LABEL[edition]} 제본소 묶음.zip`;
}

const mm = (value: number) => String(Math.round(value * 100) / 100);
const floor2 = (value: number) => Math.floor(value * 100) / 100;
const gradeTerm = (cover: BindingCoverFields) =>
  `${cover.grade}학년 · ${cover.semester}학기 · ${cover.volume}권`;

/** 책등의 제목 — 교사용은 제목 뒤에 «· 교사용»(원장님 2026-12-21), 정답과 해설도 같은 꼴 */
export function bindingSpineTitle(
  cover: BindingCoverFields,
  edition: BindingEdition,
): string {
  return edition === "student"
    ? cover.title
    : `${cover.title} · ${BINDING_EDITION_LABEL[edition]}`;
}

const BLEED = BINDING_SPEC.bleedMm;
/** 책등 안 꼴의 고정 높이(mm) — 시안 H1 그대로 */
const BAND_MM = 42;
const VOLUME_BAND_MM = 30;
const EDGE_MM = 16;
/** 늘어나는 빈자리의 최소 — 제목 길이를 정할 때 남겨 둔다 */
const MIN_GROW_MM = 12;

/** `part` 가 null 이면 띠 안의 글 — 꼴의 차례 표지를 달지 않는다 */
function vText(
  part: string | null,
  text: string,
  sizeMm: number,
  color: string,
  direction: BindingTextDirection,
  weight = 700,
): string {
  const mark = part ? ` data-bind-part="${part}"` : "";
  return `<span class="tb-bind-v"${mark} data-dir="${direction}" style="font-size:${mm(sizeMm)}mm;color:${color};font-weight:${weight}">${verticalTextHtml(text, direction)}</span>`;
}
const space = (heightMm: number) =>
  `<i class="tb-bind-space" style="height:${mm(heightMm)}mm"></i>`;
const GROW = '<i class="tb-bind-grow"></i>';

/** 띠 — 책등의 맨 위 · 맨 아래에 닿으면 재단 여백까지 칠한다(재단이 밀려도 흰 줄 · 바탕색 줄이 남지 않게) */
function band(
  part: string,
  heightMm: number,
  background: string,
  edge: "top" | "bottom",
  inner: string,
  extraClass = "",
): string {
  const bleed =
    edge === "top"
      ? `margin-top:-${BLEED}mm;padding-top:${BLEED}mm`
      : `margin-bottom:-${BLEED}mm;padding-bottom:${BLEED}mm`;
  return `<div class="tb-bind-band${extraClass}" data-bind-part="${part}" style="height:${mm(heightMm + BLEED)}mm;${bleed};background:${background}">${inner}</div>`;
}

/** 글줄이 `budgetMm` 안에 들도록 — 책등 폭에서 정한 최대 크기와 견줘 작은 쪽 */
function fit(
  text: string,
  direction: BindingTextDirection,
  maxMm: number,
  budgetMm: number,
): number {
  const length = verticalLengthEm(text, direction);
  return floor2(Math.min(maxMm, length > 0 ? budgetMm / length : maxMm));
}

export interface BindingSpineInput {
  cover: BindingCoverFields;
  edition: BindingEdition;
  spineMm: number;
  style: BindingSpineStyle;
  direction: BindingTextDirection;
  /** 펼침 안에 놓을 때 왼쪽 자리(mm) */
  leftMm?: number;
}

/** 책등 하나 — 폭 = 책등, 높이 = 297 + 재단 여백 위아래 */
export function bindingSpineHtml(input: BindingSpineInput): string {
  const { cover, edition, spineMm: S, style, direction } = input;
  const text = spineCarriesText(S);
  const up = direction === "upright";
  const titleMax = up ? Math.min(S * 0.52, 6.6) : Math.min(S * 0.46, 7);
  const subMax = up ? Math.min(S * 0.3, 3.4) : Math.min(S * 0.27, 3.2);
  const sub = (value: string) => fit(value, direction, subMax, 80);
  const len = (value: string, size: number) =>
    verticalLengthEm(value, direction) * size;
  const title = bindingSpineTitle(cover, edition);
  const academyName = textbookAcademyOf(cover).name;
  const academySize = sub(academyName);
  const academyLen = len(academyName, academySize);
  let inner = "";
  let pad = "";
  if (style === "band") {
    const [bg, fg] = EDITION_BAND[edition];
    const codeSize = fit(
      cover.displayCode,
      direction,
      subMax * 1.15,
      BAND_MM - 6,
    );
    const titleSize = fit(
      title,
      direction,
      titleMax,
      297 - EDGE_MM - BAND_MM - 10 - academyLen - MIN_GROW_MM,
    );
    pad = `padding-bottom:${EDGE_MM}mm`;
    inner =
      band(
        "band",
        BAND_MM,
        bg,
        "top",
        text ? vText(null, cover.displayCode, codeSize, fg, direction) : "",
      ) +
      (text
        ? space(10) +
          vText("title", title, titleSize, COLOR.ink, direction) +
          GROW +
          vText("academy", academyName, academySize, COLOR.soft, direction, 600)
        : "");
  } else if (style === "title") {
    if (text) {
      const codeSize = sub(cover.displayCode);
      const titleSize = fit(
        title,
        direction,
        titleMax,
        297 - 2 * 18 - len(cover.displayCode, codeSize) - MIN_GROW_MM,
      );
      pad = "padding:18mm 0";
      inner =
        vText("title", title, titleSize, COLOR.ink, direction) +
        GROW +
        vText("code", cover.displayCode, codeSize, COLOR.soft, direction, 600);
    }
  } else if (style === "academy") {
    const bottom =
      edition === "teacher"
        ? band("teacher-band", BAND_MM, COLOR.brick, "bottom", "")
        : space(EDGE_MM);
    const gradeSize = sub(gradeTerm(cover));
    const titleSize = fit(
      title,
      direction,
      titleMax,
      297 -
        EDGE_MM -
        academyLen -
        9 -
        7 -
        len(gradeTerm(cover), gradeSize) -
        MIN_GROW_MM -
        (edition === "teacher" ? BAND_MM : EDGE_MM),
    );
    pad = `padding-top:${EDGE_MM}mm`;
    inner =
      (text
        ? vText("academy", academyName, academySize, COLOR.lime, direction) +
          space(9) +
          vText("title", title, titleSize, COLOR.ink, direction) +
          space(7) +
          vText(
            "grade-term",
            gradeTerm(cover),
            gradeSize,
            COLOR.soft,
            direction,
            500,
          )
        : "") +
      GROW +
      bottom;
  } else {
    const digits = String(cover.volume).length;
    const numberSize = floor2(
      Math.min(S * 0.6, 8.5, (S * 0.9) / (digits * 0.58)),
    );
    const titleSize = fit(
      title,
      direction,
      titleMax,
      297 - VOLUME_BAND_MM - 10 - MIN_GROW_MM - academyLen - EDGE_MM,
    );
    pad = `padding-bottom:${EDGE_MM}mm`;
    inner =
      band(
        "volume",
        VOLUME_BAND_MM,
        COLOR.lime,
        "top",
        text
          ? `<b style="font-size:${mm(numberSize)}mm;color:${COLOR.bg}">${cover.volume}</b><span style="font-size:${mm(subMax * 0.95)}mm;color:${COLOR.bg}">권</span>`
          : "",
        " tb-bind-volume",
      ) +
      (text
        ? space(10) +
          vText("title", title, titleSize, COLOR.ink, direction) +
          GROW +
          vText("academy", academyName, academySize, COLOR.soft, direction, 600)
        : "");
  }
  const place =
    input.leftMm === undefined ? "" : `left:${mm(input.leftMm)}mm;top:0;`;
  return `<div class="tb-bind-spine" data-bind-slot="spine" data-bind-style="${style}" style="${place}width:${mm(S)}mm;height:${mm(297 + 2 * BLEED)}mm"><div class="tb-bind-spine-in" style="${pad}">${inner}</div></div>`;
}

export interface BindingBackInput {
  cover: BindingCoverFields;
  edition: BindingEdition;
  back: TextbookBindingSettings["back"];
}

/** 뒷표지 맨 위 줄 — 영문이 없으면 줄 높이만 남긴다(앞표지와 같이 · 아래 글이 올라가지 않게) */
function backTopLine(academy: ReturnType<typeof textbookAcademyOf>): string {
  const line = academyLatinLine(academy);
  return line ? esc(line) : "&nbsp;";
}

/** 뒷표지 — 켠 항목만. 학원 이름을 끄면 위아래 영문 이름도 뺀다 */
export function bindingBackCoverHtml({
  cover,
  edition,
  back,
}: BindingBackInput): string {
  const on = back.items;
  const academy = textbookAcademyOf(cover);
  const contact = on.contact ? back.contact.trim() : "";
  const intro = on.intro ? back.intro.trim() : "";
  const meta = [
    on.code ? cover.displayCode : "",
    on.gradeTerm ? gradeTerm(cover) : "",
    on.edition ? BINDING_EDITION_LABEL[edition] : "",
  ].filter(Boolean);
  const info = [
    on.academy
      ? `<p class="tb-bind-academy" data-back-item="academy">${esc(academy.name)}</p>`
      : "",
    on.title
      ? `<p class="tb-bind-title" data-back-item="title">${esc(cover.title)}</p>`
      : "",
    meta.length
      ? `<p class="tb-bind-meta" data-back-item="meta">${esc(meta.join(" · "))}</p>`
      : "",
    contact
      ? `<p class="tb-bind-contact" data-back-item="contact">${esc(contact)}</p>`
      : "",
  ].join("");
  const code = on.barcode
    ? '<i class="tb-bind-barcode" data-back-item="barcode" aria-label="바코드 · QR 자리"></i>'
    : "";
  const row =
    info || code
      ? `<div class="tb-bind-back-row"><div class="tb-bind-back-info">${info}</div>${code}</div>`
      : "";
  return `<article class="tb-paper tb-cover tb-bind-back" data-bind-back><div class="tb-cover-top">${on.academy ? backTopLine(academy) : ""}<span></span></div>${intro ? `<p class="tb-bind-intro" data-back-item="intro">${esc(intro)}</p>` : ""}<i class="tb-bind-back-fill"></i>${row}<div class="tb-cover-bottom"><span>${SLOGAN}</span><b>${on.academy ? esc(academy.latin ?? "") : ""}</b></div></article>`;
}

/** 앞표지 — 발행한 표지와 같은 함수 */
export function bindingFrontCoverHtml(
  cover: BindingCoverFields,
  edition: BindingEdition,
  resources: RenderResources,
): string {
  if (edition === "solutions")
    return renderSolutionsCoverHtml(cover, resources);
  return renderCoverHtml(
    { physicalPageIndex: 1 },
    {
      title: cover.title,
      variant: edition,
      config: {
        schoolLevel: cover.schoolLevel,
        displayCode: cover.displayCode,
        grade: cover.grade,
        semester: cover.semester,
        volume: cover.volume,
        academy: cover.academy,
      },
    },
    resources,
  );
}

export interface BindingSpreadInput {
  cover: BindingCoverFields;
  edition: BindingEdition;
  spineMm: number;
  settings: Pick<TextbookBindingSettings, "style" | "direction" | "back">;
  resources: RenderResources;
}

/** 표지 펼침 한 장 — 바탕은 표지 색으로 재단 여백까지 칠한다 */
export function bindingSpreadHtml(input: BindingSpreadInput): string {
  const g = spreadGeometry(input.spineMm);
  const slot = (name: string, leftMm: number, html: string) =>
    `<div class="tb-bind-slot" data-bind-slot="${name}" style="left:${mm(leftMm)}mm;top:${mm(g.panelTopMm)}mm">${html}</div>`;
  return `<div class="tb-bind-spread" data-bind-edition="${input.edition}" style="width:${mm(g.widthMm)}mm;height:${mm(g.heightMm)}mm">${slot(
    "back",
    g.backLeftMm,
    bindingBackCoverHtml({
      cover: input.cover,
      edition: input.edition,
      back: input.settings.back,
    }),
  )}${bindingSpineHtml({
    cover: input.cover,
    edition: input.edition,
    spineMm: input.spineMm,
    style: input.settings.style,
    direction: input.settings.direction,
    leftMm: g.spineLeftMm,
  })}${slot(
    "front",
    g.frontLeftMm,
    bindingFrontCoverHtml(input.cover, input.edition, input.resources),
  )}</div>`;
}

/** 표지 펼침 CSS — 화면 미리보기와 PDF 가 같이 싣는다(지면 CSS `TEXTBOOK_CSS` 뒤에) */
export const TEXTBOOK_BINDING_CSS = `
.tb-bind-spread{position:relative;overflow:hidden;background:${COLOR.bg};-webkit-print-color-adjust:exact;print-color-adjust:exact}
.tb-bind-slot{position:absolute}
.tb-bind-slot>.tb-paper{break-after:auto;box-shadow:none}
.tb-bind-spine{position:relative;flex:none;overflow:hidden;background:${COLOR.bg};font-family:TextbookPretendard,sans-serif;font-synthesis:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.tb-bind-spread>.tb-bind-spine{position:absolute}
.tb-bind-spine-in{position:absolute;left:0;right:0;top:${BLEED}mm;height:297mm;box-sizing:border-box;display:flex;flex-direction:column;align-items:center}
.tb-bind-band{align-self:stretch;flex:none;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1mm}
.tb-bind-grow{display:block;flex:1}
.tb-bind-space{display:block;flex:none}
.tb-bind-v{display:block;flex:none;white-space:nowrap;writing-mode:vertical-rl;line-height:1;font-synthesis:none}
.tb-bind-v[data-dir=sideways]{text-orientation:sideways}
.tb-bind-v[data-dir=upright]{text-orientation:upright;letter-spacing:0}
.tb-bind-cell{display:inline-flex;writing-mode:horizontal-tb;width:1em;height:1em;line-height:1;justify-content:center;align-items:center;vertical-align:top}
.tb-bind-cell>span{display:inline-block;white-space:nowrap}
.tb-bind-side{text-orientation:sideways}
.tb-bind-gap{display:inline-block;inline-size:.3em;block-size:1px}
.tb-bind-volume b{font-weight:700;line-height:1}
.tb-bind-volume span{font-weight:700;line-height:1.2}
.tb-bind-back .tb-bind-intro{font-size:12pt;line-height:1.75;color:${COLOR.soft};margin:28mm 0 0;max-width:140mm;font-weight:400}
.tb-bind-back-fill{display:block;flex:1}
.tb-bind-back-row{display:flex;align-items:flex-end;justify-content:space-between;gap:8mm;border-top:.5pt solid #5b8066;padding-top:7mm}
.tb-bind-back-info{min-width:0}
.tb-bind-back .tb-bind-back-info p{margin:0}
.tb-bind-back .tb-bind-academy{font-size:16pt;line-height:1.4;color:${COLOR.lime};font-weight:700;margin-bottom:3mm}
.tb-bind-back .tb-bind-title{font-size:14pt;line-height:1.35;color:${COLOR.ink};font-weight:700;margin-bottom:2mm}
.tb-bind-back .tb-bind-meta{font-size:10pt;line-height:1.8;color:${COLOR.soft}}
.tb-bind-back .tb-bind-contact{font-size:9pt;line-height:1.6;color:${COLOR.soft};margin-top:2.5mm}
.tb-bind-barcode{display:block;flex:none;width:38mm;height:22mm;background:${COLOR.white}}
`;

/** PDF 로 찍을 문서 한 장 — 쪽 크기 = 펼침 크기. 자원은 조판기의 가로채기 출처(`https://textbook.invalid`)만 */
export function bindingSpreadDocument(
  input: BindingSpreadInput & { fontCss: string },
): { html: string; widthMm: number; heightMm: number } {
  if (/<\/style/i.test(input.fontCss)) throw new Error("Unsafe bundled CSS");
  const g = spreadGeometry(input.spineMm);
  const css = `${input.fontCss}\n${TEXTBOOK_CSS}\n${TEXTBOOK_BINDING_CSS}\n@page{size:${mm(g.widthMm)}mm ${mm(g.heightMm)}mm;margin:0}`;
  return {
    html: `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https://textbook.invalid; font-src data: https://textbook.invalid; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(input.cover.title)} 표지 펼침</title><style>${css}</style></head><body>${bindingSpreadHtml(input)}</body></html>`,
    widthMm: g.widthMm,
    heightMm: g.heightMm,
  };
}
