import { noteParagraphLines } from "../v2Note";

/**
 * 성적표 v2 1쪽 «소단원별 맞힌 수» 막대의 판정 — 지면(`ExamReportV2Paper`) · 분석(`analysis.ts`) · 시험이 이 한 곳을 쓴다.
 *
 * 1쪽은 (가) «오른쪽 긴 열»(원장님 2026-12-09): 왼쪽 58mm 에 난이도 막대와 «반 안에서» 띠,
 * 오른쪽 넓은 열에 소단원 막대 — 이름 칸 82mm(9.2pt 로 약 25em · 단원표에서 가장 긴 41자 이름이 한 줄).
 * 1쪽이 넘치면 소단원을 교육과정 차례로 **이어 묶어**(묶음마다 10개 이하) «첫 소단원 ~ 끝 소단원» 으로 보이고,
 * 소단원 하나하나는 뒷장 «소단원별 결과» 표에 싣는다(원장님 2026-12-09 (B) — 단원 이름을 지어내지 않는다).
 *
 * 기준 숫자는 Chromium 실측(한마디 4줄 꽉 참 · 반 평균 · 띠 켬 · 재시험 줄 없음)이다:
 * 촘촘 2단계에서 한 줄 막대 19개까지 1쪽에 들고 20개는 넘친다(막대 간격 4.03mm · 19개 뒤 여유 0.8mm).
 * 그래서 오른쪽 열 막대들의 높이를 **그 단계의 치수**(줄 높이 · 막대 사이)로 mm 로 세어 1쪽 몫과 견준다.
 */
/**
 * 이름 칸 폭(em) — 82.2mm ÷ (9.2pt = 3.2456mm) = 25.3em(막대 17mm). 41자 이름(실측 78.3mm = 24.1em)은 물론
 * 묶음 둘째 줄 «~ » + 41자도 한 줄(2026-12-09 — 묶음 이름 두 줄 고정 짜임).
 */
export const V2_UNIT_NAME_EM = 25.3;
/** 1쪽 오른쪽 열이 받는 한 줄 막대 수(실측 — 촘촘 2단계로 19개). */
export const V2_UNIT_BARS_MAX = 19;
/** 묶음 하나의 소단원 수 상한(원장님 2026-12-09). */
export const V2_UNIT_GROUP_MAX = 10;
/**
 * 줄 사이 단계마다의 치수(mm) — `v2Css.ts` 의 `.v2-units[data-v2-dense]` 와 같다.
 * 글줄 = 9.2pt(3.2456mm) × line-height, 막대 사이 = 행의 위아래 margin(이웃끼리 겹친다 — Chromium 실측 간격 4.03mm = 3.83 + .2).
 */
export const V2_UNIT_DENSE_MM = [
  { line: 3.2456 * 1.3, gap: 1.4 },
  { line: 3.2456 * 1.25, gap: 0.6 },
  { line: 3.2456 * 1.18, gap: 0.2 },
] as const;
/** 오른쪽 열 막대들이 받는 높이(mm) — 촘촘 2단계 한 줄 막대 19개 + 실측 여유의 반. */
export const V2_UNIT_BUDGET_MM =
  V2_UNIT_BARS_MAX * (V2_UNIT_DENSE_MM[2].line + V2_UNIT_DENSE_MM[2].gap) + 0.4;

export interface V2UnitBarsPlan {
  /** 막대를 묶음으로 보이나. */
  grouped: boolean;
  /** 묶음 하나의 소단원 수(묶지 않으면 1). */
  groupSize: number;
  /** 1쪽에 서는 막대 수. */
  bars: number;
  /** 줄 사이 단계 — 0 기본 · 1(7개부터) · 2(11개부터 · 묶으면 늘). 글자 크기는 그대로다. */
  dense: 0 | 1 | 2;
  /** 막대 이름의 글줄 수 합 — 이름이 꺾이면 막대 수보다 크다. */
  lines: number;
  /** 그 단계의 치수로 어림한 막대들의 높이(mm) — `V2_UNIT_BUDGET_MM` 과 견준다. */
  heightMm: number;
}

/**
 * 묶음의 이름 — 양 끝 소단원의 **두 줄 고정 짜임**: «첫 소단원» 한 줄 + «~ 끝 소단원» 한 줄(줄 첫머리에 ~).
 * 각 줄은 이름 칸 한 줄 안에 든다(41자 + «~ » 까지 — 이름 칸 폭이 그 몫이다). 하나뿐이면 그 이름 한 줄.
 */
export function v2UnitGroupName(
  first: string,
  last: string,
  units: number,
): string[] {
  return units > 1 ? [first, `~ ${last}`] : [first];
}

/** 차례를 지킨 채 `size` 개씩 이어 자른다. */
export function chunkInOrder<T>(rows: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

type BarName = string | readonly string[];
/** 막대 이름(한 줄 글 또는 줄 고정 짜임)의 글줄 수 합. */
const nameLines = (names: readonly BarName[]) =>
  names.reduce<number>(
    (sum, name) =>
      sum +
      (typeof name === "string" ? [name] : name).reduce(
        (n, line) => n + noteParagraphLines(line, V2_UNIT_NAME_EM),
        0,
      ),
    0,
  );
/** 그 단계의 치수로 센 막대들의 높이(mm) — 글줄 × 줄 높이 + 막대마다 사이 하나. */
const heightOf = (lines: number, bars: number, dense: 0 | 1 | 2) =>
  lines * V2_UNIT_DENSE_MM[dense].line + bars * V2_UNIT_DENSE_MM[dense].gap;
const fits = (mm: number) => mm <= V2_UNIT_BUDGET_MM + 1e-9;
const groupNames = (names: readonly string[], size: number) =>
  chunkInOrder(names, size).map((c) =>
    v2UnitGroupName(c[0], c[c.length - 1], c.length),
  );

/**
 * 소단원(또는 대단원) 이름들 — 교육과정 차례로 — 을 받아 1쪽에 어떻게 세울지 정한다.
 * 줄 사이 단계는 막대 수(7 · 11개부터)로 정하되 **꺾이는 이름이 하나라도 있으면 2단계**다.
 * 그 단계의 치수로 센 높이가 1쪽 몫 안이면 묶지 않는다. 아니면 묶음 크기를 2부터 키워 처음으로 드는 크기(막대가 가장 많은 쪽)를 고른다.
 * 10개씩 묶어도 안 서면 10개씩 묶는다 — 넘침 검사가 막는다(실측으로는 그런 시험이 없다).
 */
export function v2UnitBarsPlan(names: readonly string[]): V2UnitBarsPlan {
  const bars = names.length;
  const lines = nameLines(names);
  const dense: 0 | 1 | 2 = lines > bars || bars >= 11 ? 2 : bars >= 7 ? 1 : 0;
  const heightMm = heightOf(lines, bars, dense);
  if (bars <= V2_UNIT_BARS_MAX && fits(heightMm))
    return { grouped: false, groupSize: 1, bars, dense, lines, heightMm };
  // 묶음 이름(«첫» / «~ 끝»)은 두 줄이므로 묶었으면 늘 가장 촘촘한 단계.
  const plan = (size: number) => {
    const grouped = groupNames(names, size);
    const l = nameLines(grouped);
    return {
      grouped: true,
      groupSize: size,
      bars: grouped.length,
      dense: 2 as const,
      lines: l,
      heightMm: heightOf(l, grouped.length, 2),
    };
  };
  let size = 2;
  for (; size < V2_UNIT_GROUP_MAX; size++) if (fits(plan(size).heightMm)) break;
  return plan(size);
}
