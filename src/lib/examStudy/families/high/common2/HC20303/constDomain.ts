/**
 * 응용 · 단답형 (통합 — HC20203 부분집합의 개수 · HC10301 합의 법칙) — U 의 공집합이 아닌 부분집합 X 가운데 f 가
 * X 에서 Y 로의 상수함수가 되게 하는 X 의 개수.
 * 결정적인 판단(둘): 상수함수이려면 X 의 원소의 함숫값이 모두 같아야 하므로 U 를 함숫값이 같은 원소끼리 나누고, 그 값이
 * 공역 Y 의 원소인 모임만 쓴다. X 는 그런 모임 하나의 공집합이 아닌 부분집합이므로 모임마다 2^k−1 개를 더한다.
 * 흔한 오해 «Y 를 보지 않음» · «원소가 하나인 X 만 셈» · «모임의 수를 셈» · «함숫값이 Y 안인 원소의 부분집합을 모두 셈
 * (상수가 아니어도 됨)» · «공집합까지 셈»은 모든 문항에서 다른 답을 낸다(test).
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { listText, putIn, readList, steady, sumT, valueAt } from "./kit";

const VALUE = "m2-04-01-c3";
const SUM = "h1-03-01-c1";

/** 식의 꼴: x²+bx · |x−p|+q · x³−kx · |x²−c| */
function fText(kind: number, a: number, b: number) {
  if (kind === 0)
    return a
      ? `x^2${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}x`
      : "x^2";
  if (kind === 1) {
    const inner = a ? `x${a > 0 ? "-" : "+"}${Math.abs(a)}` : "x";
    return `|${inner}|${b ? (b > 0 ? `+${b}` : `${b}`) : ""}`;
  }
  if (kind === 2) return `x^3-${a === 1 ? "" : a}x`;
  return `|x^2-${a}|`;
}
/** U, Y, f 의 글 */
type A = [u: number[], y: number[], f: string];
/** 함숫값마다의 원소 모임(값이 작은 것부터) */
function levels(u: readonly number[], f: string) {
  const m = new Map<number, number[]>();
  for (const x of [...u].sort((p, q) => p - q)) {
    const v = valueAt(f, x);
    m.set(v, [...(m.get(v) ?? []), x]);
  }
  return [...m].sort((p, q) => p[0] - q[0]);
}
function solve(u: readonly number[], y: readonly number[], f: string) {
  const all = levels(u, f);
  const used = all.filter(([v]) => y.includes(v));
  const ans = used.reduce((s, [, xs]) => s + 2 ** xs.length - 1, 0);
  return { all, used, ans };
}
function readSlots([ut, yt, ft]: readonly string[]) {
  const [u, y] = [readList(ut), readList(yt)];
  need(u.length >= 2 && y.length >= 1, "집합이 작다");
  return { u, y, f: String(ft) };
}

function* candidates(): Generator<A> {
  const fs: string[] = [];
  for (let b = -5; b <= 5; b++) fs.push(fText(0, b, 0));
  for (let p = -2; p <= 2; p++)
    for (let q = -2; q <= 2; q++) fs.push(fText(1, p, q));
  for (const k of [1, 4]) fs.push(fText(2, k, 0));
  for (const c of [1, 2, 4, 5]) fs.push(fText(3, c, 0));
  const us: number[][] = [];
  for (let s = -3; s <= 0; s++)
    for (const L of [5, 6, 7])
      us.push(Array.from({ length: L }, (_, i) => s + i));
  const list: A[] = [];
  for (const f of fs)
    for (const u of us) {
      const vals = levels(u, f).map(([v]) => v);
      // Y 는 함숫값 가운데 둘 · 셋(Y 에 쓰이지 않는 값은 쓸모없는 조건이므로 두지 않는다).
      for (let mask = 1; mask < 1 << vals.length; mask++) {
        const y = vals.filter((_, i) => mask & (1 << i));
        if (y.length < 2 || y.length > 3 || y.length === vals.length) continue;
        list.push([u, y, f]);
      }
    }
  yield* spread(list, "h2-0303-const-domain");
}

export const constDomain = spec<A>({
  key: "domains-making-constant-function",
  format: "단답형",
  difficulty: "응용",
  title: "상수함수가 되게 하는 정의역의 개수",
  ability: "reasoning",
  plan: "U 의 원소를 식에 넣은 값이 같은 것끼리 모으고, 그 값이 Y 의 원소인 모임마다 공집합이 아닌 부분집합의 수를 더한다.",
  why: "상수함수이려면 정의역의 원소의 함숫값이 모두 같고 그 값이 공역의 원소여야 하므로, X 는 식에 넣은 값이 Y 안의 한 값인 원소들의 공집합이 아닌 부분집합이다.",
  concepts: [5],
  pre: [VALUE, SUM],
  bundle: "정의역의 부분집합",
  prompt:
    "집합 $U=\\{@\\}$의 공집합이 아닌 부분집합 $X$와 집합 $Y=\\{@\\}$에 대하여, $f(x)=@$가 $X$에서 $Y$로의 상수함수가 되도록 하는 $X$의 개수를 구하시오.",
  args: [],
  more: {
    domain:
      "U 는 원소 5 ~ 7 개의 연이은 정수, f 는 x²+bx · |x−p|+q · x³−kx · |x²−c|, Y 는 함숫값 가운데 둘 · 셋",
    when: "Y 에 드는 값의 모임이 둘 이상이고 그 가운데 원소가 둘 이상인 모임이 있다. Y 에 들지 않는 함숫값이 있다. 다섯 오해로 센 값이 답과 다르다. 발문의 수를 하나 바꾸면 답이나 함숫값이 바뀐다.",
    branch: "원소가 셋 이상인 모임을 씀 / 둘까지",
    load: "답 30 이하",
    each: candidates,
    test: (u, y, f) => {
      const { all, used, ans } = solve(u, y, f);
      const inY = used.reduce((s, [, xs]) => s + xs.length, 0);
      const slots = [listText(u), listText(y), f];
      return (
        (used.length < 2 && "Y 에 드는 모임이 하나") ||
        (!used.some(([, xs]) => xs.length >= 2) &&
          "원소가 둘 이상인 모임이 없음") ||
        (ans > 30 && "답이 큼") ||
        (u.some((x) => Math.abs(valueAt(f, x)) > 12) && "함숫값이 큼") ||
        (all.reduce((s, [, xs]) => s + 2 ** xs.length - 1, 0) === ans &&
          "Y 를 보지 않아도 같은 답") ||
        (inY === ans && "원소가 하나인 것만 세어도 같은 답") ||
        (used.length === ans && "모임의 수와 같은 답") ||
        (2 ** inY - 1 === ans && "상수가 아니어도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (s) => {
          const r = readSlots(s);
          const x = solve(r.u, r.y, r.f);
          return `${x.ans}|${r.u.map((t) => valueAt(r.f, t))}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (u, y, f) => `${u}|${y}|${f}`,
    // 답은 Y 에 드는 모임의 크기만으로 정해진다 — 크기의 모음이 같으면 같은 문항이다. 식과 U 가 같은 두 문항도 Y 만
    // 바꾼 것이므로 하나만 둔다.
    same: (u, y, f) => [
      `h2f3:constdom:${solve(u, y, f)
        .used.map(([, xs]) => xs.length)
        .sort((p, q) => q - p)}`,
      `h2f3:constdom-fu:${f}|${u}`,
    ],
    count: 10,
    // 묶음 «정의역의 부분집합»에 더하는 판단: 공역 Y 에 드는 값의 모임만 쓴다. 빼면 모든 모임을 더한다.
    drop: (u, _y, f) =>
      `$${levels(u, f).reduce((s, [, xs]) => s + 2 ** xs.length - 1, 0)}$`,
  },
  make(u, y, f) {
    const { all, used, ans } = solve(u, y, f);
    const sorted = [...u].sort((p, q) => p - q);
    const out = all.filter(([v]) => !y.includes(v));
    // 정의역에 들지 않을 수 있는 U 의 원소에는 f( )를 쓰지 않고 «식에 넣은 값»으로 쓴다(HC20303 검토 앞-8).
    const group = ([v, xs]: readonly [number, number[]]) =>
      `값이 $${v}$인 원소는 ${xs.map((x) => `$${x}$`).join(", ")}`;
    const parts = used.map(([, xs]) => 2 ** xs.length - 1);
    return {
      branch: used.some(([, xs]) => xs.length >= 3)
        ? "원소가 셋 이상인 모임을 씀"
        : "원소가 둘까지인 모임만 씀",
      slots: [listText(u), listText(y), f],
      answer: `$${ans}$`,
      steps: [
        `$f$가 $X$에서 $Y$로의 상수함수이려면 $X$의 모든 원소의 함숫값이 같고, 그 값이 $Y$의 원소여야 한다.`,
        `식 $${f}$의 $x$에 $U$의 원소를 차례로 넣은 값은 ${sorted.map((x) => putIn(f, x).line).join(", ")}이다.`,
        `식의 값이 같은 원소끼리 모으면 ${all.map(group).join(", ")}이다.`,
        `${out.map(([v]) => `$${v}$`).join(", ")}는 $Y$의 원소가 아니므로 식의 값이 이 수인 원소는 $X$에 넣을 수 없다. 따라서 $X$는 식의 값이 ${used.map(([v]) => `$${v}$`).join(", ")} 가운데 하나인 원소들의 모임 하나의 공집합이 아닌 부분집합이다.`,
        `원소가 $k$개인 모임에서는 공집합이 아닌 부분집합이 $2^k-1$개씩 나오므로 ${used
          .map(
            ([v, xs]) =>
              `값이 $${v}$인 모임에서 ${xs.length === 1 ? "$1$개" : `$2^${xs.length}-1=${2 ** xs.length - 1}$개`}`,
          )
          .join(", ")}이다. 따라서 구하는 $X$의 개수는 $${sumT(parts)}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 U, Y, 식으로 U 의 원소를 식에 넣은 값을 다시 구해 같은 값끼리 모으고, Y 에 드는 모임마다 2^k−1 을 더한다.
    // 해설의 중간값은 식에 원소를 넣은 값이다 — 정의역 밖일 수 있는 원소에 f( )를 쓰지 않고, 넣은 식으로 원소와 값을 묶는다.
    const { u, y, f } = readSlots(slots.map(String));
    const { ans } = solve(u, y, f);
    return res(
      num(ans),
      [...u].sort((p, q) => p - q).map((x) => putIn(f, x).fact),
    );
  },
});
