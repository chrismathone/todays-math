/**
 * 교재 지면의 학원 이름 — **읽는 곳은 이 파일 하나다**(2026-12-21 · Wire B · Hi-fi H3).
 *
 * 지면의 열한 자리(앞표지 · 정답과 해설 표지 · 머리말 · 꼬리말 · 워터마크 둘 · 책등 · 뒷표지 · 제본소 창 견본)가
 * 다 이 파일의 값을 쓴다. 두 글자(한글 기본 이름 · 영문 기본 표지)가 이 파일 밖에 박히면
 * `textbookAcademyName.test.ts` 의 전수 시험이 운다.
 *
 * - 판본: 설정의 `academy` 키(만든 때의 이름을 얼린다). 키가 없으면 기본 이름 — 이번 배포 전의 판본 전부.
 * - 지점: «교재 표지» 탭에 적은 값 → 없으면 지점 이름 · 영문 없음. 지점 없는 계정은 기본 이름.
 * - 기본 이름이면 판본에 키를 적지 않는다 — 지금 지면 · 설정과 바이트까지 같고 옛 배포판도 읽는다.
 *
 * 계획: docs/planning/tracks/reports/textbook-academy-name-impl-20261221.md
 */
import {
  normalizeAcademyName,
  TEXTBOOK_ACADEMY_NAME_MAX,
  type TextbookAcademyConfig,
} from "@/contracts/textbookAcademy.contract";

export interface TextbookAcademy {
  readonly name: string;
  /** 영문 표지 — null 이면 영문 줄(앞표지 맨 위 · 맨 아래 · 꼬리말 · 워터마크 · 뒷표지 위아래)을 뺀다. */
  readonly latin: string | null;
}

export const DEFAULT_TEXTBOOK_ACADEMY: TextbookAcademy = Object.freeze({
  name: "인재원 수학",
  latin: "INJAEWON",
});

/** 앞표지 · 정답과 해설 표지 · 뒷표지 맨 위 줄의 영문 뒤에 붙는 말. */
const LATIN_LINE_SUFFIX = "MATHEMATICS";

export const isDefaultAcademy = (academy: TextbookAcademy): boolean =>
  academy.name === DEFAULT_TEXTBOOK_ACADEMY.name &&
  academy.latin === DEFAULT_TEXTBOOK_ACADEMY.latin;

/** 판본(설정 · 교환 설정 · 표지 펼침 필드)에서 — 키가 없으면 기본 이름. */
export function textbookAcademyOf(
  source:
    { readonly academy?: TextbookAcademyConfig | undefined } | null | undefined,
): TextbookAcademy {
  const academy = source?.academy;
  return academy
    ? { name: academy.name, latin: academy.latin }
    : DEFAULT_TEXTBOOK_ACADEMY;
}

/** 판본 설정에 펼쳐 넣을 꼴 — 기본 이름이면 `{}`(키를 적지 않는다). */
export function academyConfigEntry(academy: TextbookAcademy): {
  academy?: TextbookAcademyConfig;
} {
  return isDefaultAcademy(academy)
    ? {}
    : { academy: { name: academy.name, latin: academy.latin } };
}

export interface BranchAcademySource {
  readonly name: string;
  readonly textbookAcademyName: string | null;
  readonly textbookAcademyLatin: string | null;
}

/**
 * 지점에서 — 지점 없는 계정(최고관리자)은 기본 이름, 적은 값이 있으면 그것,
 * 없으면 지점 이름(앞 20자) · 영문 없음.
 */
export function branchTextbookAcademy(
  branch: BranchAcademySource | null,
): TextbookAcademy {
  if (!branch) return DEFAULT_TEXTBOOK_ACADEMY;
  if (branch.textbookAcademyName)
    return {
      name: branch.textbookAcademyName,
      latin: branch.textbookAcademyLatin || null,
    };
  const name = Array.from(normalizeAcademyName(branch.name))
    .slice(0, TEXTBOOK_ACADEMY_NAME_MAX)
    .join("")
    .trim();
  return { name: name || DEFAULT_TEXTBOOK_ACADEMY.name, latin: null };
}

/** 맨 위 줄 «○○ MATHEMATICS» — 영문이 없으면 null. */
export const academyLatinLine = (academy: TextbookAcademy): string | null =>
  academy.latin ? `${academy.latin} ${LATIN_LINE_SUFFIX}` : null;

/**
 * Noto Sans KR 700(교재 지면 글꼴 `TextbookPretendard` 의 굵은 꼴)의 advance(em) — 영문 표지에 쓰는 글자만.
 * 시험이 글꼴 파일의 hmtx 를 읽어 이 표와 견준다.
 */
export const ACADEMY_LATIN_ADVANCE_EM: Readonly<Record<string, number>> =
  Object.freeze({
    A: 0.641,
    B: 0.681,
    C: 0.656,
    D: 0.714,
    E: 0.615,
    F: 0.585,
    G: 0.717,
    H: 0.757,
    I: 0.33,
    J: 0.568,
    K: 0.686,
    L: 0.578,
    M: 0.853,
    N: 0.749,
    O: 0.77,
    P: 0.667,
    Q: 0.77,
    R: 0.682,
    S: 0.624,
    T: 0.625,
    U: 0.748,
    V: 0.619,
    W: 0.915,
    X: 0.627,
    Y: 0.58,
    Z: 0.613,
    "0": 0.59,
    "1": 0.59,
    "2": 0.59,
    "3": 0.59,
    "4": 0.59,
    "5": 0.59,
    "6": 0.59,
    "7": 0.59,
    "8": 0.59,
    "9": 0.59,
    " ": 0.227,
  });

/** 워터마크의 기본 글 크기 · 자간 — `sourceActivityCss.ts` · `bankActivities.ts` 의 규칙과 같은 값. */
export const ACADEMY_MARK_FONT_PT = 38;
export const ACADEMY_MARK_TRACKING_PX = 5;

const cssString = (text: string) =>
  `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** CSS 규칙의 대체값(변수가 없을 때) — 기본 영문 표지. */
export const ACADEMY_MARK_CSS_FALLBACK = cssString(
  DEFAULT_TEXTBOOK_ACADEMY.latin!,
);

/**
 * 쪽 `<article>` 의 style 에 다는 워터마크 변수. 기본 이름이면 빈 글(지금 지면과 같은 바이트).
 *
 * 크기 = min(38pt, (칸 안쪽 폭 − 글자 수 × 자간) ÷ advance 합) — 칸(`.recall-area` · `.tb-bank-recall-canvas`)을
 * 크기 질의 칸으로 두어 `100cqi` 가 칸 안쪽 폭이다. 영문 16자 W · M 도 칸 안에 든다.
 */
export function academyMarkStyle(academy: TextbookAcademy): string {
  if (isDefaultAcademy(academy)) return "";
  if (!academy.latin) return "--tb-academy-mark:none";
  const letters = Array.from(academy.latin);
  const advance = letters.reduce(
    (sum, letter) =>
      sum +
      (ACADEMY_LATIN_ADVANCE_EM[letter] ?? ACADEMY_LATIN_ADVANCE_EM.W ?? 1),
    0,
  );
  const em = Number(advance.toFixed(4));
  const tracking = letters.length * ACADEMY_MARK_TRACKING_PX;
  return [
    `--tb-academy-mark:${cssString(academy.latin)}`,
    `--tb-academy-mark-size:min(${ACADEMY_MARK_FONT_PT}pt, calc((100cqi - ${tracking}px) / ${em}))`,
    "--tb-academy-container:inline-size",
  ].join(";");
}
