/**
 * 중학 보강 4차 3차 — 중1-2 그림이 있는 나머지 (midP).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M1-124 | 상대도수 | 두 반의 상대도수 분포 그래프 — 누적 비율 · 학생 수 견줌 · 위쪽 비율 · 학생 수 / 넓이를 <보기>로 판별 |
 *
 * 그래프에서 읽는 값은 모두 눈금선(0.05 걸음) 위에 있다. 상대도수는 1/20 단위의 정수로 둔다.
 * 오답 조합 넷은 <보기> 하나를 이름 붙은 실수로 잘못 판단했을 때 나오는 조합이다.
 * 닮음 · 피타고라스 정리 · 연립방정식 · 부등식은 쓰지 않는다(3차 총괄 조건).
 */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { numFinal } from "../m1Stat";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, near, wrongs4 } from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────── M1-124 상대도수 ─────────────────────────

const JAMO = ["ㄱ", "ㄴ", "ㄷ", "ㄹ"] as const;

type RelTopic = {
  what: string;
  lo: number;
  w: number;
  axis: string;
  tex: (v: number) => string;
};
const REL_TOPICS: Record<string, RelTopic> = {
  수학: {
    what: "수학 점수",
    lo: 40,
    w: 10,
    axis: "(점)",
    tex: (v) => `$${v}$점`,
  },
  몸무게: {
    what: "몸무게",
    lo: 30,
    w: 10,
    axis: "(kg)",
    tex: (v) => `$${v}\\,\\mathrm{kg}$`,
  },
  // 축 글 «(m)» 은 엔진이 기울인다(fix-mid9a 2차) — 악력(kg)으로
  악력: {
    what: "악력",
    lo: 10,
    w: 5,
    axis: "(kg)",
    tex: (v) => `$${v}\\,\\mathrm{kg}$`,
  },
  독서: {
    what: "한 달 독서 시간",
    lo: 2,
    w: 2,
    axis: "(시간)",
    tex: (v) => `$${v}$시간`,
  },
};

/**
 * 상대도수는 1/20 단위 정수 a[i](합 20). `NA` · `NB` 가 있으면 «known», 없으면 «unknown».
 * cum — A반에서 cumAt 계급 이상인 학생의 비율을 cumP % 라 적는다.
 * cmp — cmpAt 계급의 학생 수가 A반이 B반보다 많다고 적는다.
 * dom — domAt 계급 이상인 학생의 비율이 B반이 A반보다 높다고 적는다.
 * last(known) — A반에서 lastAt 계급의 학생이 lastN 명이라 적는다. (unknown) — 두 그래프의 넓이가 같다.
 */
type RelRow = {
  tag: "known" | "unknown";
  topic: keyof typeof REL_TOPICS;
  A: readonly number[];
  B: readonly number[];
  NA?: number;
  NB?: number;
  cumAt: number;
  cumP: number;
  cmpAt: number;
  domAt: number;
  lastAt?: number;
  lastN?: number;
  /** unknown 꼴 ㄹ — 넓이가 «같다»(참) 또는 «A반이 더 넓다»(거짓) */
  area?: "same" | "wider";
  /**
   * 보기 다섯 — 조합을 줄마다 정한다(r10 검토). 짜임(한 개 · 두 개 · 세 개짜리의 수)만 보고
   * 정답 번호가 남지 않게, 정답의 크기와 번호가 한쪽으로 몰리지 않게 시험이 센다.
   */
  opts: readonly string[];
};

const sumFrom = (f: readonly number[], i: number) =>
  f.slice(i).reduce((s, v) => s + v, 0);
const dec = (twentieths: number) => {
  const v = twentieths * 5;
  if (v === 100) return "1";
  if (v === 0) return "0";
  return v % 10 === 0 ? `0.${v / 10}` : `0.${String(v).padStart(2, "0")}`;
};
const pct = (twentieths: number) => twentieths * 5;
const maskOf = (bits: readonly boolean[]) =>
  bits.reduce((m, b, i) => (b ? m | (1 << i) : m), 0);
const namesOf = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).join(", ");
const sizeOf = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).length;
/** 보기 다섯 — 줄마다 정한 조합(r10 검토). 다섯이 서로 다르고 정답이 꼭 한 번 든다 */
function fiveOf(opts: readonly string[], T: number): number[] {
  const five = opts.map((s) =>
    maskOf(
      JAMO.map((j) =>
        s
          .split(",")
          .map((x) => x.trim())
          .includes(j),
      ),
    ),
  );
  if (five.length !== 5 || new Set(five).size !== 5)
    throw new Error(`보기는 서로 다른 다섯 ${opts}`);
  if (five.filter((m) => m === T).length !== 1)
    throw new Error(`정답 ${namesOf(T)} 이 보기에 한 번 있어야 한다 ${opts}`);
  return five;
}

function relFrom(row: RelRow): Built {
  const t = REL_TOPICS[row.topic]!;
  const { A, B, tag } = row;
  if (A.length !== 5 || B.length !== 5) throw new Error("계급은 다섯");
  if (sumFrom(A, 0) !== 20 || sumFrom(B, 0) !== 20)
    throw new Error(`상대도수의 합이 1 이 아니다 ${A} ${B}`);
  // fix-mid9a 와 같은 규칙 — 같은 계급에서 두 반의 점이 겹치면 한 점이 가려진다
  if (A.some((v, i) => v === B[i]))
    throw new Error(`같은 계급에서 두 반의 상대도수가 같다 ${A} ${B}`);
  const known = tag === "known";
  if (known !== (row.NA !== undefined && row.NB !== undefined))
    throw new Error("known 꼴만 학생 수를 준다");
  const NA = row.NA ?? 0;
  const NB = row.NB ?? 0;
  if (known && (NA % 20 !== 0 || NB % 20 !== 0 || NA === NB))
    throw new Error("학생 수는 서로 다른 20 의 배수");
  const edge = (i: number) => t.lo + i * t.w;
  const band = (i: number) =>
    `${t.tex(edge(i))} 이상 ${t.tex(edge(i + 1))} 미만`;

  // ㄱ 누적 비율
  const cumTrue = pct(sumFrom(A, row.cumAt));
  const s1 = cumTrue === row.cumP;
  const s1m = pct(sumFrom(A, row.cumAt - 1)) === row.cumP;
  // ㄴ 한 계급의 학생 수 견줌
  const a2 = A[row.cmpAt]!;
  const b2 = B[row.cmpAt]!;
  const s2 = known ? (a2 * NA) / 20 > (b2 * NB) / 20 : false;
  const s2m = a2 > b2;
  // ㄷ 위쪽 비율 견줌
  const s3 = sumFrom(B, row.domAt) > sumFrom(A, row.domAt);
  const s3m = B[row.domAt]! > A[row.domAt]!;
  // ㄹ
  let s4: boolean;
  let s4m: boolean;
  if (known) {
    const a4 = A[row.lastAt!]!;
    s4 = (a4 * NA) / 20 === row.lastN;
    s4m = (a4 * NB) / 20 === row.lastN;
  } else {
    // 상대도수의 합이 1 이고 계급의 크기가 같으므로 넓이는 늘 같다
    s4 = row.area !== "wider";
    s4m = !s4;
  }
  const truth = [s1, s2, s3, s4];
  const T = maskOf(truth);
  const flips = [s1m, s2m, s3m, s4m].map((m, i) =>
    maskOf(truth.map((v, j) => (j === i ? m : v))),
  );
  flips.forEach((f, i) => {
    if (f === T) throw new Error(`${JAMO[i]} 의 실수가 판단을 안 바꾼다 ${A}`);
  });
  if (sizeOf(T) < 1 || sizeOf(T) > 3)
    throw new Error(`옳은 것이 하나에서 셋이 아니다 ${namesOf(T)}`);
  const names = [
    "누적할 때 경계 계급까지 더함",
    "학생 수를 상대도수로 견줌",
    "한 계급의 상대도수만 견줌",
    known
      ? "다른 반의 학생 수를 곱함"
      : "넓이가 학생 수나 모양에 따라 다르다고 봄",
  ];
  const named: Named[] = flips.map((v, i) => ({ name: names[i]!, v }));
  const five = fiveOf(row.opts, T);
  const at = five.indexOf(T);

  const who = t.what;
  const items = [
    `A반에서 ${jo(who, "이", "가")} ${t.tex(edge(row.cumAt))} 이상인 학생은 A반 전체의 $${row.cumP}\\%$이다.`,
    `${jo(who, "이", "가")} ${band(row.cmpAt)}인 학생 수는 A반이 B반보다 많다.`,
    `${jo(who, "이", "가")} ${t.tex(edge(row.domAt))} 이상인 학생의 비율은 B반이 A반보다 높다.`,
    known
      ? `A반에서 ${jo(who, "이", "가")} ${band(row.lastAt!)}인 학생은 $${row.lastN}$명이다.`
      : row.area === "wider"
        ? "A반의 그래프와 가로축으로 둘러싸인 부분의 넓이는 B반의 것보다 넓다."
        : "두 반의 그래프와 가로축으로 둘러싸인 부분의 넓이는 서로 같다.",
  ];
  const cumTerms = A.slice(row.cumAt).map(dec);
  const whyCum = `A반에서 ${t.tex(edge(row.cumAt))} 이상인 ${cumTerms.length === 1 ? `계급의 상대도수는 $${cumTerms[0]}$` : `계급의 상대도수의 합은 $${cumTerms.join("+")}=${dec(sumFrom(A, row.cumAt))}$`}이므로 $${cumTrue}\\%$이다. ${s1 ? "옳다." : `$${row.cumP}\\%$가 아니므로 옳지 않다.`}`;
  const whyCmp = known
    ? `${band(row.cmpAt)}인 학생은 A반이 $${NA}\\times ${dec(a2)}=${(a2 * NA) / 20}$(명), B반이 $${NB}\\times ${dec(b2)}=${(b2 * NB) / 20}$(명)이다. 상대도수는 ${a2 > b2 ? "A반" : "B반"}이 더 크지만 두 반의 전체 학생 수가 다르므로 학생 수는 ${s2 ? "A반" : "B반"}이 더 많다. ${s2 ? "옳다." : "옳지 않다."}`
    : `상대도수는 A반이 $${dec(a2)}$, B반이 $${dec(b2)}$이지만, 두 반의 전체 학생 수를 모르므로 학생 수는 견줄 수 없다. 그러므로 옳다고 할 수 없다.`;
  const domA = A.slice(row.domAt).map(dec);
  const domB = B.slice(row.domAt).map(dec);
  const whyDom = `${t.tex(edge(row.domAt))} 이상인 학생의 비율은 A반이 $${domA.join("+")}=${dec(sumFrom(A, row.domAt))}$, B반이 $${domB.join("+")}=${dec(sumFrom(B, row.domAt))}$이다. ${s3 ? "옳다." : "B반이 A반보다 높지 않으므로 옳지 않다."}`;
  const whyLast = known
    ? `A반에서 ${band(row.lastAt!)}인 학생은 $${NA}\\times ${dec(A[row.lastAt!]!)}=${(A[row.lastAt!]! * NA) / 20}$(명)이다. ${s4 ? "옳다." : `$${row.lastN}$명이 아니므로 옳지 않다.`}`
    : `상대도수의 합은 두 반 모두 $1$이므로, 그래프와 가로축으로 둘러싸인 부분의 넓이는 두 반 모두 (계급의 크기)$\\times 1$로 같다. ${s4 ? "옳다." : "A반이 더 넓다고 할 수 없으므로 옳지 않다."}`;

  const head = known
    ? `다음은 A반 학생 $${NA}$명과 B반 학생 $${NB}$명의 ${who}에 대한 상대도수의 분포를 나타낸 그래프이다.`
    : `다음은 A반과 B반 학생들의 ${who}에 대한 상대도수의 분포를 나타낸 그래프이다. 두 반의 전체 학생 수는 주어지지 않았다.`;
  const top = Math.max(...A, ...B);
  return {
    key: `rel|${tag}|${row.topic}|${A.join(",")}|${B.join(",")}`,
    distinct: [
      `rel-ask|${tag}|${row.cumAt}|${row.cmpAt}|${row.domAt}|${namesOf(T)}|${A.join(",")}`,
    ],
    tag,
    answer: T,
    named,
    core: ["학생 수를 상대도수로 견줌"],
    body: {
      content: [
        `${head} <보기>에서 옳은 것만을 있는 대로 고른 것은?`,
        "<보기>",
        ...items.map((s, i) => `${JAMO[i]}. ${s}`),
        ...five.map((m, i) => `${CHOICE_MARKS[i]} ${namesOf(m)}`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      distractors: [],
      solution: [
        `ㄱ. ${whyCum}`,
        `ㄴ. ${whyCmp}`,
        `ㄷ. ${whyDom}`,
        `ㄹ. ${whyLast}`,
        `따라서 옳은 것은 ${namesOf(T)}이고, 답은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { T, NA, NB, at: at + 1 },
      figureSpec: {
        version: "elem-1",
        kind: "freqPolygon",
        classes: Array.from({ length: 6 }, (_, i) => edge(i)),
        values: A.map((v) => (v * 5) / 100),
        yLabel: "(상대도수)",
        xLabel: t.axis,
        label: "A반",
        series2: { values: B.map((v) => (v * 5) / 100), label: "B반" },
        yMax: (Math.ceil(top / 1) * 5) / 100,
        yStep: 0.05,
        tickSize: 11,
      },
    },
  };
}

/** 받침 있는 낱말 뒤의 조사 — 한글 끝 글자만 본다 */
function jo(word: string, withF: string, without: string): string {
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${word}${without}`;
  return `${word}${(last - 0xac00) % 28 ? withF : without}`;
}

const REL_ROWS: readonly RelRow[] = [
  {
    tag: "known",
    topic: "수학",
    A: [2, 4, 8, 4, 2],
    B: [1, 3, 6, 6, 4],
    NA: 20,
    NB: 40,
    cumAt: 3,
    cumP: 30,
    cmpAt: 2,
    domAt: 2,
    lastAt: 1,
    lastN: 4,
    opts: ["ㄱ, ㄷ", "ㄴ, ㄹ", "ㄱ, ㄷ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄴ, ㄷ, ㄹ"],
  },
  {
    tag: "known",
    topic: "몸무게",
    A: [3, 5, 6, 4, 2],
    B: [1, 4, 7, 5, 3],
    NA: 40,
    NB: 20,
    cumAt: 3,
    cumP: 60,
    cmpAt: 2,
    domAt: 1,
    lastAt: 0,
    lastN: 3,
    opts: ["ㄱ, ㄴ", "ㄴ, ㄷ", "ㄷ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄴ, ㄷ, ㄹ"],
  },
  {
    tag: "known",
    topic: "악력",
    A: [1, 3, 7, 6, 3],
    B: [4, 6, 5, 3, 2],
    NA: 20,
    NB: 40,
    cumAt: 3,
    cumP: 45,
    cmpAt: 2,
    domAt: 1,
    lastAt: 4,
    lastN: 3,
    opts: ["ㄱ, ㄴ", "ㄴ, ㄷ", "ㄱ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄴ, ㄷ, ㄹ"],
  },
  {
    tag: "known",
    topic: "독서",
    A: [5, 6, 4, 3, 2],
    B: [2, 3, 5, 6, 4],
    NA: 40,
    NB: 20,
    cumAt: 2,
    cumP: 75,
    cmpAt: 2,
    domAt: 1,
    lastAt: 0,
    lastN: 10,
    opts: ["ㄱ, ㄴ", "ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ", "ㄱ, ㄴ, ㄷ", "ㄴ, ㄷ, ㄹ"],
  },
  {
    tag: "unknown",
    topic: "수학",
    A: [1, 3, 6, 7, 3],
    B: [2, 5, 7, 4, 2],
    cumAt: 3,
    cumP: 50,
    cmpAt: 3,
    domAt: 2,
    opts: ["ㄱ, ㄴ", "ㄱ, ㄹ", "ㄴ, ㄷ", "ㄷ, ㄹ", "ㄱ, ㄷ, ㄹ"],
  },
  {
    tag: "unknown",
    topic: "몸무게",
    A: [4, 6, 5, 3, 2],
    B: [1, 3, 6, 6, 4],
    cumAt: 2,
    cumP: 50,
    cmpAt: 1,
    domAt: 1,
    opts: ["ㄱ, ㄴ", "ㄱ, ㄷ", "ㄱ, ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ", "ㄴ, ㄷ, ㄹ"],
  },
  {
    tag: "unknown",
    topic: "악력",
    A: [2, 4, 6, 5, 3],
    B: [3, 6, 5, 4, 2],
    // ㄱ 은 40% — 30kg 이상(15%)이 아니라 25kg 이상을 센 값(r10 검토 8 ㄱ)
    cumAt: 4,
    cumP: 40,
    cmpAt: 2,
    domAt: 1,
    opts: ["ㄱ", "ㄹ", "ㄱ, ㄴ", "ㄴ, ㄷ", "ㄷ, ㄹ"],
  },
  {
    tag: "unknown",
    topic: "독서",
    A: [3, 5, 6, 4, 2],
    B: [2, 4, 5, 5, 4],
    cumAt: 3,
    cumP: 30,
    cmpAt: 1,
    domAt: 2,
    area: "wider",
    opts: ["ㄱ, ㄷ", "ㄱ, ㄹ", "ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ", "ㄴ, ㄷ, ㄹ"],
  },
];
export const REL_CATALOG = fixedCatalog(REL_ROWS, relFrom);

// ───────────────────────── M1-126 두 반에서 가려진 도수 ─────────────────────────
//
// 처분표는 «가림은 엔진이 되는 꼴로 — 안 되면 표». 도수분포다각형의 가림(`hidden`, 찢긴 물결)은
// 엔진에 히스토그램 한 계열에만 있고 두 계열 꺾은선에는 없다(m1StatFig 09 보류와 같은 까닭).
// 그래서 두 반의 도수분포표(3열)로 짓고, 모르는 도수는 $a$, $b$로 적는다.
// 3열 표는 «10이상~20미만» 이 폭을 넘으므로 «10~20» 으로 줄이고 발문이 규약을 말한다(m1StatFig 와 같은 방식).

/**
 * 두 반의 학생 수는 같다(N). A[ia] = a, B[ib] = b 가 모른다. cut 계급 이상은 모두 알려져 있다.
 * one — a(ask "a") 또는 b(ask "b")의 값. pct — ia = ib 인 계급이 두 반 전체의 몇 % 인지.
 */
type HidRow = {
  form: "one" | "pct";
  topic: keyof typeof REL_TOPICS;
  A: readonly number[];
  B: readonly number[];
  ia: number;
  ib: number;
  cut: number;
  ask?: "a" | "b";
};

const sumOf = (f: readonly number[]) => f.reduce((s, v) => s + v, 0);
const gcdOf = (x: number, y: number): number => (y === 0 ? x : gcdOf(y, x % y));

function hidFrom(row: HidRow): Built {
  const t = REL_TOPICS[row.topic]!;
  const { A, B, ia, ib, cut, form } = row;
  if (A.length !== 5 || B.length !== 5) throw new Error("계급은 다섯");
  const N = sumOf(A);
  if (sumOf(B) !== N) throw new Error(`두 반의 학생 수가 다르다 ${A} ${B}`);
  if (ia >= cut || ib >= cut) throw new Error("구간 안에 모르는 도수가 있다");
  if (form === "pct" && ia !== ib) throw new Error("pct 꼴은 같은 계급");
  if (A.some((v) => v <= 0) || B.some((v) => v <= 0))
    throw new Error("도수는 자연수");
  const kA = N - A[ia]!;
  const kB = N - B[ib]!;
  const a = A[ia]!;
  const b = B[ib]!;
  const upA = A.slice(cut);
  const upB = B.slice(cut);
  const C = sumOf(upA) + sumOf(upB);
  const p = (C * 100) / (2 * N);
  if (!Number.isInteger(p) || p >= 100)
    throw new Error(`구간 비율이 정수 % 가 아니다 ${C}/${2 * N}`);
  // «두 반 전체의 p%» 를 «한 반의 p%» 로 읽어도 한 반 학생 수가 맞게 나오면 실수가 안 갈린다(r10 검토)
  if (sumOf(upA) === sumOf(upB))
    throw new Error(
      `구간의 두 반 도수가 같다 — 한 반만 보고도 맞는다 ${A} ${B}`,
    );
  const edge = (i: number) => t.lo + i * t.w;
  // 표 칸의 «~» 는 엔진이 수식 빈칸으로 읽어 «40 50» 이 된다 — 물결 기호(U+223C)로
  const short = (i: number) => `${edge(i)}\u223c${edge(i + 1)}`;
  const unit = t.axis;
  const ruleTail = numFinal(edge(1)) ? "은" : "는";
  const rule = `(계급 $${edge(0)}\\sim${edge(1)}$${ruleTail} ${t.tex(edge(0))} 이상 ${t.tex(edge(1))} 미만)`;
  const cell = (f: readonly number[], i: number, j: number, s: string) =>
    i === j ? s : `${f[i]}`;
  const who = jo(t.what, "이", "가");
  const given = `두 반의 학생 수는 같고, 두 반 전체에서 ${who} ${t.tex(edge(cut))} 이상인 학생은 두 반 전체 학생의 $${p}\\%$이다.`;
  const upTerms = [...upA, ...upB].join("+");
  const sol = [
    `두 반 전체에서 ${t.tex(edge(cut))} 이상인 학생은 $${upTerms}=${C}$(명)이다.`,
    `이 학생이 두 반 전체의 $${p}\\%$이므로 두 반 전체 학생 수는 $${C}\\times\\dfrac{100}{${p}}=${2 * N}$(명)이다.`,
    `두 반의 학생 수가 같으므로 한 반의 학생 수는 $${2 * N}\\div 2=${N}$(명)이다.`,
  ];
  const restA = A.filter((_, i) => i !== ia).join("+");
  const restB = B.filter((_, i) => i !== ib).join("+");
  const lineA = `A반의 도수의 합이 $${N}$이므로 $a=${N}-(${restA})=${a}$이다.`;
  const lineB = `B반의 도수의 합이 $${N}$이므로 $b=${N}-(${restB})=${b}$이다.`;

  let ans: number;
  let named: Named[];
  let core: string;
  let ask: string;
  if (form === "one") {
    const isA = row.ask === "a";
    ans = isA ? a : b;
    const k = isA ? kA : kB;
    const other = isA ? b : a;
    if (other === ans) throw new Error(`a 와 b 가 같다 ${A} ${B}`);
    core = "두 반 전체 학생 수를 한 반 학생 수로 봄";
    named = [
      { name: core, v: 2 * N - k },
      { name: "다른 반의 모르는 도수를 구함", v: other },
      { name: "백분율의 수를 한 반 학생 수로 봄", v: p - k },
      { name: "한 반 학생 수를 그대로 답함", v: N },
      { name: "두 반 전체 학생 수를 답함", v: 2 * N },
      {
        name: "한 반의 구간 도수만 보고 학생 수를 구함",
        v: (sumOf(isA ? upA : upB) * 100) / p - k,
      },
    ].filter((x) => x.v > 0 && Number.isInteger(x.v));
    ask = `$${row.ask}$의 값을 구하시오.`;
    sol.push(isA ? lineA : lineB);
  } else {
    const r = ((a + b) * 100) / (2 * N);
    if (!Number.isInteger(r))
      throw new Error(`답이 정수 % 가 아니다 ${a + b}/${2 * N}`);
    ans = r;
    core = "두 반의 도수 합을 한 반 학생 수로 나눔";
    const wrongA = 2 * N - kA;
    const wrongB = 2 * N - kB;
    named = [
      { name: core, v: ((a + b) * 100) / N },
      { name: "한 반의 도수만 셈", v: (a * 100) / (2 * N) },
      { name: "A반 안에서의 비율을 구함", v: (a * 100) / N },
      { name: "B반 안에서의 비율을 구함", v: (b * 100) / N },
      { name: "구간의 비율을 그대로 답함", v: p },
      {
        name: "두 반 전체 학생 수를 한 반 학생 수로 봄",
        v: ((wrongA + wrongB) * 100) / (4 * N),
      },
    ];
    ask = `${who} ${t.tex(edge(ia))} 이상 ${t.tex(edge(ia + 1))} 미만인 학생은 두 반 전체 학생의 몇 $\\%$인지 구하시오.`;
    sol.push(lineA, lineB);
    sol.push(
      `따라서 이 계급의 학생은 두 반 전체의 $\\dfrac{${a}+${b}}{${2 * N}}\\times 100=${ans}(\\%)$이다.`,
    );
  }
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${A} ${B}`);
  if (!named.some((x) => x.name === core))
    throw new Error(`핵심 실수 없음 ${A}`);

  const g = [...A, ...B].reduce(gcdOf);
  const base = [...A, ...B].map((v) => v / g).join(",");
  return {
    key: `hid|${form}|${row.topic}|${A.join(",")}|${B.join(",")}|${row.ask ?? ""}`,
    distinct: [`hid-base|${form}|${base}|${ia}|${ib}|${cut}|${row.ask ?? ""}`],
    tag: form,
    answer: ans,
    named,
    core: [core],
    body: {
      content: `다음은 A반과 B반 학생들의 ${jo(t.what, "을", "를")} 조사하여 나타낸 도수분포표이다. ${rule} ${given} ${ask}`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: sol.join("\n"),
      difficulty: "응용",
      facts: { N, C, p, a, b, ans },
      figureSpec: {
        version: "elem-1",
        kind: "table",
        headers: [`계급${unit}`, "A반(명)", "B반(명)"],
        rows: A.map((_, i) => [
          short(i),
          cell(A, i, ia, "$a$"),
          cell(B, i, ib, "$b$"),
        ]),
        align: ["center", "center", "center"],
        headerFill: false,
      },
    },
  };
}

const HID_ROWS: readonly HidRow[] = [
  {
    form: "one",
    topic: "수학",
    A: [3, 5, 8, 6, 3],
    B: [2, 6, 9, 5, 3],
    ia: 1,
    ib: 2,
    cut: 3,
    ask: "a",
  },
  {
    form: "one",
    topic: "몸무게",
    A: [2, 4, 7, 5, 2],
    B: [2, 3, 6, 5, 4],
    ia: 2,
    ib: 1,
    cut: 3,
    ask: "b",
  },
  {
    form: "one",
    topic: "악력",
    A: [4, 5, 8, 8, 5],
    B: [4, 7, 8, 6, 5],
    ia: 1,
    ib: 0,
    cut: 3,
    ask: "a",
  },
  {
    form: "one",
    topic: "독서",
    A: [5, 5, 3, 5, 2],
    B: [3, 4, 8, 3, 2],
    ia: 1,
    ib: 2,
    cut: 3,
    ask: "b",
  },
  {
    form: "one",
    topic: "수학",
    A: [5, 10, 12, 8, 5],
    B: [6, 9, 14, 7, 4],
    ia: 2,
    ib: 1,
    cut: 3,
    ask: "a",
  },
  {
    form: "pct",
    topic: "몸무게",
    A: [3, 5, 7, 2, 3],
    B: [2, 9, 3, 5, 1],
    ia: 1,
    ib: 1,
    cut: 4,
  },
  {
    form: "pct",
    topic: "수학",
    A: [2, 5, 6, 5, 2],
    B: [3, 7, 7, 1, 2],
    ia: 1,
    ib: 1,
    cut: 3,
  },
  {
    form: "pct",
    topic: "악력",
    A: [2, 6, 8, 6, 3],
    B: [4, 7, 7, 4, 3],
    ia: 2,
    ib: 2,
    cut: 3,
  },
  {
    form: "pct",
    topic: "독서",
    A: [6, 9, 5, 3, 2],
    B: [4, 7, 8, 4, 2],
    ia: 0,
    ib: 0,
    cut: 3,
  },
  {
    form: "pct",
    topic: "수학",
    A: [3, 8, 7, 4, 3],
    B: [2, 5, 10, 5, 3],
    ia: 2,
    ib: 2,
    cut: 3,
  },
];
export const HID_CATALOG = fixedCatalog(HID_ROWS, hidFrom);

// ───────────────────────── M1-128 뿔의 부피 — 큰 뿔과 잘라 낸 뿔 ─────────────────────────
//
// 엔진의 각뿔(`pyramid`)은 밑면 변의 수와 높이만 받는다 — 잘린 뿔 · 정육면체 안의 뿔대 · 기둥을 자른 면은
// 그리지 못한다. 그래서 길이를 모두 발문에 적는 글 문항으로 짓는다(꼭짓점 이름으로 위치를 다 말한다).
// 3차 총괄 조건: 큰 뿔과 잘라 낸 작은 뿔의 높이를 모두 준다 — 닮음으로 구하게 하지 않는다.

/**
 * cube — 한 모서리가 a 인 정육면체 안의 사각뿔대(아랫면 = 정육면체 밑면, 윗면은 한 변 b 인 정사각형)를 잘라 낸 나머지.
 *   뿔대 = (밑면 한 변 a, 높이 H 인 사각뿔) − (밑면 한 변 b, 높이 H−a 인 사각뿔). 두 높이 · 두 변을 다 준다.
 * prism — 삼각기둥 ABC-DEF(높이 H)에서 모서리 AD 위의 점 P 로 삼각뿔 P-DEF 를 잘라 낸다. 부피의 비 1:k → PD 또는 AP.
 * mid — 직육면체 밑면 네 변의 중점을 이은 사각형을 밑면, 윗면의 두 대각선이 만나는 점을 꼭짓점으로 하는 사각뿔의 부피.
 */
type CutRow =
  | { form: "cube"; a: number; H: number }
  | { form: "prism"; H: number; k: number; ask: "PD" | "AP" }
  | {
      form: "mid";
      w: number;
      d: number;
      h: number;
      /** 보기에 먼저 쓸 실수의 이름(r10 검토의 새 보기 — 정답이 늘 가장 작지 않게) */
      prefer?: readonly string[];
    };

/** 이름을 고른 실수를 앞으로 — 보기는 앞에서부터 넷을 쓴다 */
const preferFirst = (named: Named[], names: readonly string[] = []) => [
  ...names.map((n) => {
    const x = named.find((y) => y.name === n);
    if (!x) throw new Error(`없는 실수 이름 ${n}`);
    return x;
  }),
  ...named.filter((y) => !names.includes(y.name)),
];

const third = (v: number) => v / 3;

function cutFrom(row: CutRow): Built {
  let ans: number;
  let named: Named[];
  let core: string;
  let content: string;
  let solution: string[];
  let key: string;
  let distinct: string;
  if (row.form === "cube") {
    const { a, H } = row;
    const h = H - a;
    const b = (a * h) / H;
    if (!Number.isInteger(b) || h <= 0)
      throw new Error(`윗면의 변이 자연수가 아니다 ${a} ${H}`);
    const big = third(a * a * H);
    const small = third(b * b * h);
    const frus = big - small;
    ans = a ** 3 - frus;
    if (!Number.isInteger(ans) || !Number.isInteger(frus) || ans <= 0)
      throw new Error(`부피가 자연수가 아니다 ${a} ${H}`);
    core = "큰 사각뿔의 부피만 뺌";
    named = [
      { name: core, v: a ** 3 - big },
      { name: "잘라 낸 뿔대의 부피를 답함", v: frus },
      {
        name: "뿔의 부피에 1/3 을 곱하지 않음",
        v: a ** 3 - (a * a * H - b * b * h),
      },
      {
        name: "두 밑넓이의 차에 뿔대의 높이를 곱함",
        v: a ** 3 - third((a * a - b * b) * a),
      },
      { name: "작은 사각뿔을 빼지 않고 더함", v: a ** 3 - (big + small) },
    ].filter((x) => Number.isInteger(x.v) && x.v > 0);
    content = [
      `한 모서리의 길이가 $${a}\\,\\mathrm{cm}$인 정육면체에서 사각뿔대 하나를 잘라 내었다. 이 사각뿔대의 아랫면은 정육면체의 밑면과 같고, 윗면은 정육면체의 윗면 위에 있는 한 변의 길이가 $${b}\\,\\mathrm{cm}$인 정사각형이다.`,
      `이 사각뿔대는 밑면의 한 변의 길이가 $${a}\\,\\mathrm{cm}$이고 높이가 $${H}\\,\\mathrm{cm}$인 정사각뿔에서, 밑면의 한 변의 길이가 $${b}\\,\\mathrm{cm}$이고 높이가 $${h}\\,\\mathrm{cm}$인 정사각뿔을 잘라 내고 남은 부분과 모양과 크기가 같다.`,
      `정육면체에서 사각뿔대를 잘라 내고 남은 입체의 부피는 몇 $\\mathrm{cm}^3$인지 구하시오.`,
    ].join(" ");
    solution = [
      `큰 사각뿔의 부피는 $\\dfrac{1}{3}\\times${a}\\times${a}\\times${H}=${big}\\,(\\mathrm{cm}^3)$이다.`,
      `잘라 낸 작은 사각뿔의 부피는 $\\dfrac{1}{3}\\times${b}\\times${b}\\times${h}=${small}\\,(\\mathrm{cm}^3)$이다.`,
      `사각뿔대의 부피는 $${big}-${small}=${frus}\\,(\\mathrm{cm}^3)$이다.`,
      `따라서 남은 입체의 부피는 $${a}^3-${frus}=${a ** 3}-${frus}=${ans}\\,(\\mathrm{cm}^3)$이다.`,
    ];
    key = `cut|cube|${a}|${H}`;
    distinct = `cut-cube|${H / a}`;
  } else if (row.form === "prism") {
    const { H, k, ask } = row;
    const x = (3 * H) / (k + 1);
    if (!Number.isInteger(x) || x >= H)
      throw new Error(`PD 가 기둥 안의 자연수가 아니다 ${H} ${k}`);
    const isPD = ask === "PD";
    ans = isPD ? x : H - x;
    const flip = (v: number) => (isPD ? v : H - v);
    core = "삼각뿔의 부피에 1/3 을 곱하지 않음";
    named = [
      { name: core, v: flip(H / (k + 1)) },
      { name: "삼각뿔과 삼각기둥 전체의 비로 봄", v: flip((3 * H) / k) },
      { name: isPD ? "AP 의 길이를 답함" : "PD 의 길이를 답함", v: H - ans },
      { name: "비의 수를 높이에 그대로 나눔", v: flip(H / k) },
      // 부피의 비를 높이에 바로 써서 높이를 1:k 로 나눈 값 — 어느 쪽을 답해도 정답과 달라야 한다(r10 검토 27)
      { name: "높이를 부피의 비로 나눈 짧은 쪽을 답함", v: H / (k + 1) },
      { name: "높이를 부피의 비로 나눈 긴 쪽을 답함", v: (H * k) / (k + 1) },
      // 분수인 실수도 판단에는 남긴다(보기는 정수만 쓴다 — wrongs4)
    ].filter((x) => x.v > 0 && x.v < H);
    content = `높이가 $${H}\\,\\mathrm{cm}$인 삼각기둥 $ABC$-$DEF$에서 모서리 $AD$ 위의 한 점을 $P$라 하자. 네 점 $P$, $D$, $E$, $F$를 꼭짓점으로 하는 삼각뿔을 잘라 내었더니, 잘라 낸 삼각뿔과 남은 입체의 부피의 비가 $1:${k}$${numFinal(k) ? "이었다" : "였다"}. $\\overline{${ask}}$의 길이는 몇 $\\mathrm{cm}$인지 구하시오. (단, 밑면 $DEF$와 모서리 $AD$는 서로 수직이다.)`;
    solution = [
      `삼각기둥의 밑넓이를 $S\\,\\mathrm{cm}^2$, $\\overline{PD}=x\\,\\mathrm{cm}$라 하면 삼각뿔 $P$-$DEF$의 부피는 $\\dfrac{1}{3}Sx$이고, 삼각기둥의 부피는 $${H}S$이다.`,
      `잘라 낸 삼각뿔과 남은 입체의 부피의 비가 $1:${k}$이므로 삼각뿔은 삼각기둥 전체의 $\\dfrac{1}{${k + 1}}$이다.`,
      `$\\dfrac{1}{3}Sx=\\dfrac{1}{${k + 1}}\\times ${H}S$에서 $x=${x}$이다.`,
      isPD
        ? `따라서 $\\overline{PD}=${x}\\,\\mathrm{cm}$이다.`
        : `따라서 $\\overline{AP}=${H}-${x}=${ans}\\,(\\mathrm{cm})$이다.`,
    ];
    key = `cut|prism|${H}|${k}|${ask}`;
    // 답을 정하는 값 — 높이 ÷ (k+1) 과 묻는 선분(r10 검토 20 · 25)
    distinct = `cut-prism|${H}/${k + 1}|${ask}`;
  } else {
    const { w, d, h } = row;
    const quad = (w * d) / 2;
    ans = third(quad * h);
    if (!Number.isInteger(ans))
      throw new Error(`부피가 자연수가 아니다 ${w} ${d} ${h}`);
    core = "중점을 이은 사각형을 밑면 전체로 봄";
    named = preferFirst(
      [
        { name: core, v: third(w * d * h) },
        { name: "뿔의 부피에 1/3 을 곱하지 않음", v: quad * h },
        { name: "직육면체에서 사각뿔을 뺀 부피를 답함", v: w * d * h - ans },
        {
          name: "모서리 삼각형 하나만 뺌",
          v: third((w * d - (w * d) / 8) * h),
        },
        {
          name: "밑넓이를 두 변의 반끼리 곱함",
          v: third((w / 2) * (d / 2) * h),
        },
        // 높이가 3 이면 1/3 과 지워져 밑넓이에서 멈춰도 맞는다(r10 검토 19)
        { name: "밑넓이에서 멈춤", v: quad },
      ].filter((x) => Number.isInteger(x.v) && x.v > 0),
      row.prefer,
    );
    content = `가로, 세로, 높이가 각각 $${w}\\,\\mathrm{cm}$, $${d}\\,\\mathrm{cm}$, $${h}\\,\\mathrm{cm}$인 직육면체가 있다. 밑면의 네 변의 중점을 차례로 이은 사각형을 밑면으로 하고, 윗면의 두 대각선이 만나는 점을 꼭짓점으로 하는 사각뿔의 부피는 몇 $\\mathrm{cm}^3$인지 구하시오.`;
    solution = [
      `밑면의 네 귀퉁이에서 잘려 나가는 직각삼각형은 각각 두 변이 $${w / 2}\\,\\mathrm{cm}$, $${d / 2}\\,\\mathrm{cm}$이므로 넓이가 $\\dfrac{1}{2}\\times${w / 2}\\times${d / 2}=${(w * d) / 8}\\,(\\mathrm{cm}^2)$이다.`,
      `그러므로 사각뿔의 밑넓이는 $${w}\\times${d}-4\\times${(w * d) / 8}=${quad}\\,(\\mathrm{cm}^2)$이다.`,
      `사각뿔의 높이는 직육면체의 높이와 같은 $${h}\\,\\mathrm{cm}$이다.`,
      `따라서 부피는 $\\dfrac{1}{3}\\times${quad}\\times${h}=${ans}\\,(\\mathrm{cm}^3)$이다.`,
    ];
    key = `cut|mid|${w}|${d}|${h}`;
    const g = [w, d, h].reduce(gcdOf);
    distinct = `cut-mid|${[w, d, h].map((v) => v / g).join(",")}`;
  }
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${key}`);
  if (!named.some((x) => x.name === core))
    throw new Error(`핵심 실수 없음 ${key}`);
  return {
    key,
    distinct: [distinct],
    tag: row.form,
    answer: ans,
    named,
    core: [core],
    body: {
      content,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { ans },
    },
  };
}

const CUT_ROWS: readonly CutRow[] = [
  { form: "cube", a: 6, H: 9 },
  { form: "cube", a: 6, H: 12 },
  { form: "cube", a: 12, H: 16 },
  { form: "cube", a: 15, H: 25 },
  { form: "prism", H: 16, k: 7, ask: "PD" },
  // 27 · 25 — 높이를 비로 바로 나눈 값이 답이 되던 줄 · 20 과 답을 정하는 값이 같던 줄을 바꿨다(r10 검토)
  { form: "prism", H: 25, k: 4, ask: "AP" },
  { form: "prism", H: 15, k: 8, ask: "PD" },
  { form: "prism", H: 14, k: 6, ask: "AP" },
  {
    form: "mid",
    w: 6,
    d: 4,
    h: 5,
    prefer: [
      "중점을 이은 사각형을 밑면 전체로 봄",
      "밑넓이를 두 변의 반끼리 곱함",
      "뿔의 부피에 1/3 을 곱하지 않음",
      "직육면체에서 사각뿔을 뺀 부피를 답함",
    ],
  },
  // 19 — 높이 3 이면 1/3 과 지워진다. 높이 7 로(r10 검토)
  {
    form: "mid",
    w: 8,
    d: 6,
    h: 7,
    prefer: [
      "중점을 이은 사각형을 밑면 전체로 봄",
      "밑넓이를 두 변의 반끼리 곱함",
      "뿔의 부피에 1/3 을 곱하지 않음",
      "모서리 삼각형 하나만 뺌",
    ],
  },
  {
    form: "mid",
    w: 10,
    d: 6,
    h: 4,
    prefer: [
      "중점을 이은 사각형을 밑면 전체로 봄",
      "밑넓이를 두 변의 반끼리 곱함",
      "뿔의 부피에 1/3 을 곱하지 않음",
      "모서리 삼각형 하나만 뺌",
    ],
  },
  { form: "mid", w: 4, d: 6, h: 9 },
];
export const CUT_CATALOG = fixedCatalog(CUT_ROWS, cutFrom);

// ───────────────────────── M1-129 원뿔대 둘을 붙인 입체의 겉넓이 ─────────────────────────
//
// 엔진의 원뿔(`cone` view)은 원뿔대 하나(잘라 낸 원뿔 · 모선 치수)까지 그린다 — 큰 밑면을 맞붙인 원뿔대 둘은
// 못 그린다. 그래서 길이를 모두 발문에 적는다. 닮음으로 구하지 않게 큰 원뿔 · 잘라 낸 원뿔의 모선을 둘 다 준다.

/** 위 원뿔대(r1, 큰 원뿔 모선 L1, 잘라 낸 원뿔 모선 l1) · 아래 원뿔대(r2, L2, l2) — 큰 밑면 반지름 R 을 함께 쓴다 */
type ConeRow = {
  R: number;
  up: readonly [number, number, number];
  down: readonly [number, number, number];
  /** 보기에 «아래쪽 밑면을 빠뜨린 값»을 넣는다 — 정답이 늘 둘째로 작지 않게(r10 검토 32 · 34 · 36) */
  dropLow?: true;
};

const piChoices = (ans: number, named: readonly Named[]) =>
  wrongs4(ans, named).map((s) => s.replace(/\$$/, "\\pi$"));

function coneFrom(row: ConeRow): Built {
  const { R } = row;
  const [r1, L1, l1] = row.up;
  const [r2, L2, l2] = row.down;
  for (const [r, L, l] of [row.up, row.down])
    if (r * L !== R * l || r >= R)
      throw new Error(
        `잘라 낸 원뿔이 큰 원뿔과 맞지 않는다 ${R} ${r} ${L} ${l}`,
      );
  const side1 = R * L1 - r1 * l1;
  const side2 = R * L2 - r2 * l2;
  const bases = r1 * r1 + r2 * r2;
  const ans = side1 + side2 + bases;
  const core = "큰 원뿔의 옆넓이에서 잘라 낸 원뿔의 옆넓이를 빼지 않음";
  const named: Named[] = [
    { name: core, v: R * L1 + R * L2 + bases },
    { name: "두 밑면의 넓이를 빠뜨림", v: side1 + side2 },
    { name: "맞붙인 큰 밑면의 넓이도 더함", v: ans + R * R },
    ...(row.dropLow
      ? [{ name: "아래쪽 원뿔대의 작은 밑면을 빠뜨림", v: ans - r2 * r2 }]
      : []),
    { name: "옆넓이를 원기둥처럼 2πrl 로 셈", v: 2 * (side1 + side2) + bases },
    {
      name: "잘라 낸 원뿔의 옆넓이를 큰 반지름으로 뺌",
      v: R * (L1 - l1) + R * (L2 - l2) + bases,
    },
  ];
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${R}`);
  const cm = (v: number) => `$${v}\\,\\mathrm{cm}$`;
  const desc = (r: number, L: number, l: number) =>
    `밑면의 반지름의 길이가 ${cm(R)}이고 모선의 길이가 ${cm(L)}인 원뿔에서, 밑면의 반지름의 길이가 ${cm(r)}이고 모선의 길이가 ${cm(l)}인 원뿔을 잘라 내고 남은 것`;
  const pi = (v: number) => (v === 1 ? "\\pi" : `${v}\\pi`);
  return {
    key: `cone|${R}|${row.up.join(",")}|${row.down.join(",")}`,
    distinct: [`cone-base|${R}|${[r1, r2].sort().join(",")}`],
    tag: "glue",
    answer: ans,
    named,
    core: [core],
    body: {
      content: [
        `큰 밑면이 서로 같은 원뿔대 두 개를 큰 밑면끼리 꼭 맞게 붙여 입체를 만들었다.`,
        `위쪽 원뿔대는 ${desc(r1, L1, l1)}이다.`,
        `아래쪽 원뿔대는 ${desc(r2, L2, l2)}이다.`,
        `이 입체의 겉넓이는 몇 $\\mathrm{cm}^2$인지 구하시오.`,
      ].join(" "),
      answer: M(pi(ans)),
      distractors: piChoices(ans, named),
      solution: [
        `원뿔의 옆넓이는 밑면의 반지름의 길이와 모선의 길이를 곱한 값에 $\\pi$를 곱한 것이다.`,
        `위쪽 원뿔대의 옆넓이는 $\\pi\\times${R}\\times${L1}-\\pi\\times${r1}\\times${l1}=${pi(side1)}\\,(\\mathrm{cm}^2)$이다.`,
        `아래쪽 원뿔대의 옆넓이는 $\\pi\\times${R}\\times${L2}-\\pi\\times${r2}\\times${l2}=${pi(side2)}\\,(\\mathrm{cm}^2)$이다.`,
        `맞붙인 큰 밑면은 겉에 드러나지 않으므로, 겉에 드러난 밑면은 반지름의 길이가 ${cm(r1)}, ${cm(r2)}인 두 원이고 넓이의 합은 $${pi(r1 * r1)}+${pi(r2 * r2)}=${pi(bases)}\\,(\\mathrm{cm}^2)$이다.`,
        `따라서 겉넓이는 $${pi(side1)}+${pi(side2)}+${pi(bases)}=${pi(ans)}\\,(\\mathrm{cm}^2)$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { side1, side2, bases, ans },
    },
  };
}

const CONE_ROWS: readonly ConeRow[] = [
  { R: 6, up: [3, 10, 5], down: [2, 9, 3] },
  { R: 4, up: [2, 8, 4], down: [1, 12, 3], dropLow: true },
  { R: 8, up: [4, 10, 5], down: [2, 12, 3], dropLow: true },
  { R: 5, up: [2, 15, 6], down: [3, 10, 6], dropLow: true },
  { R: 9, up: [3, 12, 4], down: [6, 15, 10] },
  { R: 10, up: [5, 12, 6], down: [4, 15, 6] },
];
export const CONE_CATALOG = fixedCatalog(CONE_ROWS, coneFrom);

// ───────────────────────── M1-131 회전축에서 떨어진 직각삼각형을 돌린 입체의 겉넓이 ─────────────────────────
//
// 엔진의 `revolvePlan` 은 한 변이 회전축 위에 놓인 직사각형 · 직각삼각형 · 반원 · 직각사다리꼴만 그린다 —
// 축에서 떨어진 도형은 못 그린다. 그래서 놓인 자리를 발문에 말로 적는다. 3차 총괄 조건대로 빗변의 길이를 준다.
// 축에서 떨어진 꼴(far)은 빗변이 그리는 면이 원뿔대의 옆면이라, 빗변의 연장선이 축과 만나는 점에서
// 빗변의 두 끝까지의 거리를 함께 준다(닮음으로 구하게 하지 않는다).

/**
 * ∠B = 90° 인 직각삼각형 ABC — AB = h 는 축과 평행, BC = a 는 축에 수직, CA = s. 점 C 가 B 보다 축에 가깝고 축에서 d 떨어져 있다.
 * near — d = 0(점 C 가 축 위): 원기둥에 원뿔 모양 홈. far — d > 0, 연장선이 축과 만나는 점 O 에서 OC = l, OA = L.
 */
type RevRow = {
  d: number;
  a: number;
  h: number;
  s: number;
  l?: number;
  L?: number;
};

function revFrom(row: RevRow): Built {
  const { d, a, h, s } = row;
  if (a * a + h * h !== s * s)
    throw new Error(`직각삼각형이 아니다 ${a} ${h} ${s}`);
  const R = d + a;
  const far = d > 0;
  const l = row.l ?? 0;
  const L = row.L ?? s;
  if (far && (L - l !== s || l * R !== L * d))
    throw new Error(`O 까지의 거리가 맞지 않는다 ${d} ${l} ${L}`);
  if (!far && (row.l !== undefined || row.L !== undefined))
    throw new Error("near 꼴은 O 가 C 다");
  const bottom = R * R - d * d;
  const outer = 2 * R * h;
  const slant = R * L - d * l;
  const ans = bottom + outer + slant;
  const core = far
    ? "큰 원뿔의 옆넓이에서 작은 원뿔의 옆넓이를 빼지 않음"
    : "빗변이 만든 원뿔 모양의 면을 빠뜨림";
  const named: Named[] = far
    ? [
        { name: core, v: bottom + outer + R * L },
        { name: "밑면을 구멍 없는 원으로 셈", v: R * R + outer + slant },
        { name: "빗변이 만든 면을 빠뜨림", v: bottom + outer },
        {
          name: "원기둥의 옆넓이를 π×반지름×높이로 셈",
          v: bottom + outer / 2 + slant,
        },
      ]
    : [
        { name: core, v: bottom + outer },
        { name: "윗면도 원으로 더함", v: ans + R * R },
        {
          name: "원뿔의 옆넓이에 모선 대신 높이를 씀",
          v: bottom + outer + R * h,
        },
        {
          name: "원기둥의 옆넓이를 π×반지름×높이로 셈",
          v: bottom + outer / 2 + slant,
        },
      ];
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${d} ${a}`);
  const cm = (v: number) => `$${v}\\,\\mathrm{cm}$`;
  const seg = (p: string, v: number) =>
    `$\\overline{${p}}=${v}\\,\\mathrm{cm}$`;
  const where = far
    ? `직선 $l$은 변 $AB$와 평행하고, 점 $C$에서 직선 $l$까지의 거리는 ${cm(d)}이며, 점 $B$는 점 $C$보다 직선 $l$에서 멀리 있다. 직선 $AC$와 직선 $l$이 만나는 점을 $O$라 하면 ${seg("OC", l)}, ${seg("OA", L)}이다.`
    : `직선 $l$은 점 $C$를 지나고 변 $AB$와 평행하다.`;
  const pi = (v: number) => (v === 1 ? "\\pi" : `${v}\\pi`);
  const sol = [
    // 바깥 반지름이 어디서 오는지(r10 검토 37 · 38 · 40)
    ...(far
      ? [
          `$\\overline{BC}$는 직선 $l$에 수직이므로 점 $B$에서 직선 $l$까지의 거리는 $${a}+${d}=${R}\\,(\\mathrm{cm})$이고, 변 $AB$가 직선 $l$과 평행하므로 점 $A$에서 직선 $l$까지의 거리도 $${R}\\,\\mathrm{cm}$이다.`,
        ]
      : [
          `$\\overline{BC}$는 직선 $l$에 수직이므로 점 $B$에서 직선 $l$까지의 거리는 $${a}\\,\\mathrm{cm}$이고, 변 $AB$가 직선 $l$과 평행하므로 점 $A$에서 직선 $l$까지의 거리도 $${a}\\,\\mathrm{cm}$이다.`,
        ]),
    `직각삼각형을 직선 $l$을 축으로 1회전 시키면 변 $AB$는 반지름의 길이가 ${cm(R)}, 높이가 ${cm(h)}인 원기둥의 옆면을, 변 $BC$는 아래 밑면을, 빗변 $CA$는 안쪽으로 들어간 ${far ? "원뿔대" : "원뿔"}의 옆면을 만든다.`,
    `원기둥의 옆넓이는 $2\\pi\\times${R}\\times${h}=${pi(outer)}\\,(\\mathrm{cm}^2)$이다.`,
    far
      ? `아래 밑면은 반지름의 길이가 ${cm(R)}인 원에서 반지름의 길이가 ${cm(d)}인 원을 뺀 것이므로 넓이는 $${pi(R * R)}-${pi(d * d)}=${pi(bottom)}\\,(\\mathrm{cm}^2)$이다.`
      : `아래 밑면은 반지름의 길이가 ${cm(R)}인 원이므로 넓이는 $${pi(bottom)}\\,(\\mathrm{cm}^2)$이다.`,
    far
      ? `빗변이 만든 면은 밑면의 반지름의 길이가 ${cm(R)}, 모선의 길이가 ${cm(L)}인 원뿔의 옆면에서 밑면의 반지름의 길이가 ${cm(d)}, 모선의 길이가 ${cm(l)}인 원뿔의 옆면을 뺀 것이므로 넓이는 $\\pi\\times${R}\\times${L}-\\pi\\times${d}\\times${l}=${pi(slant)}\\,(\\mathrm{cm}^2)$이다.`
      : `빗변이 만든 면은 밑면의 반지름의 길이가 ${cm(R)}, 모선의 길이가 ${cm(s)}인 원뿔의 옆면이므로 넓이는 $\\pi\\times${R}\\times${s}=${pi(slant)}\\,(\\mathrm{cm}^2)$이다.`,
    `위쪽은 점 $A$가 그리는 원둘레뿐이라 따로 면이 생기지 않는다.`,
    `따라서 겉넓이는 $${pi(outer)}+${pi(bottom)}+${pi(slant)}=${pi(ans)}\\,(\\mathrm{cm}^2)$이다.`,
  ];
  return {
    key: `rev|${d}|${a}|${h}|${s}`,
    distinct: [`rev-shape|${far}|${d / a}|${h / a}`],
    tag: far ? "far" : "near",
    answer: ans,
    named,
    core: [core],
    body: {
      content: `$\\angle B=90^{\\circ}$인 직각삼각형 $ABC$에서 ${seg("AB", h)}, ${seg("BC", a)}, ${seg("CA", s)}이다. ${where} 이 직각삼각형을 직선 $l$을 회전축으로 하여 1회전 시킬 때 생기는 회전체의 겉넓이는 몇 $\\mathrm{cm}^2$인지 구하시오.`,
      answer: M(pi(ans)),
      distractors: piChoices(ans, named),
      solution: sol.join("\n"),
      difficulty: "응용",
      facts: { R, bottom, outer, slant, ans },
    },
  };
}

const REV_ROWS: readonly RevRow[] = [
  { d: 0, a: 3, h: 4, s: 5 },
  { d: 0, a: 4, h: 3, s: 5 },
  { d: 0, a: 5, h: 12, s: 13 },
  { d: 3, a: 3, h: 4, s: 5, l: 5, L: 10 },
  { d: 6, a: 3, h: 4, s: 5, l: 10, L: 15 },
  { d: 4, a: 4, h: 3, s: 5, l: 5, L: 10 },
];
export const REV_CATALOG = fixedCatalog(REV_ROWS, revFrom);

// ───────────────────────── M1-137 부채꼴의 호 — 굴리기 · 트랙 ─────────────────────────
//
// 3차 총괄 조건: 정폭도형은 뜻을 발문에 풀어 쓴다(이름을 묻지 않음) · 직사각형은 대각선 길이를 준다 ·
// 트랙의 레인 폭과 재는 자리를 발문에. 굴리는 그림은 엔진에 없어 글로 짓는다(움직임의 차례를 발문이 말한다).

type RollRow =
  | { form: "reul"; a: number; turns: "full" | "one" }
  | {
      form: "rect";
      w: number;
      h: number;
      d: number;
      v: 0 | 1 | 2 | 3;
      n: 2 | 3 | 4 | 5;
      /** 보기에 먼저 쓸 실수 — 정답의 크기 순위가 한 자리로 굳지 않게 */
      prefer?: readonly string[];
    }
  | { form: "track"; w: number; lane: number; bends: 1 | 2 };

const VNAME = ["A", "B", "C", "D"] as const;

function rollFrom(row: RollRow): Built {
  let ans: number; // π 의 계수
  let named: Named[];
  let core: string;
  let content: string;
  let solution: string[];
  let key: string;
  let distinct: string;
  let unit = "\\mathrm{cm}";
  const pi = (v: number) => (v === 1 ? "\\pi" : `${v}\\pi`);
  if (row.form === "reul") {
    const { a, turns } = row;
    const arc = (2 * a) / 6; // 반지름 a, 중심각 60° 인 호의 길이 ÷ π
    if (!Number.isInteger(arc))
      throw new Error(`호의 길이가 정수 π 가 아니다 ${a}`);
    const full = turns === "full";
    ans = full ? 3 * arc : arc;
    core = "호의 중심각을 120° 로 봄";
    named = [
      { name: core, v: full ? 6 * arc : 2 * arc },
      { name: "반지름을 한 변의 절반으로 봄", v: ans / 2 },
      { name: "원 한 바퀴의 둘레로 셈", v: full ? 2 * a : (2 * a) / 3 },
      {
        name: full ? "호 하나만 셈" : "세 호를 모두 셈",
        v: full ? arc : 3 * arc,
      },
    ];
    // r10 검토 44 · 50 — 한 바퀴는 «처음 모양으로 돌아올 때까지»를 빼고, 호 하나는 시작과 끝의 자리를 정한다
    const head = `한 변의 길이가 $${a}\\,\\mathrm{cm}$인 정삼각형 $ABC$에서, 각 꼭짓점을 중심으로 하고 한 변의 길이를 반지름으로 하여 나머지 두 꼭짓점을 잇는 호를 그렸다.`;
    content = full
      ? `${head} 이 세 호로 둘러싸인 도형을 직선 위에 세워 미끄러지지 않게 한 바퀴 굴렸을 때, 도형이 직선 위에서 움직인 거리는 몇 $\\mathrm{cm}$인지 구하시오.`
      : `${head} 이 세 호로 둘러싸인 도형을 꼭짓점 $B$가 직선에 닿게 놓고, 호 $BC$가 점 $B$부터 점 $C$까지 차례로 직선에 닿도록 미끄러지지 않게 굴렸다. 점 $B$가 닿았던 자리와 점 $C$가 닿은 자리 사이의 거리는 몇 $\\mathrm{cm}$인지 구하시오.`;
    solution = [
      full
        ? `도형이 미끄러지지 않고 구르므로 움직인 거리는 직선에 닿은 호의 길이와 같다.`
        : `미끄러지지 않고 구르므로 두 자리 사이의 거리는 호 $BC$의 길이와 같다.`,
      `호 하나는 반지름의 길이가 $${a}\\,\\mathrm{cm}$이고 중심각의 크기가 정삼각형의 한 내각인 $60^{\\circ}$인 부채꼴의 호이므로 길이는 $2\\pi\\times${a}\\times\\dfrac{60}{360}=${pi(arc)}\\,(\\mathrm{cm})$이다.`,
      full
        ? `한 바퀴 구르면 세 호가 모두 직선에 닿으므로 움직인 거리는 $3\\times${pi(arc)}=${pi(ans)}\\,(\\mathrm{cm})$이다.`
        : `따라서 두 자리 사이의 거리는 $${pi(ans)}\\,\\mathrm{cm}$이다.`,
    ];
    key = `roll|reul|${a}|${turns}`;
    distinct = `roll-reul|${turns}`;
  } else if (row.form === "rect") {
    const { w, h, d, v, n } = row;
    if (w * w + h * h !== d * d)
      throw new Error(`대각선이 맞지 않는다 ${w} ${h} ${d}`);
    const dist = (p: number, q: number) => {
      const k = (q - p + 4) % 4;
      if (k === 0) return 0;
      if (k === 2) return d;
      return Math.min(p, q) === 0 && Math.max(p, q) === 3
        ? h
        : Math.min(p, q) % 2 === 0
          ? w
          : h;
    };
    const radiiOf = (count: number, back = false) =>
      Array.from({ length: count }, (_, j) =>
        dist(v, back ? (4 - j) % 4 : (1 + j) % 4),
      );
    const total = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
    const radii = radiiOf(n);
    const sum = total(radii);
    if (sum % 2 !== 0) throw new Error(`π/2 × ${sum} 가 정수 π 가 아니다`);
    ans = sum / 2;
    core = "대각선을 반지름으로 하는 호를 빠뜨림";
    const noDiag = radii.filter((x) => x !== d).reduce((s, x) => s + x, 0);
    named = preferFirst(
      [
        { name: core, v: noDiag / 2 },
        { name: "호마다 반원으로 셈", v: sum },
        {
          name: "대각선 대신 긴 변을 씀",
          v:
            radii
              .map((x) => (x === d ? Math.max(w, h) : x))
              .reduce((s, x) => s + x, 0) / 2,
        },
        ...(radii.includes(0)
          ? [
              {
                name: "꼭짓점이 축이 된 차례에도 호를 셈",
                v: (sum + Math.max(w, h)) / 2,
              },
            ]
          : []),
        // 굴린 횟수 · 방향을 잘못 읽은 값 — 정답과 같으면 던진다(r10 검토 43 · 47)
        { name: "한 번 덜 굴림", v: total(radiiOf(n - 1)) / 2 },
        { name: "한 번 더 굴림", v: total(radiiOf(n + 1)) / 2 },
        {
          name: "왼쪽 꼭짓점을 중심으로 반대로 굴림",
          v: total(radiiOf(n, true)) / 2,
        },
      ].filter((x) => x.v > 0),
      row.prefer,
    );
    content = `가로의 길이가 $${w}\\,\\mathrm{cm}$, 세로의 길이가 $${h}\\,\\mathrm{cm}$이고 대각선의 길이가 $${d}\\,\\mathrm{cm}$인 직사각형 $ABCD$가 변 $AB$를 직선 위에 두고 놓여 있다. 점 $A$가 왼쪽, 점 $B$가 오른쪽에 있고, 점 $C$, $D$는 각각 점 $B$, $A$의 위에 있다. 이 직사각형을 직선에 닿은 오른쪽 꼭짓점을 중심으로 시계 방향으로 $90^{\\circ}$씩 미끄러지지 않게 $${n}$번 굴렸을 때, 꼭짓점 $${VNAME[v]}$가 움직인 거리는 몇 $\\mathrm{cm}$인지 구하시오.`;
    solution = [
      `한 번 굴릴 때마다 꼭짓점 $${VNAME[v]}$는 그때 직선에 닿은 오른쪽 꼭짓점을 중심으로 중심각이 $90^{\\circ}$인 호를 그린다. 반지름은 꼭짓점 $${VNAME[v]}$와 중심 사이의 거리이다.`,
      `중심은 차례로 ${radii.map((_, j) => `$${VNAME[(1 + j) % 4]}$`).join(", ")}이고, 반지름은 차례로 ${radii.map((x) => `$${x}\\,\\mathrm{cm}$`).join(", ")}이다.${radii.includes(0) ? ` 자기 자신이 중심일 때는 움직이지 않는다.` : ""}`,
      `따라서 움직인 거리는 $2\\pi\\times\\dfrac{90}{360}\\times(${radii.filter((x) => x > 0).join("+")})=\\dfrac{\\pi}{2}\\times ${sum}=${pi(ans)}\\,(\\mathrm{cm})$이다.`,
    ];
    key = `roll|rect|${w}|${h}|${VNAME[v]}|${n}`;
    distinct = `roll-rect|${w / d}|${h / d}|${v}|${n}`;
  } else {
    const { w, lane, bends } = row;
    unit = "\\mathrm{m}";
    ans = bends * (lane - 1) * w;
    core = "곡선 구간마다 원 한 바퀴의 둘레 차로 셈";
    named = [
      { name: core, v: 2 * ans },
      { name: "반지름의 차를 레인 폭 하나로만 봄", v: bends * w },
      { name: "레인 번호를 그대로 곱함", v: bends * lane * w },
      { name: "곡선 구간을 하나만 셈", v: bends === 2 ? ans / 2 : 2 * ans },
    ];
    content = `직선 구간 둘과 반원 모양의 곡선 구간 둘로 이루어진 육상 트랙이 있다. 레인의 폭은 모두 $${w}\\,\\mathrm{m}$이고, 각 레인의 거리는 그 레인의 안쪽 선을 따라 잰다. 곡선 구간을 ${bends === 1 ? "한 번" : "두 번"} 지나는 경주에서 모든 선수가 같은 거리를 달리도록 출발선을 정할 때, $${lane}$번 레인의 출발선은 $1$번 레인의 출발선보다 몇 $\\mathrm{m}$ 앞에 있어야 하는지 구하시오. (단, 레인 번호는 안쪽부터 $1$, $2$, $3$, $\\cdots$이다.)`;
    solution = [
      `$1$번 레인 안쪽 선의 곡선 구간 반지름을 $r\\,\\mathrm{m}$라 하면 $${lane}$번 레인 안쪽 선의 반지름은 $(r+${(lane - 1) * w})\\,\\mathrm{m}$이다.`,
      `반원 하나의 길이의 차는 $\\pi\\times(r+${(lane - 1) * w})-\\pi\\times r=${pi((lane - 1) * w)}\\,(\\mathrm{m})$이고, 직선 구간의 길이는 같다.`,
      bends === 1
        ? `곡선 구간을 한 번 지나므로 출발선은 $${pi(ans)}\\,\\mathrm{m}$ 앞에 있어야 한다.`
        : `곡선 구간을 두 번 지나므로 출발선은 $2\\times${pi((lane - 1) * w)}=${pi(ans)}\\,(\\mathrm{m})$ 앞에 있어야 한다.`,
    ];
    key = `roll|track|${w}|${lane}|${bends}`;
    distinct = `roll-track|${lane}|${bends}`;
  }
  if (!Number.isInteger(ans)) throw new Error(`답이 정수 π 가 아니다 ${key}`);
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${key}`);
  if (!named.some((x) => x.name === core))
    throw new Error(`핵심 실수 없음 ${key}`);
  void unit;
  return {
    key,
    distinct: [distinct],
    tag: row.form,
    answer: ans,
    named,
    core: [core],
    body: {
      content,
      answer: M(pi(ans)),
      distractors: wrongs4(ans, named).map((s) =>
        M(pi(Number(s.slice(1, -1)))),
      ),
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { ans },
    },
  };
}

const ROLL_ROWS: readonly RollRow[] = [
  { form: "reul", a: 9, turns: "full" },
  { form: "reul", a: 12, turns: "one" },
  // 47 · 43 — 축이 자기 자신인 차례 때문에 한 번 덜 굴려도 맞던 줄을 바꿨다(r10 검토)
  { form: "rect", w: 4, h: 3, d: 5, v: 0, n: 5 },
  { form: "rect", w: 8, h: 6, d: 10, v: 0, n: 2 },
  // 검토가 낸 «꼭짓점 C, 3번»은 대각선 호가 없어 핵심 실수가 정답과 같다 — 꼭짓점 D, 5번으로
  {
    form: "rect",
    w: 6,
    h: 8,
    d: 10,
    v: 3,
    n: 5,
    prefer: [
      "대각선을 반지름으로 하는 호를 빠뜨림",
      "한 번 덜 굴림",
      "왼쪽 꼭짓점을 중심으로 반대로 굴림",
      "한 번 더 굴림",
    ],
  },
  { form: "rect", w: 12, h: 5, d: 13, v: 1, n: 3 },
  { form: "track", w: 1, lane: 4, bends: 1 },
  { form: "track", w: 1, lane: 3, bends: 2 },
  // 49 — 레인 폭은 실제에 가깝게 1 m, 곡선 구간 두 번(r10 검토)
  { form: "track", w: 1, lane: 5, bends: 2 },
];
export const ROLL_CATALOG = fixedCatalog(ROLL_ROWS, rollFrom);

// ───────────────────────── M1-139 정다면체 — 조건으로 정하기 · 성질 판별 ─────────────────────────
//
// 095(정팔면체 이웃한 면을 펼친 최단 거리)는 짓지 않는다 — 펼친 두 정삼각형이 만드는 사각형의 대각선이라
// 길이가 모서리와 같다고 바로 말할 수 있는 꼴이 없다(모서리를 따라가는 길이면 펼칠 까닭이 없다).
// 066 은 «쌍대» 라는 말을 쓰지 않고 «각 면의 한가운데에 있는 점을 이어 만든 정다면체»로 적는다.

type Solid = { name: string; V: number; E: number; F: number };
const SOLIDS = {
  정사면체: {
    name: "정사면체",
    V: 4,
    E: 6,
    F: 4,
    face: 3,
    meet: 3,
    dual: "정사면체",
  },
  정육면체: {
    name: "정육면체",
    V: 8,
    E: 12,
    F: 6,
    face: 4,
    meet: 3,
    dual: "정팔면체",
  },
  정팔면체: {
    name: "정팔면체",
    V: 6,
    E: 12,
    F: 8,
    face: 3,
    meet: 4,
    dual: "정육면체",
  },
  정십이면체: {
    name: "정십이면체",
    V: 20,
    E: 30,
    F: 12,
    face: 5,
    meet: 3,
    dual: "정이십면체",
  },
  정이십면체: {
    name: "정이십면체",
    V: 12,
    E: 30,
    F: 20,
    face: 3,
    meet: 5,
    dual: "정십이면체",
  },
} as const;
type RegName = keyof typeof SOLIDS;
const POLY_KO = [
  "",
  "",
  "",
  "삼",
  "사",
  "오",
  "육",
  "칠",
  "팔",
  "구",
  "십",
] as const;
const prismOf = (n: number): Solid => ({
  name: `${POLY_KO[n]}각기둥`,
  V: 2 * n,
  E: 3 * n,
  F: n + 2,
});
const pyrOf = (n: number): Solid => ({
  name: `${POLY_KO[n]}각뿔`,
  V: n + 1,
  E: 2 * n,
  F: n + 1,
});
const frusOf = (n: number): Solid => ({
  name: `${POLY_KO[n]}각뿔대`,
  V: 2 * n,
  E: 3 * n,
  F: n + 2,
});

type AskKey = "VE" | "EF" | "VF" | "EmV" | "VEF";
const ASK: Record<
  AskKey,
  { tex: string; say: string; f: (s: Solid) => number }
> = {
  VE: {
    tex: "v+e",
    say: "꼭짓점의 개수와 모서리의 개수의 합",
    f: (s) => s.V + s.E,
  },
  EF: {
    tex: "e+f",
    say: "모서리의 개수와 면의 개수의 합",
    f: (s) => s.E + s.F,
  },
  VF: {
    tex: "v+f",
    say: "꼭짓점의 개수와 면의 개수의 합",
    f: (s) => s.V + s.F,
  },
  EmV: {
    tex: "e-v",
    say: "모서리의 개수에서 꼭짓점의 개수를 뺀 값",
    f: (s) => s.E - s.V,
  },
  VEF: {
    tex: "v+e+f",
    say: "꼭짓점, 모서리, 면의 개수의 합",
    f: (s) => s.V + s.E + s.F,
  },
};

type PickRow =
  | { form: "reg"; ext: number; meet: number; ask: AskKey }
  | { form: "prism" | "pyr" | "frus"; ext: number; ask: AskKey };

function pickFrom(row: PickRow): Built {
  const n = 360 / row.ext;
  if (!Number.isInteger(n) || n < 3 || n > 10)
    throw new Error(`외각으로 정다각형이 안 선다 ${row.ext}`);
  const ask = ASK[row.ask];
  let solid: Solid;
  let conds: string[];
  let why: string;
  let named: Named[];
  let core: string;
  const swapVF = (s: Solid): Solid => ({ ...s, V: s.F, F: s.V });
  if (row.form === "reg") {
    const reg = Object.values(SOLIDS).find(
      (s) => s.face === n && s.meet === row.meet,
    );
    if (!reg) throw new Error(`그런 정다면체가 없다 ${n} ${row.meet}`);
    solid = reg;
    conds = [
      `각 면은 모두 합동인 정다각형이고, 각 꼭짓점에 모인 면의 개수는 모두 같다.`,
      `한 면의 한 외각의 크기는 $${row.ext}^{\\circ}$이다.`,
      `한 꼭짓점에 모인 면의 개수는 $${row.meet}$이다.`,
    ];
    why = `정다각형의 외각의 크기의 합은 $360^{\\circ}$이므로 한 외각의 크기가 $${row.ext}^{\\circ}$인 정다각형의 변의 개수는 $360\\div${row.ext}=${n}$이고, 이 다각형은 정${POLY_KO[n]}각형이다. 면이 정${POLY_KO[n]}각형이고 한 꼭짓점에 모인 면이 $${row.meet}$개인 정다면체는 ${reg.name}이다.`;
    const dual = SOLIDS[reg.dual as RegName];
    core = "꼭짓점의 개수와 면의 개수를 바꿈";
    named = [
      { name: core, v: ask.f(swapVF(solid)) },
      {
        name: "한 꼭짓점에 모인 면의 수와 면의 모양을 바꿔 정다면체를 정함",
        v: ask.f(dual),
      },
      { name: "모서리를 두 번 셈", v: ask.f({ ...solid, E: 2 * solid.E }) },
    ];
  } else {
    const make =
      row.form === "prism" ? prismOf : row.form === "pyr" ? pyrOf : frusOf;
    solid = make(n);
    const base = `밑면은 한 외각의 크기가 $${row.ext}^{\\circ}$인 정다각형이다.`;
    conds =
      row.form === "prism"
        ? [
            `두 밑면은 서로 평행하고 합동인 다각형이다.`,
            `옆면은 모두 직사각형이다.`,
            base,
          ]
        : row.form === "pyr"
          ? [
              `밑면은 다각형 하나이다.`,
              `옆면은 모두 한 꼭짓점에서 만나는 삼각형이다.`,
              base,
            ]
          : [
              `두 밑면은 서로 평행하지만 크기가 다르다.`,
              `옆면은 모두 사다리꼴이다.`,
              base,
            ];
    const kind =
      row.form === "prism" ? "각기둥" : row.form === "pyr" ? "각뿔" : "각뿔대";
    why = `정다각형의 외각의 크기의 합은 $360^{\\circ}$이므로 밑면의 변의 개수는 $360\\div${row.ext}=${n}$이고 밑면은 정${POLY_KO[n]}각형이다. 또, 조건 (가), (나)를 만족하는 입체는 ${kind}이므로 ${solid.name}이다.`;
    core = row.form === "pyr" ? "각뿔을 각기둥으로 봄" : "각뿔로 봄";
    named = [
      { name: core, v: ask.f(row.form === "pyr" ? prismOf(n) : pyrOf(n)) },
      { name: "꼭짓점의 개수와 면의 개수를 바꿈", v: ask.f(swapVF(solid)) },
      { name: "모서리를 두 번 셈", v: ask.f({ ...solid, E: 2 * solid.E }) },
      {
        name: "외각 대신 한 내각으로 변의 수를 셈",
        v: ask.f(make(Math.round(360 / (180 - row.ext)))),
      },
    ]
      .filter(
        (x) =>
          Number.isInteger(360 / (180 - row.ext)) ||
          x.name !== "외각 대신 한 내각으로 변의 수를 셈",
      )
      // 각뿔은 꼭짓점과 면의 개수가 같아 바꿔도 같다
      .filter(
        (x) =>
          row.form !== "pyr" || x.name !== "꼭짓점의 개수와 면의 개수를 바꿈",
      );
  }
  const ans = ask.f(solid);
  for (const x of named)
    if (near(x.v, ans))
      throw new Error(`«${x.name}» 으로도 맞는다 ${row.form} ${row.ext}`);
  const marks = ["(가)", "(나)", "(다)"];
  return {
    key: `pick|${row.form}|${row.ext}|${row.form === "reg" ? row.meet : ""}|${row.ask}`,
    distinct: [`pick-solid|${solid.name}`],
    tag: row.form,
    answer: ans,
    named,
    core: [core],
    body: {
      content: [
        // 묻는 식에 쓰는 글자만 이름을 붙인다(r10 검토 52 · 54 · 55 · 60 · 61)
        `다음 조건을 모두 만족하는 다면체의 ${(
          [
            ["v", "꼭짓점"],
            ["e", "모서리"],
            ["f", "면"],
          ] as const
        )
          .filter(([c]) => ask.tex.includes(c))
          .map(([c, w]) => `${w}의 개수를 $${c}$`)
          .join(", ")}라 할 때, $${ask.tex}$의 값을 구하시오.`,
        ...conds.map((c, i) => `${marks[i]} ${c}`),
      ].join("\n"),
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        why,
        `${solid.name}의 꼭짓점은 $${solid.V}$개, 모서리는 $${solid.E}$개, 면은 $${solid.F}$개이다.`,
        `따라서 ${ask.say}은 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { V: solid.V, E: solid.E, F: solid.F, ans },
    },
  };
}

const PICK_ROWS: readonly PickRow[] = [
  { form: "reg", ext: 120, meet: 4, ask: "VE" },
  { form: "reg", ext: 72, meet: 3, ask: "EF" },
  { form: "reg", ext: 120, meet: 5, ask: "EmV" },
  { form: "prism", ext: 40, ask: "VE" },
  { form: "pyr", ext: 45, ask: "VEF" },
  { form: "frus", ext: 60, ask: "VE" },
];

/** 066 — 한 정다면체에 대한 네 문장. 값이 참과 다르면 그 문장은 거짓이다. */
type RegClaimRow = {
  solid: RegName;
  face: number;
  meet: number;
  edge: number;
  dual: RegName;
  opts: readonly string[];
};

function regFrom(row: RegClaimRow): Built {
  const s = SOLIDS[row.solid];
  const truth = [
    row.face === s.face,
    row.meet === s.meet,
    row.edge === s.E,
    row.dual === s.dual,
  ];
  const T = maskOf(truth);
  if (sizeOf(T) < 1 || sizeOf(T) > 3)
    throw new Error(`옳은 것이 하나에서 셋이 아니다 ${row.solid}`);
  // 문장마다 흔한 실수 하나 — 그 실수를 하면 그 문장의 판단이 뒤집힌다
  const names = [
    "면의 모양과 한 꼭짓점에 모인 면의 수를 바꿈",
    "한 꼭짓점에 모인 면의 수를 면의 변의 수로 봄",
    "모서리를 두 번 셈",
    "각 면의 한가운데를 이으면 같은 정다면체가 된다고 봄",
  ];
  // 실수로 하는 판단 — 거짓 문장의 값이 실수의 값이면 참으로, 참 문장은 실수로 거짓으로 본다
  if (!truth[2] && row.edge !== 2 * s.E)
    throw new Error("모서리 거짓 값은 두 번 센 값");
  if (!truth[3] && row.dual !== row.solid)
    throw new Error("가운데 점 거짓 값은 자기 자신");
  if (!truth[1] && row.meet !== s.face)
    throw new Error("꼭짓점 거짓 값은 면의 변의 수");
  if (!truth[0] && row.face !== s.meet)
    throw new Error("면 모양 거짓 값은 꼭짓점에 모인 면의 수");
  const flips = truth.map((_, i) =>
    maskOf(truth.map((v, j) => (j === i ? !v : v))),
  );
  const named: Named[] = flips.map((v, i) => ({ name: names[i]!, v }));
  const five = fiveOf(row.opts, T);
  const at = five.indexOf(T);
  const ok = (b: boolean) => (b ? "옳다." : "옳지 않다.");
  const items = [
    `면의 모양은 정${POLY_KO[row.face]}각형이다.`,
    `한 꼭짓점에 모인 면의 개수는 $${row.meet}$이다.`,
    `모서리의 개수는 $${row.edge}$이다.`,
    `각 면의 한가운데에 있는 점을 이어 만든 정다면체는 ${row.dual}이다.`,
  ];
  const whys = [
    `${s.name}의 면은 정${POLY_KO[s.face]}각형이다. ${ok(truth[0]!)}`,
    `${s.name}의 한 꼭짓점에 모인 면은 $${s.meet}$개이다. ${ok(truth[1]!)}`,
    `면이 $${s.F}$개이고 한 면의 변이 $${s.face}$개이며, 모서리 하나는 두 면이 함께 쓰므로 모서리는 $${s.F}\\times${s.face}\\div2=${s.E}$(개)이다. ${ok(truth[2]!)}`,
    `${s.name}의 면은 $${s.F}$개이므로 각 면의 한가운데에 있는 점을 이으면 꼭짓점이 $${s.F}$개인 정다면체, 곧 ${s.dual}가 된다. ${ok(truth[3]!)}`,
  ];
  return {
    key: `reg|${row.solid}|${row.face}|${row.meet}|${row.edge}|${row.dual}`,
    distinct: [`reg-solid|${row.solid}`],
    tag: "claims",
    answer: T,
    named,
    core: [names[3]!],
    body: {
      content: [
        `${s.name}에 대한 설명으로 <보기>에서 옳은 것만을 있는 대로 고른 것은?`,
        "<보기>",
        ...items.map((x, i) => `${JAMO[i]}. ${x}`),
        ...five.map((m, i) => `${CHOICE_MARKS[i]} ${namesOf(m)}`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      distractors: [],
      solution: [
        ...whys.map((w, i) => `${JAMO[i]}. ${w}`),
        `따라서 옳은 것은 ${namesOf(T)}이고, 답은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { T, at: at + 1 },
    },
  };
}

const REG_ROWS: readonly RegClaimRow[] = [
  {
    solid: "정육면체",
    face: 4,
    meet: 4,
    edge: 24,
    dual: "정팔면체",
    opts: ["ㄱ, ㄹ", "ㄴ, ㄷ", "ㄷ, ㄹ", "ㄱ, ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ"],
  },
  {
    solid: "정팔면체",
    face: 3,
    meet: 4,
    edge: 12,
    dual: "정팔면체",
    opts: ["ㄱ, ㄴ", "ㄱ, ㄹ", "ㄱ, ㄴ, ㄷ", "ㄱ, ㄷ, ㄹ", "ㄴ, ㄷ, ㄹ"],
  },
  {
    solid: "정십이면체",
    face: 5,
    meet: 5,
    edge: 30,
    dual: "정이십면체",
    opts: ["ㄱ, ㄴ", "ㄱ, ㄷ", "ㄴ, ㄷ, ㄹ", "ㄱ, ㄴ, ㄹ", "ㄱ, ㄷ, ㄹ"],
  },
  // ㄱ 은 정오각형 — 정십이면체와 헷갈린 것(r10 검토 57). 면 모양이 늘 참인 자리를 없앤다
  {
    solid: "정이십면체",
    face: 5,
    meet: 3,
    edge: 30,
    dual: "정이십면체",
    opts: ["ㄱ", "ㄷ", "ㄱ, ㄴ", "ㄴ, ㄹ", "ㄷ, ㄹ"],
  },
  {
    solid: "정사면체",
    face: 3,
    meet: 3,
    edge: 12,
    dual: "정사면체",
    opts: ["ㄱ, ㄹ", "ㄴ, ㄷ", "ㄱ, ㄴ, ㄷ", "ㄱ, ㄴ, ㄹ", "ㄱ, ㄷ, ㄹ"],
  },
];
/** M1-139 — 034(조건으로 정하기)와 066(성질 판별)을 한 목록으로 */
export const POLYH_CATALOG = fixedCatalog(
  [
    ...PICK_ROWS.map((row) => ({ pick: row }) as const),
    ...REG_ROWS.map((row) => ({ reg: row }) as const),
  ],
  (x) => ("pick" in x ? pickFrom(x.pick) : regFrom(x.reg)),
);

// ───────────────────────── M1-143 공간에서의 위치 관계 ─────────────────────────
//
// 050 — 밑면이 직각사다리꼴인 사각기둥. 꼬인 위치 · 수직을 정수 좌표로 정확히 가린다(연장하면 만나는 것은 꼬인 위치가 아니다).
//       엔진의 각기둥은 정다각형 밑면뿐이라 꼭짓점의 자리를 발문에 적는다.
// 038 — 평행한 평면 여러 개와 그 모두에 수직인 평면이 공간을 나누는 수. 있는 유형 «직선의 개수 · 교점의 개수»는
//       평면 위의 셈이라 겹치지 않는다(3차 총괄 조건의 견줌).
// 084(직육면체 모서리를 따라 움직이기)는 이번에 짓지 않았다 — 답을 수 하나로 두면 길이의 합만 남는다.

type P3 = readonly [number, number, number];
const v3 = (a: P3, b: P3): P3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
const x3 = (a: P3, b: P3): P3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const d3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const zero3 = (a: P3) => a[0] === 0 && a[1] === 0 && a[2] === 0;

/** 사각기둥 ABCD-EFGH — 밑면 ABCD 는 AD ∥ BC, ∠A = ∠B = 90° 인 사다리꼴 */
function trapPrism(w: number, c: number, d: number, h: number) {
  const P: Record<string, P3> = {
    A: [0, 0, 0],
    B: [w, 0, 0],
    C: [w, c, 0],
    D: [0, d, 0],
    E: [0, 0, h],
    F: [w, 0, h],
    G: [w, c, h],
    H: [0, d, h],
  };
  const edges = [
    "AB",
    "BC",
    "CD",
    "DA",
    "EF",
    "FG",
    "GH",
    "HE",
    "AE",
    "BF",
    "CG",
    "DH",
  ];
  const faces = ["ABCD", "EFGH", "ABFE", "BCGF", "CDHG", "DAEH"];
  const dir = (e: string) => v3(P[e[0]!]!, P[e[1]!]!);
  const normal = (f: string) =>
    x3(v3(P[f[0]!]!, P[f[1]!]!), v3(P[f[0]!]!, P[f[2]!]!));
  const rel = (e1: string, e2: string): "par" | "meet" | "skew" => {
    const c1 = x3(dir(e1), dir(e2));
    if (zero3(c1)) return "par";
    return d3(v3(P[e1[0]!]!, P[e2[0]!]!), c1) === 0 ? "meet" : "skew";
  };
  /** 두 모서리가 선분으로서 만나는가(끝점을 함께 쓰는가) */
  const touch = (e1: string, e2: string) => [...e1].some((p) => e2.includes(p));
  return { edges, faces, dir, normal, rel, touch };
}

type SpaceRow =
  | {
      form: "skew";
      w: number;
      c: number;
      d: number;
      h: number;
      edge: string;
      face: string;
    }
  | { form: "pent"; edge: string; face: string }
  | {
      form: "plane";
      k: number;
      m: number;
      cross: boolean;
      /** 보기에 먼저 쓸 실수(r10 검토 64 · 68 — 정답이 늘 가장 크지 않게) */
      prefer?: readonly string[];
      /** 계산이 한 번뿐인 줄은 «기본»(r10 검토 67) */
      easy?: true;
    };

/**
 * 밑면이 정오각형인 오각기둥 ABCDE-FGHIJ(r10 검토 69). 좌표가 무리수라 허용 오차로 가린다.
 * 밑면의 각 변의 방향은 72° 씩 돌므로 서로 평행한 변도, 서로 수직인 옆면도 없다.
 */
function pentPrism() {
  const base = Array.from({ length: 5 }, (_, i): P3 => {
    const t = (2 * Math.PI * i) / 5;
    return [Math.cos(t), Math.sin(t), 0];
  });
  const names = "ABCDEFGHIJ";
  const P: Record<string, P3> = {};
  base.forEach((p, i) => {
    P[names[i]!] = p;
    P[names[i + 5]!] = [p[0], p[1], 2];
  });
  const ring = (o: number) =>
    Array.from(
      { length: 5 },
      (_, i) => `${names[o + i]}${names[o + ((i + 1) % 5)]}`,
    );
  const edges = [
    ...ring(0),
    ...ring(5),
    ...Array.from({ length: 5 }, (_, i) => `${names[i]}${names[i + 5]}`),
  ];
  const faces = [
    "ABCDE",
    "FGHIJ",
    ...Array.from(
      { length: 5 },
      (_, i) =>
        `${names[i]}${names[(i + 1) % 5]}${names[((i + 1) % 5) + 5]}${names[i + 5]}`,
    ),
  ];
  const eps = 1e-9;
  const small = (a: P3) =>
    Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) < eps;
  const dir = (e: string) => v3(P[e[0]!]!, P[e[1]!]!);
  const normal = (f: string) =>
    x3(v3(P[f[0]!]!, P[f[1]!]!), v3(P[f[0]!]!, P[f[2]!]!));
  const rel = (e1: string, e2: string): "par" | "meet" | "skew" => {
    const c1 = x3(dir(e1), dir(e2));
    if (small(c1)) return "par";
    return Math.abs(d3(v3(P[e1[0]!]!, P[e2[0]!]!), c1)) < eps ? "meet" : "skew";
  };
  const touch = (e1: string, e2: string) => [...e1].some((p) => e2.includes(p));
  const perp = (f: string, g: string) =>
    Math.abs(d3(normal(f), normal(g))) < eps;
  const par = (f: string, g: string) => small(x3(normal(f), normal(g)));
  return { edges, faces, rel, touch, perp, par };
}

function spaceFrom(row: SpaceRow): Built {
  let ans: number;
  let named: Named[];
  let core: string;
  let content: string;
  let solution: string[];
  let key: string;
  let distinct: string;
  if (row.form === "skew" || row.form === "pent") {
    const { edge, face } = row;
    const T =
      row.form === "pent"
        ? pentPrism()
        : (() => {
            const { w, c, d, h } = row;
            if (c === d || c <= 0 || d <= 0)
              throw new Error("사다리꼴이 아니다");
            const Q = trapPrism(w, c, d, h);
            return {
              ...Q,
              perp: (f: string, g: string) =>
                d3(Q.normal(f), Q.normal(g)) === 0,
              par: (f: string, g: string) =>
                zero3(x3(Q.normal(f), Q.normal(g))),
            };
          })();
    if (!T.edges.includes(edge) || !T.faces.includes(face))
      throw new Error("없는 모서리 · 면");
    const others = T.edges.filter((e) => e !== edge);
    const skew = others.filter((e) => T.rel(edge, e) === "skew");
    const fakeSkew = others.filter(
      (e) => T.rel(edge, e) === "meet" && !T.touch(edge, e),
    );
    const perp = T.faces.filter((f) => f !== face && T.perp(f, face));
    const parFaces = T.faces.filter((f) => f !== face && T.par(f, face));
    ans = skew.length + perp.length;
    core = "연장하면 만나는 모서리도 꼬인 위치로 셈";
    named = [
      { name: core, v: skew.length + fakeSkew.length + perp.length },
      ...(parFaces.length
        ? [
            {
              name: "평행한 면도 수직인 면으로 셈",
              v: skew.length + perp.length + parFaces.length,
            },
          ]
        : []),
      { name: "꼬인 위치의 모서리만 셈", v: skew.length },
      { name: "수직인 면만 셈", v: perp.length },
    ];
    if (fakeSkew.length === 0)
      throw new Error(`연장하면 만나는 모서리가 없다 ${edge}`);
    const seg = (e: string) => `$\\overline{${e}}$`;
    const solidText =
      row.form === "pent"
        ? `밑면이 정오각형 $ABCDE$이고, 옆모서리 $AF$, $BG$, $CH$, $DI$, $EJ$가 밑면에 수직인 오각기둥 $ABCDE$-$FGHIJ$가 있다.`
        : `밑면이 $\\overline{AD}\\parallel\\overline{BC}$, $\\angle A=\\angle B=90^{\\circ}$이고 $\\overline{AD}\\neq\\overline{BC}$인 사다리꼴 $ABCD$이고, 옆모서리 $AE$, $BF$, $CG$, $DH$가 밑면에 수직인 사각기둥 $ABCD$-$EFGH$가 있다.`;
    content = `${solidText} 모서리 $${edge}$와 꼬인 위치에 있는 모서리의 개수를 $a$, 면 $${face}$와 수직인 면의 개수를 $b$라 할 때, $a+b$의 값을 구하시오.`;
    solution = [
      `모서리 $${edge}$와 만나지도 않고 평행하지도 않은 모서리는 ${skew.map(seg).join(", ")}이므로 $a=${skew.length}$이다.`,
      `${fakeSkew.map(seg).join(", ")}는 모서리 $${edge}$와 끝점을 함께 쓰지 않지만, 같은 평면 위에 있고 평행하지 않으므로 연장하면 만난다. 꼬인 위치가 아니다.`,
      `면 $${face}$와 수직인 면은 ${perp.map((f) => `면 $${f}$`).join(", ")}이므로 $b=${perp.length}$이다.`,
      `따라서 $a+b=${skew.length}+${perp.length}=${ans}$이다.`,
    ];
    key =
      row.form === "pent"
        ? `space|pent|${edge}|${face}`
        : `space|skew|${row.w}|${row.c}|${row.d}|${row.h}|${edge}|${face}`;
    // 답을 정하는 값 — 두 개수의 짝 · 물은 모서리와 면의 종류(r10 검토 65 · 69)
    const baseFaces = T.faces.slice(0, 2);
    const edgeKind = baseFaces.some((f) =>
      [...edge].every((p) => f.includes(p)),
    )
      ? "밑면"
      : "옆";
    const faceKind = baseFaces.includes(face) ? "밑면" : "옆면";
    distinct = `space-skew|${row.form}|${skew.length},${perp.length}|${edgeKind}|${faceKind}`;
  } else {
    const { k, m, cross } = row;
    if (m < 1 || m > 2 || (m === 1 && cross))
      throw new Error("수직인 평면은 하나나 둘");
    const across = m === 1 ? 2 : cross ? 4 : 3;
    ans = (k + 1) * across;
    core = "평면의 개수를 더해 셈";
    named = preferFirst(
      [
        { name: core, v: k + 1 + across },
        { name: "평행한 평면이 나누는 칸을 평면의 개수로 봄", v: k * across },
        { name: "수직인 평면이 나누는 칸을 평면의 개수로 봄", v: (k + 1) * m },
        { name: "평면 사이의 칸만 셈", v: (k - 1) * across },
        { name: "평면마다 칸을 두 배로 셈", v: 2 ** (k + m) },
        ...(m === 2 && !cross
          ? [{ name: "서로 평행한 두 평면이 만난다고 봄", v: (k + 1) * 4 }]
          : []),
      ].filter((x) => x.v > 0),
      row.prefer,
    );
    const second =
      m === 1
        ? `이 ${k}개의 평면에 모두 수직인 평면 $1$개`
        : cross
          ? `이 ${k}개의 평면에 모두 수직이고 서로 수직으로 만나는 평면 $2$개`
          : `이 ${k}개의 평면에 모두 수직이고 서로 평행한 평면 $2$개`;
    content = `서로 평행한 평면 $${k}$개와 ${second}가 있다. 이 평면들로 나누어지는 공간은 모두 몇 개인지 구하시오.`;
    content = content.replace(`이 ${k}개의`, `이 $${k}$개의`);
    solution = [
      `서로 평행한 평면 $${k}$개는 공간을 $${k + 1}$개로 나눈다.`,
      m === 1
        ? `이 평면들에 모두 수직인 평면 $1$개는 그 각각을 다시 $2$개로 나눈다.`
        : cross
          ? `서로 수직으로 만나는 두 평면은 그 각각을 다시 $4$개로 나눈다.`
          : `서로 평행한 두 평면은 그 각각을 다시 $3$개로 나눈다.`,
      `따라서 나누어지는 공간은 $${k + 1}\\times${across}=${ans}$(개)이다.`,
    ];
    key = `space|plane|${k}|${m}|${cross}`;
    distinct = `space-plane-ans|${ans}`;
  }
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${key}`);
  return {
    key,
    distinct: [distinct],
    tag: row.form,
    answer: ans,
    named,
    core: [core],
    body: {
      content,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: solution.join("\n"),
      difficulty: row.form === "plane" && row.easy ? "기본" : "응용",
      facts: { ans },
    },
  };
}

const SPACE_ROWS: readonly SpaceRow[] = [
  { form: "skew", w: 4, c: 3, d: 6, h: 5, edge: "CD", face: "ABFE" },
  // 69 — 65 와 답을 정하는 값(꼬인 모서리 5 · 수직인 면 3)이 같아 정오각기둥으로 바꿨다(r10 검토)
  { form: "pent", edge: "AB", face: "ABGF" },
  { form: "skew", w: 4, c: 3, d: 6, h: 5, edge: "AB", face: "CDHG" },
  { form: "skew", w: 4, c: 3, d: 6, h: 5, edge: "EF", face: "DAEH" },
  { form: "plane", k: 3, m: 1, cross: false, easy: true },
  {
    form: "plane",
    k: 2,
    m: 2,
    cross: true,
    prefer: [
      "평면의 개수를 더해 셈",
      "평행한 평면이 나누는 칸을 평면의 개수로 봄",
      "수직인 평면이 나누는 칸을 평면의 개수로 봄",
      "평면마다 칸을 두 배로 셈",
    ],
  },
  {
    form: "plane",
    k: 4,
    m: 2,
    cross: false,
    prefer: [
      "평면의 개수를 더해 셈",
      "평행한 평면이 나누는 칸을 평면의 개수로 봄",
      "평면 사이의 칸만 셈",
      "서로 평행한 두 평면이 만난다고 봄",
    ],
  },
  { form: "plane", k: 3, m: 2, cross: true },
];
export const SPACE_CATALOG = fixedCatalog(SPACE_ROWS, spaceFrom);

// ───────────────────────── M1-144 정육면체를 평면으로 자른 두 입체의 모서리 ─────────────────────────
//
// 한 꼭짓점과 두 모서리 위의 분점을 지나는 평면으로 자른다. 정수 좌표(한 모서리 6)에서 꼭짓점마다 평면의 어느 쪽인지
// 부호로 가려, 자른 면의 꼭짓점 수(k) · 잘린 모서리 수(c) · 평면 위에 놓인 모서리 수를 센다.
// 두 입체의 모서리 수의 합 = (평면 위에 놓이지 않은 원래 모서리) + c + 2k — 오일러 공식은 쓰지 않는다(중1 밖).
// 엔진의 정육면체 그림에는 자르는 면을 그리는 칸이 없어 글로 짓는다.

const CUBE: Record<string, P3> = {
  A: [0, 0, 0],
  B: [6, 0, 0],
  C: [6, 6, 0],
  D: [0, 6, 0],
  E: [0, 0, 6],
  F: [6, 0, 6],
  G: [6, 6, 6],
  H: [0, 6, 6],
};
const CUBE_EDGES = [
  "AB",
  "BC",
  "CD",
  "DA",
  "EF",
  "FG",
  "GH",
  "HE",
  "AE",
  "BF",
  "CG",
  "DH",
];

/** 모서리 XY 위에서 X 쪽으로부터 p : q 로 나누는 점 */
type DivPt = { edge: string; p: number; q: number };
/** why — 자른 면이 왜 그 점 · 모서리를 지나는지(중1 말 · 닮음 없이 — r10 검토 71 · 73 · 74) */
type SliceRow = { at: string; P: DivPt; Q: DivPt; why?: string };

function divPoint(d: DivPt): P3 {
  const a = CUBE[d.edge[0]!]!;
  const b = CUBE[d.edge[1]!]!;
  const t = d.p / (d.p + d.q);
  const x: P3 = [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  if (!x.every(Number.isInteger))
    throw new Error(`분점이 격자점이 아니다 ${d.edge}`);
  return x;
}

function sliceCount(row: SliceRow) {
  const V = CUBE[row.at]!;
  const n = x3(v3(V, divPoint(row.P)), v3(V, divPoint(row.Q)));
  if (zero3(n)) throw new Error("세 점이 한 직선 위");
  const s = (k: string) => Math.sign(d3(n, v3(V, CUBE[k]!)));
  const signs = Object.keys(CUBE).map(s);
  if (!signs.includes(1) || !signs.includes(-1))
    throw new Error("평면이 정육면체를 가르지 않는다");
  const onV = Object.keys(CUBE).filter((k) => s(k) === 0);
  const crossed = CUBE_EDGES.filter((e) => s(e[0]!) * s(e[1]!) < 0);
  const inPlane = CUBE_EDGES.filter((e) => s(e[0]!) === 0 && s(e[1]!) === 0);
  const k = onV.length + crossed.length; // 자른 면의 꼭짓점 수
  const side = (sg: number) => ({
    verts: Object.keys(CUBE).filter((x) => s(x) === sg).length + k,
    edges:
      CUBE_EDGES.filter(
        (e) => !inPlane.includes(e) && (s(e[0]!) === sg || s(e[1]!) === sg),
      ).length + k,
  });
  return { k, crossed, inPlane, onV, plus: side(1), minus: side(-1) };
}

const NGON = ["", "", "", "삼각형", "사각형", "오각형", "육각형"] as const;

function sliceFrom(row: SliceRow): Built {
  const r = sliceCount(row);
  const ans = r.plus.edges + r.minus.edges;
  const kept = 12 - r.inPlane.length;
  if (ans !== kept + r.crossed.length + 2 * r.k)
    throw new Error("모서리 합의 식이 맞지 않는다");
  if (r.k < 3) throw new Error("자른 면이 다각형이 아니다");
  const core = "자른 면의 변을 한 입체에만 셈";
  const named: Named[] = [
    { name: core, v: ans - r.k },
    { name: "잘린 모서리를 한 번만 셈", v: ans - r.crossed.length },
    // 더 많이 세는 실수 — 정답이 늘 가장 큰 수가 되지 않게 앞에 둔다(r10 검토 71 · 72 · 73)
    ...(r.inPlane.length
      ? [
          {
            name: "자른 면에 놓인 원래 모서리를 따로 더 셈",
            v: ans + r.inPlane.length,
          },
        ]
      : []),
    {
      name: "나뉜 모서리를 원래 모서리로도 더 셈",
      v: ans + r.crossed.length,
    },
    { name: "원래 모서리에 자른 면의 변만 더함", v: 12 + r.k },
    { name: "두 입체의 꼭짓점 수의 합을 셈", v: r.plus.verts + r.minus.verts },
  ];
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${row.at}`);
  const pt = (name: string, d: DivPt) =>
    `점 $${name}$는 모서리 $${d.edge}$ 위에 있고 $\\overline{${d.edge[0]}${name}}:\\overline{${name}${d.edge[1]}}=${d.p}:${d.q}$이다`;
  const segs = (es: readonly string[]) =>
    es.map((e) => `$\\overline{${e}}$`).join(", ");
  const single = kept - r.crossed.length;
  return {
    key: `slice|${row.at}|${row.P.edge}${row.P.p}${row.P.q}|${row.Q.edge}${row.Q.p}${row.Q.q}`,
    // 자른 면의 꼴이 같으면 모서리의 셈도 같다 — 같은 문항으로 본다
    distinct: [`slice-shape|${r.k}|${r.crossed.length}|${r.inPlane.length}`],
    tag: `k${r.k}`,
    answer: ans,
    named,
    core: [core],
    body: {
      content: `정육면체 $ABCD$-$EFGH$에서 ${pt("P", row.P)}. 또, ${pt("Q", row.Q)}. 세 점 $${row.at}$, $P$, $Q$를 지나는 평면으로 이 정육면체를 잘라 두 입체로 나누었을 때, 두 입체의 모서리의 개수의 합을 구하시오. (단, 정육면체의 아랫면은 $ABCD$, 윗면은 $EFGH$이고 $\\overline{AE}$, $\\overline{BF}$, $\\overline{CG}$, $\\overline{DH}$는 옆모서리이다.)`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        ...(row.why ? [row.why] : []),
        `세 점을 지나는 평면으로 자른 면의 꼭짓점은 ${[...r.onV.map((v) => `점 $${v}$`), ...r.crossed.map((e) => `모서리 $${e}$ 위의 점`)].join(", ")}이므로 자른 면은 ${NGON[r.k]}이다.`,
        `자른 면의 변 $${r.k}$개는 두 입체 모두의 모서리가 된다.`,
        r.crossed.length
          ? `평면이 가로지르는 원래 모서리 ${segs(r.crossed)}는 둘로 나뉘어 두 입체에 하나씩 들어간다.`
          : `평면이 가로지르는 원래 모서리는 없다.`,
        r.inPlane.length
          ? `원래 모서리 ${segs(r.inPlane)}는 자른 면의 변이 되었으므로 따로 세지 않는다. 나머지 원래 모서리 $${single}$개는 한 입체에만 들어간다.`
          : `나머지 원래 모서리 $${single}$개는 한 입체에만 들어간다.`,
        `따라서 두 입체의 모서리의 개수의 합은 $${single}+2\\times${r.crossed.length}+2\\times${r.k}=${ans}$이다. (두 입체의 모서리는 각각 $${r.plus.edges}$개, $${r.minus.edges}$개이다.)`,
      ].join("\n"),
      difficulty: "응용",
      facts: { k: r.k, c: r.crossed.length, ans },
    },
  };
}

const SLICE_ROWS: readonly SliceRow[] = [
  { at: "E", P: { edge: "AB", p: 1, q: 2 }, Q: { edge: "AD", p: 1, q: 2 } },
  {
    at: "G",
    P: { edge: "AB", p: 1, q: 2 },
    Q: { edge: "AD", p: 1, q: 2 },
    why: "직선 $PQ$는 $\\overline{CB}$, $\\overline{CD}$의 연장선과 만난다. 그 두 점과 점 $G$를 이은 선이 각각 모서리 $BF$, $DH$와 만난다.",
  },
  {
    at: "E",
    P: { edge: "AB", p: 1, q: 2 },
    Q: { edge: "DC", p: 1, q: 2 },
    why: "$\\overline{PQ}$와 $\\overline{EH}$는 모두 $\\overline{AD}$와 평행하므로 네 점 $E$, $P$, $Q$, $H$는 한 평면 위에 있다.",
  },
  {
    at: "E",
    P: { edge: "BF", p: 2, q: 1 },
    Q: { edge: "CG", p: 1, q: 2 },
    why: "평행한 두 면을 한 평면으로 자른 선은 평행하므로, 면 $DCGH$에는 $\\overline{EP}$와 평행한 선이 점 $Q$에서 시작해 모서리 $DH$와 만난다.",
  },
];
export const SLICE_CATALOG = fixedCatalog(SLICE_ROWS, sliceFrom);

/** 시험용 — 한 줄을 지어 본다(변이 시험이 가드를 부른다) */
export const MID_P_TEST = {
  relFrom,
  hidFrom,
  cutFrom,
  coneFrom,
  revFrom,
  rollFrom,
  pickFrom,
  regFrom,
  spaceFrom,
  sliceFrom,
  sliceCount,
};

// ───────────────────────── 등록 ─────────────────────────

export const GAP2_MID_P: TypeEntry[] = [
  midGapEntry(
    "중1",
    "상대도수",
    "M1-124",
    "두 반의 상대도수 분포 그래프를 견주어 판별하기",
    REL_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "도수분포다각형",
    "M1-126",
    "학생 수가 같은 두 반에서 모르는 도수 구하기",
    HID_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "뿔의 겉넓이와 부피",
    "M1-128",
    "큰 뿔에서 잘라 낸 뿔 · 기둥을 자른 뿔의 부피",
    CUT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "뿔의 겉넓이와 부피",
    "M1-129",
    "큰 밑면을 맞붙인 두 원뿔대의 겉넓이",
    CONE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "회전체",
    "M1-131",
    "회전축에 꼭짓점이 있거나 떨어진 직각삼각형을 돌린 입체의 겉넓이",
    REV_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "부채꼴의 호의 길이와 넓이",
    "M1-137",
    "도형을 굴릴 때 움직인 거리 · 트랙의 출발선",
    ROLL_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "정다면체",
    "M1-139",
    "조건으로 다면체를 정해 요소의 개수 세기 · 정다면체의 성질 판별",
    POLYH_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "공간에서 평면의 위치 관계",
    "M1-143",
    "연장하면 만나는 모서리를 뺀 꼬인 위치 · 평면이 나누는 공간",
    SPACE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "다면체",
    "M1-144",
    "정육면체를 평면으로 자른 두 입체의 모서리의 개수",
    SLICE_CATALOG.pick,
  ),
];
