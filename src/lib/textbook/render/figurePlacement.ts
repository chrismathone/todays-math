import { displayWidth } from "@/lib/math/displayWidth";
import { BODY_CHOICE_CLASS } from "@/lib/math/circledNumber";
import { ANSWER_CASE_COLUMN_GAP_MM } from "./answerLayout";

/**
 * 교재 그림의 **자리**와 **뺄 문항** 판정 — 원장님 2026-12-17.
 *
 * - «너무 큰 그림은 억지로 넣지 마»: 그림은 줄여서 맞추지 않는다. 폭은 늘 기준 라벨 높이
 *   (`FIGURE_LABEL_CAP_MM` — 3번 J20505-A74-001 의 대문자 2.46mm)에 맞춘 폭이다(`figureWidth.ts`).
 *   그 폭이 칸 글 폭을 넘거나 문항이 세로 두 칸에도 안 들면 그 문항은 교재에서 뺀다(`textbookFigureExclusion` — 학습지 · 시험지는 그대로).
 *   🔴 이 판정은 **아직 제품의 교재 문항 고르기에 배선돼 있지 않다**(`scripts/qa` 의 전수 도구만 쓴다 — 배선은 따로 맡긴다).
 *   그때까지 폭이 칸을 넘는 그림은 칸 폭으로 줄어 찍힌다(`<img>` 의 `max-width:100%`).
 * - «문제는 그대로 유지하고 보기 우측에만 그림»: 객관식 그림 자리 차례는
 *   ① 발문은 칸 전체 폭 · 그림은 보기 목록 오른쪽(가장 긴 보기 + 사이 + 그림 ≤ 그 판의 실제 글 폭) → ③ 발문 아래.
 *   주관식은 늘 아래. 옛 ② «발문 · 보기 오른쪽 40mm 열»은 걷었다(독립 검수 12-17 — 발문 폭을 바꾸고, 문항 QR 이 있는
 *   운영 판 반 단에서는 글 칸이 16mm 로 짓눌려 발문 + 보기가 180mm 로 늘었다).
 *
 * 🔴 자리는 **계산으로** 정한다 — CSS 줄 넘김에 맡기지 않는다. 칸 배치의 등급 재기(slot-v6)와 지면이 같은 답을 내야 해서
 * 렌더러(`blocks/problem.ts`)와 칸 판이 이 함수 · 상수를 같이 쓴다. 여기 값을 바꾸면 두 쪽이 같이 바뀐다.
 * 순수 함수 — 서버 전용 · DOM 의존 없음.
 */

/** 칸 글 폭(mm) — 칸 배치 Hi-fi(원장님 B안 4등분)의 한 칸 글 폭 */
export const TEXTBOOK_SLOT_TEXT_MM = 81;
/** 칸 높이(mm) — 머리 한 줄 기준. 문항은 세로 두 칸까지 */
export const TEXTBOOK_SLOT_HEIGHT_MM = 118;
export const TEXTBOOK_SLOT_MAX_ROWS = 2;
/** 보기 글과 오른쪽 그림 사이(mm) */
export const TEXTBOOK_FIGURE_GAP_MM = 3;

/** 옛 쪽 흐름 판의 문항 QR 열(mm) — `.tb-qr` 폭 24 + 왼쪽 사이 3. 본문 옆을 차지한다 */
export const TEXTBOOK_QR_COLUMN_MM = 27;

/**
 * 블록 안의 틀(재검수 12-17) — 발문 칸은 단 폭에서 이것들을 뺀 폭이다. 값은 CSS 와 짝이다(`textbookFigurePlacement.test.ts` 가
 * CSS 글에서 읽어 견준다 — CSS 를 바꾸면 운다).
 * 대표예제 틀의 좌우 안쪽 여백(mm) — `editorialCss.ts` `.tb-problem-worked{…padding:3mm 4mm}`.
 */
export const TEXTBOOK_WORKED_PADDING_X_MM = 4;
/** 묶음 대표예제(예제 · 확인 묶음의 예제)의 좌우 여백 — `recoveryFrameCss.ts` `.tb-recovery .tb-problem[data-example-role="example"]{padding:3mm 3.8mm}` */
export const TEXTBOOK_EXAMPLE_PAIR_PADDING_X_MM = 3.8;
/** 강의 뒤 문항의 번호 열과 본문 사이 — `lectureCheckCss.ts` `.tb-after-lecture .tb-problem{grid-template-columns:auto minmax(0,1fr);gap:0 2mm}` */
export const TEXTBOOK_AFTER_LECTURE_GAP_MM = 2;
/**
 * 강의 뒤 문항의 번호 열(mm) — auto 열이라 CSS 에 값이 없다(번호 16pt · 문항 유형 · 대표예제/확인문제 표지를 세로로 쌓는다).
 * Chromium 실측: 두 자리 번호 9.03 · 세 자리(«001») 9.36 · 대표예제 표지 11.57 → 넉넉히 12(실측 단정은 통합 시험).
 */
export const TEXTBOOK_AFTER_LECTURE_NUMBER_MM = 12;

export interface TextbookProblemFrame {
  /** 대표예제 틀 — `plain` 대표예제 · `pair` 예제 · 확인 묶음의 예제 · `none` 틀 없음 */
  worked: "none" | "plain" | "pair";
  /** 강의 뒤 일반 문항(번호 열 격자) */
  afterLecture: boolean;
  /** 정답 옆 배치(정답 지면) — 문항은 학생 단 폭 · 강의 뒤 격자는 풀린다 */
  answerBeside?: boolean;
}

/**
 * 자리 판단에 쓸 글 폭 — 판이 주면 그 값(칸 판 `.slot.v1` 은 QR 이 열을 차지하지 않아 81 · 리드 2026-12-17)에서 틀만 뺀다.
 * 안 주면 옛 판의 꼴: 그 문항이 놓인 **단 폭**(`columnWidthMm` — 운영 판 반 단 86 · 전체 폭 179)에서 틀(대표예제 여백 ·
 * 강의 뒤 번호 열)과 문항 QR 열(27)을 뺀다 — 반 단에 QR 이 있으면 일반 59 · 대표예제 51 · 강의 뒤 45.
 * 정답 옆 배치는 여백을 뺀 블록을 두 단으로 나눈 한 단이다. 단 폭을 모르면 칸 글 폭 81 에서 뺀다(QR 이 있으면 54).
 */
export function textbookFigureTextWidthMm(input: {
  hasQr: boolean;
  layoutTextWidthMm?: number;
  columnWidthMm?: number;
  frame?: TextbookProblemFrame;
}): number {
  const frame = input.frame ?? { worked: "none", afterLecture: false };
  const padding =
    2 *
    (frame.worked === "plain"
      ? TEXTBOOK_WORKED_PADDING_X_MM
      : frame.worked === "pair"
        ? TEXTBOOK_EXAMPLE_PAIR_PADDING_X_MM
        : 0);
  const numberColumn =
    frame.afterLecture && !frame.answerBeside
      ? TEXTBOOK_AFTER_LECTURE_NUMBER_MM + TEXTBOOK_AFTER_LECTURE_GAP_MM
      : 0;
  if (input.layoutTextWidthMm !== undefined)
    return input.layoutTextWidthMm - padding - numberColumn;
  const column = input.columnWidthMm ?? TEXTBOOK_SLOT_TEXT_MM;
  const question =
    frame.answerBeside && input.columnWidthMm !== undefined
      ? (column - padding - ANSWER_CASE_COLUMN_GAP_MM) / 2
      : column - padding;
  return question - numberColumn - (input.hasQr ? TEXTBOOK_QR_COLUMN_MM : 0);
}

export type TextbookFigurePlace = "choices-right" | "below";

export interface TextbookFigurePlaceInput {
  /** 객관식만 오른쪽 자리 후보다 */
  multipleChoice: boolean;
  /** 그림의 인쇄 폭(mm). 모르면 null → 아래(오늘 그대로) */
  figureWidthMm: number | null;
  /** 가장 긴 보기 줄의 폭(mm). 보기 줄을 발문과 가를 수 없으면 null → ① 을 건너뛴다 */
  longestChoiceMm: number | null;
  /** 글 폭(mm). 기본은 칸 글 폭 */
  textWidthMm?: number;
}

/** 객관식 그림 자리 — ① 보기 오른쪽 → ③ 아래. 그림 폭은 어느 자리에서도 줄이지 않는다. */
export function textbookFigurePlace(
  input: TextbookFigurePlaceInput,
): TextbookFigurePlace {
  const width = input.figureWidthMm;
  if (!input.multipleChoice || width === null || !(width > 0)) return "below";
  const text = input.textWidthMm ?? TEXTBOOK_SLOT_TEXT_MM;
  if (
    input.longestChoiceMm !== null &&
    input.longestChoiceMm + TEXTBOOK_FIGURE_GAP_MM + width <= text + 1e-9
  )
    return "choices-right";
  return "below";
}

export type TextbookFigureExclusion = "폭 초과" | "두 칸 초과";

/**
 * 교재에서 뺄 문항인가 — 그림을 줄이지 않으니 안 들어가면 뺀다.
 * `problemHeightMm` 은 칸 판이 잰 문항 높이(모르면 null — 폭만 본다).
 */
export function textbookFigureExclusion(input: {
  figureWidthMm: number;
  problemHeightMm: number | null;
  textWidthMm?: number;
}): TextbookFigureExclusion | null {
  const text = input.textWidthMm ?? TEXTBOOK_SLOT_TEXT_MM;
  if (input.figureWidthMm > text + 1e-9) return "폭 초과";
  if (
    input.problemHeightMm !== null &&
    input.problemHeightMm >
      TEXTBOOK_SLOT_HEIGHT_MM * TEXTBOOK_SLOT_MAX_ROWS + 1e-9
  )
    return "두 칸 초과";
  return null;
}

const CHOICE_LINE = new RegExp(`^[ \\t]*[${BODY_CHOICE_CLASS}]`);

/**
 * 발문 마크다운을 «발문 · 보기 줄»로 가른다 — 첫 보기 줄(원문자로 시작)부터 끝까지가 **모두** 보기 줄일 때만.
 * 보기 뒤에 글이 더 있거나, 발문이 원문자로 시작하거나, 보기 줄이 없으면 null(① 자리를 쓰지 않는다).
 */
export function splitTextbookChoiceLines(
  content: string,
): { prompt: string; choices: string[] } | null {
  const lines = content.split("\n");
  const first = lines.findIndex((line) => CHOICE_LINE.test(line));
  if (first <= 0) return null;
  const tail = lines.slice(first).filter((line) => line.trim() !== "");
  if (!tail.every((line) => CHOICE_LINE.test(line))) return null;
  const prompt = lines.slice(0, first).join("\n").replace(/\s+$/, "");
  if (prompt.trim() === "") return null;
  return { prompt, choices: tail.map((line) => line.trim()) };
}

/**
 * 보기 줄 하나의 지면 폭 어림(mm) — 표시 폭(`displayWidth` · 한글 2 · 반각 1) × 한 칸 폭.
 * 원문자 ①~⑮ 는 표시 폭 함수가 반각으로 세지만 지면에서는 전각이라 한 칸을 더한다.
 * 한 칸 폭은 교재 글꼴로 보기 줄 2,000개(객관식 엔진 문항 400)를 Chromium 에서 재어 정했다
 * (`scripts/qa/textbook-figure-size/samples.ts` → `choice-calibration.json`): 1.75mm 로 두었을 때
 * 실제 ÷ 어림이 p10 1.05 · 중앙 1.11 · p90 1.18 · p99 1.29 — 그래서 1.75 × 1.29 ≈ 2.27(넉넉한 쪽).
 * 어림이 모자라도 보기 줄은 제 칸 안에서 접힐 뿐 그림 위로 넘지 않는다(글 칸 `min-width:0`).
 */
export const TEXTBOOK_CHOICE_UNIT_MM = 2.27;
export function textbookChoiceLineWidthMm(line: string): number {
  const marks =
    line.match(new RegExp(`[${BODY_CHOICE_CLASS}]`, "g"))?.length ?? 0;
  return (displayWidth(line) + marks) * TEXTBOOK_CHOICE_UNIT_MM;
}
