/**
 * 심화상 · 서술형 (통합 — HC20203 부분집합의 개수 · HC10301 합의 법칙) — U 의 공집합이 아닌 부분집합 X 가운데 f 가
 * X 에서 X 로의 항등함수이거나 상수함수가 되게 하는 X 의 개수.
 * 결정적인 판단(셋, 서로 잇닿음):
 * ① 항등함수: X 의 원소는 모두 f(x)=x 의 해(고정점)여야 하므로 X 는 고정점의 집합 F 의 공집합이 아닌 부분집합이다.
 * ② 상수함수: 공역도 X 이므로 함숫값 c 가 X 의 원소이고, 그래서 f(c)=c — c 는 고정점이다. X 는 c 를 품고 함숫값이 c 인
 *    원소들의 모임 안에 있으므로, c 를 뺀 나머지 원소마다 넣고 빼는 2^(n_c−1) 개다. 고정점마다 더한다.
 * ③ 원소가 하나인 X={c}(c 는 고정점)는 항등함수이면서 상수함수이므로 두 번 센 것을 한 번 뺀다. 원소가 둘 이상이면
 *    항등함수의 함숫값은 서로 달라 상수함수가 아니다.
 * 흔한 오해 «겹친 것을 빼지 않음» · «c∈X 를 보지 않음(모임마다 2^n−1)» · «고정점이 아닌 값까지 c 로 셈» · «공집합까지
 * 셈»은 모든 문항에서 서로 다르고 정답과 다른 답을 낸다(test · audit).
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { listText, putIn, readList, steady, sumT, valueAt } from "./kit";

const VALUE = "m2-04-01-c3";
const SUM = "h1-03-01-c1";

type A = [u: number[], f: string];

function fText(kind: number, a: number, b: number) {
  if (kind === 0)
    return `x^2${a < 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : Math.abs(a)}x${b ? (b > 0 ? `+${b}` : `${b}`) : ""}`;
  if (kind === 1) {
    const inner = a ? `x${a > 0 ? "-" : "+"}${Math.abs(a)}` : "x";
    return `|${inner}|${b ? (b > 0 ? `+${b}` : `${b}`) : ""}`;
  }
  if (kind === 2) return `x^3-${a === 1 ? "" : a}x`;
  if (kind === 4)
    return `-x^2${a < 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : Math.abs(a)}x${b ? (b > 0 ? `+${b}` : `${b}`) : ""}`;
  return `|x^2-${a}|${b ? (b > 0 ? `+${b}` : `${b}`) : ""}`;
}
function solve(u: readonly number[], f: string) {
  const xs = [...u].sort((p, q) => p - q);
  const val = new Map(xs.map((x) => [x, valueAt(f, x)]));
  const fixed = xs.filter((x) => val.get(x) === x);
  const level = (c: number) => xs.filter((x) => val.get(x) === c);
  const identity = 2 ** fixed.length - 1;
  const parts = fixed.map((c) => 2 ** (level(c).length - 1));
  const constant = parts.reduce((s, x) => s + x, 0);
  const ans = identity + constant - fixed.length;
  return { xs, val, fixed, level, identity, parts, constant, ans };
}
/** 오해로 끝까지 센 값 */
function errorsOf(u: readonly number[], f: string) {
  const s = solve(u, f);
  // ① 겹친 것을 빼지 않음
  const overlap = s.identity + s.constant;
  // ② c∈X 를 보지 않고 고정점 c 의 모임마다 공집합이 아닌 부분집합을 셈
  const noC = s.fixed.reduce((t, c) => t + 2 ** s.level(c).length - 1, 0);
  const noCEnd = s.identity + noC - s.fixed.length;
  // ③ 공역을 U 로 보아 U 안의 함숫값마다 모임의 공집합이 아닌 부분집합을 셈
  const values = [...new Set(s.xs.map((x) => s.val.get(x)!))].filter((v) =>
    s.xs.includes(v),
  );
  const allC = values.reduce((t, c) => t + 2 ** s.level(c).length - 1, 0);
  const allCEnd = s.identity + allC - s.fixed.length;
  // ④ 항등함수를 셀 때 공집합까지 셈
  const empty = s.ans + 1;
  return { overlap, noC, noCEnd, allC, allCEnd, empty };
}
function readSlots([ut, ft]: readonly string[]) {
  const u = readList(ut);
  need(u.length >= 3, "U 가 작다");
  return { u, f: String(ft) };
}

function* candidates(): Generator<A> {
  const fs: string[] = [];
  for (let a = -5; a <= 5; a++)
    if (a)
      for (let b = -6; b <= 6; b++) {
        fs.push(fText(0, a, b));
        fs.push(fText(4, a, b));
      }
  for (let p = -3; p <= 3; p++)
    for (let q = -3; q <= 3; q++) fs.push(fText(1, p, q));
  for (const k of [1, 2, 3, 4]) fs.push(fText(2, k, 0));
  for (const c of [1, 2, 3, 4, 5, 6])
    for (const b of [-3, -2, -1, 0]) fs.push(fText(3, c, b));
  const list: A[] = [];
  for (const f of fs)
    for (let s = -5; s <= 0; s++)
      for (const L of [5, 6, 7])
        list.push([Array.from({ length: L }, (_, i) => s + i), f]);
  yield* spread(list, "h2-0303-self-domain");
}

export const selfDomain = spec<A>({
  key: "domains-making-identity-or-constant-into-itself",
  format: "서술형",
  difficulty: "심화상",
  title: "X 에서 X 로의 항등함수이거나 상수함수가 되게 하는 X 의 개수",
  ability: "reasoning",
  plan: "넣은 수와 식의 값이 같은 U 의 원소를 구해 항등함수가 되는 X 를 세고, 상수함수의 값 c 는 X 의 원소여야 하므로 그런 c 마다 식의 값이 c 인 원소들 가운데 c 를 품는 X 를 센 뒤, 두 번 센 원소 하나짜리 X 를 뺀다.",
  why: "공역이 X 이므로 상수함수의 값 c 도 X 의 원소이고 f(c)=c 여야 한다. 원소가 하나인 {c} 는 항등함수이면서 상수함수여서 합의 법칙으로 더할 때 겹친다.",
  concepts: [4, 5],
  pre: [VALUE, SUM],
  bundle: "정의역의 부분집합",
  prompt:
    "집합 $U=\\{@\\}$의 공집합이 아닌 부분집합 $X$에 대하여, $f(x)=@$가 $X$에서 $X$로의 항등함수이거나 상수함수가 되도록 하는 $X$의 개수를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "U 는 원소 5 ~ 7 개의 연이은 정수, f 는 x²+ax+b · −x²+ax+b · |x−p|+q · x³−kx · |x²−c|+b",
    when: "고정점이 둘 이상이고, 함숫값이 그 고정점인 원소가 둘 이상인 고정점이 있다. 함숫값이 U 안에 있지만 고정점이 아닌 값이 있어 오해 ③이 다른 답을 낸다. 네 오해의 답이 모두 정답과 다르다. 발문의 수를 하나 바꾸면 답이나 함숫값이 바뀐다.",
    branch: "고정점이 둘 / 셋 이상",
    load: "답 40 이하 · 함숫값의 절댓값 16 이하",
    each: candidates,
    test: (u, f) => {
      const s = solve(u, f);
      const w = errorsOf(u, f);
      const slots = [listText(u), f];
      const ends = [w.overlap, w.noCEnd, w.allCEnd, w.empty];
      return (
        (s.fixed.length < 2 && "고정점이 하나 이하") ||
        (s.fixed.length > 3 && "고정점이 넷 이상") ||
        (!s.fixed.some((c) => s.level(c).length >= 2) &&
          "모임이 큰 고정점이 없음") ||
        (u.some((x) => Math.abs(valueAt(f, x)) > 16) && "함숫값이 큼") ||
        (s.ans > 40 && "답이 큼") ||
        (w.allC === w.noC && "고정점이 아닌 값이 U 에 없음") ||
        (ends.includes(s.ans) && "오해가 정답을 냄") ||
        (echoes(`$${s.ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (t) => {
          const r = readSlots(t);
          const x = solve(r.u, r.f);
          return `${x.ans}|${r.u.map((v) => valueAt(r.f, v))}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    audit: (u, f) => {
      // 모든 부분집합을 직접 돌려 항등 · 상수를 판정해 센 값과 견주고, 오해의 답이 정답과 다른지 본다.
      const s = solve(u, f);
      const xs = s.xs;
      let count = 0;
      for (let mask = 1; mask < 1 << xs.length; mask++) {
        const X = xs.filter((_, i) => mask & (1 << i));
        const vs = X.map((x) => s.val.get(x)!);
        const identity = X.every((x, i) => vs[i] === x);
        const constant = vs.every((v) => v === vs[0]) && X.includes(vs[0]);
        if (identity || constant) count++;
      }
      if (count !== s.ans) return `직접 센 값 ${count} ≠ ${s.ans}`;
      const w = errorsOf(u, f);
      if ([w.overlap, w.noCEnd, w.allCEnd, w.empty].includes(s.ans))
        return "오해가 정답을 냄";
      return false;
    },
    twin: (u, f) => `${u}|${f}`,
    // 답은 고정점의 수와 고정점마다의 모임 크기로 정해진다 — 그 모음이 같으면 같은 문항이다. 식과 U 가 같은 것도 하나만.
    same: (u, f) => {
      const s = solve(u, f);
      return [
        `h2f3:selfdom:${s.fixed
          .map((c) => s.level(c).length)
          .sort((p, q) => q - p)}`,
        `h2f3:constdom-fu:${f}|${u}`,
        // 같은 식을 U 만 옮겨 다시 쓰면 소재만 바꾼 것이다 — 식마다 하나.
        `h2f3:selfdom-f:${f}`,
      ];
    },
    count: 8,
    // 묶음 «정의역의 부분집합»에 더하는 판단: 공역이 X 여서 상수함수의 값이 X 의 원소(고정점)여야 한다. 빼면 공역을 U 로
    // 보는 «상수함수가 되는 정의역»처럼 U 안의 함숫값마다 모임의 공집합이 아닌 부분집합을 센다(오해 ③).
    drop: (u, f) => `$${errorsOf(u, f).allCEnd}$`,
  },
  make(u, f) {
    const s = solve(u, f);
    const w = errorsOf(u, f);
    const F = s.fixed;
    const names = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");
    const setText = (xs: readonly number[]) => `\\{${xs.join(", ")}\\}`;
    const partLine = F.map((c) => {
      const L = s.level(c);
      return L.length === 1
        ? `$c=${c}$이면 $${setText(L)}$의 $1$개`
        : `$c=${c}$이면 $${setText(L)}$에서 $${c}$를 품는 $2^{${L.length - 1}}=${2 ** (L.length - 1)}$개`;
    }).join(", ");
    const outside = [...new Set(s.xs.map((x) => s.val.get(x)!))].filter(
      (v) => s.xs.includes(v) && !F.includes(v),
    );
    return {
      branch: F.length >= 3 ? "고정점이 셋 이상" : "고정점이 둘",
      slots: [listText(u), f],
      answer: `$${s.ans}$`,
      steps: [
        `항등함수가 되는 $X$와 상수함수가 되는 $X$를 따로 센 뒤, 두 번 센 것을 뺀다. $f$가 $X$에서 $X$로의 항등함수이려면 $X$의 모든 원소 $x$에서 $f(x)=x$이어야 한다.`,
        [
          // 정의역 밖일 수 있는 U 의 원소에는 f( )를 쓰지 않고 «식에 넣은 값»으로 쓴다(HC20303 검토 뒤-2).
          `식 $${f}$의 $x$에 $U$의 원소를 차례로 넣은 값은 ${s.xs.map((x) => putIn(f, x).line).join(", ")}이므로, 넣은 수와 식의 값이 같은 원소는 ${names(F)}이다. 따라서 항등함수가 되는 $X$는 $${setText(F)}$의 공집합이 아닌 부분집합으로 $2^{${F.length}}-1=${s.identity}$개이다.`,
          `$X$가 넣은 수와 식의 값이 같은 원소로만 이루어져야 함을 밝혔으나 그 부분집합의 수를 세지 못했다.`,
          `$X$의 원소의 개수가 $1$, $2$${F.length === 3 ? ", $3$" : ""}인 경우로 나누어 $${F.map((_, i) => `{}_{${F.length}}\\mathrm{C}_{${i + 1}}`).join("+")}=${s.identity}$로 세어도 된다.`,
          `공집합까지 세어 $2^{${F.length}}=${s.identity + 1}$로 놓고 끝까지 풀어 $${w.empty}$를 얻었다.`,
          undefined,
          {
            points: 2,
            evidence: `넣은 수와 식의 값이 같은 원소를 모은 $${setText(F)}$의 공집합이 아닌 부분집합의 수 $2^{${F.length}}-1$`,
          },
        ],
        `$f$가 $X$에서 $X$로의 상수함수이고 그 값이 $c$이면, 공역이 $X$이므로 $c$는 $X$의 원소이고 $f(c)=c$이다. 또 $X$는 $c$를 품고 함숫값이 $c$인 원소로만 이루어지므로, 식의 값이 $c$인 $U$의 원소의 집합에서 $c$를 품는 부분집합이다.`,
        [
          `상수함수의 값 $c$는 넣은 수와 식의 값이 같은 ${names(F)} 가운데 하나이다. ${partLine}이므로 상수함수가 되는 $X$는 $${sumT(s.parts)}$개이다.`,
          `상수함수의 값 $c$가 넣은 수와 식의 값이 같은 원소임을 밝혔으나 $X$가 $c$를 품어야 함을 빠뜨려 개수를 잘못 셌다.`,
          // 기준 3 의 다른 풀이(겹치지 않게 처음부터 셈)를 따른 학생이 이 기준에서 점수를 잃지 않게 한다(HC20303 검토 뒤-1).
          `$c$마다 식의 값이 $c$인 원소들의 부분집합 가운데 $c$를 품지 않는 것을 빼어 ${F.map((c) => `$${2 ** s.level(c).length}-${2 ** (s.level(c).length - 1)}$`).join(", ")}로 구해 더해도 된다. 항등함수와 겹치지 않게 상수함수가 되는 $X$ 가운데 원소가 둘 이상인 것만 세어 $${s.constant - F.length}$개로 구해도 된다.`,
          `상수함수의 값이 $X$의 원소여야 함을 보지 않고 ${
            outside.length
              ? `$U$에 드는 식의 값 ${names([...F, ...outside].sort((p, q) => p - q))}마다`
              : `${names(F)}마다`
          } 그 값이 나오는 원소들의 공집합이 아닌 부분집합을 세어 $${w.allC}$로 놓고 끝까지 풀어 $${w.allCEnd}$를 얻었다.`,
          undefined,
          {
            points: 3,
            evidence: `상수함수의 값 $c$가 $X$의 원소이므로 $f(c)=c$라는 문장과 $c$마다의 개수`,
          },
        ],
        `원소가 둘 이상인 $X$에서 항등함수의 함숫값은 서로 달라, 항등함수이면서 상수함수인 것은 원소가 하나인 $X$뿐이다.`,
        [
          `두 번 센 것은 원소가 하나인 ${F.map((c) => `$\\{${c}\\}$`).join(", ")}의 $${F.length}$개이다.`,
          `겹치는 $X$가 있음을 밝혔으나 그 개수를 세지 못했다.`,
          `상수함수가 되는 $X$ 가운데 원소가 둘 이상인 것만 세어 $${s.constant - F.length}$개로 놓고 항등함수가 되는 $X$의 수에 더해도 된다.`,
          `겹친 것을 빼지 않아 $${s.identity}+${s.constant}=${w.overlap}$을 얻었다.`,
          undefined,
          {
            points: 2,
            evidence: `원소가 하나인 $X$가 두 번 세어진다는 문장과 뺀 개수 $${F.length}$`,
          },
        ],
        `따라서 구하는 $X$의 개수는 $${s.identity}+${s.constant}-${F.length}=${s.ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 U 와 식으로 함숫값을 다시 구해, 모든 부분집합 X 를 돌며 항등 · 상수를 직접 판정해 센다.
    const { u, f } = readSlots(slots.map(String));
    const s = solve(u, f);
    let count = 0;
    for (let mask = 1; mask < 1 << s.xs.length; mask++) {
      const X = s.xs.filter((_, i) => mask & (1 << i));
      const vs = X.map((x) => s.val.get(x)!);
      if (
        X.every((x, i) => vs[i] === x) ||
        (vs.every((v) => v === vs[0]) && X.includes(vs[0]))
      )
        count++;
    }
    need(count === s.ans, "직접 센 값이 다르다");
    return res(
      num(count),
      // 기준 1 의 중간값은 U 의 원소를 식에 넣은 값이다(정의역 밖일 수 있어 f( )로 쓰지 않고, 넣은 식으로 원소와 값을 묶는다).
      [...s.xs.map((x) => putIn(f, x).fact), num(s.identity)],
      [num(s.constant)],
      [num(s.fixed.length)],
    );
  },
});
