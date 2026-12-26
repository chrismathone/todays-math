/**
 * 중학 보강 4차 — 중2-1 식 · 방정식 · 함수 활용 (midS).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M2-112 | 연립방정식의 활용(가격, 개수, 증감, 도형) | 세 정류장 구간 요금 → 중간에 내린 사람 · 비김이 있는 계단 놀이 |
 * | M2-113 | 지수법칙 | 앞의 두 수를 곱해 이어 가는 수의 지수 · 지수 등식을 만족시키는 자연수 순서쌍 |
 * | M2-115 | 연립방정식의 활용(일, 속력) | 순서 사이에 간격이 있는 두 경우의 총시간 |
 * | M2-117 | 여러 가지 연립방정식의 풀이 | A=B=C 의 해를 다른 방정식에 · 해가 주어진 A=B=C 의 미정계수 |
 * | M2-120 | 다항식의 곱셈과 나눗셈 | 곱셈 · 나눗셈 등식의 미지 다항식 · 두 식을 정리한 뒤 일차결합 |
 * | M2-121 | 일차함수의 활용(속력, 도형, 기타) | 늦게 출발해 동시에 도착하는 두 사람의 거리 |
 *
 * 모든 값은 생성기가 직접 셈한다 — 줄마다 적은 수는 문제의 조건뿐이다.
 * 실수의 이름은 셋까지만 두어 단답형으로 싣는다(넷이면 적재기가 객관식을 덧붙인다).
 */
import { M } from "../chooseShared";
import { numFinal } from "../m1Stat";
import type { TypeEntry } from "../types";
import {
  type Built,
  fixedCatalog,
  lin,
  type Named,
  near,
  wrongs4,
} from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────── 공용 ─────────────────────────

/** 수 뒤 조사 — 읽기가 받침으로 끝나면 앞 것 */
export const jo = (n: number, withFinal: string, without: string) =>
  numFinal(n) ? withFinal : without;
export const isInt = (v: number) => Number.isInteger(v);
/**
 * 식 뒤 조사 — 끝이 수면 그 수의 읽기로, 거듭제곱(^{n})이면 «제곱»(받침), 문자 x · y 는 받침 없음.
 */
export const texJo = (tex: string, withFinal: string, without: string) => {
  if (/\^\{\d+\}$/.test(tex)) return withFinal;
  const m = /(\d+)$/.exec(tex);
  if (m) return jo(Number(m[1]), withFinal, without);
  if (/[xyab]$/.test(tex)) return without;
  throw new Error(`조사를 못 정한다 ${tex}`);
};
/** 양변에 k 를 곱해 — k 가 1 이면 빼고 */
const times = (k: number, how: string) =>
  k === 1
    ? `두 식을 ${how === "빼면" ? "빼면" : "더하면"}`
    : `첫째 식의 양변에 $${k}$${jo(k, "을", "를")} 곱해 둘째 식${how === "빼면" ? "에서 빼면" : "에 더하면"}`;

/** 난도를 «기본»으로 — 적재기는 «기본» 이하를 계산 문항으로 싣는다 */
export const easy = (b: Built): Built => ({
  ...b,
  body: { ...b.body, difficulty: "기본" },
});

type Eq = readonly [number, number, number];
const lcmN = (a: number, b: number) => (a / gcdN(a, b)) * b;
/**
 * 연립방정식을 가감법으로 푸는 한 줄 — 식은 지면에 쓴 그대로(p·u + q·v = r) 받는다.
 * 공약수가 있으면 먼저 나누고, 계수의 최소공배수가 작은 문자를 없앤 뒤, 남은 값을 대입한다.
 */
export function elimLine(
  e1: Eq,
  e2: Eq,
  vars: readonly [string, string] = ["x", "y"],
): string {
  const parts: string[] = [];
  const red = (e: Eq, nth: string): Eq => {
    const g = gcdN(gcdN(Math.abs(e[0]), Math.abs(e[1])), Math.abs(e[2]));
    if (g <= 1) return e;
    const r: Eq = [e[0] / g, e[1] / g, e[2] / g];
    parts.push(
      `${nth} 식의 양변을 $${g}$${ro2(g)} 나누면 $${lin([
        [r[0], vars[0]],
        [r[1], vars[1]],
      ])}=${r[2]}$이고,`,
    );
    return r;
  };
  const a = red(e1, "첫째");
  const b = red(e2, "둘째");
  if (a[0] * b[1] - a[1] * b[0] === 0) throw new Error("해가 하나가 아니다");
  const L = (j: 0 | 1) => lcmN(Math.abs(a[j]), Math.abs(b[j]));
  const j: 0 | 1 = L(1) <= L(0) ? 1 : 0;
  const i: 0 | 1 = j === 1 ? 0 : 1;
  const m1 = L(j) / Math.abs(a[j]);
  const m2 = L(j) / Math.abs(b[j]);
  const same = Math.sign(a[j]) === Math.sign(b[j]);
  const s = same ? -1 : 1;
  let c = m1 * a[i] + s * m2 * b[i];
  let r = m1 * a[2] + s * m2 * b[2];
  let second = false;
  if (same && c < 0) {
    c = -c;
    r = -r;
    second = true;
  }
  const nm = (nth: string, m: number) =>
    m === 1
      ? `${nth} 식`
      : `${nth} 식의 양변에 $${m}$${jo(m, "을", "를")} 곱한 식`;
  const how =
    m1 === 1 && m2 === 1
      ? same
        ? second
          ? "둘째 식에서 첫째 식을 빼면"
          : "첫째 식에서 둘째 식을 빼면"
        : "두 식을 더하면"
      : same
        ? second
          ? `${nm("둘째", m2)}에서 ${nm("첫째", m1)}을 빼면`
          : `${nm("첫째", m1)}에서 ${nm("둘째", m2)}을 빼면`
        : `${nm("첫째", m1)}${m1 === 1 ? "에" : "과"} ${nm("둘째", m2)}을 더하면`;
  const vi = r / c;
  // 남은 문자는 그 문자의 계수가 작은 식에 넣는다
  const back = Math.abs(a[j]) <= Math.abs(b[j]) ? a : b;
  const vj = (back[2] - back[i] * vi) / back[j];
  if (!isInt(vi) || !isInt(vj)) throw new Error("해가 정수가 아니다");
  const toks = [
    ...parts,
    c === 1
      ? `${how} $${vars[i]}=${vi}$이다.`
      : `${how} $${lin([[c, vars[i]]])}=${r}$이므로 $${vars[i]}=${vi}$이다.`,
    `$${vars[i]}=${vi}$${jo(vi, "을", "를")} ${back === a ? "첫째" : "둘째"} 식에 대입하면 $${vars[j]}=${vj}$이다.`,
  ];
  return toks.join(" ");
}
/** 수 뒤 «으로/로» — 받침이 ㄹ 이 아닌 읽기(0 · 3 · 6)만 «으로» */
const ro2 = (n: number) =>
  [0, 3, 6].includes(Math.abs(n) % 10) ? "으로" : "로";

export function finish(
  key: string,
  distinct: string,
  tag: string,
  ans: number,
  allNamed: Named[],
  core: string,
  content: string,
  solution: string[],
  answerTex = M(ans),
): Built {
  if (allNamed.length > 3) throw new Error(`실수는 셋까지 ${key}`);
  const hit = allNamed.find((x) => x.name === core);
  if (!hit) throw new Error(`핵심 실수 없음 ${key}`);
  for (const x of allNamed)
    if (!Number.isFinite(x.v))
      throw new Error(`«${x.name}» 의 값이 없다 ${key}`);
  for (const x of allNamed)
    if (near(x.v, ans)) throw new Error(`«${x.name}» 으로도 맞는다 ${key}`);
  return {
    key,
    distinct: [`같은 짜임|${distinct}`],
    tag,
    answer: ans,
    named: allNamed,
    core: [core],
    body: {
      content,
      answer: answerTex,
      distractors: wrongs4(ans, allNamed),
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { ans },
    },
  };
}

/** 두 일차방정식 px+qy=r, sx+ty=u 의 해 (판별 0 이면 던진다) */
export function solve2(
  p: number,
  q: number,
  r: number,
  s: number,
  t: number,
  u: number,
): [number, number] {
  const det = p * t - q * s;
  if (det === 0) throw new Error("해가 하나로 정해지지 않는다");
  return [(r * t - q * u) / det, (p * u - r * s) / det];
}

// ───────────────────────── M2-112 구간 요금 · 계단 놀이 ─────────────────────────

type FareRow = {
  form: "bus";
  /** A→B · B→C · A→C 요금 */
  p: number;
  q: number;
  r: number;
  /** A 에서 탄 사람 · B 에서 더 탄 사람 · B 에서 내린 사람 */
  N: number;
  z: number;
  x: number;
  ask: "B" | "C";
};
type StairRow = {
  form: "stair";
  /** 이기면 a 칸 오르고 지면 b 칸 내려간다 */
  a: number;
  b: number;
  n: number;
  /** 비긴 횟수 · A 가 이긴 횟수 */
  d: number;
  w: number;
  ask: "w" | "B";
};

function fareFrom(row: FareRow | StairRow): Built {
  if (row.form === "bus") {
    const { p, q, r, N, z, x, ask } = row;
    const y = N - x;
    if (!(r > p && r > q && r < p + q))
      throw new Error("A→C 요금은 한 구간보다 비싸고 두 구간의 합보다 싸다");
    if (x <= 0 || y <= 0 || z <= 0) throw new Error("사람 수는 자연수");
    const R = p * x + r * y + q * z;
    const [sx, sy] = solve2(1, 1, N, p, r, R - q * z);
    if (!near(sx, x) || !near(sy, y)) throw new Error("다시 푼 값이 다르다");
    const ans = ask === "B" ? x : y + z;
    // 실수 — A→C 를 두 구간 요금의 합으로 · B 에서 탄 사람의 요금을 빠뜨림
    const [cx, cy] = solve2(1, 1, N, p, p + q, R - q * z);
    const [mx, my] = solve2(1, 1, N, p, r, R);
    const named: Named[] = [
      {
        name: "A에서 C까지 간 사람의 요금을 두 구간 요금의 합으로 셈",
        v: ask === "B" ? cx : cy + z,
      },
      { name: "B에서 탄 사람의 요금을 빠뜨림", v: ask === "B" ? mx : my + z },
      ask === "B"
        ? { name: "A에서 C까지 간 사람 수를 답함", v: y }
        : { name: "B에서 탄 사람을 빠뜨림", v: y },
    ];
    const what =
      ask === "B"
        ? "B에서 내린 사람은 몇 명인지"
        : "C에서 내린 사람은 몇 명인지";
    const content = `세 정류장 A, B, C를 차례로 지나는 버스의 요금은 A에서 B까지 $${p}$원, B에서 C까지 $${q}$원, A에서 C까지 $${r}$원이다. 이 버스는 A에서 $${N}$명을 태우고 출발하여 B에서 몇 명을 내려 주고 $${z}$명을 더 태운 뒤, C에서 남은 사람을 모두 내려 주었다. 이 버스가 받은 요금이 모두 $${R}$원일 때, ${what} 구하시오.`;
    const sol = [
      `A에서 타서 B에서 내린 사람을 $x$명, A에서 타서 C에서 내린 사람을 $y$명이라 하자.`,
      `A에서 탄 사람이 $${N}$명이므로 $x+y=${N}$이다.`,
      `B에서 탄 $${z}$명은 B에서 C까지 $${q}$원씩 냈으므로 $${p}x+${r}y+${q}\\times ${z}=${R}$, 곧 $${p}x+${r}y=${R - q * z}$이다.`,
      `${times(p, "빼면")} $${r - p}y=${(r - p) * y}$이므로 $y=${y}$, $x=${N}-${y}=${x}$이다.`,
      ask === "B"
        ? `따라서 B에서 내린 사람은 $${x}$명이다.`
        : `C에서 내린 사람은 A에서 탄 $${y}$명과 B에서 탄 $${z}$명이므로 $${y}+${z}=${ans}$(명)이다.`,
    ];
    return finish(
      `fare|bus|${p}|${q}|${r}|${N}|${z}|${x}|${ask}`,
      `bus|${p}|${q}|${r}|${N}|${z}|${x}`,
      "bus",
      ans,
      named,
      "A에서 C까지 간 사람의 요금을 두 구간 요금의 합으로 셈",
      content,
      sol,
    );
  }
  const { a, b, n, d, w, ask } = row;
  const l = n - d - w;
  if (l <= 0 || d <= 0 || w <= 0 || a <= b)
    throw new Error("이긴 · 진 · 비긴 횟수는 자연수 · 오르는 칸이 더 많다");
  const PA = a * w - b * l;
  const PB = a * l - b * w;
  if (PA <= 0) throw new Error("A 는 처음보다 위");
  if (ask === "B" && PB <= 0) throw new Error("B 도 처음보다 위");
  const [sw, sl] = solve2(1, 1, n - d, a, -b, PA);
  if (!near(sw, w) || !near(sl, l)) throw new Error("다시 푼 값이 다르다");
  const ans = ask === "w" ? w : PB;
  const [cw, cl] = solve2(1, 1, n, a, -b, PA);
  const core =
    "비긴 횟수를 빼지 않고 이긴 횟수와 진 횟수의 합을 전체 횟수로 둠";
  const named: Named[] = [
    { name: core, v: ask === "w" ? cw : a * cl - b * cw },
    ask === "w"
      ? { name: "A가 진 횟수를 답함", v: l }
      : { name: "B가 올라간 칸만 셈", v: a * l },
    ask === "w"
      ? { name: "진 사람이 내려가는 것을 빠뜨림", v: PA / a }
      : { name: "B가 이긴 횟수를 답함", v: l },
  ];
  const content = `A와 B 두 사람이 계단의 같은 칸에서 가위바위보를 하여 이긴 사람은 $${a}$칸 올라가고 진 사람은 $${b}$칸 내려가며, 비기면 두 사람 모두 그 자리에 있기로 하였다. 가위바위보를 $${n}$번 하는 동안 $${d}$번 비겼고, A는 처음 위치보다 $${PA}$칸 위에 있었다. ${
    ask === "w"
      ? "A가 이긴 횟수를 구하시오."
      : "이때 B는 처음 위치보다 몇 칸 위에 있었는지 구하시오."
  } (단, 계단은 충분히 길다.)`;
  const sol = [
    `A가 이긴 횟수를 $x$, 진 횟수를 $y$라 하자. 비긴 $${d}$번을 빼면 $x+y=${n}-${d}=${n - d}$이다.`,
    `A는 이길 때 $${a}$칸 오르고 질 때 $${b}$칸 내려가므로 $${a}x-${b === 1 ? "" : b}y=${PA}$이다.`,
    `${times(b, "더하면")} $${a + b}x=${(a + b) * w}$이므로 $x=${w}$, $y=${n - d}-${w}=${l}$이다.`,
    ask === "w"
      ? `따라서 A가 이긴 횟수는 $${w}$이다.`
      : `B는 $${l}$번 이기고 $${w}$번 졌으므로 $${a}\\times ${l}-${b}\\times ${w}=${PB}$, 곧 처음 위치보다 $${PB}$칸 위에 있었다.`,
  ];
  return finish(
    `fare|stair|${a}|${b}|${n}|${d}|${w}|${ask}`,
    `stair|${a}|${b}|${n}|${d}|${w}`,
    "stair",
    ans,
    named,
    core,
    content,
    sol,
  );
}

const FARE_ROWS: readonly (FareRow | StairRow)[] = [
  { form: "bus", p: 800, q: 600, r: 1200, N: 30, z: 8, x: 18, ask: "B" },
  { form: "bus", p: 700, q: 900, r: 1400, N: 40, z: 12, x: 22, ask: "C" },
  { form: "bus", p: 1000, q: 800, r: 1500, N: 36, z: 10, x: 20, ask: "B" },
  { form: "stair", a: 3, b: 1, n: 20, d: 4, w: 9, ask: "w" },
  { form: "stair", a: 3, b: 2, n: 30, d: 6, w: 13, ask: "B" },
  { form: "stair", a: 4, b: 2, n: 18, d: 3, w: 6, ask: "B" },
];
export const FARE_CATALOG = fixedCatalog(FARE_ROWS, fareFrom);

// ───────────────────────── M2-113 지수법칙 ─────────────────────────

type ChainRow = {
  form: "chain";
  base: number;
  p: number;
  q: number;
  k: number;
};
type PairRow = { form: "pair"; base: number; j: number; n: number };
const ORD_KO = [
  "",
  "첫째",
  "둘째",
  "셋째",
  "넷째",
  "다섯째",
  "여섯째",
  "일곱째",
  "여덟째",
];

function expFrom(row: ChainRow | PairRow): Built {
  if (row.form === "chain") {
    const { base, p, q, k } = row;
    if (p < 2 || q < 2 || k < 5 || k > 8)
      throw new Error("지수는 2 이상 · 다섯째 ~ 여덟째");
    const e = [0, p, q];
    const m = [0, p, q];
    for (let i = 3; i <= k; i++) {
      e.push(e[i - 2]! + e[i - 1]!);
      m.push(m[i - 2]! * m[i - 1]!);
    }
    const ans = e[k]!;
    const core = "곱할 때 지수끼리 곱함";
    const named: Named[] = [
      { name: core, v: m[k]! },
      { name: `${ORD_KO[k - 1]} 수의 지수를 답함`, v: e[k - 1]! },
      { name: "셋째 수부터 지수에 1씩 더함", v: q + (k - 2) },
    ];
    const firstTwo =
      p === q
        ? `첫째 수와 둘째 수는 모두 $${base}^{${p}}$이고`
        : `첫째 수는 $${base}^{${p}}$, 둘째 수는 $${base}^{${q}}$이고`;
    const content = `다음과 같이 수를 차례로 늘어놓았다. ${firstTwo}, 셋째 수부터는 바로 앞의 두 수를 곱한 것이다. ${ORD_KO[k]} 수를 $${base}^{m}$으로 나타낼 때, 자연수 $m$의 값을 구하시오.`;
    const sol = [
      `$${base}^{a}\\times ${base}^{b}=${base}^{a+b}$이므로 앞의 두 수를 곱하면 지수는 두 지수의 합이 된다.`,
      `지수만 차례로 적으면 ${e
        .slice(1)
        .map((v, i) => (i < 2 ? `$${v}$` : `$${e[i - 1]}+${e[i]}=${v}$`))
        .join(", ")}이다.`,
      `따라서 ${ORD_KO[k]} 수는 $${base}^{${ans}}$이고 $m=${ans}$이다.`,
    ];
    return easy(
      finish(
        `exp|chain|${base}|${p}|${q}|${k}`,
        `chain|${p}|${q}|${k}`,
        "chain",
        ans,
        named,
        core,
        content,
        sol,
      ),
    );
  }
  const { base, j, n } = row;
  const B = base ** j;
  const ys = Array.from({ length: n }, (_, i) => i + 1).filter(
    (y) => n - j * y >= 1,
  );
  const ans = ys.length;
  if (ans < 2) throw new Error("순서쌍이 둘 이상");
  const core = `$${B}^{y}$를 $${base}^{y}$로 봄`;
  const named: Named[] = [
    { name: core, v: n - 1 },
    { name: "0도 자연수로 셈", v: Math.floor(n / j) + 1 },
    { name: "$x$의 가장 큰 값을 답함", v: n - j },
  ];
  const content = `$${base}^{x}\\times ${B}^{y}=${base}^{${n}}$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x,\\,y)$의 개수를 구하시오.`;
  const last = n - j * Math.max(...ys);
  const sol = [
    `$${B}^{y}=(${base}^{${j}})^{y}=${base}^{${j}y}$이므로 $${base}^{x+${j}y}=${base}^{${n}}$, 곧 $x+${j}y=${n}$이다.`,
    `$y=1$이면 $x=${n - j}$이고, $y$가 $1$ 커질 때마다 $x$는 $${j}$씩 작아진다. $y=${Math.max(...ys)}$이면 $x=${last}$이고, $y=${Math.max(...ys) + 1}$이면 $x=${n - j * (Math.max(...ys) + 1)}$${jo(n - j * (Math.max(...ys) + 1), "이", "가")} 되어 자연수가 아니다.`,
    `따라서 순서쌍은 $y=1$부터 $y=${Math.max(...ys)}$까지 $${ans}$개이다.`,
  ];
  return finish(
    `exp|pair|${base}|${j}|${n}`,
    `pair|${base}|${j}|${n}`,
    "pair",
    ans,
    named,
    core,
    content,
    sol,
  );
}

const EXP_ROWS: readonly (ChainRow | PairRow)[] = [
  { form: "chain", base: 2, p: 2, q: 3, k: 6 },
  { form: "chain", base: 5, p: 3, q: 2, k: 6 },
  { form: "chain", base: 3, p: 2, q: 2, k: 7 },
  { form: "pair", base: 2, j: 2, n: 10 },
  { form: "pair", base: 3, j: 2, n: 13 },
  { form: "pair", base: 2, j: 3, n: 16 },
];
export const EXP2_CATALOG = fixedCatalog(EXP_ROWS, expFrom);

// ───────────────────────── M2-115 순서 사이 간격이 있는 총시간 ─────────────────────────

type GapRow = {
  form: "show" | "run";
  /** 한 번에 걸리는 시간 — 앞 것 x · 뒤 것 y · 사이 간격 g */
  x: number;
  y: number;
  g: number;
  c1: readonly [number, number];
  c2: readonly [number, number];
  ask: "x" | "y";
};

function gapFrom(row: GapRow): Built {
  const { x, y, g, c1, c2, ask } = row;
  const T = ([m, n]: readonly [number, number]) =>
    m * x + n * y + g * (m + n - 1);
  const [T1, T2] = [T(c1), T(c2)];
  const [sx, sy] = solve2(
    c1[0],
    c1[1],
    T1 - g * (c1[0] + c1[1] - 1),
    c2[0],
    c2[1],
    T2 - g * (c2[0] + c2[1] - 1),
  );
  if (!near(sx, x) || !near(sy, y)) throw new Error("다시 푼 값이 다르다");
  const pick = ([a, b]: [number, number]) => (ask === "x" ? a : b);
  const ans = ask === "x" ? x : y;
  const core = "사이의 수를 순서의 수와 같게 셈";
  const named: Named[] = [
    {
      name: core,
      v: pick(
        solve2(
          c1[0],
          c1[1],
          T1 - g * (c1[0] + c1[1]),
          c2[0],
          c2[1],
          T2 - g * (c2[0] + c2[1]),
        ),
      ),
    },
    {
      name: "사이의 시간을 빠뜨림",
      v: pick(solve2(c1[0], c1[1], T1, c2[0], c2[1], T2)),
    },
    {
      name:
        ask === "x"
          ? "뒤의 것 한 번의 시간을 답함"
          : "앞의 것 한 번의 시간을 답함",
      v: ask === "x" ? y : x,
    },
  ];
  const show = row.form === "show";
  // 한 단위의 이름과 그 뒤 조사(을/를 · 은/는)
  const [one, two, gapWord] = show
    ? [
        { w: "노래 한 곡", eul: "을", eun: "은" },
        { w: "이야기 한 꼭지", eul: "를", eun: "는" },
        "무대를 정리하는 데",
      ]
    : [
        { w: "달리기 한 번", eul: "을", eun: "은" },
        { w: "걷기 한 번", eul: "을", eun: "은" },
        "쉬는 데",
      ];
  const asked = ask === "x" ? one : two;
  const content = show
    ? `어느 공연에서 노래 한 곡은 모두 같은 시간, 이야기 한 꼭지도 모두 같은 시간이 걸리고, 순서와 순서 사이에는 무대를 정리하는 데 $${g}$분씩 걸린다. 노래 $${c1[0]}$곡과 이야기 $${c1[1]}$꼭지로 공연하면 처음부터 끝까지 $${T1}$분, 노래 $${c2[0]}$곡과 이야기 $${c2[1]}$꼭지로 공연하면 $${T2}$분이 걸린다. ${asked.w}${asked.eun} 몇 분인지 구하시오.`
    : `어느 훈련에서 달리기 한 번은 모두 같은 시간, 걷기 한 번도 모두 같은 시간 동안 하고, 한 가지를 마칠 때마다 다음 것을 시작하기 전에 $${g}$분씩 쉰다. 달리기 $${c1[0]}$번과 걷기 $${c1[1]}$번을 하면 처음부터 끝까지 $${T1}$분, 달리기 $${c2[0]}$번과 걷기 $${c2[1]}$번을 하면 $${T2}$분이 걸린다. ${asked.w}${asked.eun} 몇 분인지 구하시오.`;
  const gaps = (c: readonly [number, number]) => c[0] + c[1] - 1;
  const sol = [
    `${one.w}${one.eul} $x$분, ${two.w}${two.eul} $y$분이라 하자.`,
    `순서가 $${c1[0] + c1[1]}$개이면 그 사이는 $${gaps(c1)}$곳이므로 ${gapWord} $${g}\\times ${gaps(c1)}=${g * gaps(c1)}$(분)이 걸린다. 그러므로 $${lin(
      [
        [c1[0], "x"],
        [c1[1], "y"],
      ],
    )}=${T1}-${g * gaps(c1)}=${T1 - g * gaps(c1)}$이다.`,
    `마찬가지로 사이가 $${gaps(c2)}$곳이므로 $${lin([
      [c2[0], "x"],
      [c2[1], "y"],
    ])}=${T2}-${g * gaps(c2)}=${T2 - g * gaps(c2)}$이다.`,
    elimLine(
      [c1[0], c1[1], T1 - g * gaps(c1)],
      [c2[0], c2[1], T2 - g * gaps(c2)],
    ),
    `따라서 ${asked.w}${asked.eun} $${ans}$분이다.`,
  ];
  return finish(
    `gap|${row.form}|${x}|${y}|${g}|${c1}|${c2}|${ask}`,
    `gap|${x}|${y}|${g}|${c1}|${c2}`,
    row.form,
    ans,
    named,
    core,
    content,
    sol,
  );
}

const GAP_ROWS: readonly GapRow[] = [
  { form: "show", x: 4, y: 6, g: 2, c1: [5, 3], c2: [3, 4], ask: "x" },
  { form: "show", x: 5, y: 8, g: 3, c1: [6, 2], c2: [4, 5], ask: "y" },
  { form: "show", x: 3, y: 7, g: 1, c1: [7, 3], c2: [4, 6], ask: "x" },
  { form: "run", x: 6, y: 4, g: 2, c1: [3, 3], c2: [5, 2], ask: "x" },
  { form: "run", x: 8, y: 5, g: 1, c1: [4, 4], c2: [2, 5], ask: "y" },
  { form: "run", x: 10, y: 6, g: 3, c1: [2, 3], c2: [4, 2], ask: "y" },
];
export const GAP_CATALOG = fixedCatalog(GAP_ROWS, gapFrom);

// ───────────────────────── M2-117 A=B=C ─────────────────────────

type PlugRow = {
  form: "plug";
  x0: number;
  y0: number;
  /** A = a1x+b1y · B = a2x+b2y+c2 (c2 는 생성기가 정한다) */
  A: readonly [number, number];
  B: readonly [number, number];
  /** kx + e y = f 의 e 와 정답 k */
  e: number;
  k: number;
};
type CoefRow = {
  form: "coef";
  x0: number;
  y0: number;
  a: number;
  b: number;
  c: number;
  ask: "sum" | "prod";
};

function abcFrom(row: PlugRow | CoefRow): Built {
  if (row.form === "plug") {
    const { x0, y0, A, B, e, k } = row;
    const C = A[0] * x0 + A[1] * y0;
    const c2 = C - B[0] * x0 - B[1] * y0;
    if (c2 === 0) throw new Error("B 에 상수항이 있어야 한다");
    const f = k * x0 + e * y0;
    const [sx, sy] = solve2(A[0], A[1], C, B[0], B[1], C - c2);
    if (!near(sx, x0) || !near(sy, y0)) throw new Error("다시 푼 값이 다르다");
    const core = "$B=C$에서 상수항을 옮길 때 부호를 바꾸지 않음";
    const [wx, wy] = solve2(A[0], A[1], C, B[0], B[1], C + c2);
    if (near(wx, 0)) throw new Error("실수한 해의 x 가 0");
    const named: Named[] = [
      { name: core, v: (f - e * wy) / wx },
      { name: "$x$와 $y$의 값을 바꿔 대입함", v: (f - e * x0) / y0 },
    ];
    const Atex = lin([
      [A[0], "x"],
      [A[1], "y"],
    ]);
    const Btex = lin([
      [B[0], "x"],
      [B[1], "y"],
      [c2, ""],
    ]);
    const Ktex = lin([[e, "y"]]);
    const content = `연립방정식 $${Atex}=${Btex}=${C}$의 해가 일차방정식 $kx${Ktex.startsWith("-") ? "" : "+"}${Ktex}=${f}$${jo(f, "을", "를")} 만족시킬 때, 상수 $k$의 값을 구하시오.`;
    const sol = [
      `$A=B=C$ 꼴의 연립방정식은 $A=C$, $B=C$로 바꾸어 푼다.`,
      `$${Atex}=${C}$, $${Btex}=${C}$에서 둘째 식은 $${lin([
        [B[0], "x"],
        [B[1], "y"],
      ])}=${C - c2}$이다.`,
      elimLine([A[0], A[1], C], [B[0], B[1], C - c2]),
      `$kx${Ktex.startsWith("-") ? "" : "+"}${Ktex}=${f}$에 대입하면 $${lin([
        [x0, "k"],
        [e * y0, ""],
      ])}=${f}$이므로 $${lin([[x0, "k"]])}=${f - e * y0}$, $k=${k}$이다.`,
    ];
    return finish(
      `abc|plug|${x0}|${y0}|${A}|${B}|${e}|${k}`,
      `plug|${x0}|${y0}|${A}|${B}`,
      "plug",
      k,
      named,
      core,
      content,
      sol,
    );
  }
  const { x0, y0, a, b, c, ask } = row;
  const d = a * x0 + b * y0;
  // 둘째 식 bx − ay + c 가 같은 d 가 되는 c 만 받는다
  const cc = d - (b * x0 - a * y0);
  if (cc === 0) throw new Error("둘째 식에 상수항이 있어야 한다");
  if (c !== cc) throw new Error(`c 는 ${cc} 이어야 한다`);
  const [sa, sb] = solve2(x0, y0, d, -y0, x0, d - c);
  if (!near(sa, a) || !near(sb, b)) throw new Error("다시 푼 값이 다르다");
  const val = (p: number, q: number) => (ask === "sum" ? p + q : p * q);
  const ans = val(a, b);
  const core = "$x$와 $y$의 값을 바꿔 대입함";
  const named: Named[] = [
    { name: core, v: val(...solve2(y0, x0, d, -x0, y0, d - c)) },
    {
      name: "상수항을 옮길 때 부호를 바꾸지 않음",
      v: val(...solve2(x0, y0, d, -y0, x0, d + c)),
    },
    {
      name: ask === "sum" ? "$a$의 값만 답함" : "$a+b$의 값을 답함",
      v: ask === "sum" ? a : a + b,
    },
  ];
  const content = `$x$, $y$에 대한 연립방정식 $ax+by=bx-ay${c < 0 ? "" : "+"}${c}=${d}$의 해가 $x=${x0}$, $y=${y0}$일 때, 상수 $a$, $b$에 대하여 ${ask === "sum" ? "$a+b$" : "$ab$"}의 값을 구하시오.`;
  const sol = [
    `$ax+by=${d}$, $bx-ay${c < 0 ? "" : "+"}${c}=${d}$에 $x=${x0}$, $y=${y0}$${jo(y0, "을", "를")} 대입한다.`,
    `$${lin([
      [x0, "a"],
      [y0, "b"],
    ])}=${d}$이고 $${lin([
      [x0, "b"],
      [-y0, "a"],
    ])}=${d - c}$, 곧 $${lin([
      [-y0, "a"],
      [x0, "b"],
    ])}=${d - c}$이다.`,
    elimLine([x0, y0, d], [-y0, x0, d - c], ["a", "b"]),
    ask === "sum"
      ? `따라서 $a+b=${a}${b < 0 ? "" : "+"}${b}=${ans}$이다.`
      : `따라서 $ab=${a < 0 ? `(${a})` : a}\\times ${b < 0 ? `(${b})` : b}=${ans}$이다.`,
  ];
  return finish(
    `abc|coef|${x0}|${y0}|${a}|${b}|${c}|${ask}`,
    `coef|${x0}|${y0}|${a}|${b}`,
    "coef",
    ans,
    named,
    core,
    content,
    sol,
  );
}

const ABC_ROWS: readonly (PlugRow | CoefRow)[] = [
  { form: "plug", x0: 3, y0: 1, A: [2, 1], B: [1, -1], e: -2, k: 3 },
  { form: "plug", x0: 2, y0: -1, A: [3, 2], B: [-1, 4], e: 3, k: 2 },
  { form: "plug", x0: -1, y0: 4, A: [1, 2], B: [3, -1], e: 2, k: -2 },
  { form: "coef", x0: 2, y0: 1, a: 3, b: 2, c: 7, ask: "prod" },
  { form: "coef", x0: 1, y0: 3, a: 2, b: -1, c: 6, ask: "sum" },
  { form: "coef", x0: 3, y0: -2, a: 1, b: 4, c: -19, ask: "sum" },
];
export const ABC_CATALOG = fixedCatalog(ABC_ROWS, abcFrom);

// ───────────────────────── M2-120 미지 다항식 · 일차결합 ─────────────────────────

/** x, y 의 다항식 — 열쇠 "i,j" 는 x^i y^j */
type P2 = ReadonlyMap<string, number>;
const mono = (c: number, i: number, j: number): P2 =>
  new Map([[`${i},${j}`, c]]);
const pAdd = (...ps: P2[]): P2 => {
  const out = new Map<string, number>();
  for (const p of ps) for (const [k, v] of p) out.set(k, (out.get(k) ?? 0) + v);
  for (const [k, v] of out) if (v === 0) out.delete(k);
  return out;
};
const pScale = (p: P2, s: number): P2 =>
  pAdd(new Map([...p].map(([k, v]) => [k, v * s])));
const pMulMono = (p: P2, c: number, i: number, j: number): P2 =>
  pAdd(
    new Map(
      [...p].map(([k, v]) => {
        const [a, b] = k.split(",").map(Number);
        return [`${a! + i},${b! + j}`, v * c];
      }),
    ),
  );
const pDivMono = (p: P2, c: number, i: number, j: number): P2 => {
  const out = new Map<string, number>();
  for (const [k, v] of p) {
    const [a, b] = k.split(",").map(Number);
    if (a! < i || b! < j || v % c !== 0)
      throw new Error("단항식으로 나누어떨어지지 않는다");
    out.set(`${a! - i},${b! - j}`, v / c);
  }
  return out;
};
const pVal = (p: P2, x: number, y: number) =>
  [...p].reduce((s, [k, v]) => {
    const [a, b] = k.split(",").map(Number);
    return s + v * x ** a! * y ** b!;
  }, 0);
const body = (i: number, j: number) =>
  `${i === 0 ? "" : i === 1 ? "x" : `x^{${i}}`}${j === 0 ? "" : j === 1 ? "y" : `y^{${j}}`}`;
/** x 의 차수가 높은 것부터, 같으면 y 의 차수가 높은 것부터 */
const pTex = (p: P2) => {
  const ts = [...p]
    .map(([k, v]) => {
      const [a, b] = k.split(",").map(Number);
      return { a: a!, b: b!, v };
    })
    .sort((s, t) => t.a + t.b - (s.a + s.b) || t.a - s.a);
  return ts.length
    ? lin(ts.map((t) => [t.v, body(t.a, t.b)] as [number, string]))
    : "0";
};
const monoTex = (c: number, i: number, j: number) => lin([[c, body(i, j)]]);
/** 답의 값 — 겉으로 쓰지 않는 자리 (x, y) = (2, 5) */
const AT = [2, 5] as const;
const val = (p: P2) => pVal(p, AT[0], AT[1]);

type Mono = readonly [number, number, number];
type PolyRow = {
  form: "unknown";
  op: "div" | "mul";
  M: Mono;
  /** 등식의 오른쪽 다항식의 항들 [계수, x 차수, y 차수] */
  P: readonly Mono[];
};
type CombRow = {
  form: "comb";
  /** A = P1 ÷ M1 · B = P2 × M2 ÷ M3, 묻는 것 alpha A − beta B */
  P1: readonly Mono[];
  M1: Mono;
  P2: readonly Mono[];
  M2: Mono;
  M3: Mono;
  alpha: number;
  beta: number;
};
const polyOf = (ts: readonly Mono[]) =>
  pAdd(...ts.map(([c, i, j]) => mono(c, i, j)));
const paren = (t: string) => `(${t})`;
const monoP = (m: Mono) => (m[0] < 0 ? paren(monoTex(...m)) : monoTex(...m));

function polyFrom(row: PolyRow | CombRow): Built {
  if (row.form === "unknown") {
    const P = polyOf(row.P);
    const [c, i, j] = row.M;
    if (P.size < 2) throw new Error("항이 둘 이상");
    const A = row.op === "div" ? pMulMono(P, c, i, j) : pDivMono(P, c, i, j);
    const ans = val(A);
    const core =
      row.op === "div" ? "곱해야 할 것을 나눔" : "나누어야 할 것을 곱함";
    const wrongA =
      row.op === "div"
        ? pVal(P, ...AT) / (c * AT[0] ** i * AT[1] ** j)
        : val(pMulMono(P, c, i, j));
    const named: Named[] = [
      { name: core, v: wrongA },
      {
        name: "단항식의 계수의 부호를 빠뜨림",
        v:
          row.op === "div"
            ? val(pMulMono(P, -c, i, j))
            : val(pDivMono(P, -c, i, j)),
      },
    ];
    const content =
      row.op === "div"
        ? `어떤 다항식 $A$를 $${monoTex(c, i, j)}$로 나누었더니 $${pTex(P)}$${texJo(pTex(P), "이", "가")} 되었다. 다항식 $A$를 구하시오.`
        : `어떤 다항식 $A$에 $${monoTex(c, i, j)}$${texJo(monoTex(c, i, j), "을", "를")} 곱하였더니 $${pTex(P)}$${texJo(pTex(P), "이", "가")} 되었다. 다항식 $A$를 구하시오.`;
    const sol =
      row.op === "div"
        ? [
            `$A\\div ${monoP(row.M)}=${pTex(P)}$이므로 $A=${paren(pTex(P))}\\times ${monoP(row.M)}$이다.`,
            `각 항에 $${monoP(row.M)}$를 곱하면 $A=${pTex(A)}$이다.`,
          ]
        : [
            `$A\\times ${monoP(row.M)}=${pTex(P)}$이므로 $A=${paren(pTex(P))}\\div ${monoP(row.M)}$이다.`,
            `각 항을 $${monoP(row.M)}$로 나누면 $A=${pTex(A)}$이다.`,
          ];
    return easy(
      finish(
        `poly|unknown|${row.op}|${row.M}|${row.P.join(";")}`,
        `unknown|${row.op}|${row.M}|${row.P.join(";")}`,
        "unknown",
        ans,
        named,
        core,
        content,
        sol,
        `$${pTex(A)}$`,
      ),
    );
  }
  const { M1, M2, M3, alpha, beta } = row;
  const P1 = polyOf(row.P1);
  const P2 = polyOf(row.P2);
  const A = pDivMono(P1, ...M1);
  const B = pDivMono(pMulMono(P2, ...M2), ...M3);
  const R = pAdd(pScale(A, alpha), pScale(B, -beta));
  if (R.size < 2) throw new Error("답의 항이 둘 이상");
  const ans = val(R);
  // 실수 — 나눗셈에서 첫째 항만 나눔 · 빼는 식의 둘째 항부터 부호를 그대로
  const firstOnly = (p: readonly Mono[], m: Mono) => {
    const [h, ...rest] = p;
    return pAdd(pDivMono(polyOf([h!]), ...m), polyOf(rest));
  };
  const Bt = [...B];
  const keepSign = pAdd(
    pScale(A, alpha),
    ...Bt.map(([k, v], idx) => {
      const [a, b] = k.split(",").map(Number);
      return mono(idx === 0 ? -beta * v : beta * v, a!, b!);
    }),
  );
  const core = "나눗셈에서 첫째 항만 나눔";
  const named: Named[] = [
    {
      name: core,
      v: val(pAdd(pScale(firstOnly(row.P1, M1), alpha), pScale(B, -beta))),
    },
    { name: "빼는 식의 둘째 항부터 부호를 바꾸지 않음", v: val(keepSign) },
  ];
  const tA = `${paren(pTex(P1))}\\div ${monoP(M1)}`;
  const tB = `${paren(pTex(P2))}\\times ${monoP(M2)}\\div ${monoP(M3)}`;
  const comb = `${alpha === 1 ? "" : alpha}A-${beta === 1 ? "" : beta}B`;
  const content = `$A=${tA}$, $B=${tB}$일 때, $${comb}$를 $x$, $y$에 대한 식으로 나타내시오.`;
  const sol = [
    `$A=${tA}=${pTex(A)}$이다.`,
    `$B=${tB}=${paren(pTex(pMulMono(P2, ...M2)))}\\div ${monoP(M3)}=${pTex(B)}$이다.`,
    `따라서 $${comb}=${alpha === 1 ? "" : alpha}${paren(pTex(A))}-${beta === 1 ? "" : beta}${paren(pTex(B))}=${pTex(pScale(A, alpha))}${(() => {
      const t = pTex(pScale(B, -beta));
      return t.startsWith("-") ? t : `+${t}`;
    })()}=${pTex(R)}$이다.`,
  ];
  return finish(
    `poly|comb|${row.P1.join(";")}|${M1}|${row.P2.join(";")}|${M2}|${M3}|${alpha}|${beta}`,
    `comb|${row.P1.join(";")}|${row.P2.join(";")}`,
    "comb",
    ans,
    named,
    core,
    content,
    sol,
    `$${pTex(R)}$`,
  );
}

const POLY_ROWS: readonly (PolyRow | CombRow)[] = [
  {
    form: "unknown",
    op: "div",
    M: [-2, 1, 0],
    P: [
      [3, 1, 0],
      [-4, 0, 1],
      [1, 0, 0],
    ],
  },
  {
    form: "unknown",
    op: "mul",
    M: [3, 1, 1],
    P: [
      [6, 2, 1],
      [-9, 1, 2],
      [3, 1, 1],
    ],
  },
  {
    form: "unknown",
    op: "div",
    M: [4, 0, 1],
    P: [
      [2, 1, 1],
      [-3, 0, 1],
      [5, 1, 0],
    ],
  },
  {
    form: "comb",
    P1: [
      [6, 2, 0],
      [-4, 1, 1],
    ],
    M1: [2, 1, 0],
    P2: [
      [1, 1, 0],
      [-1, 0, 1],
    ],
    M2: [6, 0, 1],
    M3: [2, 0, 1],
    alpha: 2,
    beta: 1,
  },
  {
    form: "comb",
    P1: [
      [9, 2, 1],
      [-6, 1, 2],
    ],
    M1: [-3, 1, 1],
    P2: [
      [2, 1, 0],
      [3, 0, 1],
    ],
    M2: [6, 1, 0],
    M3: [3, 1, 0],
    alpha: 1,
    beta: 3,
  },
  {
    form: "comb",
    P1: [
      [8, 1, 2],
      [4, 2, 1],
    ],
    M1: [4, 1, 1],
    P2: [
      [5, 1, 0],
      [-2, 0, 1],
    ],
    M2: [-2, 1, 1],
    M3: [2, 1, 1],
    alpha: 3,
    beta: 2,
  },
];
export const POLY_CATALOG = fixedCatalog(POLY_ROWS, polyFrom);

// ───────────────────────── M2-121 늦게 출발해 동시에 도착 ─────────────────────────

type LateRow = { form: "late"; v1: number; v2: number; t: number };
type RestRow = { form: "rest"; v1: number; v2: number; t: number; s: number };

function lateFrom(row: LateRow | RestRow): Built {
  const { v1, v2, t } = row;
  if (v2 <= v1) throw new Error("늦게 출발한 쪽이 더 빠르다");
  if (row.form === "late") {
    const D = (v1 * v2 * (t / 60)) / (v2 - v1);
    if (!isInt(D)) throw new Error("거리는 자연수 km");
    const hours = D / v1;
    const core = "분을 시간으로 바꾸지 않음";
    const named: Named[] = [
      { name: core, v: (v1 * v2 * t) / (v2 - v1) },
      { name: "도착할 때까지 걸린 시간을 답함", v: hours },
    ];
    const tH = t / 60;
    const tTex = isInt(tH)
      ? `${tH}`
      : `\\dfrac{${t / gcdN(t, 60)}}{${60 / gcdN(t, 60)}}`;
    const content = `A는 집에서 시속 $${v1}$ km로 걸어서 공원으로 출발하였고, B는 A보다 $${t}$분 늦게 같은 집에서 출발하여 같은 길을 시속 $${v2}$ km로 자전거를 타고 갔더니 두 사람이 공원에 동시에 도착하였다. A가 출발한 지 $x$시간 후 두 사람이 집에서 떨어진 거리를 각각 $y$ km라 할 때, 집에서 공원까지의 거리는 몇 km인지 구하시오.`;
    const sol = [
      `$${t}$분은 $${tTex}$시간이므로 A가 집에서 떨어진 거리는 $y=${v1}x$, B가 집에서 떨어진 거리는 $y=${v2}\\left(x-${tTex}\\right)$이다.`,
      `두 사람이 동시에 도착하므로 $${v1}x=${v2}\\left(x-${tTex}\\right)$에서 $${v2 - v1}x=${fracTex(v2 * tH)}$, $x=${fracTex(hours)}$이다.`,
      `따라서 집에서 공원까지의 거리는 $${v1}\\times ${fracTex(hours)}=${D}$(km)이다.`,
    ];
    return finish(
      `late|late|${v1}|${v2}|${t}`,
      `late|${v1}|${v2}|${t}`,
      "late",
      D,
      named,
      core,
      content,
      sol,
    );
  }
  const { s } = row;
  const D = ((t + s) * v1 * v2) / (v2 - v1);
  if (!isInt(D)) throw new Error("거리는 자연수 m");
  const core = "도중에 쉰 시간을 빠뜨림";
  const named: Named[] = [
    { name: core, v: (t * v1 * v2) / (v2 - v1) },
    { name: "늦게 출발한 시간을 빠뜨림", v: (s * v1 * v2) / (v2 - v1) },
    { name: "A가 걸린 시간을 답함", v: D / v1 },
  ];
  const content = `A는 학교에서 분속 $${v1}$ m로 걸어서 도서관으로 출발하였다. B는 A보다 $${t}$분 늦게 학교에서 출발하여 같은 길을 분속 $${v2}$ m로 자전거를 타고 가다가 도중에 $${s}$분 동안 쉬었는데, 두 사람이 도서관에 동시에 도착하였다. A가 출발한 지 $x$분 후 두 사람이 학교에서 떨어진 거리를 각각 $y$ m라 할 때, 학교에서 도서관까지의 거리는 몇 m인지 구하시오.`;
  const sol = [
    `A가 출발한 지 $x$분 후 A가 간 거리는 $y=${v1}x$이다.`,
    `B는 $${t}$분 늦게 출발하고 $${s}$분 쉬었으므로 쉬고 난 뒤 자전거로 움직인 시간은 $x-${t}-${s}=x-${t + s}$(분)이고, B가 간 거리는 $y=${v2}(x-${t + s})$이다.`,
    `두 사람이 동시에 도착하므로 $${v1}x=${v2}(x-${t + s})$, $${v2 - v1}x=${v2 * (t + s)}$, $x=${D / v1}$이다.`,
    `따라서 학교에서 도서관까지의 거리는 $${v1}\\times ${D / v1}=${D}$(m)이다.`,
  ];
  return finish(
    `late|rest|${v1}|${v2}|${t}|${s}`,
    `rest|${v1}|${v2}|${t}|${s}`,
    "rest",
    D,
    named,
    core,
    content,
    sol,
  );
}
function gcdN(a: number, b: number): number {
  return b ? gcdN(b, a % b) : a;
}
/** 유리수의 TeX — 정수면 그대로, 아니면 기약분수 */
export function fracTex(v: number): string {
  if (isInt(v)) return `${v}`;
  for (let d = 2; d <= 120; d++) {
    const n = Math.round(v * d);
    if (near(n / d, v)) {
      const g = gcdN(Math.abs(n), d);
      return `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n) / g}}{${d / g}}`;
    }
  }
  throw new Error(`분수로 못 쓴다 ${v}`);
}

const LATE_ROWS: readonly (LateRow | RestRow)[] = [
  { form: "late", v1: 4, v2: 12, t: 40 },
  { form: "late", v1: 5, v2: 20, t: 54 },
  { form: "late", v1: 4, v2: 10, t: 45 },
  { form: "rest", v1: 60, v2: 180, t: 5, s: 3 },
  { form: "rest", v1: 50, v2: 200, t: 6, s: 3 },
  { form: "rest", v1: 70, v2: 175, t: 4, s: 2 },
];
export const LATE_CATALOG = fixedCatalog(LATE_ROWS, lateFrom);

/** 시험용 */
export const MID_S_TEST = {
  fareFrom,
  expFrom,
  gapFrom,
  abcFrom,
  polyFrom,
  lateFrom,
  pTex,
  polyOf,
};

export const GAP2_MID_S: TypeEntry[] = [
  midGapEntry(
    "중2",
    "연립방정식의 활용(가격, 개수, 증감, 도형)",
    "M2-112",
    "구간 요금과 비김이 있는 계단 놀이",
    FARE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "지수법칙",
    "M2-113",
    "곱으로 이어지는 수의 지수 · 지수 등식의 자연수 순서쌍",
    EXP2_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "연립방정식의 활용(일, 속력)",
    "M2-115",
    "순서 사이에 간격이 있는 두 경우의 총시간",
    GAP_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "여러 가지 연립방정식의 풀이",
    "M2-117",
    "A=B=C 의 해와 미정계수",
    ABC_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "다항식의 곱셈과 나눗셈",
    "M2-120",
    "곱셈 · 나눗셈 등식의 미지 다항식 · 두 식의 일차결합",
    POLY_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차함수의 활용(속력, 도형, 기타)",
    "M2-121",
    "늦게 출발해 동시에 도착하는 두 사람의 거리",
    LATE_CATALOG.pick,
  ),
];
