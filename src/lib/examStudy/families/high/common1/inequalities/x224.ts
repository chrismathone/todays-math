/**
 * HC10224 연립일차부등식(2) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `i24.ts`는 고치지 않는다. 공개한 유형은 같은 풀이 함수에 새 조건을 주어 `<키>~2`로 늘린다.
 * - 상수만 달라 풀이의 판단이 같은 묶음은 늘린 문항만 세어 다섯까지 둔다(총괄 기준 2026-12-24).
 * - 겹침 열쇠(`twin`)는 답을 정하는 값만으로 만든다. 문자가 든 부등식은 «끝점이 a에 따라 움직이는 기울기 b/d»,
 *   «끝점이 다른 끝점과 만나는 a의 값»과 해의 방향 · 등호로 읽는다. 그래서
 *   양변에 같은 수를 곱한 것(끝점의 식이 같다), x를 -x로 바꾼 것(첫째 부등식의 해가 위로 열리도록 돌려 읽는다),
 *   x를 x+t로 옮긴 것(정수가 걸린 문항은 정수 t만, 아니면 모든 t), 상수 a를 a+s로 바꾼 것(정수 s — 상수항이
 *   l·s만큼 바뀐 같은 문항이다)이 같은 열쇠가 된다. x를 a-x로 바꾼 것은 «-x로 바꾼 뒤 옮긴 것»이라 함께 지워진다.
 * - 정수 a의 «합»을 묻는 문항은 a를 옮기면 답이 바뀌지만 판단은 같으므로 a를 옮긴 것도 같은 열쇠로 둔다.
 * - 이차부등식(HC10226)과 절댓값은 쓰지 않는다(바탕 유형이 이미 그렇다).
 *
 * 늘리지 않는 유형과 까닭은 보고서(high-common1-expand-p-20261224.md)의 HC10224 절에 적는다.
 */
import { reline, remark, retext, rewrong } from "../../more";
import {
  fitJosa,
  more,
  type HighCase,
  type HighExpansion,
  type Marked,
} from "../../spec";
import {
  F,
  fdiv,
  fsub,
  ints,
  meet,
  toggle,
  type Frac,
  type Region,
} from "./kit";
import {
  closed,
  endAt,
  endForm,
  isUp,
  letterFor,
  parts,
  xRegion,
  type Lin,
  type Parts,
} from "./lin";
import { i24 } from "./i24";
import { X224_EXTRA } from "./x224extra";
import {
  gcdOf,
  nz,
  q,
  range,
  RELS,
  sample,
  spanKey,
  sturdy,
  type Rel,
} from "./xkit";

const fl = (f: Frac) => Math.floor(f.n / f.d);
/** 분수의 소수 부분(정수만큼 옮긴 것을 지운다) */
const md = (f: Frac) => q(f.n - fl(f) * f.d, f.d);
const qt = (f: Frac) => q(f.n, f.d);
/** x를 -x로 바꾼 부등식 */
const negL = (L: Lin): Lin => [-L[0], L[1], L[2], L[3], -L[4], L[5]];
const slope = (L: Lin | Parts) => {
  const { b, d } = endForm(L);
  return q(b, d);
};
const flags = (...Ls: (Lin | Parts)[]) =>
  Ls.map((L) => `${isUp(L) ? "+" : "-"}${closed(L) ? "c" : "o"}`).join("");
/** 첫째 부등식의 해가 위로 열리도록 x를 -x로 돌려 읽는다 */
const orient = (L1: Lin, ...rest: Lin[]): [Lin, Lin[], boolean] =>
  isUp(L1) ? [L1, rest, false] : [negL(L1), rest.map(negL), true];
/**
 * 해의 방향만(등호는 지운다). 2026-12-24 독립 검토(공통 결정 가): 문자의 일차 치환(a→αa+β), x의 옮김 · 뒤집음,
 * 등호만 다른 것을 같은 문항으로 본다. 문자가 든 끝점의 식(기울기 · 끝점이 만나는 a의 값)은 a를 바꾸어 넣으면
 * 아무 값이나 되므로 열쇠에 넣지 않는다(37 ↔ 공개-37 은 끝점 (a-3)/2 와 a/3 만 달랐다).
 */
const dirs = (...Ls: (Lin | Parts)[]) =>
  Ls.map((L) => (isUp(L) ? "+" : "-")).join("");
/** 문자가 든 L1과 수만 있는 L2: 실수 범위만 따지는 문항. 남는 것은 해의 방향과 고정된 쪽의 끝값이다(검토 23 · 17). */
function keyReal(L1: Lin, L2: Lin, extra = "") {
  const [a, [b]] = orient(L1, L2);
  return `R|${dirs(a, b)}|${qt(endAt(b))}|${extra}`;
}
/** 문자가 든 L1과 수만 있는 L2: 정수인 해를 따지는 문항. 정수만큼 옮긴 것을 지우려고 고정된 끝의 소수 부분만 둔다(검토 37 · 104). */
function keyInt(L1: Lin, L2: Lin, extra = "") {
  const [a, [b]] = orient(L1, L2);
  return `I|${dirs(a, b)}|${md(endAt(b))}|${extra}`;
}
/** a가 든 항의 부호를 바꾸지 않은 실수(i24 의 letterSlip 과 같다) */
const slipA = ([x, l, c, r, X, C]: Lin): Lin => [x, -l, c, r, X, C];
/**
 * 정수 a 가운데 정수인 해가 k개인 것이 -30 ~ 30 밖에도 있는가. 공개한 풀이는 -40 ~ 40 만 보므로 그 밖에 이어지는
 * 오답(검토 115 ⑤ — a=38 하나로 보았으나 41 ~ 55 에도 있다)을 미리 버린다.
 */
type Mark = Exclude<HighCase["steps"][number], string>;
/**
 * 채점 줄 바로 앞의 풀이 줄(re)을 그 채점 줄의 만점 문장 앞으로 옮긴다. 해설의 글은 그대로이고, 기준이 가리키는
 * 범위가 기준 안에 든다(2026-12-24 검토 — 26 ~ 30 · 51 ~ 60 · 134 ~ 138).
 */
function fold(item: HighCase, re: RegExp): HighCase {
  const s = item.steps;
  const i = s.findIndex(
    (l, j) =>
      typeof l === "string" &&
      re.test(l) &&
      j + 1 < s.length &&
      typeof s[j + 1] !== "string",
  );
  if (i < 0) return item;
  const next = [...(s[i + 1] as Mark)] as unknown as string[];
  next[0] = `${s[i] as string} ${next[0]}`;
  return {
    ...item,
    steps: s
      .filter((_, j) => j !== i)
      .map((l, j) => (j === i ? (next as unknown as Mark) : l)),
  };
}
/**
 * 서술형은 풀이 줄이 다섯 줄 이상이어야 해서 줄을 지울 수 없을 때: 바로 앞 풀이 줄(re)의 수식을 채점 줄의 만점
 * 문장에 넣는다(write 가 앞 줄의 첫 수식을 받아 새 만점 문장을 짓는다).
 */
function refer(
  item: HighCase,
  re: RegExp,
  write: (crit: string, math: string) => string,
): HighCase {
  const s = item.steps;
  const i = s.findIndex(
    (l, j) =>
      typeof l === "string" &&
      re.test(l) &&
      j + 1 < s.length &&
      typeof s[j + 1] !== "string",
  );
  if (i < 0) return item;
  const math = /\$[^$]+\$/.exec(s[i] as string)?.[0];
  if (!math) return item;
  return remark(item, i + 1, 0, write((s[i + 1] as Mark)[0] as string, math));
}
/** 만점 문장이 re 에 맞는 채점 줄의 한 칸(1 부분 · 2 대안) 뒤에 글을 잇거나(add) 바꾼다(set). */
function mark(
  item: HighCase,
  re: RegExp,
  part: 1 | 2,
  text: string,
  set = false,
): HighCase {
  const at = item.steps.findIndex(
    (l) => typeof l !== "string" && re.test(l[0] as string),
  );
  if (at < 0) throw Error(`채점 줄을 찾지 못했습니다: ${re}`);
  const line = item.steps[at] as Mark;
  return remark(item, at, part, set ? text : `${line[part] as string} ${text}`);
}
/* ── 2026-12-25 별책 높이(풀이 한 항목 228.6mm) ──
 * 채점 줄의 만점 문장은 별책에 풀이 줄 · «기준» · «만점»으로 세 번 찍힌다. 그래서 원문을 둘로 가른다 — 셈은 배점 없는
 * 풀이 줄로 앞에 두고, 만점 문장에는 까닭 한 줄과 결론만 둔다. 같은 식이 두 줄에 겹쳐 나오지 않게 한다.
 * 꼴이 맞지 않으면 손대지 않는다(고르는 단계도 patch 를 지나므로 던지지 않는다). */
type Cut = (full: string) => readonly [pre: string | null, full: string] | null;
/** 만점 문장이 re 에 맞는 채점 줄을 cut 으로 가른다(풀이 줄은 그 채점 줄 바로 앞에). */
function split(item: HighCase, re: RegExp, cut: Cut): HighCase {
  const at = item.steps.findIndex(
    (l) => typeof l !== "string" && re.test(l[0] as string),
  );
  if (at < 0) return item;
  const got = cut((item.steps[at] as Mark)[0] as string);
  if (!got) return item;
  const [pre, full] = got;
  const next = remark(item, at, 0, fitJosa(full));
  return pre
    ? {
        ...next,
        steps: [
          ...next.steps.slice(0, at),
          fitJosa(pre),
          ...next.steps.slice(at),
        ],
      }
    : next;
}
/**
 * 두 부등식을 푸는 줄: 이항하여 정리한 식은 풀이 줄로, x의 계수로 나누어 얻은 해는 만점 문장으로. 나눌 것이 없는
 * 부등식은 정리한 식이 해이므로 풀이 줄에만 적는다.
 */
const solveCut: Cut = (full) => {
  const segs = full
    .split(/(?=(?:첫째|둘째|셋째) 부등식)/)
    .filter((s) => /^(첫째|둘째|셋째) 부등식/.test(s));
  if (segs.length < 2) return null;
  const pre: string[] = [];
  const sols: string[] = [];
  let neg = false;
  for (const s of segs) {
    const name = s.slice(0, 2);
    const sol = s.match(/\$[^$]+\$/g)?.at(-1);
    const rearr =
      /정리하면 (\$[^$]+\$)/.exec(s)?.[1] ??
      /부등식은 (\$[^$]+\$)(?:으로|로) 정리되고/.exec(s)?.[1];
    if (!sol || !rearr || !/^\$x/.test(sol)) return null;
    // 해는 모두 만점 문장에 둔다(검산이 채점 줄의 중간값으로 두 해를 본다).
    sols.push(`${name} 부등식의 해는 ${sol}`);
    if (rearr !== sol) {
      pre.push(`${name} 부등식은 ${rearr}`);
      neg ||= /음수/.test(s);
    }
  }
  if (!pre.length) return null;
  return [
    `이항하여 정리하면 ${pre.join(", ")}이다.`,
    `양변을 $x$의 계수로 나누어 정리하면${neg ? "(음수로 나누면 부등호의 방향이 바뀐다)" : ""} ${sols.join(", ")}이다.`,
  ];
};
/** «$조건$에서 양변에 …이고, …이고, …$a$의 범위이다.»: 앞의 셈은 풀이 줄로, 마지막 걸음과 결론은 만점 문장으로 */
const letterCut: Cut = (full) => {
  const steps = full.split("이고, ");
  const end = full.match(/\$[^$]+\$/g)?.at(-1);
  if (
    !/^\$[^$]+\$에서 양변/.test(full) ||
    steps.length < 2 ||
    !end ||
    !/^\$a/.test(end)
  )
    return null;
  return [`${steps.slice(0, -1).join("이고, ")}이다.`, steps.at(-1)!];
};
/** 갈라 쓰며 풀이 줄이 하나 늘어난 유형: 맨 앞의 안내 줄(re)을 뺀다(풀이 줄 수는 그대로). */
function noLead(item: HighCase, re: RegExp): HighCase {
  const first = item.steps[0];
  return typeof first === "string" && re.test(first) && item.steps.length > 5
    ? { ...item, steps: item.steps.slice(1) }
    : item;
}
/** «…이다. 이를 $a$에 대하여 풀면 …»: 앞 문장을 가리키는 문장을 한 문장으로 잇는다 */
const joinCut: Cut = (full) =>
  full.includes("이다. 이를 ")
    ? [null, full.replace("이다. 이를 ", "이고, ")]
    : null;
function farCount(A: Lin, B: Lin, k: number) {
  for (let v = -90; v <= 90; v++) {
    if (Math.abs(v) <= 30) continue;
    const r = meet(xRegion(A, v), xRegion(B, v));
    // 한쪽으로 열린 해는 정수가 끝없이 많아 k개가 아니다.
    if (r.some((p) => !p.lo || !p.hi)) continue;
    if (ints(r, 100000).length === k) return true;
  }
  return false;
}
/** 두 부등식에 같은 문자 a가 든 문항. a를 바꾸어 넣어도 남는 것은 두 끝점의 기울기의 비와 방향이다. */
function keyBoth(L1: Lin, L2: Lin, int: boolean, extra = "") {
  const [a, [b]] = orient(L1, L2);
  const [p, r] = [endForm(a), endForm(b)];
  const den = p.b * r.d - r.b * p.d;
  const ratio = q(r.b * p.d, r.d * p.b);
  if (!den) return `B|평행|${ratio}|${dirs(a, b)}|${extra}`;
  const v = F(r.k * p.d - p.k * r.d, den);
  const at = endAt(a, v);
  return `B|${ratio}|${int ? md(at) : ""}|${dirs(a, b)}|${extra}`;
}
/** 끝점이 만나는 a의 값(문자가 든 L1과 수만 있는 L2)이 분모 den 이하, 절댓값 12 이하인가 */
function critBad(L1: Lin, L2: Lin, den: number): string | false {
  const v = letterFor(L1, endAt(L2));
  return (v.d > den || Math.abs(v.n / v.d) > 12) && "a의 경계";
}
/** 두 부등식에 모두 a가 들 때, 두 끝점이 만나는 a의 값 */
function bothBad(L1: Lin, L2: Lin, den: number): string | false {
  const [p, r] = [endForm(L1), endForm(L2)];
  const d = p.b * r.d - r.b * p.d;
  if (!d) return "평행";
  const v = F(r.k * p.d - p.k * r.d, d);
  return (v.d > den || Math.abs(v.n / v.d) > 12) && "a의 경계";
}
/** 양 끝이 있는 공통부분의 열쇠 */
/** 끝의 값(소수)을 분수로 되돌린다. 끝점의 분모는 작다. */
function back(v: number): Frac {
  for (let d = 1; d <= 120; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) return { n, d };
  }
  throw Error(`분수로 되돌릴 수 없는 끝 ${v}`);
}
function boxOf(r: Region) {
  if (r.length !== 1 || !r[0].lo || !r[0].hi) return "없음";
  return spanKey(back(r[0].lo.v), r[0].lo.in, back(r[0].hi.v), r[0].hi.in);
}

type Chain3 = readonly [x: number, l: number, c: number];
type L1Coef = readonly [c: number, rel: Rel, X: number, C: number];
type Hm = [number, number];

/** 문자가 든 부등식(x의 계수 1~5, 문자의 계수 ±1~3)과 수만 있는 부등식 */
const LX = range(1, 5);
const LL = nz(-3, 3);
const RX = range(-2, 4);
const RC = range(-9, 9);
const lettered = (
  x: number,
  l: number,
  c: number,
  r: Rel,
  X: number,
  C: number,
): Lin => [x, l, c, r, X, C];
/** 상수항은 한쪽에만 둔다(side 0이면 좌변, 1이면 우변) */
const one = (
  x: number,
  l: number,
  k: number,
  side: number,
  r: Rel,
  X: number,
): Lin => (side ? [x, l, 0, r, X, k] : [x, l, k, r, X, 0]);
const SIDE = [0, 1];
const pairs = (count: number, salt: number) =>
  sample(count, salt, LX, LL, RC, SIDE, RELS, RX, LX, RC, SIDE, RELS, RX).map(
    ([x1, l1, k1, s1, r1, X1, x2, k2, s2, r2, X2]) =>
      [one(x1, l1, k1, s1, r1, X1), one(x2, 0, k2, s2, r2, X2)] as [Lin, Lin],
  );
const bothPairs = (count: number, salt: number) =>
  sample(
    count,
    salt,
    LX,
    LL,
    RC,
    SIDE,
    RELS,
    RX,
    LX,
    LL,
    RC,
    SIDE,
    RELS,
    RX,
  ).map(
    ([x1, l1, k1, s1, r1, X1, x2, l2, k2, s2, r2, X2]) =>
      [one(x1, l1, k1, s1, r1, X1), one(x2, l2, k2, s2, r2, X2)] as [Lin, Lin],
  );
/** «W일 때 …에서 R이므로 R이다.»(경우의 범위가 경우의 조건 안에 다 듦)를 «R이고, 이 범위는 모두 W를 만족시킨다.»로 */
const unrepeat = (t: string) =>
  t.replace(
    /^(\$[^$]+\$)일 때 (.*)에서 (\$[^$]+\$)이므로 \3이다\.$/,
    (_, w: string, mid: string, r: string) =>
      // 별책 높이: 경우의 조건 식을 다시 쓰지 않는다(같은 식이 겹친다).
      `${w}일 때 ${mid}에서 ${r}이고, 이 범위는 모두 이 경우의 조건 안에 든다.`,
  );
/** 글이 길어지지 않게: x의 계수가 같지 않고, 좌변의 상수항과 우변의 상수항 중 하나는 0이다 */
function plain(...Ls: Lin[]): string | false {
  for (const [x, l, c, , X, C] of Ls) {
    if (x === X) return "x의 계수가 같음";
    if (c && C) return "상수항이 양변에";
    // «2x≤9»처럼 이미 정리된 꼴이면 공개한 풀이가 «이항하여 정리하면 2x≤9»라고 되풀이한다.
    if (!l && !X && !c) return "이미 정리된 꼴";
  }
  return false;
}
/** 끝점의 분모가 4 이하이고 a가 0일 때의 끝점의 절댓값이 12 이하 */
function small(...Ls: Lin[]): string | false {
  for (const L of Ls) {
    const { A, K } = parts(L);
    if (Math.abs(A) > 4) return "분모";
    if (Math.abs(K / A) > 12) return "끝점";
  }
  return false;
}

/** no-integer-solution-range 의 기준 2 손질(2026-12-24 재검토 55 ~ 57). 고를 때도 이 글로 판정한다. */
function noIntegerText(item: HighCase, L1: Lin): HighCase {
  const i = item.steps.findIndex(
    (l) =>
      typeof l === "string" && /^첫째 부등식의 해는 .*열려 있으므로/.test(l),
  );
  const line = item.steps[i];
  const next = item.steps[i + 1];
  if (i < 0 || typeof line !== "string" || typeof next === "string")
    return item;
  const m =
    /^\$([^$]+)\$에 속하는 가장 큰 정수 \$(-?\d+)\$이 첫째 부등식의 해에 속하지 않아야 하므로 \$([^$]+)\$이다\.$/.exec(
      next[0] as string,
    );
  if (!m) throw Error(`기준 2 의 글을 읽지 못했습니다: ${next[0]}`);
  const [, sol, top, cond] = m;
  const M = Number(top);
  const moved = remark(
    reline(
      item,
      i,
      `둘째 부등식의 해 $${sol}$에 속하는 정수는 큰 것부터 $${M}, ${M - 1}, ${M - 2}, \\cdots$이다.`,
    ),
    i + 1,
    0,
    `첫째 부등식의 해는 오른쪽으로 열려 있으므로 둘째 부등식의 해 $${sol}$에 속하는 가장 큰 정수 $${M}$이 첫째 부등식의 해에 속하지 않으면 된다. 끝점이 $${M}$과 같으면 $${M}$이 해에 ${closed(L1) ? "속하므로" : "속하지 않으므로"} $${cond}$이다.`,
  );
  const marked = mark(
    moved,
    /가장 큰 정수 .*속하지 않으면 된다/,
    1,
    `식은 세웠으나 끝점이 $${M}$과 같은 경우를 따지지 않은 것도 이 부분 점수로 본다.`,
  );
  return marked;
}
/** integer-set-two-letters: 검토 85 ~ 89 — 정수를 바로 넣는 맞는 풀이가 기준 1 의 점수를 잃지 않게 한다. */
const integerSetText = (item: HighCase) =>
  mark(
    item,
    /./,
    2,
    "부등식을 풀지 않고 각 부등식의 해가 어느 쪽으로 열려 있는지 밝힌 뒤, 양 끝의 정수와 그 바로 바깥의 정수를 넣어 참 · 거짓의 조건을 세워도 이 기준의 점수를 준다.",
  );
/** two-moving-lower-ends: 검토 134 ~ 138 의 글(고를 때도 이 글로 판정한다). */
function twoMovingText(item: HighCase): HighCase {
  const plainer = {
    ...item,
    steps: item.steps.map((s) =>
      typeof s === "string"
        ? unrepeat(s)
        : ([unrepeat(s[0]), ...s.slice(1)] as unknown as Marked),
    ),
  };
  const cased = fold(fold(plainer, /일 때 \$/), /일 때 \$/);
  return mark(
    mark(
      mark(
        mark(
          cased,
          /두 경우를 합치면/,
          1,
          "한 경우의 범위만 바르게 구했거나, 두 경우의 범위는 각각 구했으나 합치지 못했다.",
          true,
        ),
        /를 풀면 .*왼쪽 끝은/,
        2,
        "끝점을 견주지 않고 «가장 작은 정수인 해는 첫째 · 둘째 부등식을 모두 만족시키고, 바로 앞의 정수는 적어도 하나를 만족시키지 않는다»는 조건으로 $a$의 범위를 바로 구해도 된다. 두 부등식을 빠짐없이 다루면 이 기준과 다음 기준의 점수를 함께 준다.",
      ),
      /^공통부분의 정수는/,
      2,
      "앞 기준에 적은 대로 정수를 바로 넣어 조건을 세웠으면 이 기준의 점수도 준다.",
    ),
    /두 경우를 합치면/,
    2,
    "정수를 바로 넣어 푼 경우에는 «또는»으로 이어진 조건을 풀어 구한 범위를 본다.",
  );
}
/**
 * two-moving-lower-ends 의 별책 높이 손질(2026-12-25, 228.6mm). 고르는 것은 이 손질 전의 글(`twoMovingText`)로 한다.
 * - 세 부등식을 푸는 풀이 줄은 발문의 식을 다시 쓰지 않고, 나누는 부등식만 정리한 식을 적는다.
 * - 기준 3 은 경우마다 푸는 셈(조건과의 공통부분까지)을 풀이 줄로 앞에 두고, 만점 문장에는 경우마다 구한 범위와
 *   합친 범위만 둔다. 기준의 만점 문장은 지면에 세 번(풀이 · 기준 · 만점) 찍히고 풀이 줄은 한 번 찍힌다.
 */
const caseCut: Cut = (full) => {
  const at = full.lastIndexOf(" 두 경우를 합치면 ");
  if (at < 0) return null;
  const last = full.slice(at + 1);
  const cases = full.slice(0, at).split(/(?<=\.) (?=\$[^$]+\$일 때 )/);
  if (cases.length !== 2) return null;
  // [가운데에 올 때, 끝에 올 때]
  const pre: [string, string][] = [];
  const got: { R: string }[] = [];
  for (const c of cases) {
    const m = /^(\$[^$]+\$)일 때 (\$[^$]+\$)에서 (.*)$/.exec(c);
    if (!m) return null;
    const [, C, E, rest] = m;
    const a =
      /^(\$[^$]+\$)이고, 이 범위는 모두 이 경우의 조건 안에 든다\.$/.exec(rest);
    const b = /^(\$[^$]+\$)이므로 (\$[^$]+\$)이다\.$/.exec(rest);
    if (a) {
      const s = `${C}일 때 ${E}을 풀면 ${a[1]}이고 이 범위는 조건 안에 `;
      pre.push([`${s}들며,`, `${s}든다.`]);
      got.push({ R: a[1] });
    } else if (b) {
      const s = `${C}일 때 ${E}을 풀면 ${b[1]}이고 조건과의 공통부분은 ${b[2]}`;
      pre.push([`${s}이며,`, `${s}이다.`]);
      got.push({ R: b[2] });
    } else return null;
  }
  const tail = last.replace(/^두 경우를 합치면 /, "");
  return [
    `${pre[0][0]} ${pre[1][1]}`,
    // «조건 안에 든다»는 바로 앞 풀이 줄에 있어 되풀이하지 않는다.
    `경우의 조건 안에서 구한 범위 ${got.map((g) => g.R).join(", ")}를 합치면 ${tail}`,
  ];
};
function twoMovingHeight(item: HighCase): HighCase {
  const steps = item.steps.map((l) => {
    if (
      typeof l !== "string" ||
      !/^첫째 부등식 \$/.test(l) ||
      !/셋째 부등식/.test(l)
    )
      return l;
    const out: string[] = [];
    for (const s of l.split(/(?=(?:첫째|둘째|셋째) 부등식 \$)/)) {
      const name = s.slice(0, 2);
      const sol = s.match(/\$[^$]+\$/g)?.at(-1);
      const rearr = /정리하면 (\$[^$]+\$)/.exec(s)?.[1];
      if (!sol || !rearr) return l;
      if (rearr === sol) {
        out.push(`${name} 부등식의 해는 ${sol}`);
        continue;
      }
      const d = /양변을 (음수 )?(\$[^$]+\$)(으로|로) 나누면/.exec(s);
      if (!d) return l;
      out.push(
        `${name} 부등식은 ${rearr}에서 양변을 ${d[1] ?? ""}${d[2]}${d[3]} 나누어${d[1] ? " 부등호의 방향을 바꾸면" : ""} ${sol}`,
      );
    }
    return fitJosa(`이항하여 정리하면 ${out.join(", ")}이다.`);
  });
  // 기준의 만점 문장은 지면에 세 번(풀이 · 기준 · 만점) 찍히고 풀이 줄은 한 번 찍힌다. 그래서 셈은 풀이 줄로 옮기고
  // 기준에는 까닭과 결론만 둔다.
  // 기준 1 의 허용 풀이가 그 줄에서 가장 긴 칸이라 줄 높이를 정한다. 뜻은 그대로 짧게 쓴다(«두 부등식을 빠짐없이»는
  // 따옴표 안의 조건이 이미 두 부등식을 모두 다룬다).
  const allowed = retext(
    { ...item, steps },
    "두 끝점의 차의 부호로 경우를 나누어도 된다. 끝점을 견주지 않고 «가장 작은 정수인 해는 첫째 · 둘째 부등식을 모두 만족시키고, 바로 앞의 정수는 적어도 하나를 만족시키지 않는다»는 조건으로 $a$의 범위를 바로 구해도 된다. 두 부등식을 빠짐없이 다루면 이 기준과 다음 기준의 점수를 함께 준다.",
    "끝점의 차의 부호로 나누어도 된다. 끝점을 견주지 않고 «가장 작은 정수인 해는 두 부등식을 모두 만족시키고 바로 앞의 정수는 하나라도 만족시키지 않는다»는 조건으로 $a$의 범위를 바로 구하면 이 기준과 다음 기준의 점수를 함께 준다.",
  );
  return split(
    split(allowed, /^공통부분의 정수는/, countCut),
    /두 경우를 합치면/,
    caseCut,
  );
}
/** 기준 2: «공통부분의 정수는 … 연속한 정수» 는 풀이 줄로, 만점 문장은 «정수인 해가 N개이면 …이므로 범위». */
const countCut: Cut = (full) => {
  const m =
    /^(공통부분의 정수는 (\$[^$]+\$)에 속하는 .+ 연속한 정수)이므로,? (\$\d+\$개)이면 (.+)이다\. 이렇게 되려면 (\$[^$]+\$)이다\.$/.exec(
      full,
    );
  if (!m) return null;
  return [
    `${m[1]}이다.`,
    `정수인 해가 ${m[3]}이면 ${m[2]} 안의 ${m[4]}이므로 ${m[5]}이다.`,
  ];
};
export const x224: HighExpansion = {
  lesson: "HC10224",
  same: {},
  extra: X224_EXTRA,
  // 고르기 전에 변조 시험을 미리 돌린다(수 하나를 바꾸어도 답 · 중간값이 같은 조건을 버린다).
  more: sturdy(i24, {
    "system-has-solution-range": more<[Lin, Lin]>({
      domain:
        "문자가 든 부등식(x의 계수 1~5, a의 계수 ±1~3)과 수만 있는 부등식",
      when: "두 해가 마주 본다(공개한 풀이의 조건).",
      branch: "두 끝점 모두 포함 / 한쪽 끝점이 빠짐",
      load: "끝점의 분모 4 이하, 절댓값 12 이하",
      each: () => pairs(4000, 11),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        critBad(L1, L2, 3) ||
        (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyReal(L1, L2),
      // 검토 8⑤: 부등호의 방향을 바꾸지 않으면 무엇이 되는지까지 적는다.
      // 2026-12-24 재검토 10⑤: 오답은 첫째 부등식에서만 방향을 바꾸지 않은 값이다. 둘째 부등식도 음수로 나누면
      // 둘 다 바꾸지 않은 것으로 읽히지 않게(그러면 두 해가 다시 마주 본다) «첫째 부등식에서만»이라고 밝힌다.
      patch: (item, _L1, L2) => {
        const only = parts(L2).A < 0 ? "첫째 부등식에서만 " : "";
        return rewrong(
          item,
          "음수로 나누면서 부등호의 방향을 바꾸지 않았다.",
          (v) =>
            /모든 실수/.test(String(v))
              ? `${only}음수로 나누면서 부등호의 방향을 바꾸지 않아 두 해가 같은 쪽으로 열린다고 보았다. 그러면 두 해는 늘 겹치므로 모든 실수 $a$에서 해가 있다고 답했다.`
              : `${only}음수로 나누면서 부등호의 방향을 바꾸지 않아 첫째 부등식의 해가 거꾸로 열린다고 보고, 두 해가 겹치는 $a$의 범위를 구했다.`,
        );
      },
      count: 5,
    }),
    "single-point-solution-letter": more<[Lin, Lin]>({
      domain: "문자가 든 부등식과 수만 있는 부등식, 둘 다 등호가 있다",
      when: "두 해가 마주 보고 끝점이 같아지는 a가 하나이다.",
      branch: "문자가 왼쪽 끝 / 오른쪽 끝",
      load: "끝점의 분모 4 이하",
      each: () => pairs(4000, 12),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        critBad(L1, L2, 3) ||
        ((!closed(L1) || !closed(L2)) && "등호"),
      twin: (L1, L2) => keyReal(L1, L2),
      count: 5,
    }),
    "common-part-one-side-range": more<[Lin, Lin]>({
      domain: "문자가 든 부등식과 수만 있는 부등식, 해가 같은 쪽으로 열린다",
      when: "공통부분이 한 부등식의 해와 같다.",
      branch: "끝점이 같아도 됨 / 같으면 안 됨",
      load: "끝점의 분모 4 이하",
      each: () => pairs(4000, 13),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        critBad(L1, L2, 3) ||
        (isUp(L1) !== isUp(L2) && "마주 봄") ||
        // 별책 높이(2026-12-25): 두 끝점이 분수이면 풀이가 228.6mm 를 넘는다(넘은 넷이 모두 이것). 끝점이
        // 정수(문자의 식이면 분모 1)인 조건만 쓴다. 등호가 답을 가르는 성질 · 갈래는 그대로다.
        ((endForm(L1).d !== 1 || endAt(L2).d !== 1) && "끝점이 분수"),
      twin: (L1, L2) => keyReal(L1, L2),
      // 별책 높이(2026-12-25): 두 부등식을 푸는 줄과 a에 대하여 푸는 줄을 가르고, 늘어난 줄만큼 안내 줄을 뺀다.
      // 고르는 것은 고치기 전의 글로 한다(낸 조건을 그대로 둔다).
      patch: (item) =>
        noLead(
          split(
            split(item, /정리하면/, solveCut),
            /^\$[^$]+\$에서 양변/,
            letterCut,
          ),
          /^두 부등식을 각각/,
        ),
      pickAs: { patch: (item) => item },
      count: 5,
    }),
    "integer-count-lower-letter": more<[Lin, Lin, number]>({
      domain: "문자가 아래 끝, 수만 있는 부등식이 위 끝. 정수인 해의 개수 2~5",
      when: "공개한 풀이의 조건(문자가 아래 끝).",
      branch: "끝점을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하",
      each: () =>
        pairs(3000, 14).flatMap(([L1, L2], i) => [
          [L1, L2, 2 + (i % 4)] as [Lin, Lin, number],
        ]),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      twin: (L1, L2, k) => keyInt(L1, L2, `${k}`),
      // 검토 36④ · 37⑤ · 38⑤ · 39⑤ · 40⑤: 까닭을 적는다.
      // 2026-12-24 재검토 37⑤ · 39④: 잘못 더한 끝은 첫째 부등식에 등호가 있으면 «속하지 않아야 할 정수»(가장 작은
      // 정수보다 1 작은 정수)와, 없으면 «속해야 할 정수»(가장 작은 정수)와 끝점이 같은 경우다.
      patch: (item, L1, L2, k) => {
        if (closed(L1))
          return rewrong(
            item,
            "두 끝을 모두 등호로 썼다.",
            "끝점이 해에 속하지 않아야 할 정수와 같은 경우까지 넣어 두 끝을 모두 등호로 썼다.",
          );
        const t = endAt(L2);
        const top = closed(L2) || t.d !== 1 ? fl(t) : fl(t) - 1;
        return rewrong(
          item,
          "두 끝을 모두 등호로 썼다.",
          fitJosa(
            `끝점이 해에 속해야 할 정수 $${top - k + 1}$와 같은 경우까지 넣어 두 끝을 모두 등호로 썼다.`,
          ),
        );
      },
      count: 5,
    }),
    "no-integer-solution-range": more<[Lin, Lin]>({
      domain: "문자가 아래 끝, 수만 있는 부등식이 위 끝",
      when: "정수인 해가 하나도 없도록 하는 a의 범위가 있다.",
      branch: "끝점을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하",
      each: () => pairs(3000, 15),
      test: (L1, L2) => {
        const bad =
          plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향");
        if (bad) return bad;
        // 별책 높이(2026-12-25): 답의 경계(가장 큰 정수에서 끝점이 되는 a)가 분수이면 a에 대하여 푸는 셈이 길어
        // 228.6mm 를 넘는다(넘은 하나가 이것). 경계가 정수인 조건만 쓴다.
        const t = endAt(L2);
        const top = closed(L2) || t.d !== 1 ? fl(t) : fl(t) - 1;
        // 첫째 부등식의 끝점이 $\dfrac{-a+8}{2}$ 처럼 분수이면 그 식을 푸는 줄이 하나 더 들어 넘는다(a<10 인
        // 문항, 230.8mm). 끝점에 분모가 없는 조건만 쓴다.
        return (
          (letterFor(L1, top).d !== 1 || endForm(L1).d !== 1) && "경계가 분수"
        );
      },
      // 2026-12-24 재검토 57 ↔ 55: 따지는 것은 «가장 큰 정수 하나가 첫째 부등식의 해에 속하지 않는가»뿐이라, 가장 큰
      // 정수와 첫째 부등식의 등호가 같으면 끝점의 식만 다른 같은 문항이다(공개한 문항과도 견준다).
      twin: (L1, L2) => {
        const t = endAt(L2);
        const top = closed(L2) || t.d !== 1 ? fl(t) : fl(t) - 1;
        return [keyInt(L1, L2), `큰정수|${top}|${closed(L1)}`];
      },
      // 검토 51 ~ 55: 가장 큰 정수만 보면 되는 까닭과 끝점이 같을 때를 기준 2 가 본다.
      // 2026-12-24 재검토 55 ~ 57: «오른쪽으로 열려 있어 가장 큰 정수만 보면 된다»도 기준 2 에 들고, 기준 2 는
      // 그것만 읽어도 무엇을 가리키는지 알 수 있게 쓴다. 까닭은 한 번씩만(«…므로 …므로»를 쓰지 않는다).
      // 풀이 줄은 다섯 줄 이상이어야 하므로, 앞 줄에는 둘째 부등식의 해에 속하는 정수를 큰 것부터 적는다.
      // 별책 높이(2026-12-25): 두 부등식을 푸는 줄과 a에 대하여 푸는 줄을 가른다. 고르는 것은 높이 손질 전의 글로.
      patch: (item, L1) =>
        split(
          split(noIntegerText(item, L1), /정리되고/, solveCut),
          /^\$[^$]+\$에서 양변/,
          letterCut,
        ),
      pickAs: { patch: (item, L1) => noIntegerText(item, L1) },
      // 2026-12-24 검토의 열쇠(방향 · 고정된 끝의 소수 부분 — 문자의 일차 치환 · 정수만큼 옮김 · 등호를 지움)를
      // 지나는 조건이 셋이다.
      count: 3,
    }),
    "solution-inside-interval": more<[Lin, Lin, readonly [number, boolean]]>({
      domain:
        "문자가 아래 끝, 수만 있는 부등식이 위 끝, 주어진 범위 x>j 또는 x≥j(j는 -4~3)",
      when: "위 끝이 주어진 범위 안에 있다.",
      branch: "아래 끝이 같아도 됨 / 같으면 안 됨",
      load: "끝점의 분모 4 이하",
      each: () =>
        pairs(3000, 16).map(
          ([L1, L2], i) =>
            [L1, L2, [(i % 8) - 4, i % 3 === 0] as const] as [
              Lin,
              Lin,
              readonly [number, boolean],
            ],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      // 실수의 범위만 따지므로 x를 옮긴 것은 주어진 끝 j까지 함께 옮긴 것이다.
      twin: (L1, L2, [j, jin]) =>
        `${md(letterFor(L1, F(j)))}|${slope(L1)}|${qt(fsub(endAt(L2), F(j)))}|${flags(L1, L2)}|${jin}`,
      // 검토 69: 두 부등식에 모두 등호가 없을 때 «한쪽에 등호가 없어»라고 쓰지 않는다.
      patch: (item, L1, L2) =>
        closed(L1) || closed(L2)
          ? item
          : retext(item, "한쪽에 등호가 없어", "두 부등식에 모두 등호가 없어"),
      count: 5,
    }),
    "integer-sum-two-starts": more<[Lin, Lin, number]>({
      domain: "문자가 아래 끝, 수만 있는 부등식이 위 끝, 정수인 해의 합 S",
      when: "합이 S가 되는 시작점이 둘이다(공개한 풀이의 조건).",
      branch: "끝점을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하, |S| 20 이하",
      each: () =>
        pairs(4000, 17).map(
          ([L1, L2], i) => [L1, L2, (i % 25) - 6] as [Lin, Lin, number],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      // 합은 x를 옮기면 바뀌므로 위 끝의 정수를 그대로 쓴다(x<5 와 x≤4 는 정수에서 같다 — 검토 90 ↔ 공개-91).
      // 문자가 든 끝의 식과 등호는 지운다(검토 93 ↔ 공개-95, 94 ↔ 공개-92).
      twin: (L1, L2, S) => {
        const e = endAt(L2);
        const top = closed(L2) || e.n % e.d !== 0 ? fl(e) : fl(e) - 1;
        return `${dirs(L1, L2)}|${top}|${S}`;
      },
      // 위의 열쇠로 공개한 문항 · 앞서 고른 문항과 겹치지 않는 조건이 하나다(검토 90 · 92 · 93 · 94 를 걷음).
      count: 1,
    }),
    "solution-but-no-integer": more<[Lin, Lin]>({
      domain: "문자가 든 부등식과 수만 있는 부등식(끝점이 분수)",
      when: "해는 있지만 정수인 해는 없는 a의 범위가 있다.",
      branch: "끝점이 같아도 해가 있음 / 같으면 해가 없음",
      load: "끝점의 분모 4 이하",
      each: () => pairs(4000, 18),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyInt(L1, L2),
      // 고정된 끝의 소수 부분이 공개한 문항과 다른 조건이 둘뿐이다(검토 104 ↔ 공개-104 — 끝이 정수에서 1/4).
      count: 2,
    }),
    "both-ends-letter-no-solution": more<[Lin, Lin]>({
      domain: "두 부등식에 모두 a가 든다(a의 계수 ±1~3)",
      when: "두 해가 마주 본다.",
      branch: "두 끝점 모두 포함 / 한쪽 끝점이 빠짐",
      load: "끝점의 분모 4 이하",
      each: () => bothPairs(4000, 19),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        bothBad(L1, L2, 4) ||
        (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyBoth(L1, L2, false),
      // 검토 41: 두 부등식에 모두 등호가 없을 때 «한쪽에 등호가 없어»라고 쓰지 않는다.
      patch: (item, L1, L2) =>
        closed(L1) || closed(L2)
          ? item
          : retext(item, "한쪽에 등호가 없어", "두 부등식에 모두 등호가 없어"),
      count: 5,
    }),
    "exactly-one-integer-union": more<[Lin, Lin]>({
      domain: "두 부등식에 모두 a가 든다(a의 계수 -1, 공개한 꼴)",
      when: "정수인 해가 오직 하나인 a의 범위가 있다.",
      branch: "공개한 풀이의 갈래",
      load: "끝점의 분모 6 이하",
      each: () =>
        sample(
          4000,
          20,
          range(2, 7),
          range(-2, 2),
          RELS,
          range(0, 3),
          range(1, 4),
          range(-2, 2),
          RELS,
          range(0, 2),
          range(-2, 2),
        ).map(
          ([x1, c1, r1, X1, x2, c2, r2, X2, C2]) =>
            [
              lettered(x1, -1, c1, r1, X1, 0),
              lettered(x2, -1, c2, r2, X2, C2),
            ] as [Lin, Lin],
        ),
      test: (L1, L2) => plain(L1, L2) || (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyBoth(L1, L2, true),
      // 검토 124 ~ 128: p-1, p+1 이 속하지 않아야 하는 까닭을 적는다.
      patch: (item) =>
        retext(
          retext(
            item,
            "$p$는 첫째 부등식의 해에 속하고 $p-1$은 속하지 않아야 하므로",
            "$p$는 첫째 부등식의 해에 속해야 한다. 또 $p-1$은 $p$보다 작아 왼쪽으로 열린 둘째 부등식의 해에 속하므로, 첫째 부등식의 해에도 속하면 정수인 해가 둘이 된다. 그래서 $p-1$은 첫째 부등식의 해에 속하지 않아야 한다. 곧",
          ),
          "$p$는 둘째 부등식의 해에 속하고 $p+1$은 속하지 않아야 하므로",
          "$p$는 둘째 부등식의 해에 속해야 한다. 또 $p+1$은 $p$보다 커서 오른쪽으로 열린 첫째 부등식의 해에 속하므로, 둘째 부등식의 해에도 속하면 정수인 해가 둘이 된다. 그래서 $p+1$은 둘째 부등식의 해에 속하지 않아야 한다. 곧",
        ),
      count: 5,
    }),
    "integer-letter-both-ends": more<[Lin, Lin, number, number]>({
      domain: "두 부등식에 모두 a가 든다. 정수인 해의 개수 1~4, 정답 자리 0~4",
      when: "조건을 만족시키는 정수 a가 둘 이상이고 끝없이 이어지지 않는다.",
      branch: "아래 끝을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하",
      each: () =>
        bothPairs(4000, 21).map(
          ([L1, L2], i) =>
            [L1, L2, 1 + (i % 4), (i * 7) % 5] as [Lin, Lin, number, number],
        ),
      // 오답은 공개한 풀이가 -40 ~ 40 에서만 찾는다. 실수를 한 식(등호를 거꾸로 · a의 부호 · 개수 ±1)에서 그 밖에도
      // 답이 이어지면 오답의 값이 설명과 어긋나므로(검토 115 ⑤) 버린다.
      test: (L1, L2, k) => {
        const bad =
          plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향");
        if (bad) return bad;
        const tog = ([x, l, c, r, X, C]: Lin): Lin => [
          x,
          l,
          c,
          toggle(r),
          X,
          C,
        ];
        const forms: [Lin, Lin][] = [
          [L1, L2],
          [tog(L1), L2],
          [L1, tog(L2)],
          [tog(L1), tog(L2)],
          [slipA(L1), L2],
          [L1, slipA(L2)],
        ];
        if (
          forms.some(([A, B]) =>
            [k - 1, k, k + 1].some((n) => n > 0 && farCount(A, B, n)),
          )
        )
          return "오답이 탐색 범위 밖으로 이어짐";
        // 2026-12-24 재검토 103: 한 부등식의 등호를 거꾸로 따져도 정답과 같은 합이 나오면, 그 등호를 따지는 판단이
        // 답에 쓰이지 않는다(끝점이 정수가 될 수 없어 등호가 아예 쓰이지 않는 부등식은 따지지 않는다 — 102).
        const sumOf = (A: Lin, B: Lin) => {
          let s = 0;
          for (let v = -40; v <= 40; v++)
            if (ints(meet(xRegion(A, v), xRegion(B, v))).length === k) s += v;
          return s;
        };
        const meant = (L: Lin) =>
          range(-40, 40).some((v) => endAt(L, v).d === 1);
        const right = sumOf(L1, L2);
        return (
          ((meant(L1) && sumOf(tog(L1), L2) === right) ||
            (meant(L2) && sumOf(L1, tog(L2)) === right)) &&
          "등호를 거꾸로 따져도 답이 같음"
        );
      },
      // 답은 정수 a의 합이라 a를 옮기면 바뀌지만, 판단이 같으므로 옮긴 것을 같은 열쇠로 둔다.
      twin: (L1, L2, k) => keyBoth(L1, L2, true, `${k}`),
      // 검토 115 ~ 119: 후보를 줄이는 사실의 까닭, 오답 설명의 «끝점 …에서»(끝점에 해가 있다는 말로 읽힘)를 고친다.
      patch: (item) => {
        const next = retext(
          item,
          "$\\ell+1$개 이하이므로 ",
          "$\\ell+1$개 이하이다. 정수가 $n$개 들면 그 가운데 가장 작은 것과 가장 큰 것의 차 $n-1$이 길이 $\\ell$ 이하이고, 범위는 가장 작은 정수보다 $1$ 작은 정수와 가장 큰 정수보다 $1$ 큰 정수 사이에 들어 있어 $\\ell$이 $n+1$ 이하이기 때문이다. 그러므로 ",
        );
        return {
          ...next,
          wrong: (next.wrong ?? []).map((w) => [
            w[0],
            w[1].replace(
              /일 때만 끝점 \$[^$]*\$에서 정수인 해가 \$(\d+)\$개라고 보고/,
              "일 때만 정수인 해가 $$$1$개가 된다고 보고",
            ),
          ]),
        };
      },
      count: 5,
    }),
    "system-given-common-part": more<[Lin, Lin, number, number, number]>({
      domain: "a가 든 부등식과 b가 든 부등식, a, b는 ±1~8, 정답 자리 0~4",
      when: "공통부분의 양 끝이 있다.",
      branch: "첫째가 왼쪽 끝 / 오른쪽 끝",
      load: "끝점의 분모 4 이하",
      each: () =>
        bothPairs(4000, 22).map(([L1, L2], i) => {
          // a, b를 따로 돌린다(같은 배수로 돌리면 a+b가 한두 값에 몰린다).
          const AB = nz(-8, 8);
          const a = AB[(i * 7 + 3) % AB.length];
          const b = AB[(i * 13 + 5 + Math.floor(i / AB.length)) % AB.length];
          return [L1, L2, a, b, (i * 3) % 5] as [
            Lin,
            Lin,
            number,
            number,
            number,
          ];
        }),
      test: (L1, L2, a, b) => {
        const bad = plain(L1, L2);
        if (bad) return bad;
        if (isUp(L1) === isUp(L2)) return "같은 쪽";
        const [e1, e2] = [endAt(L1, a), endAt(L2, b)];
        if (
          e1.d > 4 ||
          e2.d > 4 ||
          Math.abs(e1.n / e1.d) > 12 ||
          Math.abs(e2.n / e2.d) > 12
        )
          return "끝점";
        return (
          (Math.abs(a) === Math.abs(b) || !(a + b)) && "a와 b의 크기가 같음"
        );
      },
      // 공통부분의 모양(옮긴 것 · 뒤집은 것 지움)과 두 끝점의 기울기로 읽는다.
      twin: (L1, L2, a, b) => {
        const [p, [r]] = orient(L1, L2);
        return `${boxOf(meet(xRegion(L1, a), xRegion(L2, b)))}|${[slope(p), slope(r)].sort().join("|")}`;
      },
      count: 5,
    }),
    "chain-with-letters-given-solution": more<
      [Lin, Rel, Chain3, number, number]
    >({
      domain:
        "A (rel) B (rel) C 꼴. A에 a, C에 b가 든다(계수 ±1~2), a, b는 ±1~9",
      when: "공통부분의 양 끝이 있다.",
      branch: "공개한 풀이의 갈래(첫째 부등식이 아래 끝 / 위 끝)",
      load: "끝점의 분모 4 이하, 절댓값 12 이하",
      each: () =>
        sample(
          4000,
          23,
          range(1, 5),
          [1, -1, 2, -2],
          range(-5, 5),
          ["<", "\\le"] as Rel[],
          range(1, 5),
          range(-6, 6),
          ["<", "\\le"] as Rel[],
          range(-1, 6),
          [1, -1, 2, -2],
          range(-4, 4),
          nz(-9, 9),
          nz(-9, 9),
        ).map(
          ([x1, l1, c1, r1, xm, cm, rel, xr, lr, cr, a, b]) =>
            [
              [x1, l1, c1, r1, xm, cm] as Lin,
              rel,
              [xr, lr, cr] as Chain3,
              a,
              b,
            ] as [Lin, Rel, Chain3, number, number],
        ),
      test: (left, rel, right, a, b) => {
        if (left[0] === left[4] || left[4] === right[0])
          return "x의 계수가 같음";
        if (left[2] && left[5]) return "상수항이 양변에";
        const P2: Parts = {
          A: left[4] - right[0],
          B: right[1],
          K: right[2] - left[5],
          rel,
        };
        const e1 = endAt(left, a);
        const e2 = endAt(P2, b);
        if (
          e1.d > 4 ||
          e2.d > 4 ||
          Math.abs(e1.n / e1.d) > 12 ||
          Math.abs(e2.n / e2.d) > 12
        )
          return "끝점";
        return isUp(left) === isUp(P2) && "같은 쪽";
      },
      twin: (left, rel, right, a, b) => {
        const P2: Parts = {
          A: left[4] - right[0],
          B: right[1],
          K: right[2] - left[5],
          rel,
        };
        return `${boxOf(meet(xRegion(left, a), xRegion(P2, b)))}|${slope(left)}|${slope(P2)}|${a * b}`;
      },
      count: 5,
    }),
    "letter-coefficient-given-solution": more<[L1Coef, Lin, number]>({
      domain: "ax+c (rel) Xx+C 와 수만 있는 부등식, a는 ±1~8",
      when: "공통부분의 양 끝이 있다.",
      branch: "계수가 양수 / 음수",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(
          4000,
          24,
          range(-9, 9),
          SIDE,
          RELS,
          range(-3, 3),
          LX,
          RC,
          SIDE,
          RELS,
          RX,
          nz(-8, 8),
        ).map(
          ([k, s, r1, X, x2, k2, s2, r2, X2, a]) =>
            [
              (s ? [0, r1, X, k] : [k, r1, X, 0]) as L1Coef,
              one(x2, 0, k2, s2, r2, X2),
              a,
            ] as [L1Coef, Lin, number],
        ),
      test: ([c, , X, C], L2, a) => {
        if (c && C) return "상수항이 양변에";
        if (a === X || C === c) return "계수";
        return plain(L2) || small(L2);
      },
      twin: ([c, rel, X, C], L2, a) => {
        const P1: Parts = { A: a - X, B: 0, K: C - c, rel };
        return `${boxOf(meet(xRegion(P1), xRegion(L2)))}|${isUp(P1)}|${a}`;
      },
      count: 5,
    }),
    "integer-set-two-letters": more<[Lin, Lin, number, number]>({
      domain: "a가 든 부등식과 b가 든 부등식, 정수인 해가 p부터 q까지(2~4개)",
      when: "두 해가 마주 본다.",
      branch: "공개한 풀이의 갈래(a가 아래 끝 / 위 끝)",
      load: "끝점의 분모 4 이하",
      each: () =>
        bothPairs(4000, 25).map(
          ([L1, L2], i) =>
            [L1, L2, (i % 9) - 4, (i % 9) - 4 + 1 + (i % 3)] as [
              Lin,
              Lin,
              number,
              number,
            ],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2, p, qq) => {
        const [a, [b], neg] = orient(L1, L2);
        const [lo, hi] = neg ? [-qq, -p] : [p, qq];
        return `${md(letterFor(a, F(lo)))}|${md(letterFor(b, F(hi)))}|${slope(a)}|${slope(b)}|${flags(a, b)}|${hi - lo}`;
      },
      // 검토 85 ~ 89: 정수를 바로 넣는 맞는 풀이가 기준 1 의 점수를 잃지 않게 한다.
      // 별책 높이(2026-12-25): 두 부등식을 푸는 줄을 가르고, «이를 …에 대하여 풀면»은 앞 문장에 잇는다. 고르는
      // 것은 높이 손질 전의 글로.
      patch: (item) =>
        noLead(
          split(
            split(
              split(
                retext(
                  integerSetText(item),
                  "각 부등식의 해가 어느 쪽으로 열려 있는지 밝힌 뒤, 양 끝의 정수와",
                  "각 해가 열린 쪽을 밝힌 뒤 양 끝의 정수와",
                ),
                /정리(하면|되고)/,
                solveCut,
              ),
              /이다\. 이를 /,
              joinCut,
            ),
            /이다\. 이를 /,
            joinCut,
          ),
          /^두 부등식을 각각/,
        ),
      pickAs: { patch: (item) => integerSetText(item) },
      count: 5,
    }),
    "moving-window-integer-letters": more<
      [number, number, number, Rel, Rel, number, number, number, number]
    >({
      domain:
        "x - s1·a (r1) p, q·x - s2·a (r2) r. s1, s2는 ±1, q는 2~5, 개수 2~4, 가장 큰 정수 M",
      when: "첫째는 아래 끝, 둘째는 위 끝이고 조건을 만족시키는 정수 a가 둘 이상이다.",
      branch: "공개한 풀이의 갈래",
      load: "|p|, |r| 12 이하",
      each: () =>
        sample(
          4000,
          26,
          [1, -1],
          [1, -1],
          range(2, 5),
          RELS,
          RELS,
          range(-9, 9),
          range(-12, 12),
          range(2, 4),
          range(-5, 6),
        ),
      test: () => false,
      // 정수에서 x - s1·a > p 는 x - s1·a ≥ p+1, qx - s2·a < r 은 qx - s2·a ≤ r-1 과 같다(검토 80 ↔ 공개-80).
      // x를 m만큼 옮기면 P-M, R-qM은 그대로이고, a를 a+t로 바꾸면 P-M은 s1·t, R-qM은 s2·t만큼 바뀐다.
      // 그래서 s2(P-M) - s1(R-qM)이 남는다. a를 -a로 바꾸면 s1, s2가 함께 바뀌므로 곱만 둔다.
      // 2026-12-24 재검토 77 ↔ 75: 첫째 부등식(정수에서 같은 꼴로 고친 것)과 가장 큰 정수가 같으면, 가장 작은 정수와
      // 개수를 a로 나타내는 뒤 절반이 글자까지 같다. 그것도 같은 문항으로 본다.
      twin: (s1, s2, qq, r1, r2, p, r, k, M) => {
        const P = r1 === ">" ? p + 1 : r1 === "<" ? p - 1 : p;
        const R = r2 === "<" ? r - 1 : r2 === ">" ? r + 1 : r;
        // 위의 차는 a를 -a로 바꾸면(s1, s2가 함께 바뀜) 부호가 바뀐다. 절댓값으로도 견준다(바꾼 77 이 공개-3 과
        // a를 -a로 바꾸고 옮기면 같았다).
        const gap = s2 * (P - M) - s1 * (R - qq * M);
        return [
          `${s1 * s2}|${qq}|${k}|${gap}`,
          `부호|${s1 * s2}|${qq}|${k}|${Math.abs(gap)}`,
          `첫째|${s1}|${P}|${M}`,
        ];
      },
      count: 5,
    }),
    "two-coefficient-letters": more<[number, Rel, number, Rel, number, number]>(
      {
        domain: "ax (r1) p, bx (r2) q. a, b는 ±1~6, p, q는 ±1~30",
        when: "해가 양쪽으로 막히고 계수가 하나로 정해진다.",
        branch: "공개한 풀이의 갈래",
        load: "끝점의 분모 4 이하",
        each: () =>
          sample(
            4000,
            27,
            nz(-30, 30),
            RELS,
            nz(-30, 30),
            RELS,
            nz(-6, 6),
            nz(-6, 6),
          ),
        test: (p, _r1, qq, _r2, a, b) => {
          const [e1, e2] = [F(p, a), F(qq, b)];
          if (e1.d > 4 || e2.d > 4) return "끝점";
          return (a === b || Math.abs(p) === Math.abs(qq)) && "같은 수";
        },
        twin: (p, r1, qq, r2, a, b) =>
          `${[`${a}${r1}${q(p, a)}`, `${b}${r2}${q(qq, b)}`].sort().join("&")}`,
        count: 5,
      },
    ),
    "coefficient-letter-no-solution-cases": more<[number, Rel, Lin]>({
      domain: "ax+k² (rel) kx+a² 와 수만 있는 부등식, k는 ±1~4",
      when: "계수가 0 · 양수 · 음수인 세 경우가 답을 가른다(공개한 풀이의 조건).",
      branch: "등호 없음 / 있음",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(3000, 28, nz(-4, 4), RELS, LX, RC, SIDE, RELS, RX).map(
          ([k, rel, x2, k2, s2, r2, X2]) =>
            [k, rel, one(x2, 0, k2, s2, r2, X2)] as [number, Rel, Lin],
        ),
      // 끝점이 만나는 a(= e2 - k)가 계수가 0인 a(= k)와 같으면, 공개한 풀이의 «끝점의 등호를 거꾸로» 오답이
      // 그 설명대로 계산한 값과 달라진다(a=k의 경우가 등호를 메운다).
      test: (k, _rel, L2) => {
        const bad = plain(L2) || small(L2);
        if (bad) return bad;
        const e = endAt(L2);
        // 별책 높이(2026-12-25): 수만 있는 부등식의 끝점이 분수이면 228.6mm 를 넘는다(넘은 둘이 모두 이것).
        if (e.d !== 1) return "끝점이 분수";
        return e.n === 2 * k && "경계가 a=k";
      },
      // 2026-12-25: 두 부등식의 등호만 맞바꾼 것도 같은 문항이다(끝점이 분수인 조건을 걸러 바꿀 때 k=3, 끝점 2 가
      // 등호만 다르게 둘 들어왔다).
      twin: (k, rel, L2) => [
        `${k}|${rel}|${qt(endAt(L2))}|${flags(L2)}`,
        `등호|${k}|${qt(endAt(L2))}|${isUp(L2)}`,
      ],
      // 별책 높이(2026-12-25): «따라서 …»로 앞 문장을 가리키는 문장을 한 문장으로 잇고, a>k 의 까닭을 짧게 쓴다.
      patch: (item) =>
        split(
          split(item, /^\$a=/, (full) => {
            const m =
              /^(\$a=[^$]+\$)이면 첫째 부등식의 양변이 모두 \$0\$이 되어, 부등호에 등호가 (있|없)으므로 (.*?)\. 따라서 \$a=[^$]+\$일 때 (.*)$/.exec(
                full,
              );
            if (!m) return null;
            const [, a, eq, mid, tail] = m;
            const why =
              eq === "있"
                ? mid.replace(/만족시킨다$/, "만족시키므로")
                : mid.replace(/없다$/, "없으므로");
            return why === mid
              ? null
              : [
                  null,
                  `${a}이면 첫째 부등식의 양변이 모두 $0$이 되고 부등호에 등호가 ${eq}어 ${why}, ${tail}`,
                ];
          }),
          /^\$a>/,
          (full) => {
            const m =
              /^(\$a>[^$]+\$)이면 \$[^$]+>0\$이므로 양변을 (\$[^$]+\$)(으로|로) 나누면 (\$[^$]+\$)이다\. 이 해는 (.*)있으므로 공통부분이 항상 있다\.$/.exec(
                full,
              );
            return m
              ? [
                  null,
                  `${m[1]}이면 양변을 양수 ${m[2]}${m[3]} 나누어 ${m[4]}이고, 이 해는 ${m[5]}있어 공통부분이 항상 있다.`,
                ]
              : null;
          },
        ),
      pickAs: { patch: (item) => item },
      count: 5,
    }),
    "letter-sign-reciprocal-end": more<[number, Rel, Lin, number]>({
      domain: "ax (rel) p 와 수만 있는 부등식, p는 ±2~12, 개수 1~5",
      when: "아래 끝과 위 끝이 하나씩이다.",
      branch: "a>0 갈래 / a<0 갈래",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(
          4000,
          29,
          [...range(-12, -2), ...range(2, 12)],
          RELS,
          LX,
          RC,
          SIDE,
          RELS,
          RX,
          range(1, 5),
        ).map(
          ([p, rel, x2, k2, s2, r2, X2, k]) =>
            [p, rel, one(x2, 0, k2, s2, r2, X2), k] as [
              number,
              Rel,
              Lin,
              number,
            ],
        ),
      test: (_p, _rel, L2) => plain(L2) || small(L2),
      twin: (p, rel, L2, k) => `${p}|${rel}|${qt(endAt(L2))}|${flags(L2)}|${k}`,
      count: 5,
    }),
    "two-moving-lower-ends": more<[Lin, Lin, Lin, number]>({
      domain:
        "a가 든 아래 끝 둘(a의 계수 ±1~6)과 수만 있는 위 끝, 정수인 해의 개수 1~3",
      when: "두 아래 끝이 만나는 a가 있고 범위가 갈린다(공개한 풀이의 조건).",
      branch: "공개한 풀이의 갈래",
      load: "끝점의 분모 4 이하",
      each: () =>
        // 별책 높이(2026-12-25): 아래 거름(끝점 · 경계가 정수)으로 한 갈래가 모자라 표본을 늘렸다(다섯이 모두
        // 넘어 모두 바뀐다).
        sample(
          40000,
          30,
          range(2, 5),
          nz(-3, 3),
          range(-3, 3),
          range(0, 2),
          range(2, 4),
          [-6, -4, -3, -2, 1, 2, 3, 6],
          range(-3, 3),
          range(0, 2),
          LX,
          RC,
          SIDE,
          RELS,
          RX,
          range(1, 3),
        ).map(
          ([x1, l1, c1, X1, x2, l2, c2, X2, x3, k3, s3, r3, X3, k]) =>
            [
              lettered(x1, l1, c1, ">", X1, 0),
              lettered(x2, l2, c2, ">", X2, 0),
              one(x3, 0, k3, s3, r3, X3),
              k,
            ] as [Lin, Lin, Lin, number],
        ),
      test: (A, B, C) => {
        const bad =
          plain(A, B, C) ||
          small(A, B, C) ||
          ((!isUp(A) || !isUp(B) || isUp(C)) && "방향");
        if (bad) return bad;
        // 별책 높이(2026-12-25): 끝점 · 경계가 분수이면 풀이가 228.6mm 를 넘는다(다섯 모두). 두 아래 끝은
        // x의 계수로 나누지 않아도 되고(분모 1), 셋째 끝점은 정수이며, a의 계수는 하나가 ±1 이고 다른 하나가
        // ±3 이하인 조건만 쓴다(±2 이하로는 다섯이 안 나온다). 두 경우로 갈리는 성질은 그대로다.
        const [a, b] = [endForm(A), endForm(B)];
        const bs = [Math.abs(a.b), Math.abs(b.b)].sort();
        if (
          a.d !== 1 ||
          b.d !== 1 ||
          endAt(C).d !== 1 ||
          bs[0] !== 1 ||
          bs[1] > 3
        )
          return "끝점이 분수";
        // 답의 끝값(왼쪽 끝이 정수 lo, lo + 1 이 되는 a)이 분수이면 그래도 넘는다(0<a<1/2 · −3<a≤−5/2 —
        // 231.3 · 232.3mm). 두 끝값이 모두 정수이려면 a의 계수가 ±1 이어야 한다.
        return bs[1] !== 1 && "답의 끝값이 분수";
      },
      twin: (A, B, C, k) =>
        `${keyBoth(A, B, true)}|${md(endAt(C))}|${flags(C)}|${qt(fsub(endAt(C), F(fl(endAt(C)))))}|${k}`,
      // 경우의 범위가 그 경우의 조건 안에 다 들면 «X이므로 X이다»로 되풀이된다. 확장 판에서만 «조건을 만족시킨다»로 쓴다.
      // 검토 134 ~ 138: 정수를 바로 넣는 맞는 풀이가 기준 1 · 2 의 점수를 잃지 않게 하고, 경우마다 a의 범위를
      // 구하는 계산을 기준 3 이 본다(한 경우만 바르게 구한 답에 부분 점수).
      patch: (item) => twoMovingHeight(twoMovingText(item)),
      pickAs: { patch: (item) => twoMovingText(item) },
      count: 5,
    }),

    // ── 활용 ──
    "price-total-count": more<[number, number, number, number, number]>({
      domain:
        "값이 pa, pb인 물건을 모두 N개, 금액 lo 이상 hi 이하. 값은 100원 단위",
      when: "가짓수가 2 이상이다.",
      branch: "아래 끝이 자연수 / 분수",
      load: "N 30 이하",
      each: () =>
        sample(
          3000,
          31,
          range(3, 9),
          range(2, 9),
          range(10, 30),
          range(1, 12),
          range(2, 8),
          range(0, 8),
          range(0, 8),
        ).map(([a, g, N, u, len, j1, j2]) => {
          const [pa, pb] = [100 * a, 100 * (a + g)];
          return [
            pa,
            pb,
            N,
            pa * N + (pb - pa) * u - 100 * j1,
            pa * N + (pb - pa) * (u + len) + 100 * j2,
          ] as [number, number, number, number, number];
        }),
      test: (pa, pb, N, lo, hi) => {
        const g = pb - pa;
        if (lo % 100 || hi % 100 || (lo - pa * N) % 100 || lo - pa * N <= 0)
          return "금액";
        return (hi - pa * N) / g >= N && "N";
      },
      twin: (pa, pb, N, lo, hi) =>
        `${q(lo - pa * N, pb - pa)}|${q(hi - pa * N, pb - pa)}`,
      count: 5,
    }),
    "natural-number-two-conditions": more<
      [number, number, number, number, number, number]
    >({
      domain: "px-q > x+r, sx+u ≤ w-x. p 2~6, s 1~5",
      when: "자연수가 둘 이상이다.",
      branch: "첫째 끝점이 자연수 / 분수",
      load: "w 80 이하",
      each: () =>
        sample(
          4000,
          32,
          range(2, 6),
          range(1, 9),
          range(1, 12),
          range(1, 5),
          range(1, 9),
          range(12, 80),
        ),
      test: (p, qq, r, s, u, w) => {
        const lo = (qq + r) / (p - 1);
        const hi = (w - u) / (s + 1);
        return (hi - lo < 1.5 || hi - lo > 8) && "개수";
      },
      twin: (p, qq, r, s, u, w) => `${q(qq + r, p - 1)}|${q(w - u, s + 1)}`,
      // 검토 26 ~ 30: 기준 3 의 «이 범위»가 가리키는 공통부분을 기준 안에 둔다.
      patch: (item) =>
        refer(item, /^두 해의 공통부분은/, (c, m) =>
          c.replace("이 범위에 속하는", `두 해의 공통부분 ${m}에 속하는`),
        ),
      count: 5,
    }),
    "chairs-student-range": more<[number, number, number, number]>({
      domain: "p1명씩 앉으면 m명이 남고, p2명씩 앉으면 의자 k개가 빈다",
      when: "의자의 수가 둘 이상이다.",
      branch: "아래 끝이 자연수 / 분수",
      load: "p2 9 이하",
      each: () =>
        sample(3000, 33, range(3, 7), range(2, 12), range(4, 9), range(1, 3)),
      // p2-p1이 1이면 공개한 풀이가 «x<17이므로 x<17»처럼 같은 식을 되풀이한다.
      test: (p1, m, p2) => (p2 - p1 < 2 || m >= 3 * p2) && "인원",
      twin: (p1, m, p2, k) => {
        const xs = Array.from({ length: 400 }, (_, i) => i + 1).filter((x) => {
          const s = p1 * x + m;
          return x - k >= 1 && p2 * (x - k - 1) + 1 <= s && s <= p2 * (x - k);
        });
        return xs.map((x) => p1 * x + m).join(",");
      },
      count: 5,
    }),
    "plan-cost-comparison": more<[number, number, number, number, number]>({
      domain:
        "한 번에 h원 / 기본 f + 한 번에 g원 / 기본 F + 한 번에 G원, 금액은 500원 단위",
      when: "두 경계가 자연수이고 그 사이의 자연수가 둘 이상이다.",
      branch: "개수가 홀수 / 짝수",
      load: "금액 60000 이하",
      each: () =>
        sample(
          4000,
          34,
          range(4, 14),
          range(10, 40),
          range(2, 10),
          range(30, 120),
          range(1, 6),
        ).map(
          ([h, f, g, F2, G]) =>
            [500 * h, 1000 * f, 500 * g, 500 * F2, 500 * G] as [
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      test: (h, f, g, F2, G) => (h <= g || g <= G || F2 <= f) && "금액의 차례",
      twin: (h, f, g, F2, G) => `${q(f, h - g)}|${q(F2 - f, g - G)}`,
      // 검토 56 ~ 60: 두 조건을 함께 만족시키는 범위를 기준 3 안에 둔다.
      patch: (item) =>
        refer(
          item,
          /^두 조건을 함께 만족시키는 범위는/,
          (c, m) => `두 조건을 함께 만족시키는 범위 ${m}에서 ${c}`,
        ),
      count: 5,
    }),
    "group-ticket-advantage": more<[number, number, number, number, number]>({
      domain: "입장료 P원, N1명 이상 r1% 할인, N2명 이상 r2% 할인",
      when: "경계가 분수이고 유리한 인원이 둘 이상이다.",
      branch: "공개한 풀이의 갈래",
      load: "인원 80 이하",
      each: () =>
        sample(
          3000,
          35,
          range(4, 12),
          range(10, 40),
          [5, 10, 15, 20],
          range(20, 80),
          [15, 20, 25, 30, 35, 40],
        ).map(
          ([P, N1, r1, N2, r2]) =>
            [1000 * P, N1, r1, N2, r2] as [
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      // 경계가 N1 이하이면 모든 인원이 유리해 비교하는 조건이 답에 닿지 않는다(조건 하나를 빼도 답이 같다).
      test: (_P, N1, r1, N2, r2) =>
        N2 <= N1 + 4 || r2 <= r1
          ? "차례"
          : (100 - r2) * N2 <= N1 * (100 - r1) && "경계가 N1 이하",
      twin: (_P, N1, r1, N2, r2) =>
        `${q((100 - r2) * N2, 100 - r1)}|${N1}|${N2}`,
      // 공개한 다섯 문항 가운데 넷이 «금액이 같아지는 인원이 경계»여서, 그 갈래는 반을 넘기 전에 하나만 더 받는다.
      // 다른 갈래(«할인 기준 인원이 경계»)는 할인율을 빼도 답이 같아(N2-N1) 버린다. 그래서 늘리지 않는다.
      count: 0,
    }),
    "mixture-concentration-range": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "p1% 소금물 B g에 p2% 소금물 x g을 섞어 c% 이상 d% 이하, 전체 W g 이하",
      when: "농도의 차례가 맞고 소금의 양이 자연수이다.",
      branch: "아래 끝이 자연수 / 분수",
      load: "W 1000 이하",
      each: () =>
        sample(
          3000,
          36,
          range(2, 8),
          [100, 150, 200, 250, 300, 400],
          range(8, 20),
          range(3, 12),
          range(4, 16),
          range(2, 10),
        ).map(
          ([p1, B, p2, c, d, w]) =>
            [p1, B, p2, c, d, B + 50 * w] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      test: (p1, B, p2, c, d, W) => {
        if (!(p1 < c && c < d && d < p2)) return "차례";
        // 계수가 1이면 «x≤600이므로 x≤600»처럼 되풀이한다.
        if (p2 - d < 2 || c - p1 < 2) return "계수 1";
        // 양의 제한이 위 끝을 정해야 그 조건이 답에 쓰인다.
        return W - B >= (B * (d - p1)) / (p2 - d) && "양의 조건이 안 쓰임";
      },
      twin: (p1, B, p2, c, d, W) =>
        `${q(B * (c - p1), p2 - c)}|${q(B * (d - p1), p2 - d)}|${W - B}`,
      // 2026-12-24 검토 61 ~ 65: 공개한 풀이는 «양의 제한이 위 끝»일 때만 만든다(i24 의 need). 그러면 농도의 위 끝
      // 조건을 빼도 답이 같아 «조건 하나를 빼면 답이 바뀐다»를 못 지킨다. 농도가 위 끝을 정하는 꼴은 새 구조라
      // (목표 변경으로 멈춤) 늘리지 않는다.
      count: 0,
    }),
    "walk-run-time-range": more<[number, number, number, Hm, Hm]>({
      domain:
        "D km를 시속 v1 km로 걷다가 시속 v2 km로 뛴다. 걸리는 시간 h1시간 m1분 이상 h2시간 m2분 이하",
      when: "걷는 쪽이 느리고 범위가 거리 안에 든다(공개한 풀이의 조건).",
      branch: "공개한 풀이의 갈래",
      load: "D 20 이하",
      each: () =>
        sample(
          4000,
          37,
          range(6, 20),
          range(2, 6),
          range(5, 12),
          range(1, 3),
          [0, 5, 10, 15, 20, 24, 30, 36, 40, 45, 50],
          range(1, 4),
          [0, 5, 10, 15, 20, 24, 30, 36, 40, 45, 50],
        ).map(
          ([D, v1, v2, h1, m1, h2, m2]) =>
            [D, v1, v2, [h1, m1] as Hm, [h2, m2] as Hm] as [
              number,
              number,
              number,
              Hm,
              Hm,
            ],
        ),
      test: (D, v1, v2, [h1, m1], [h2, m2]) => {
        if (v1 >= v2) return "속력";
        if (!m1 || !m2) return "0분";
        const [t1, t2] = [h1 + m1 / 60, h2 + m2 / 60];
        if (t1 >= t2 || t1 <= D / v2 || t2 >= D / v1) return "시간";
        // 두 속력의 최소공배수를 곱하면 시간도 정수가 되도록(«각 변에 21을 곱하면 252/5≤…»를 막는다)
        const L = (v1 * v2) / gcdOf(v1, v2);
        if (((60 * h1 + m1) * L) % 60 || ((60 * h2 + m2) * L) % 60)
          return "시간의 분모";
        const k = fsub(F(1, v1), F(1, v2));
        const at = (h: number, m: number) =>
          fdiv(fsub(F(60 * h + m, 60), F(D, v2)), k);
        const [lo, hi] = [at(h1, m1), at(h2, m2)];
        if (lo.d > 6 || hi.d > 6) return "끝의 분모";
        return hi.n / hi.d - lo.n / lo.d < 1 && "범위가 좁음";
      },
      twin: (D, v1, v2, [h1, m1], [h2, m2]) => {
        // 걸어간 거리의 범위: (T - D/v2)/(1/v1 - 1/v2)
        const k = fsub(F(1, v1), F(1, v2));
        const at = (h: number, m: number) =>
          fdiv(fsub(F(60 * h + m, 60), F(D, v2)), k);
        return `${qt(at(h1, m1))}|${qt(at(h2, m2))}|${D}`;
      },
      count: 5,
    }),
  }),
};
