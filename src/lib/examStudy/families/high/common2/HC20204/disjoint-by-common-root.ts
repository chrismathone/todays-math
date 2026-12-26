/**
 * HC20204 M6 — A={x | x²+px+ka=0}, B={x | x²+ax+kp=0} 가 공통인 원소를 가지도록 하는 모든 실수 a 서술(심화중 서술형 · 묶음 Q).
 *
 * 판단 셋: ① 공통인 원소 α 를 두 식에 넣고 빼면 (p−a)(α−k)=0 이라 a=p 이거나 α=k 이다. ② a=p 이면 두 식이 같아 A=B 이고,
 * 판별식으로 A 가 공집합이 아닌지 본다(중근도 원소 하나). ③ α=k 이면 a=−k−p 이고, 그때 두 집합이 실제로 k 를 함께
 * 가지는지 확인한다.
 * A=B=∅ 이 되는 p 는 쓰지 않는다 — 그때는 a=p 의 경우를 빠뜨려도 답이 같아 그 판단이 쓰이지 않는다.
 * x 를 −x 로 바꾸면 (k, p) 가 (−k, −p) 가 되어 같은 문항이라 k 는 양수만 쓴다.
 *
 * 채점 줄 넷: 두 식을 빼서 경우 나누기 → a=p 와 판별식 → a=−k−p → 그때의 두 집합. 줄마다 흔한 오류와 그 오류대로
 * 끝까지 푼 답을 적는다 — 모두 정답과 다르다.
 *
 * 재검토 HC20204a(결정 12 · 13 · 붙임 2 의 4 · 5 · 11): x 와 a 를 함께 λ 배하면 (k, p) 가 (λk, λp) 가 되어 같은 문항이다 —
 * 219 · 223 은 1.5 배, 220 · 226 은 2 배였다. 차시의 겹침 열쇠는 발문 전체의 계수를 한 수로 나누어 보는데, 여기서는 a 의
 * 계수 k 와 상수항 kp 가 x 의 거듭제곱마다 다른 배수로 바뀌어 그 열쇠로는 같아지지 않는다. «같은 수» 열쇠를 비 p/k 로
 * 바꾸어 막고, 223 은 붙임의 수로, 226 은 붙임의 수(x²−4x+a)가 223 의
 * 다른 짝(x²−8x+a)과 차시의 배수 열쇠(계수 4 와 8)에 걸려 x²−5x+a 로 바꾼다. 한 식에서 a 를 α 로 나타내 삼차식을 인수분해하는 풀이 · «두 식의 차가 0»
 * 으로 확인하는 풀이도 점수를 받는다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { loose, roster, signed } from "./sets";

const gcdAbs = (m: number, n: number): number =>
  n === 0 ? Math.abs(m) : gcdAbs(n, m % n);
const KEY = "disjoint-by-common-root";
/** [k, p] — A={x | x²+px+ka=0}, B={x | x²+ax+kp=0} */
type Args = [k: number, p: number];
/** 일차항 — 계수 ±1 · 0 을 바르게 */
const xTerm = (c: number) =>
  c === 0 ? "" : c === 1 ? "+x" : c === -1 ? "-x" : `${signed(c)}x`;
const said = (vs: readonly number[]) =>
  [...vs]
    .sort((m, n) => m - n)
    .map((v) => `$a=${v}$`)
    .join(" 또는 ");
const disc = (k: number, p: number) => p * p - 4 * k * p;
const answerOf = (k: number, p: number) =>
  disc(k, p) >= 0 ? [p, -k - p] : [-k - p];
export function errorsM6(k: number, p: number) {
  return {
    // 기준 1: (p−a)(α−k)=0 에서 a=p 만 보고 α=k 를 빠뜨림
    onlySame: [p],
    // 기준 2: 두 방정식이 같으면 공통인 원소로 보지 않아 a=p 를 버림
    noSame: [-k - p],
    // 기준 3: k²+pk+ka=0 을 이항할 때 부호를 틀려 a=k+p
    sign: [p, k + p],
  };
}
/** 실수 해의 집합(정수 계수, 판별식이 제곱수가 아니면 근삿값) */
function roots(b: number, c: number): number[] {
  const D = b * b - 4 * c;
  if (D < 0) return [];
  if (D === 0) return [-b / 2];
  const r = Math.sqrt(D);
  return [(-b - r) / 2, (-b + r) / 2];
}

function check(slots: readonly string[], form: number) {
  const v = slots.map(int);
  // 꼴 0(k=1): [p, p] · 꼴 1 · 2(k=2, 3): [p, k, k·p]
  const [p, k, kp] = form === 0 ? [v[0]!, 1, v[1]!] : [v[0]!, v[1]!, v[2]!];
  need(kp === k * p, "B 의 상수항이 맞지 않습니다.");
  // 다른 길: −40 ≤ a ≤ 40 의 정수마다 두 방정식의 실수 해를 근의 공식으로 구해 겹치는 해가 있는지 본다.
  const ok: number[] = [];
  for (let a = -40; a <= 40; a++) {
    const A = roots(p, k * a);
    const B = roots(a, k * p);
    if (A.some((x) => B.some((y) => Math.abs(x - y) < 1e-9))) ok.push(a);
  }
  need(ok.length > 0 && ok.length <= 2);
  return res(said(ok), [k], [eq("a", p)], [eq("a", -k - p)], [k]);
}

export const disjointByCommonRoot = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "공통인 해를 가지도록 하는 문자의 값",
  ability: "reasoning",
  plan: "공통인 원소를 두 식에 넣고 빼서 a=p 또는 공통인 원소가 k 인 두 경우로 나누고, 경우마다 두 집합이 실제로 원소를 함께 가지는지 확인한다.",
  why: "두 식을 빼서 얻은 곱의 꼴에서 두 경우를 모두 세우고, a=p 일 때 두 집합이 같아지면 공집합인지를 판별식으로, 다른 경우는 실제 해로 확인해야 한다.",
  concepts: [2, 8],
  pre: [],
  bundle: "Q",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x^2+@x+a=0\\}$, $B=\\{x\\mid x^2+ax+@=0\\}$에 대하여 두 집합 $A$, $B$가 공통인 원소를 가지도록 하는 모든 실수 $a$의 값을 구하는 과정을 서술하시오.",
    "두 집합 $A=\\{x\\mid x^2+@x+@a=0\\}$, $B=\\{x\\mid x^2+ax+@=0\\}$에 대하여 두 집합 $A$, $B$가 공통인 원소를 가지도록 하는 모든 실수 $a$의 값을 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "k 는 1 ~ 3, p 는 −9 ~ 12 의 정수로 |p|≥2, p≠−k(이때 a=0), p≠k · p≠−2k(한 집합이 중근이라 원소가 하나)",
    when: "a=p 일 때 판별식 p²−4kp 가 0 이상이다(A=B=∅ 이면 a=p 의 경우를 빠뜨려도 답이 같다). 줄마다의 오류를 끝까지 이어 간 답이 모두 정답과 다르다.",
    // 중근이 되는 p 는 k 마다 하나(p=4k)뿐이라 갈래로 두면 모자란다 — 두 값의 크기로 가른다.
    branch: "a=p 가 더 큰 값 / 더 작은 값",
    load: "경우 둘, 판별식 하나",
    each: (): Args[] => [
      [2, 12],
      [3, -5],
      [2, 8],
      [2, -6],
      [1, 11],
      [1, -8],
      [1, 7],
      [2, -3],
      [2, 9],
      [1, -5],
    ],
    test: (k, p) => {
      if (disc(k, p) < 0) return "a=p 일 때 A=B=∅ 이다";
      const right = said(answerOf(k, p));
      for (const [name, vs] of Object.entries(errorsM6(k, p)))
        if (said(vs) === right) return `오류 «${name}»의 답이 정답과 같다`;
      return loose(build(k, p), (s, f) => check(s, f));
    },
    count: 10,
    twin: (k, p) => `${k}|${p}`,
    same: (k, p) => {
      const g = gcdAbs(k, p);
      return [`Qcommon:${k / g}|${p / g}`];
    },
    // 묶음 Q 에 더하는 판단 «a=p 이면 두 집합이 같아진다» — 빼면 공통인 원소가 k 인 경우만 남는다
    drop: (k, p) => said(errorsM6(k, p).noSame),
    audit: (k, p) => {
      const c = build(k, p);
      if (check(c.slots!.map(String), c.form!).answer !== said(answerOf(k, p)))
        return "정수 a 마다 따져 본 답이 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(k: number, p: number): HighCase {
  const D = disc(k, p);
  const a2 = -k - p;
  const kp = k * p;
  const e = errorsM6(k, p);
  const ka = k === 1 ? "a" : `${k}a`;
  // a=−k−p 이면 A 는 (x−k)(x+k+p)=0, B 는 (x−k)(x−p)=0
  const Aroots = [k, -k - p].sort((m, n) => m - n);
  const Broots = [k, p].sort((m, n) => m - n);
  const same =
    D === 0
      ? `중근 $x=${-p / 2}$를 가지므로 $A=B=\\{${-p / 2}\\}$이다`
      : `$${D}>0$이므로 $A=B$는 원소를 둘 가진다`;
  return {
    branch: p > a2 ? "a=p 가 더 큰 값" : "a=p 가 더 작은 값",
    form: k === 1 ? 0 : 1,
    slots: k === 1 ? [p, kp] : [p, k, kp],
    answer: said(answerOf(k, p)),
    steps: [
      [
        `공통인 원소를 $\\alpha$라 하면 $\\alpha^2${xTerm(p).replace("x", "\\alpha")}+${ka}=0$, $\\alpha^2+a\\alpha${signed(kp)}=0$이다. 두 식을 빼면 $(${p}-a)(\\alpha-${k})=0$이므로 $a=${p}$ 또는 $\\alpha=${k}$이다.`,
        "두 식을 빼서 정리했으나 곱의 꼴로 나누어 두 경우를 밝히지 않았다.",
        `두 식에서 $\\alpha^2$을 없애고 $\\alpha$에 대해 정리해 경우를 나누어도 된다. 한 식에서 $a$를 $\\alpha$로 나타내 다른 식에 넣고 삼차식을 인수분해해 $\\alpha=${k}$인 경우와 나머지 인수의 경우로 나누어도 이 기준의 점수를 주고, 뒤의 기준도 그 풀이로 채점한다.`,
        `$a=${p}$인 경우만 보고 $\\alpha=${k}$인 경우를 빠뜨렸다(이어 풀면 ${said(e.onlySame)}).`,
        undefined,
        { evidence: `$(${p}-a)(\\alpha-${k})=0$과 두 경우` },
      ],
      [
        `$a=${p}$이면 두 방정식이 모두 $x^2${xTerm(p)}${signed(kp)}=0$이 되어 $A=B$이다. 판별식이 $${p * p}-${4 * k * p < 0 ? `(${4 * k * p})` : 4 * k * p}=${D}$이고 ${same}. 따라서 $a=${p}$는 조건에 맞는다.`,
        `$a=${p}$일 때 $A=B$임을 밝혔으나 공집합이 아님을 판별식으로 확인하지 않았다.`,
        `$a=${p}$를 넣은 방정식의 해를 직접 구해 보여도 된다.`,
        `두 방정식이 같으면 공통인 원소로 보지 않아 $a=${p}$를 버렸다(이어 풀면 ${said(e.noSame)}).`,
        undefined,
        { evidence: `$a=${p}$일 때 판별식 $${D}$` },
      ],
      [
        `$\\alpha=${k}$이면 $${k * k}${signed(k * p)}+${k === 1 ? "" : k}a=0$이므로 $a=${a2}$이다.`,
        `$x=${k}$를 대입했으나 $a$를 구하는 계산이 틀렸다.`,
        `$x=${k}$를 $B$의 방정식에 대입해 $a$를 구해도 된다.`,
        `이항할 때 부호를 틀려 $a=${k + p}$로 구했다(이어 풀면 ${said(e.sign)}).`,
        undefined,
        { evidence: `$a=${a2}$` },
      ],
      [
        `$a=${a2}$이면 $A=${roster(Aroots)}$, $B=${roster(Broots)}$이므로 $${k}$를 함께 가진다.`,
        `$a=${a2}$일 때 두 집합의 원소를 구했으나 공통인 원소를 밝히지 않았다.`,
        `$x=${k}$가 두 방정식을 모두 만족시킴을 보이거나, 두 식의 차가 $0$이므로 한 식을 만족시키면 다른 식도 만족시킴을 밝혀도 된다.`,
        `$a=${a2}$일 때 $B$의 두 해를 $${-k}$, $${-p}$로 부호를 틀려 구해 공통인 원소가 없다고 보았다(이어 풀면 ${said([p])}).`,
        undefined,
        { points: 1, evidence: `$A=${roster(Aroots)}$, $B=${roster(Broots)}$` },
      ],
      `따라서 구하는 $a$의 값은 ${said(answerOf(k, p))}이다.`,
    ],
    answerError: "$a$의 두 경우 가운데 하나를 빠뜨렸다.",
  };
}
