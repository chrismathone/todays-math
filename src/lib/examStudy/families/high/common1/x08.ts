/**
 * HC10108 다항식의 나눗셈과 항등식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p08.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x08extra.ts`에 둔다.
 * 갈래가 둘인 유형은 공개한 다섯 문항이 3 : 2로 갈려 있어 «한 갈래 절반 이하»를 지키며 더할 수 있는 수가 9이다.
 *
 * 늘리지 않은 공개 유형(까닭)
 * - divides-its-own-value-at-a-square: 조건이 대입하는 값 하나뿐이다. 늘리면 식이 같고 묻는 값만 다른 문항이 된다.
 * - remainder-of-even-or-odd-polynomial: «부호를 바꾸어도 같은 식» 갈래는 정답(나머지)이 발문에 준 f(k)의 값
 *   그대로다. 다른 갈래만 늘리면 «한 갈래 절반 이하» 상한에 걸려 하나밖에 더할 수 없다.
 *
 * 객관식의 오답은 `audit`이 설명대로 다시 계산한 값과 견준다. 검산 쪽 도구(`check.ts`)로 따로 계산한다.
 */
import {
  E,
  coef,
  divide,
  int,
  minus,
  plus,
  poly,
  power,
  put,
  same,
  scale,
  times,
  x as X0,
  type Sum,
} from "../check";
import { aim, rebox, reline, remark, retext, rewrong, seat } from "../more";
import { P, p, sgn } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { tail } from "./kit";
import { p08 } from "./p08";
import { x08Extra } from "./x08extra";
import { eulOf, josaBranches } from "./xkit";

/** 같은 문항으로 볼 열쇠 가운데 사전 순으로 앞의 것 */
const least = (...keys: string[]) => [...keys].sort()[0];

const X = P.v("x");
const C = (...cs: number[]) => P.coef(cs);
const value = (f: P, v: number) => f.put("x", v).n;
/** 저작한 오답 앞의 n개만 남기고 정답 자리를 조건마다 돌린다(이웃한 수로 채운 오답을 걷는다). */
const own = (n: number) => (item: HighCase, ...args: unknown[]) =>
  aim({ ...item, wrong: (item.wrong ?? []).slice(0, n) }, seat(args));
/** 이름이 같은 오답을 뺀다. */
const drop = (item: HighCase, because: string): HighCase => ({
  ...item,
  wrong: (item.wrong ?? []).filter(([, b]) => b !== because),
});
const strip = (v: string | number) =>
  String(v)
    .replace(/\$/g, "")
    .replace(/^f\(x\)=/, "");
/** 오답 목록에서 앞의 서로 다른 넷 */
const firstFour = (item: HighCase): Wrong[] => {
  const seen = new Set([strip(item.answer)]);
  const out: Wrong[] = [];
  for (const w of item.wrong ?? []) {
    const k = strip(w[0]);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(w);
    if (out.length === 4) break;
  }
  return out;
};
/**
 * 오답의 값이 설명대로 계산한 값과 같은지. 다르면 그 까닭. 보기로 쓰일 수 있는 모든 오답을 본다. 식으로 된 오답은
 * 글이 정답과 다른데 식으로는 같으면(옳은 보기가 둘) 그것도 까닭으로 돌려준다.
 */
const mismatch = (item: HighCase, expect: Readonly<Record<string, Sum | number>>) => {
  const four = firstFour(item);
  if (four.length < 4) return "서로 다른 오답이 넷이 아님";
  const answer = strip(item.answer);
  // 수 보기는 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는다(풀지 않고 지울 수 있는 보기).
  if (/^-?\d+$/.test(answer)) {
    const values = [answer, ...four.map(([v]) => strip(v))].map(Number);
    for (const [i, x] of values.entries()) {
      const gap = Math.min(...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)));
      if (gap > 12) return `동떨어진 보기 ${x}`;
    }
  }
  for (const [v, why] of item.wrong ?? []) {
    if (!(why in expect)) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = expect[why];
    const text = strip(v);
    if (typeof want === "number") {
      if (Number(text) !== want) return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
      continue;
    }
    if (!same(E(text), want)) return `«${why}»대로 한 식과 보기 ${v}가 다름`;
    if (text !== answer && same(E(text), E(answer))) return `정답과 같은 식인 보기 ${v}`;
  }
  return false;
};
/** 공개한 유형의 풀이 함수를 감사에서 부른다(늘린 판의 글과 같은 함수). */
function x08Spec(key: string, ...args: unknown[]): HighCase {
  const s = p08.specs.find((v) => v.key === key);
  if (!s) throw Error(key);
  return (s.make as (...a: unknown[]) => HighCase)(...args);
}
/** 차수가 2 이하인 x의 식을 검산 쪽 식으로 */
const S = (cs: readonly number[]) => poly(cs);

/* ── 조건의 재료 ── */
const QUADS = ["x^2+1", "x^2-2", "x^2+3", "x^2+x+1", "x^2-x+2", "x^2+2x-3", "x^2-3x+1", "x^2+4x+2", "x^2-2x-1"];
const LINES = ["x+3", "2x-1", "-x+4", "3x+2", "x-5", "-2x+3", "4x+1", "-3x-2"];

/* ── 오답을 고쳐 쓰는 함수(늘린 판에서만) ── */
const SHIFT_VAGUE = "상수항을 잘못 정리했다.";
const QER_VAGUE = "전개한 식의 계수를 잘못 모았다.";
const FACTOR_VAGUE = "상수항을 잘못 계산했다.";
const LOOP_VAGUE = "되풀이되는 묶음의 수를 잘못 나누었다.";
const LOOP_SIGN = "부호가 반대인 나머지도 함께 세었다.";
const LOOP_ALL = "모든 자연수에서 나누어떨어진다고 보았다.";
/** 늘린 판에서 더하는 오답: 나누어떨어지지 않는 n을 셌다(정답보다 큰 쪽의 실제 잘못 — 정답 자리를 ①까지 넓힌다) */
const LOOP_NOT = "나누어떨어지지 않는 $n$의 개수를 세었다.";

const SHIFT_SIGN = "일차항의 부호를 잘못 썼다.";
const SHIFT_ADD = "$x$에 더한 수를 나머지에도 그대로 더하면 된다고 보았다.";
/** shift-the-division: 말하지 않는 두 오답을 걷고, «수를 더하면 된다»를 어떤 수인지 밝힌다. */
const shiftWrongs = (item: HighCase) =>
  rewrong(drop(drop(item, SHIFT_VAGUE), SHIFT_SIGN), "나머지에 수를 더하면 된다고 보았다.", SHIFT_ADD);
const QER_SIGN = "일차항의 계수의 부호를 잘못 보았다.";
const qerSlipWhy = (k: number, d: number) =>
  `상수항을 비교할 때 나머지의 상수항 $c$를 빠뜨려 $${P.v("c").times(k).tex}=${d}$로 놓았다.`;
/**
 * quotient-equals-remainder: «일차항의 계수의 부호를 잘못 보았다»(a-b)는 그 값이 나오는 생각을 말하지 않는다.
 * 상수항을 비교할 때 나머지의 상수항을 빠뜨린 값(kc=(k+1)h에서 c를 구해 전개)으로 바꾸고, c가 정수가 아니면 뺀다.
 */
function qerSlip(item: HighCase, m: number, k: number, h: number): HighCase {
  const d = (k + 1) * h;
  if (d % k) return drop(item, QER_SIGN);
  const c = d / k;
  return rewrong(item, QER_SIGN, () => [m + c + (k + m * c + 1), qerSlipWhy(k, d)]);
}
/**
 * what-to-add-to-divide-exactly: 발문이 묻는 «하나씩뿐인 까닭»에 배점을 둔다. 검산의 중간값이 세 줄이므로 채점 줄도
 * 셋으로 두고(나눗셈의 식 · 나머지가 0인 조건 · 하나씩뿐인 까닭), 나머지를 모으는 줄은 풀이의 한 줄로 둔다.
 */
function onlyOne(item: HighCase, b: string, u: number, v: number): HighCase {
  const R = C(u, v);
  const S = `(a${sgn(u)})x+(b${sgn(v)})`;
  return {
    ...item,
    steps: [
      [
        `$f(x)$를 $${b}$로 나누었을 때의 몫을 $Q(x)$라 하면 $f(x)=(${b})Q(x)${tail(R)}$이다.`,
        "몫을 $Q(x)$로 놓았으나 나머지를 더한 나눗셈의 식을 쓰지 못하였다.",
        `$f(x)-(${R.tex})$이 $${b}$로 나누어떨어진다는 것에서 시작해도 된다.`,
        "나머지를 빼는 꼴로 썼다.",
      ],
      `따라서 $f(x)+ax+b=(${b})Q(x)+${S}$이다.`,
      [
        `$${S}$는 차수가 $1$ 이하이므로 $f(x)+ax+b$를 $${b}$로 나눈 나머지이다. 나누어떨어지려면 이 나머지가 $0$이어야 하므로 $a${sgn(u)}=0$, $b${sgn(v)}=0$이고 $a=${-u}$, $b=${-v}$이다.`,
        `나머지가 $${S}$임을 밝혔으나 $a$, $b$의 값을 구하지 못하였다.`,
        `나머지 $${R.tex}$의 부호를 바꾼 식 $${R.times(-1).tex}$를 더하면 나머지가 $0$이 된다고 설명해도 된다.`,
        `나머지를 그대로 더하면 된다고 보아 $a=${u}$, $b=${v}$로 구하였다.`,
      ],
      [
        `다항식의 나눗셈에서 몫과 나머지는 하나로 정해지므로 $f(x)+ax+b$의 나머지도 $${S}$ 하나뿐이다. 이 식이 $0$이려면 두 계수가 모두 $0$이어야 하므로 나누어떨어지게 하는 값은 $a=${-u}$, $b=${-v}$ 하나씩뿐이다.`,
        "나머지가 하나로 정해진다고 썼으나 두 계수가 모두 $0$이어야 함을 밝히지 않았다.",
        "다른 $a$, $b$이면 나머지로 $0$이 아닌 일차식이나 상수가 남음을 보여도 된다.",
        "나머지의 상수항만 $0$이면 된다고 보았다.",
      ],
      `따라서 구하는 값은 $a=${-u}$, $b=${-v}$이다.`,
    ],
  };
}

const factorFlip = (b: string, u: number, w: number) =>
  `나머지를 구할 때 주어진 나머지에서 $(${b})(${C(u, w).tex})$를 빼지 않고, 거꾸로 $(${b})(${C(u, w).tex})$에서 주어진 나머지를 뺐다.`;
const factorOther = (c: string) => `구하는 나누는 식 대신 다른 인수 $${c}$로 주어진 나머지를 나누었다.`;
/**
 * divisor-that-contains-a-factor: «나머지의 부호를 반대로 썼다»는 뺄셈의 차례를 바꾼 값으로 까닭을 적고,
 * «상수항의 부호를 잘못 썼다»는 다른 인수로 나눈 나머지(실제로 헷갈리는 자리)로 바꾼다.
 */
function factorWrongs(item: HighCase, b: string, c: string, u: number, w: number): HighCase {
  const R = p(b).times(C(u, w)).plus(p(String(item.answer).replace(/\$/g, "")));
  const other = R.div(p(c))[1];
  return rewrong(
    rewrong(drop(item, FACTOR_VAGUE), "나머지의 부호를 반대로 썼다.", factorFlip(b, u, w)),
    "상수항의 부호를 잘못 썼다.",
    () => [other.tex, factorOther(c)],
  );
}

const FREE_MINUS = "$c+d$에 $a+b$를 더하지 않고 뺐다.";
const FREE_RAW = "나누지 않고 일차항의 계수와 상수항을 $c$, $d$로 보았다.";
/** remainder-free-of-a-parameter: 두 오답 설명이 어떤 생각에서 나왔는지 적는다. */
const freeWrongs = (item: HighCase) =>
  rewrong(
    rewrong(item, "두 상수의 합을 더하지 않고 뺐다.", FREE_MINUS),
    "나누지 않은 식의 계수를 그대로 더했다.",
    FREE_RAW,
  );

/** x^n을 x²+mx+1로 나눈 나머지(나누는 식은 P로) */
const restOf = (m: number, e: number) => X.pow(e).div(C(1, m, 1))[1];
/** n이 1부터 N까지일 때 x^n의 나머지가 r 또는 -r인 n의 개수 */
function bothSigns(m: number, j: number, N: number) {
  const r = restOf(m, j);
  let hit = 0;
  for (let e = 1; e <= N; e++) {
    const s = restOf(m, e);
    if (s.eq(r) || s.eq(r.times(-1))) hit++;
  }
  return hit;
}
const loopCount = (T: number, j: number, N: number) => Math.floor((N - j) / T) + 1;
/**
 * «묶음의 수를 잘못 나누었다»(어떤 잘못인지 말하지 않는다)를 걷고, «부호가 반대인 나머지»는 그 값이 맞을 때만 둔다.
 * «모든 자연수에서 나누어떨어진다»(범위 N 그대로)는 다른 보기에서 동떨어져 풀지 않고 지울 수 있으므로 걷는다.
 */
function loopWrongs(item: HighCase, m: number, T: number, j: number, N: number, front: number): HighCase {
  const count = loopCount(T, j, N);
  const ok = bothSigns(m, j, N) === 2 * count;
  const wrong: Wrong[] = [
    ...(item.wrong ?? [])
      .filter(([, b]) => b !== LOOP_VAGUE && b !== LOOP_ALL && (b !== LOOP_SIGN || ok))
      .map(([v, b]): Wrong => [v, b === LOOP_TWO_OLD ? LOOP_TWO : b]),
    [N - count, LOOP_NOT],
  ];
  return loopText(aim({ ...item, wrong }, seat([m, T, j, N, front])), m, T, j, N);
}
const LOOP_TWO_OLD = "범위를 벗어난 값까지 세었다.";
const LOOP_TWO = "범위를 벗어난 값을 두 개 더 세었다.";
/**
 * count-exponents-that-divide 해설의 마지막 줄: 값이 넷 이하이면 줄임표 없이 모두 적고, n=1에서 식이 0이 되는
 * 경우(나머지를 맞출 지수가 1)는 0도 나누어떨어지는 것으로 센다고 밝힌다.
 */
function loopText(item: HighCase, m: number, T: number, j: number, N: number): HighCase {
  const count = loopCount(T, j, N);
  const ns = Array.from({ length: count }, (_, i) => j + T * i);
  const G = restOf(m, j).times(-1);
  const shown = count <= 4 ? ns.join(", ") : `${ns[0]}, ${ns[1]}, ${ns[2]}, \\cdots, ${ns[count - 1]}`;
  const zero = j === 1 ? ` $n=1$이면 $x^n${tail(G)}=0$이고, $0$도 $${C(1, m, 1).tex}$로 나누어떨어진다.` : "";
  const last = `$x^n${tail(G)}$가 나누어떨어지려면 $x^n$의 나머지가 $${restOf(m, j).tex}$이어야 한다.${zero} 따라서 $n\\leq ${N}$에서 $n$의 값은 $${shown}$이고, 그 개수는 $${count}$이다.`;
  const at = item.steps.findIndex((s) => typeof s === "string" && s.includes("이어야 한다. 따라서"));
  if (at < 0) throw Error("count-exponents: 마지막 줄을 찾지 못함");
  return reline(item, at, last);
}
/**
 * square-leaves-a-multiple-of-itself: 곱한 수 t의 부호를 반대로 보고 풀면 네 식이 0, -t, -t/2±(|t|/2k)x가 되어
 * 최댓값은 max(-t, -t/2+|a v|)이다. t가 음수이면 정답보다 큰 실제 잘못이 되어 정답 자리가 ③까지 내려온다.
 */
function squareSlip(k: number, t: number, v: number): Wrong[] {
  const side = Math.abs((Math.abs(t) / (2 * k)) * v);
  return [
    [
      Math.max(-t, -t / 2 + side),
      `나머지가 $${t}f(x)$와 같다는 조건에서 $${t}$의 부호를 반대로 보아 $${-t}f(x)$와 비교하였다.`,
    ],
  ];
}
const LEAVES_MIN = "가능한 네 식의 값 가운데 최댓값 대신 최솟값을 골랐다.";
function leavesFix(item: HighCase, k: number, t: number, v: number): HighCase {
  const a = Math.abs(t) / (2 * k);
  const vs = [0, t, t / 2 + a * v, t / 2 - a * v];
  const next = rewrong(item, "부호가 반대인 식의 값을 답했다.", () => [Math.min(...vs), LEAVES_MIN]);
  return aim({ ...next, wrong: [...(next.wrong ?? []).slice(0, 4), ...squareSlip(k, t, v)] }, seat([k, t, v]));
}
/** square-divided-by-a-shifted-polynomial: 첫째 · 셋째 오답의 설명을 그 값이 나오는 잘못으로, 채운 값 대신 실제 잘못 하나 */
function shiftedSquare(item: HighCase, k: number, a: number, b: number, v: number): HighCase {
  const w = (h: P) => value(h, v);
  const wrong: Wrong[] = [
    [w(C(1, a + k, b)), `$f(x)$ 대신 나누는 식 $f(x)${tail(X.times(k))}$에 $x=${v}$를 대입하였다.`],
    [w(C(1, a, -b)), "상수항을 비교할 때 부호를 잘못 보았다."],
    [w(C(1, -a, b)), shiftedFlip(k, a)],
    [w(C(1, -k * k * (a + k) - k, -k * k * b)), shiftedWhy(k)],
  ];
  return aim({ ...item, wrong }, seat([k, a, b, v]));
}
/** «a의 부호를 반대로»를 해설의 식으로 적는다(마지막 검토 9 — 270④ «-a+1=5에서 a=4로 구했다»). */
const shiftedFlip = (k: number, a: number) =>
  `$${P.v("a").plus(k).times(-k * k).tex}=${-k * k * (a + k)}$에서 $a=${-a}$로 구했다.`;
/** «a의 부호를 반대로»를 해설의 식으로 적는다(마지막 검토 9 — 331① «a+2=0에서 이항할 때 부호를 바꾸지 않았다»). */
const writtenFlip = (u: number, c: number) =>
  `$${P.v("a").plus(c * u).tex}=0$에서 이항할 때 부호를 바꾸지 않아 $a=${c * u}$로 구했다.`;
/** 나머지의 두 계수에 곱해지는 수(-k²)를 밝힌 설명 */
const shiftedWhy = (k: number) =>
  `나머지의 두 계수에 곱해지는 $${-k * k}$${eulOf(k * k)} 빠뜨려 나머지를 $(a${sgn(k)})x+b$로 보았다.`;

export const x08: HighExpansion = {
  lesson: "HC10108",
  more: josaBranches({
    /* ── 기본 ── */
    "choose-the-identity": more<[string, string, string]>({
      domain: "나누는 식은 일차식 · 이차식 아홉, 몫은 일차식 · 이차식 여섯, 나머지는 상수 넷 · 일차식 넷",
      when: "나머지의 차수가 나누는 식보다 작고, 몫과 나머지가 서로 다르다. 나누는 식과 몫을 맞바꾼 것은 같은 항등식이다.",
      branch: "나머지가 일차식 / 상수",
      load: "식을 그대로 옮겨 쓴다",
      each: () =>
        spread(
          grid(
            ["x-1", "x+2", "x-3", "2x+1", "x^2+1", "x^2-2", "x^2+x+1", "x^2-2x+3", "x^2+3x-1"],
            ["x+1", "x-2", "x^2+3", "2x-1", "x^2-x+2", "3x+2"],
            ["2", "-3", "5", "-1", "x+3", "2x-1", "-x+4", "3x-2"],
          ).filter(([b, q, r]) => p(r).deg() < p(b).deg() && !p(q).eq(p(r)) && !p(b).eq(p(q))),
          "choose-the-identity",
        ),
      count: 9,
      twin: (b, q, r) => `${[b, q].sort().join("|")}|${r}`,
      audit(b, q, r) {
        const [B, Q, R] = [E(b), E(q), E(r)];
        return mismatch(x08Spec("choose-the-identity", b, q, r), {
          "나머지를 더하지 않고 뺐다.": minus(times(B, Q), R),
          "몫과 나머지의 자리를 바꾸었다.": plus(times(B, R), Q),
          "나누는 식과 나머지의 자리를 바꾸었다.": plus(times(Q, R), B),
          "나머지에도 나누는 식을 곱했다.": times(B, plus(Q, R)),
        });
      },
    }),
    "claims-about-a-division": more<[string, string, string]>({
      domain: "진술 열(A~J) 가운데 서로 다른 셋",
      when: "옳은 것이 하나 또는 둘이다. 같은 셋의 차례만 바꾼 것은 같은 문항이다. 부호를 바꾸어도 참거짓이 그대로인 G는 쓰지 않는다.",
      branch: "옳은 것이 둘 / 옳은 것이 하나",
      load: "진술 셋",
      each: function* () {
        const keys = "ABCDEFGHIJ".split("");
        const truth: Record<string, boolean> = { A: true, B: true, C: false, D: false, E: true, F: true, G: false, H: false, I: true, J: false };
        const sets = spread(
          grid(span(0, 9), span(0, 9), span(0, 9)).filter(([i, j, k]) => i < j && j < k),
          "claims-about-a-division",
        );
        for (const [n, [i, j, k]] of sets.entries()) {
          const picked = [keys[i], keys[j], keys[k]];
          // G(«f(x)+g(x)를 g(x)로 나눈 몫은 Q(x)»)는 +를 -로 바꾸어도 거짓이라 발문 변조를 못 가린다.
          if (picked.includes("G")) continue;
          const ok = picked.filter((c) => truth[c]).length;
          if (ok === 0 || ok === 3) continue;
          // 셋의 차례를 조건마다 돌린다(옳은 것이 늘 ㄱ에 오지 않게).
          const turn = [0, 1, 2].map((t) => picked[(t + n) % 3]);
          yield [turn[0], turn[1], turn[2]] as [string, string, string];
        }
      },
      count: 9,
      twin: (...keys) => [...keys].sort().join(""),
      // 오답 설명이 그 묶음이 거꾸로 읽은 진술을 모두 적게 한다(`rebox`).
      patch: (item, ...keys) => {
        const truth = "ABEFI";
        return rebox(item, keys.map((k) => truth.includes(k)), keys);
      },
    }),
    "value-of-the-quotient": more<[string, string, number, number]>({
      domain: "나누는 식은 일차식 · 이차식 여덟, 나머지는 상수 · 일차식, 대입하는 값은 -3~3, 몫의 값은 ±1~6",
      when: "대입한 나누는 식의 값의 절댓값이 2 이상이고(«1Q»를 쓰지 않는다), 대입한 나머지의 값이 0이 아니다. 나머지가 일차식이면 0을 대입하지 않는다.",
      branch: "나머지가 일차식 / 상수",
      load: "f의 값의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            ["x+1", "x-2", "x+3", "2x-1", "x^2+1", "x^2-3", "x^2+x+1", "x^2-2x+2"],
            ["4", "-3", "2x", "x-4", "-2x+1", "3x+5"],
            span(-3, 3),
            nonzero(6),
          ).filter(([b, r, v, q]) => {
            const [B, R] = [p(b), p(r)];
            const all = value(B, v) * q + value(R, v);
            // x=0을 넣으면 나머지의 일차항이 답에 닿지 않아 그 계수를 바꾼 발문도 같은 답이 된다.
            if (v === 0 && R.deg() === 1) return false;
            return R.deg() < B.deg() && Math.abs(value(B, v)) >= 2 && value(R, v) !== 0 && Math.abs(all) <= 60;
          }),
          "value-of-the-quotient",
        ),
      count: 9,
    }),
    "constant-remainder": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 ±1~4, k는 ±1~5, 몫 x+h에서 h는 ±1~4, 나머지 c는 ±1~6",
      when: "발문의 상수항 kh+c가 0이 아니다.",
      branch: "나머지가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(5), nonzero(4), nonzero(6)).filter(([, k, h, c]) => k * h + c !== 0),
          "constant-remainder",
        ),
      count: 9,
    }),
    "division-by-comparing-coefficients": more<[number, number, number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 0, ±1~3, k는 ±1~4, 몫 ax+b에서 a는 ±1~3, b는 ±1~4, 나머지 cx+d에서 c, d는 ±1~5",
      when: "몫과 나머지의 계수가 모두 0이 아니다.",
      branch: "나누는 식에 일차항이 있음 / 없음",
      load: "나누어지는 식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([0, 1, -1, 2, -2, 3, -3], nonzero(4), nonzero(3), nonzero(4), nonzero(5), nonzero(5)).filter(
            ([m, k, a, b, c, d]) => {
              const F = C(1, m, k).times(C(a, b)).plus(C(c, d));
              return [3, 2, 1, 0].every((e) => Math.abs(F.at("x", e).n) <= 40);
            },
          ),
          "division-by-comparing-coefficients",
        ),
      count: 9,
      // 기준 1: 부분 점수는 «항등식임을 밝히지 않은» 덜 한 상태로, 대안은 발문의 «항등식의 성질»과 맞는 것으로.
      // 기준 2: 나누는 식에 일차항이 없으면 x²의 계수가 b뿐이라 «b로만 보았다»는 바른 풀이다 — 갈래마다 다른 잘못.
      patch: (item, m) =>
        remark(
          remark(
            remark(item, 0, 1, "나눗셈의 식을 썼으나 이 등식이 $x$에 대한 항등식임을 밝히지 않았다."),
            0,
            2,
            "좌변에서 우변을 뺀 식이 모든 $x$에 대하여 $0$이 된다고 써도 된다.",
          ),
          2,
          3,
          m ? "$x^2$의 계수를 $b$로만 보았다." : "$x^2$의 계수를 $a+b$로 보았다.",
        ),
      audit(m, _k, a, b) {
        // «오류»대로 구한 b는 정답의 b와 달라야 한다.
        const f2 = b + m * a;
        const slip = m ? f2 : f2 - a;
        return slip === b && "기준 2의 오류대로 해도 b가 맞음";
      },
    }),
    "what-to-add-to-divide-exactly": more<[string, number, number]>({
      domain: "나누는 식은 이차식 아홉, 나머지 ux+v에서 u, v는 ±1~7",
      when: "나머지가 일차식이다(u가 0이 아니다).",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "식을 그대로 옮겨 쓴다",
      each: () => spread(grid(QUADS, nonzero(7), nonzero(7)), "what-to-add-to-divide-exactly"),
      count: 9,
      // 답에 쓰이는 값은 나머지뿐이다(나누는 식만 바꾼 것은 같은 문항).
      twin: (_b, u, v) => `${u}|${v}`,
      // 발문이 묻는 «하나씩뿐인 까닭»을 한 기준으로 세운다(채점 줄 수는 검산의 중간값 줄 수와 같게 셋).
      patch: (item, b, u, v) => onlyOne(item, b, u, v),
    }),
    /* ── 응용 ── */
    "shift-the-division": more<[number, number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 -3~3, k는 ±1~5, 나머지 ax+b에서 a는 ±1~3, b는 ±1~5, 대입하는 식 x+h에서 h는 ±1~3",
      when: "오답 다섯 가운데 정답과 다른 넷이 서로 다르다.",
      branch: "더한 수가 양수 / 음수",
      load: "계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(span(-3, 3), nonzero(5), nonzero(3), nonzero(5), nonzero(3)).filter(([m, k, , , h]) =>
            [1, 0].every((e) => Math.abs(C(1, m, k).put("x", X.plus(h)).at("x", e).n) <= 20),
          ),
          "shift-the-division",
        ),
      count: 9,
      // «상수항을 잘못 정리했다»는 어떤 잘못인지 말하지 않고, «일차항의 부호를 잘못 썼다»는 그 생각을 말하지 않는다.
      patch: (item) => shiftWrongs(item),
      audit(m, k, a, b, h) {
        const R = E(`(${a})x+(${b})`);
        const item = shiftWrongs(x08Spec("shift-the-division", m, k, a, b, h));
        return mismatch(item, {
          "처음 나머지가 그대로라고 보았다.": R,
          "대입하는 수의 부호를 반대로 하였다.": put(R, "x", E(`x-(${h})`)),
          [SHIFT_ADD]: plus(R, E(`${h}`)),
          "처음 나머지의 상수항을 빠뜨렸다.": scale(E(`x+(${h})`), a),
        });
      },
    }),
    "quotient-equals-remainder": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 -3~3, k는 -5~5(-1, 0 제외), 몫의 상수항 h는 ±1~5",
      when: "발문의 상수항 (k+1)h가 0이 아니다. 실제 오답 넷이 정답과 서로 다르다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-3, 3), nonzero(5).filter((k) => k !== -1), nonzero(5), [0]),
          "quotient-equals-remainder",
        ),
      count: 7,
      // 나누는 식의 한 계수나 발문의 상수만 다른 짝을 막는다(몫의 상수항이 같고 나누는 식의 계수 하나가 같으면 같은 문항).
      twin: (m, k, h) => [`m${m}|${h}`, `k${k}|${h}`],
      // «전개한 식의 계수를 잘못 모았다»는 어떤 잘못인지 말하지 않는다. «일차항의 계수의 부호를 잘못 보았다»는 그
      // 생각을 말하지 않으므로 «나머지의 상수항을 빠뜨린 비교»로 바꾼다. 실제 잘못 넷만 두고 정답 자리를 돌린다.
      patch: (item, m, k, h, under) => aim(qerSlip(drop(item, QER_VAGUE), m, k, h), seat([m, k, h, under])),
      audit(m, k, h, under) {
        const B = E(`x^2+(${m})x+(${k})`);
        const right = times(plus(B, E("1")), E(`x+(${h})`));
        const [a, b] = [2, 1].map((e) => int(coef(right, "x", e)));
        const noLinear = plus(times(B, E(`x+(${h})`)), E(`${h}`));
        const item = qerSlip(drop(x08Spec("quotient-equals-remainder", m, k, h, under), QER_VAGUE), m, k, h);
        // 나머지의 상수항 c를 빠뜨린 비교: kc=(k+1)h에서 c를 구하고 (x²+mx+k)(x+c)+x+c를 전개한다.
        const slip: Record<string, number> = {};
        const d = (k + 1) * h;
        if (d % k === 0) {
          const c = d / k;
          const wrongAll = plus(times(B, E(`x+(${c})`)), E(`x+(${c})`));
          slip[qerSlipWhy(k, d)] = int(coef(wrongAll, "x", 2)) + int(coef(wrongAll, "x", 1));
        }
        return mismatch(item, {
          "나머지의 일차항을 더하지 않았다.": int(coef(noLinear, "x", 2)) + int(coef(noLinear, "x", 1)),
          ...slip,
          "몫의 상수항까지 더했다.": a + b + h,
          "두 상수의 곱을 구했다.": a * b,
        });
      },
    }),
    "remainder-from-a-multiple": more<[string, string]>({
      domain: "나누는 식은 이차식 아홉, 더한 식은 일차식 여덟 · 이차식 여섯",
      when: "구하는 나머지가 0이 아니다.",
      branch: "더한 식이 이차식 / 일차식",
      load: "나머지의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          // 더한 식이 일차식이면 답이 그 식의 부호를 바꾼 것이라 나누는 식이 답에 쓰이지 않는다 — 다시 나누어야 하는
          // 이차식만 더한다.
          grid(QUADS, ["x^2+3x+5", "2x^2-x+1", "-x^2+2x-4", "x^2-4x+2", "3x^2+x-2", "-2x^2+5x+3"]).filter(([b, g]) => {
            const r = p(g).times(-1).div(p(b))[1];
            return !r.zero && [1, 0].every((e) => Math.abs(r.at("x", e).n) <= 30);
          }),
          "remainder-from-a-multiple",
        ),
      count: 8,
      // 나누는 식과 나머지가 같으면(더한 식이 나누는 식의 배수만큼 다름) 같은 문항이다.
      twin: (b, g) => `${b}|${p(g).div(p(b))[1].tex}`,
      // 이차식 갈래를 «한 번 빼면 됨 / 배수를 빼야 함»으로 가른다(풀이가 실제로 갈린다).
      patch: (item, _b, g) => {
        const lead = p(g).deg() === 2 ? Math.abs(p(g).at("x", 2).n) : 0;
        if (!lead) return item;
        return {
          ...item,
          branch: lead === 1 ? "더한 식의 이차항의 계수의 절댓값이 1" : "더한 식의 이차항의 계수의 절댓값이 2 이상",
        };
      },
    }),
    "remainder-from-given-values": more<[number, number, number, number, number]>({
      domain: "나누는 식 (x-u)²에서 u는 ±1~3, 둘째 값 w는 -3~4(u와 다름), 몫의 값 q는 ±1~5, 나머지 ax+b에서 a, b는 ±1~5",
      when: "w가 u와 다르다.",
      branch: "두 계수의 부호가 같음 / 다름",
      load: "f(w)의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(3), span(-3, 4), nonzero(5), nonzero(5), nonzero(5)).filter(
            ([u, w, q, a, b]) => w !== u && Math.abs((w - u) ** 2 * q + a * w + b) <= 80,
          ),
          "remainder-from-given-values",
        ),
      count: 9,
    }),
    "difference-of-values-divides": more<[string, number]>({
      domain: "상수항이 없는 삼차식(최고차항의 계수 ±1, ±2, 다른 계수 -5~5), 대입하는 값 k는 ±1~3",
      when: "f(k)에서 c를 뗀 값과 몫의 두 계수가 0이 아니다.",
      branch: "대입하는 값이 양수 / 음수",
      load: "몫의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], span(-5, 5), span(-5, 5), nonzero(3))
            .map(([l, s, t, k]) => [C(l, s, t, 0).tex, k] as [string, number])
            .filter(([f, k]) => {
              const F = p(f);
              const s = value(F, k);
              const [q] = F.minus(s).div(X.minus(k));
              return s !== 0 && [1, 0].every((e) => q.at("x", e).n !== 0 && Math.abs(q.at("x", e).n) <= 30);
            }),
          "difference-of-values-divides",
        ),
      // 응용 서술형에 «두 나머지의 곱»이 기본에서 옮겨 와 늘리는 수를 줄인다.
      count: 7,
      // 기준 2: 부분 점수를 덜 한 상태로. 기준 3: 조립제법(앞 차시이지만 총괄 지시로 쓰지 않는다)을 직접 나누기로,
      // «상수항 확인을 빠뜨림»은 정답이 그대로 나오므로 오류가 아니라 부분 점수의 조건으로 옮긴다.
      patch: (item, f, k) => {
        const q = p(f).minus(value(p(f), k)).div(X.minus(k))[0];
        const b = q.at("x", 1).n;
        const out = remark(item, 1, 1, `$f(x)-f(${k})$를 세웠으나 $c$가 없어짐을 밝히지 않았다.`);
        return remark(
          remark(
            remark(out, 3, 1, "두 계수를 비교하여 $p$, $q$를 구했으나 상수항이 서로 같은지 확인하지 않았다."),
            3,
            2,
            `$${X.minus(k).tex}$로 직접 나누어 나머지가 $0$임을 보여도 된다.`,
          ),
          3,
          3,
          `$x$의 계수를 비교할 때 $${P.v("p").times(-k).tex}$의 부호를 반대로 보아 $q=${q.at("x", 0).n + 2 * -k * b}$로 구하였다.`,
        );
      },
      audit(f, k) {
        // 오류(−kp의 부호를 반대로)대로 구한 q는 정답의 q와 달라야 한다.
        const q = p(f).minus(value(p(f), k)).div(X.minus(k))[0];
        const b = q.at("x", 1).n;
        return k * b === 0 && "오류대로 해도 q가 맞음";
      },
    }),
    "dividend-from-one-value": more<[string, string, number, number]>({
      domain: "나누는 식은 이차식 아홉, 나머지는 일차식 여덟, 대입하는 값은 ±1~3, 몫의 상수항 a는 ±1~5",
      when: "대입한 나누는 식의 값의 절댓값이 2 이상이고(«1(…)»을 쓰지 않는다), 대입한 나머지의 값과 v+a가 0이 아니다.",
      branch: "몫의 상수항이 양수 / 음수",
      load: "f의 값의 절댓값 80 이하",
      each: () =>
        spread(
          grid(QUADS, LINES, nonzero(3), nonzero(5)).filter(([b, r, v, a]) => {
            const [B, R] = [p(b), p(r)];
            const f = value(B, v) * (v + a) + value(R, v);
            return Math.abs(value(B, v)) >= 2 && value(R, v) !== 0 && v + a !== 0 && Math.abs(f) <= 80;
          }),
          "dividend-from-one-value",
        ),
      count: 5,
      // 나누는 식과 나머지가 같고 대입하는 값만 다른 것은 같은 식을 푸는 같은 문항이다.
      twin: (b, r) => `${b}|${r}`,
      // 기준 1의 부분 점수를 덜 한 상태로 — 곱까지 쓰고 나머지를 바르게 더하지 못한 상태(마지막 검토 3).
      patch: (item, b) => remark(item, 0, 1, `$(${b})(x+a)$의 곱까지 썼으나 나머지를 바르게 더하지 못하였다.`),
    }),
    /* ── 심화하 ── */
    "divisor-that-contains-a-factor": more<[string, string, number, number, number, number]>({
      domain: "두 이차식은 아홉 가운데 서로 다른 둘, 몫 ux+w에서 u는 ±1~2, w는 ±1~3, 나머지 ax+d에서 a, d는 ±1~4",
      when: "실제 오답 다섯 가운데 정답과 다른 넷이 서로 다르다.",
      branch: "나누는 이차식에 일차항이 있음 / 없음",
      load: "나머지로 준 삼차식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(QUADS, QUADS, nonzero(2), nonzero(3), nonzero(4), nonzero(4)).filter(([b, c, u, w, a, d]) => {
            if (b === c) return false;
            const R = p(b).times(C(u, w)).plus(C(a, d));
            return [2, 1, 0].every((e) => Math.abs(R.at("x", e).n) <= 30);
          }),
          "divisor-that-contains-a-factor",
        ),
      // 상수만 달라 풀이의 판단이 같은 묶음은 늘린 것을 다섯까지 둔다(총괄 2026-12-24 — 166~171 · 173).
      count: 5,
      // «상수항을 잘못 계산했다»는 어떤 잘못인지 말하지 않는다. 까닭 없는 부호 설명 둘은 그 값이 나오는 생각으로 고친다.
      patch: (item, b, c, u, w) => factorWrongs(item, b, c, u, w),
      audit(b, c, u, w, a, d) {
        const r = E(`(${a})x+(${d})`);
        const q = E(`(${u})x+(${w})`);
        const R = plus(times(E(b), q), r);
        const item = factorWrongs(x08Spec("divisor-that-contains-a-factor", b, c, u, w, a, d), b, c, u, w);
        return mismatch(item, {
          "높은 차수의 항을 지우고 남은 식을 답했다.": plus(times(coef(R, "x", 1), X0), coef(R, "x", 0)),
          "나눗셈의 몫을 답했다.": q,
          [factorFlip(b, u, w)]: minus(times(E(b), q), R),
          "몫과 나머지를 더했다.": plus(q, r),
          [factorOther(c)]: divide(R, E(c))[1],
        });
      },
    }),
    "remainder-free-of-a-parameter": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m, k는 ±1~4, 나누어지는 식의 계수 s, t는 ±1~7",
      when: "실제 오답 넷이 정답과 서로 다르다.",
      branch: "나누는 식의 상수항이 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () => spread(grid(nonzero(4), nonzero(4), nonzero(7), nonzero(7)), "remainder-free-of-a-parameter"),
      count: 9,
      // 나누는 식이 같거나 나누어지는 식이 같으면(상수나 한 계수만 다름) 같은 문항으로 본다.
      twin: (m, k, s, t) => [`d${m}|${k}`, `f${s}|${t}`],
      // 이웃한 수로 채운 오답을 걷고 정답 자리를 조건마다 돌린다. 두 설명은 어떤 생각인지 밝힌다.
      patch: (item, ...args) => freeWrongs(own(4)(item, ...args)),
      audit(m, k, s, t) {
        const [, r] = divide(E(`x^3+(${s})x+(${t})`), E(`x^2+(${m})x+(${k})`));
        const cd = int(coef(r, "x", 1)) + int(coef(r, "x", 0));
        const item = freeWrongs(own(4)(x08Spec("remainder-free-of-a-parameter", m, k, s, t), m, k, s, t));
        return mismatch(item, {
          "$a$와 $b$의 합만 구했다.": m + k,
          "$c$와 $d$의 합만 구했다.": cd,
          [FREE_MINUS]: cd - m - k,
          // 나누지 않고 x³+sx+t의 일차항의 계수와 상수항을 c, d로 본 값
          [FREE_RAW]: m + k + s + t,
        });
      },
    }),
    "quartic-without-odd-terms": more<[number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 ±1~5, k는 ±1~6, 묻는 값은 ±1~3",
      when: "x를 -x로 바꾼 짝(m, v의 부호를 함께 바꾼 것)은 답이 같은 같은 문항이다.",
      branch: "나누는 식의 일차항의 계수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(6), nonzero(3)).filter(
            ([m, k, v]) => Math.abs(2 * k - m * m + value(C(1, -m, k), v)) <= 60,
          ),
          "quartic-without-odd-terms",
        ),
      count: 9,
      twin: (m, k, v) => `${Math.abs(m)}|${k}|${m * v}`,
    }),
    "product-with-the-reflected-polynomial": more<[number, number, number]>({
      domain: "나누는 식 x²-m에서 m은 ±1~7, 나머지 ax+b에서 a는 ±2~4, b는 ±1~6",
      when: "a가 ±1이면 해설에 «-1(…)»이 남으므로 두지 않는다. a의 부호만 바꾼 것은 f(x)와 f(-x)를 맞바꾼 같은 문항이다.",
      branch: "나누는 식의 상수항이 양수 / 음수",
      load: "답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(nonzero(7), [2, -2, 3, -3, 4, -4], nonzero(6)).filter(([m, a, b]) => Math.abs(b * b - a * a * m) <= 150),
          "product-with-the-reflected-polynomial",
        ),
      // 답이 b²-a²m 한 줄로 나와 심화하 표시보다 쉬운 문항이 섞인다(검토 22) — 늘리는 수를 줄인다.
      count: 5,
      twin: (m, a, b) => `${m}|${Math.abs(a)}|${b}`,
    }),
    "multiplier-that-acts-like-a-number": more<[string, number, number, number, string]>({
      domain: "나누는 식은 이차식 아홉, 곱하는 식의 몫 cx+d는 일차식 여섯, 곱하는 식의 나머지 k는 ±2~5, 나머지는 일차식 여덟",
      when: "k가 ±1이면 해설에 «1(…)»이 남으므로 두지 않는다. 곱하는 식의 몫이 1이면 곱하는 식이 나누는 식에 수를 더한 것이라 심화하보다 쉬워 두지 않는다(검토 22).",
      branch: "곱하는 식의 나머지가 양수 / 음수",
      load: "곱하는 식의 계수의 절댓값 40 이하",
      // 기준 1: 부분 점수를 덜 한 상태로, 대안을 «나머지끼리의 곱을 다시 나눈 나머지»로. 기준 2: 오류를 그 값이 나오는
      // 구체적인 잘못으로. 기준 3: 양수를 괄호로 묶은 «(4)(-2x+3)»을 풀어 쓴다.
      patch: (item, b, c, d, k, r) => {
        const M0 = p(b).times(C(c, d)).plus(k).at("x", 0).n;
        let out = remark(item, 0, 1, "몫을 $Q(x)$로 놓았으나 나머지를 더한 나눗셈의 식을 쓰지 못하였다.");
        out = remark(
          out,
          0,
          2,
          `곱의 나머지는 두 식의 나머지끼리의 곱을 다시 $${b}$로 나눈 나머지와 같다고 먼저 밝혀도 된다.`,
        );
        out = remark(out, 1, 3, `곱하는 식을 나누지 않고 그 상수항 $${M0}$${eulOf(M0)} 그대로 나머지로 보았다.`);
        // 기준 3의 부분 점수(«상수를 곱하였다»)는 만점과 갈리지 않았다(마지막 검토 5). 남은 항이 나누어떨어짐을 밝히지
        // 않은 상태로 쓴다.
        out = remark(out, 3, 1, `$f(x)$의 나머지 $${r}$에 $${k}$${eulOf(k)} 곱하였으나, 남은 항이 $${b}$로 나누어떨어짐을 밝히지 않았다.`);
        // 수를 괄호로 묶은 «(4)(-2x+3)» · «(-3)(-3x-2)»를 «4(-2x+3)» · «-3(-3x-2)»로 쓴다(마지막 검토 8).
        return retext(out, `(${k})(${r})`, `${k}(${r})`);
      },
      // 곱하는 식의 나머지의 부호만 다른 것은 답의 부호만 바뀐 같은 계산이다(마지막 검토 1 — 229/235).
      twin: (b, _c, _d, k, r) => `${b}|${Math.abs(k)}|${r}`,
      audit(b, c, d, k) {
        // 기준 2의 오류(곱하는 식의 상수항을 나머지로)는 바른 나머지 k와 달라야 한다.
        return p(b).times(C(c, d)).plus(k).at("x", 0).n === k && "기준 2의 오류대로 해도 나머지가 맞음";
      },
      each: () =>
        spread(
          grid(
            QUADS,
            [
              [1, 1],
              [1, -2],
              [1, 3],
              [2, -1],
              [-1, 2],
              [2, 1],
            ] as const,
            [2, -2, 3, -3, 4, -4, 5, -5],
            LINES,
          )
            .map(([b, [c, d], k, r]) => [b, c, d, k, r] as [string, number, number, number, string])
            .filter(([b, c, d, k]) => {
              const M = p(b).times(C(c, d)).plus(k);
              return [3, 2, 1, 0].every((e) => Math.abs(M.at("x", e).n) <= 40);
            }),
          "multiplier-that-acts-like-a-number",
        ),
      count: 9,
    }),
    /* ── 심화중 ── */
    "count-exponents-that-divide": more<[number, number, number, number, number]>({
      domain: "나누는 식 x²+mx+1에서 m은 1, 0, -1(되풀이 3, 4, 6), 나머지를 맞출 지수 j는 1~되풀이, 범위 N은 20~60",
      when: "나누는 식과 j가 같으면 범위만 다른 같은 문항이므로 (m, j)마다 하나만 둔다.",
      branch: "나머지가 3개씩 / 4개씩 / 6개씩 되풀이됨",
      load: "범위 60 이하",
      each: () =>
        spread(
          [
            [1, 3],
            [0, 4],
            [-1, 6],
          ].flatMap(([m, T]) => grid(span(1, T), span(20, 60)).map(([j, N]) => [m, T, j, N, 0] as [number, number, number, number, number])),
          "count-exponents-that-divide",
        ),
      count: 8,
      twin: (m, _T, j) => `${m}|${j}`,
      patch: (item, m, T, j, N, front) => loopWrongs(item, m, T, j, N, front),
      audit(m, T, j, N, front) {
        // 검산 쪽 도구로 x^n의 나머지를 차례로 구해 센다.
        const B = E(`x^2+(${m})x+1`);
        const rests: Sum[] = [];
        let r: Sum = E("1");
        for (let e = 1; e <= N + 2 * T; e++) {
          r = divide(times(r, X0), B)[1];
          rests.push(r);
        }
        const hits = (upto: number, ok: (s: Sum) => boolean) => rests.slice(0, upto).filter(ok).length;
        const target = rests[j - 1];
        const count = hits(N, (s) => same(s, target));
        const item = loopWrongs(x08Spec("count-exponents-that-divide", m, T, j, N, front), m, T, j, N, front);
        return mismatch(item, {
          "처음 값이나 마지막 값을 빠뜨렸다.": count - 1,
          "처음 값과 마지막 값을 모두 빠뜨렸다.": count - 2,
          "범위를 벗어난 값을 하나 더 세었다.": count + 1,
          [LOOP_TWO]: count + 2,
          [LOOP_SIGN]: hits(N, (s) => same(s, target) || same(s, scale(target, -1))),
          [LOOP_NOT]: hits(N, (s) => !same(s, target)),
        });
      },
    }),
    "square-divided-by-a-shifted-polynomial": more<[number, number, number, number]>({
      domain: "f(x)=x²+ax+b에서 a, b는 ±1~5, 더한 일차항의 계수 k는 ±1~3, 묻는 값 v는 ±1~3",
      when: "실제 오답 넷이 정답과 서로 다르다.",
      branch: "더한 일차항의 계수가 양수 / 음수",
      load: "나머지의 계수의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(5), nonzero(5), nonzero(3)).filter(
            ([k, a, b]) => Math.abs(k * k * (a + k)) <= 80 && Math.abs(k * k * b) <= 80 && a + k !== 0,
          ),
          "square-divided-by-a-shifted-polynomial",
        ),
      // 상수만 달라 풀이의 판단이 같은 묶음은 늘린 것을 다섯까지 둔다(총괄 2026-12-24 — 265~273).
      count: 5,
      // f와 나누는 식이 같고 묻는 값만 다른 것은 같은 문항이다.
      twin: (k, a, b) => `${k}|${a}|${b}`,
      // 공개한 판의 «나누는 식의 일차항의 계수를 답했다»는 그 값(나누는 식에 대입한 값)과 맞지 않는다. 그 값이 나오는
      // 잘못으로 적고, 이웃한 수로 채운 오답 대신 «-k²을 빠뜨린 비교»를 넣는다.
      patch: (item, k, a, b, v) => shiftedSquare(item, k, a, b, v),
      audit(k, a, b, v) {
        const at = (s: Sum) => int(put(s, "x", v));
        // 나머지 -k²(a+k)x-k²b를 (a+k)x+b와 바로 견준 식
        const [r1, r0] = [-k * k * (a + k), -k * k * b];
        const item = shiftedSquare(x08Spec("square-divided-by-a-shifted-polynomial", k, a, b, v), k, a, b, v);
        return mismatch(item, {
          [`$f(x)$ 대신 나누는 식 $f(x)${tail(X.times(k))}$에 $x=${v}$를 대입하였다.`]: at(E(`x^2+(${a + k})x+(${b})`)),
          "상수항을 비교할 때 부호를 잘못 보았다.": at(E(`x^2+(${a})x-(${b})`)),
          [shiftedFlip(k, a)]: at(E(`x^2-(${a})x+(${b})`)),
          [shiftedWhy(k)]: at(E(`x^2+(${r1 - k})x+(${r0})`)),
        });
      },
    }),
    "sum-of-squares-from-sum-and-product": more<[number, string, string]>({
      domain: "나누는 식 x²+m에서 m은 ±1~5, 두 일차식의 계수는 ±1~3, 상수항은 ±1~4",
      when: "두 식의 합의 일차항의 계수의 절댓값이 2 이상이다(«1(…)»을 쓰지 않는다). 발문에 드는 것은 합과 곱의 나머지뿐이므로 그 둘이 같은 조건은 같은 문항이다.",
      branch: "나누는 식의 상수항이 양수 / 음수",
      load: "나머지의 계수의 절댓값 40 이하",
      each: () => {
        const lines = grid(nonzero(3), nonzero(4)).map(([c, d]) => C(c, d).tex);
        return spread(
          grid(nonzero(5), lines, lines).filter(([m, u, v]) => {
            if (u >= v) return false;
            const B = C(1, 0, m);
            const s = p(u).plus(p(v));
            if (s.deg() < 1 || Math.abs(s.at("x", 1).n) < 2) return false;
            // 합에 상수항이 없으면 제곱이 한 항이라 심화중보다 쉽다(검토 22) — 합의 두 항과 곱의 일차항이 다 있는 것만.
            if (!s.at("x", 0).n) return false;
            const t = p(u).times(p(v)).div(B)[1];
            if (!t.at("x", 1).n) return false;
            const out = s.pow(2).div(B)[1].minus(t.times(2));
            return !out.zero && [1, 0].every((e) => Math.abs(out.at("x", e).n) <= 40);
          }),
          "sum-of-squares-from-sum-and-product",
        );
      },
      count: 9,
      // 합의 부호를 바꾸거나 x를 -x로 바꾸어도 합의 제곱은 같은 계산이다 — 나누는 식과 합의 두 계수의 절댓값이
      // 같으면 곱의 나머지만 다른 같은 문항으로 본다.
      twin: (m, u, v) => {
        const s = p(u).plus(p(v));
        return `${m}|${Math.abs(s.at("x", 1).n)}|${Math.abs(s.at("x", 0).n)}`;
      },
    }),
    "quotient-is-the-square-of-the-remainder": more<[number, number, number]>({
      domain: "나머지 x+a에서 a는 ±1~5, 나누는 식 x²+m에서 m은 ±1~5, 묻는 값 v는 ±1~3",
      when: "v+a와 v²+m이 0이 아니다. 답에 쓰이는 값은 v²+m과 |v+a|뿐이다.",
      branch: "나머지의 상수항이 양수 / 음수",
      load: "답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(3)).filter(([a, m, v]) => {
            const [bv, rv] = [v * v + m, v + a];
            return rv !== 0 && bv !== 0 && Math.abs(bv * rv * rv) + Math.abs(rv) <= 150;
          }),
          "quotient-is-the-square-of-the-remainder",
        ),
      count: 9,
      // 나머지와 나누는 식이 같고 묻는 값만 다른 것은 같은 문항이다.
      twin: (a, m, v) => [`${v * v + m}|${Math.abs(v + a)}`, `f${a}|${m}`],
    }),
    // cubic-divisible-by-some-square는 늘리지 않는다(검토 18): x를 x+h로 옮기면 두 근의 차가 그대로인 같은 계산이라
    // 두 근의 차마다 하나만 둘 수 있는데, 공개한 판이 차 2 · 4 · 6을 썼고 남는 차 8 · 10(c의 절댓값 400 이하)은 둘 다
    // «부호가 다름» 갈래라 공개한 판과 합쳐 그 갈래가 절반을 넘는다.
    "same-remainder-for-two-quadratics": more<[number, number, number, string]>({
      domain: "x⁴의 계수 c는 ±1, ±2, 3, 두 이차식 x²+m, x²+k에서 m, k는 ±1~5(서로 다름), 나머지는 일차식 여덟",
      when: "두 이차식을 맞바꾼 것은 같은 문항이다.",
      branch: "두 상수항의 부호가 같음 / 다름",
      load: "답의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2, 3], nonzero(5), nonzero(5), LINES).filter(
            ([c, m, k]) => m !== k && Math.abs(c * m * k) <= 60 && Math.abs(c * (m + k)) <= 60,
          ),
          "same-remainder-for-two-quadratics",
        ),
      // 두 이차식이 같으면 x⁴의 계수(답 전체에 곱해질 뿐)나 나머지만 다른 같은 계산이다(공개한 판 포함).
      count: 9,
      twin: (_c, m, k) => `${Math.min(m, k)}|${Math.max(m, k)}`,
      // 기준 2: «a와 p가 같다는 것만으로 0»은 답이 맞으니 오류가 아니라 근거가 빠진 부분 점수로 옮기고, 오류는 틀린
      // 값이 나오는 잘못(한쪽에만 나머지의 계수를 더함 — a=p가 0이 아닌 값이 된다)으로 쓴다(마지막 검토 4).
      patch: (item, _c, m, k, r) => {
        const u = p(r).at("x", 1).n;
        const out = remark(item, 1, 1, "$a=p$만 쓰고 $x$의 계수를 비교하지 않은 채 $a=0$, $p=0$이라고 하였다.");
        return remark(
          out,
          1,
          3,
          `$x$의 계수를 비교할 때 한쪽에만 나머지의 $x$의 계수를 더하여 $${P.v("a").times(m).plus(u).tex}=${P.v("p").times(k).tex}$로 놓아 $a$, $p$를 $0$이 아닌 값으로 구하였다.`,
        );
      },
    }),
    /* ── 심화상 ── */
    "square-leaves-a-multiple-of-itself": more<[number, number, number]>({
      domain: "나누는 식 x²-k²에서 k는 1~4, 곱한 수 t=±2ka에서 a는 1~3, 묻는 값 v는 ±1~6",
      when: "최댓값이 일차식에서 나오고(일차항이 없는 두 경우보다 크다) 실제 오답 넷이 정답과 서로 다르다. v의 부호만 바꾼 것은 같은 문항이다.",
      branch: "곱한 수가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(1, 4), span(1, 3), [1, -1], nonzero(6))
            .map(([k, a, s, v]) => [k, 2 * k * a * s, v] as [number, number, number])
            .filter(([k, t, v]) => {
              const a = Math.abs(t) / (2 * k);
              const r = t / 2 + Math.abs(a * v);
              return r > Math.max(0, t) && r <= 40;
            }),
          "square-leaves-a-multiple-of-itself",
        ),
      count: 9,
      // 나누는 식과 곱한 수가 같으면 묻는 값만 다른 같은 문항이다.
      twin: (k, t) => `${k}|${t}`,
      // 이웃한 수로 채운 오답을 걷고 정답 자리를 조건마다 돌린다. 오답 넷이 거의 모두 정답(최댓값)보다 작아 정답이
      // ④ · ⑤에만 놓이므로, 정답보다 큰 실제 잘못 하나(a²을 구할 때 k²으로 나누지 않고 곱함)를 더한다.
      // «부호가 반대인 식의 값»은 그 생각을 말하지 않으므로 «최솟값을 골랐다»로 바꾼다.
      patch: (item, k, t, v) => leavesFix(item, k, t, v),
      audit(k, t, v) {
        // 검산 쪽 도구로 네 식을 실제로 나누어 보고 f(v)를 구한다.
        const a = Math.abs(t) / (2 * k);
        const B = E(`x^2-${k * k}`);
        const found = [poly([0]), poly([t]), poly([a, t / 2]), poly([-a, t / 2])];
        for (const f of found) if (!same(divide(power(f, 2), B)[1], scale(f, t))) return "조건을 만족시키지 않는 식";
        const vs = found.map((f) => int(put(f, "x", v)));
        const item = leavesFix(x08Spec("square-leaves-a-multiple-of-itself", k, t, v), k, t, v);
        // t의 부호를 반대로 본 조건을 검산 쪽 도구로 실제로 풀어(네 식을 나누어 보고) 최댓값을 구한다.
        const back = [poly([0]), poly([-t]), poly([a, -t / 2]), poly([-a, -t / 2])];
        for (const f of back) if (!same(divide(power(f, 2), B)[1], scale(f, -t))) return "부호를 바꾼 조건의 식이 틀림";
        const slipWhy = { [squareSlip(k, t, v)[0][1]]: Math.max(...back.map((f) => int(put(f, "x", v)))) };
        return mismatch(item, {
          ...slipWhy,
          [LEAVES_MIN]: Math.min(...vs),
          "일차항이 없는 경우만 살폈다.": Math.max(vs[0], vs[1]),
          "일차항의 값을 더하지 않았다.": t / 2,
          "상수항을 더하지 않았다.": Math.abs(a * v),
        });
      },
    }),
    "remainder-written-in-the-divisor": more<[number, number, number, number, number]>({
      domain: "제외한 수 u는 ±1~3, 나머지의 k의 계수 c는 ±2, ±3, 일차항의 상수 m은 ±1~4, 상수항 b는 ±1~5, 묻는 값 v는 ±1~3",
      when: "c가 ±1이면 발문에 «1k»가 남으므로 두지 않는다. f(u)의 상수 mu+b가 0이 아니다.",
      branch: "제외한 수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(3), [2, -2, 3, -3], nonzero(4), nonzero(5), nonzero(3)).filter(([u, c, m, b, v]) => {
            const a = -c * u;
            return m * u + b !== 0 && Math.abs(value(C(c, m + a, b), v)) <= 60;
          }),
          "remainder-written-in-the-divisor",
        ),
      count: 9,
      // 묻는 값이 제외한 수이면 f(u)가 첫 대입에서 바로 나와 x=k를 대입하는 핵심 단계를 건너뛴다(검토 3).
      test: (u, _c, _m, _b, v) => v === u && "묻는 값이 고정된 인수의 근",
      patch: (item, u, c, m, b, v) =>
        rewrong(own(4)(item, u, c, m, b, v), "$a$의 부호를 반대로 구했다.", writtenFlip(u, c)),
      audit(u, c, m, b, v) {
        // 검산 쪽 도구로 a를 다시 구한다: f(u)=(cu+a)k+(mu+b)가 k에 관계없으므로 cu+a=0.
        const R = E(`((${c})k+(${m}))x+ak+(${b})`);
        const aa = -int(coef(put(put(R, "x", u), "a", 0), "k", 1));
        const at = (s: string) => int(put(E(s), "x", v));
        const item = rewrong(
          own(4)(x08Spec("remainder-written-in-the-divisor", u, c, m, b, v), u, c, m, b, v),
          "$a$의 부호를 반대로 구했다.",
          writtenFlip(u, c),
        );
        return mismatch(item, {
          "$a$를 $0$으로 보았다.": at(`(${c})x^2+(${m})x+(${b})`),
          [writtenFlip(u, c)]: at(`(${c})x^2+(${m - aa})x+(${b})`),
          "$k$에 대한 이차항을 빠뜨렸다.": at(`(${m + aa})x+(${b})`),
          "상수항을 더하지 않았다.": at(`(${c})x^2+(${m + aa})x`),
        });
      },
    }),
    "least-degree-with-two-remainders": more<[number, number, number, number, string, number]>({
      domain: "두 이차식 x²+m, x²+k에서 m, k는 ±1~5(서로 다름), 몫 ax+b에서 a는 ±1~3, b는 ±1~3, 나머지는 일차식 여덟, 묻는 값은 ±1~3",
      when: "몫이 일차식이다(a가 0이 아니다).",
      branch: "첫째 식의 상수항이 더 큼 / 둘째 식의 상수항이 더 큼",
      load: "답의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(3), nonzero(3), LINES, nonzero(3)).filter(([m, k, a, b, r, v]) => {
            if (m === k) return false;
            const F = C(1, 0, m).times(C(a, b)).plus(p(r));
            const S2 = C(a, b).times(m - k).plus(p(r));
            return Math.abs(value(F, v)) <= 80 && [1, 0].every((e) => Math.abs(S2.at("x", e).n) <= 30);
          }),
          "least-degree-with-two-remainders",
        ),
      count: 9,
      // 묻는 값에서 나누는 식이 0이면 그 값은 주어진 나머지에서 바로 나와 몫을 구하는 단계를 건너뛴다(검토 3).
      test: (m, k, _a, _b, _r, v) => (v * v + m === 0 || v * v + k === 0) && "묻는 값이 나누는 식의 근",
      // 몫이 한 항이면 해설에 «-(16x)»처럼 괄호가 남는다 — 풀어 쓴다.
      patch: (item) => retext(retext(item, /-\((\d*x|\d+)\)/g, "-$1"), /-\(-(\d*x|\d+)\)/g, "+$1"),
    }),
    "difference-is-a-multiple": more<[number, number, number, number]>({
      domain: "나누는 식 x²+mx+k에서 m은 ±1~5, k는 ±1~4, 삼차항의 계수 a는 ±1~3, f(0)=d는 ±1~5",
      when: "x²의 계수 3a(m-1)/2가 정수다.",
      branch: "삼차항의 계수가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(4), nonzero(3), nonzero(5)).filter(([m, k, a]) => {
            if ((a * (m - 1)) % 2) return false;
            const b = (3 * a * (m - 1)) / 2;
            const c = 3 * a * k - a - b;
            return Math.abs(b) <= 40 && Math.abs(c) <= 40;
          }),
          "difference-is-a-multiple",
        ),
      count: 9,
      // 나누는 식이 같으면 f(x)=a{x³+(3(m-1)/2)x²+…}+d로 삼차항의 계수 a와 d만 다른 같은 계산이다(검토 18 — 395/397 ·
      // 394/399 · 400/공개-141).
      twin: (m, k) => `${m}|${k}`,
      // 기준 2의 부분 점수(«몫이 상수임을 밝히고 계수를 비교하였다»)가 만점과 같았다(검토 4). 덜 한 상태로 둔다.
      patch: (item) => remark(item, 1, 1, "몫이 상수 $3a$임을 밝혔으나 양변의 계수를 비교하지 못하였다."),
    }),
    "when-two-remainders-can-coexist": more<[number, number, number, number, number, number]>({
      domain: "공통인 근 u와 다른 두 근 v, w는 ±1~3(서로 다름), 첫째 나머지 ax+b에서 a는 ±1~4, b는 ±1~5, 둘째 나머지의 일차항의 계수 c는 ±1~4(a와 다름)",
      when: "가장 작은 차수의 식의 이차항의 계수 (c-a)/(w-v)가 정수다.",
      branch: "가장 작은 차수의 식의 이차항의 계수가 양수 / 음수",
      load: "식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(4), nonzero(5), nonzero(4)).filter(([u, v, w, a, , c]) => {
            if (u === v || u === w || v === w || c === a || (c - a) % (w - v)) return false;
            const s = (c - a) / (w - v);
            return Math.abs(s * (u + v)) <= 40 && Math.abs(s * u * v) <= 40;
          }),
          "when-two-remainders-can-coexist",
        ),
      count: 9,
      // 첫째 나머지가 w에서 0이면 기준 3의 «x=w를 나머지에는 대입하지 않은» 오류대로 해도 s가 맞는다(검토 5).
      test: (_u, _v, w, a, b) => a * w + b === 0 && "오류대로 해도 정답",
      // 두 나누는 식이 같으면(두 조건의 차례를 바꾼 것 · x를 -x로 바꾼 것 포함) 나머지의 수만 다른 같은 계산이다
      // (검토 20 — 419/공개-147 · 420/공개-146).
      twin: (u, v, w) => {
        const [lo, hi] = [Math.min(v, w), Math.max(v, w)];
        return least(`${u}|${lo}|${hi}`, `${-u}|${-hi}|${-lo}`);
      },
      // 기준 2: 부분 점수(«일차 이하가 될 수 없음을 말하였다»)가 만점과 갈리지 않았고, 오류(«까닭을 밝히지 않았다»)는
      // 답이 맞는 근거 누락이었다. 부분은 까닭이 빠진 상태로, 오류는 틀린 식이 나오는 잘못으로 쓴다(마지막 검토 4).
      patch: (item, _u, _v, _w, a, b) =>
        remark(
          remark(item, 1, 1, "일차 이하의 식이 될 수 없다고 썼으나 두 나머지의 $x$의 계수가 다르다는 까닭을 밝히지 않았다."),
          1,
          3,
          `첫째 나머지 $${C(a, b).tex}$를 그대로 $f(x)$로 보고 둘째 나눗셈의 조건을 확인하지 않았다.`,
        ),
    }),
  }),
  extra: x08Extra,
};
