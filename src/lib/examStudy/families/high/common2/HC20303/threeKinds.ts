/**
 * 응용 · 객관식 — X 에서 X 로의 세 함수 f, g, h 가 각각 일대일대응 · 항등함수 · 상수함수일 때 f(x₁)+g(x₂)+h(x₃).
 * 결정적인 판단(셋): g 는 항등함수이므로 g(b)=b, h 는 상수함수이므로 h(c)=b 이면 모든 원소에서 h(x)=b, f 는
 * 일대일대응이므로 정해진 값을 빼고 남은 값이 남은 원소에 하나씩 간다.
 * h(c)의 c 와 h(x₃)의 x₃ 은 답을 바꾸지 않는다 — 상수함수의 함숫값은 어느 원소에서나 같다는 것이 이 유형이 묻는 판단이다
 * (idle). 오답(여섯까지 가운데 넷 — 끝까지 다시 계산해 audit 이 맞춘다): h 를 항등함수처럼 봄 · g 를 상수함수처럼 봄 ·
 * h 의 값을 h(c)의 c 로 봄 · f(x₁)을 x₁ 로 봄 · (원소가 넷이면) 남은 두 값을 거꾸로 놓음 · 항등함수와 상수함수를 바꾸어
 * 읽음(f 가 하나로 정해질 때만). 보일 넷은 `o`(넷을 고르는 차례)로 고른다 — 정답보다 작은 오답과 큰 오답의 수가 문항마다
 * 달라지게 고르기가 정답 번호를 퍼뜨린다(HC20303 검토 앞-5).
 */
import { n as num, eq, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import {
  functions,
  natural,
  oneToOne,
  pickFour,
  picksByMark,
  shownValue,
  upTo,
} from "./kit";

const VALUE = "m2-04-01-c3";

const HEAD = (n: number) =>
  `집합 $X=\\{${upTo(n).join(", ")}\\}$에 대하여 $X$에서 $X$로의 세 함수 $f$, $g$, $h$가 각각 일대일대응, 항등함수, 상수함수이다.`;
// 답에 닿지 않는 h(c)의 c 와 h(x₃)의 x₃ 이 두 꼴에서 같은 칸(2 · 8)에 오도록, 원소가 넷인 꼴은 h(x₃)을 앞에 쓴다.
const PROMPT = [
  `${HEAD(3)} $f(@)=g(@)=h(@)$, $f(@)+g(@)=@$일 때, $f(@)+g(@)+h(@)$의 값은?`,
  `${HEAD(4)} $f(@)=g(@)=h(@)$, $f(@)+g(@)=@$, $f(@)<f(@)$일 때, $h(@)+f(@)+g(@)$의 값은?`,
];
const IDLE = [2, 8];
/** 묻는 식의 세 항(h, f, g 의 값)을 발문의 차례로 더한 글 */
const askSum = (n: number, hv: number, fv: number, gv: number) =>
  n === 3 ? `${fv}+${gv}+${hv}` : `${hv}+${fv}+${gv}`;
/** 수 뒤의 «이라고» · «라고» — 끝자리를 읽은 소리에 받침이 있으면 «이라고» */
const ira = (v: number) =>
  [0, 1, 3, 6, 7, 8].includes(Math.abs(v) % 10) ? "이라고" : "라고";
/**
 * n, (가) f(a)=g(b)=h(c), (나) f(p)+g(q)=k, (다) f(u)<f(v)(n=4), 묻는 f(x1)+g(x2)+h(x3), 보기에 보일 오답 넷의 차례
 * o(`fours`). n=3 이면 u=v=0.
 */
type A = [
  n: number,
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
  k: number,
  u: number,
  v: number,
  x1: number,
  x2: number,
  x3: number,
  o: number,
];
const slotsOf = (...[n, a, b, c, p, q, k, u, v, x1, x2, x3]: A) =>
  (n === 3
    ? [a, b, c, p, q, k, x1, x2, x3]
    : [a, b, c, p, q, k, u, v, x3, x1, x2]
  ).map(String);
/** 인쇄된 조건으로 세 함수를 모두 늘어놓아 조건을 만족하는 것을 찾는다(하나여야 한다). */
function solveSlots(form: number, slots: readonly string[]) {
  const n = form + 3;
  const xs = upTo(n);
  const v = slots.map(natural);
  const [a, b, c, p, q, k] = v;
  const [u, w] = n === 4 ? [v[6], v[7]] : [0, 0];
  const [x1, x2, x3] = n === 3 ? v.slice(6) : [v[9], v[10], v[8]];
  for (const t of [a, b, c, p, q, x1, x2, x3, ...(n === 4 ? [u, w] : [])])
    need(xs.includes(t), "X 의 원소가 아니다");
  const g = (x: number) => x;
  const found: { f: number[]; hv: number }[] = [];
  for (const f of functions(xs, xs)) {
    if (!oneToOne(f)) continue;
    for (const hv of xs) {
      const F = (x: number) => f[x - 1];
      if (F(a) !== g(b) || g(b) !== hv) continue;
      if (F(p) + g(q) !== k) continue;
      if (n === 4 && !(F(u) < F(w))) continue;
      found.push({ f, hv });
    }
  }
  need(found.length === 1, `조건을 만족하는 함수가 ${found.length}가지`);
  const { f, hv } = found[0];
  return { f, hv, sum: f[x1 - 1] + x2 + hv, x1, x2, x3, c };
}
function solve(...args: A) {
  const [n] = args;
  return solveSlots(n - 3, slotsOf(...args));
}
/**
 * 항등함수와 상수함수를 바꾸어 읽은 풀이: g 를 상수함수, h 를 항등함수로 본다. h(c)=c 이므로 f(a)=g(b)=c 이고
 * g 의 값은 모두 c 이다. 그 읽기로 조건을 만족하는 일대일대응 f 가 하나일 때만 f(p) · f(x₁)을 낸다.
 */
function swapped(...args: A): { fp: number; fx1: number } | undefined {
  const [n, a, , c, p, , k, u, v, x1] = args;
  const xs = upTo(n);
  const found: number[][] = [];
  for (const f of functions(xs, xs)) {
    if (!oneToOne(f)) continue;
    const F = (x: number) => f[x - 1];
    if (F(a) !== c || F(p) + c !== k) continue;
    if (n === 4 && !(F(u) < F(v))) continue;
    found.push(f);
  }
  return found.length === 1
    ? { fp: found[0][p - 1], fx1: found[0][x1 - 1] }
    : undefined;
}
function wrongs(...args: A): Wrong[] {
  const [n, a, b, c, p, , k, u, v, x1, x2, x3] = args;
  const { f, sum } = solve(...args);
  const fx1 = f[x1 - 1];
  const out: Wrong[] = [];
  const add = (w: number, why: string) => {
    if (w === sum || out.some(([x]) => x === `$${w}$`)) return;
    out.push([`$${w}$`, why]);
  };
  const t = (hv: number, fv: number, gv: number) =>
    `${askSum(n, hv, fv, gv)}=${hv + fv + gv}`;
  add(
    sum - b + x3,
    `상수함수 $h$를 항등함수처럼 보아 $h(${x3})=${x3}$로 놓고 $${t(x3, fx1, x2)}$으로 더한 값이다.`,
  );
  add(
    sum - x2 + b,
    `$g(${b})=h(${c})$이므로 $g$의 함숫값도 모두 $${b}$${ira(b)} 보아 $g(${x2})=${b}$로 놓고 $${t(b, fx1, b)}$로 더한 값이다.`,
  );
  add(
    sum - b + c,
    `상수함수 $h$의 값을 $h(${c})$의 $${c}$로 보아 $h(${x3})=${c}$로 놓고 $${t(c, fx1, x2)}$로 더한 값이다.`,
  );
  add(
    sum - fx1 + x1,
    `일대일대응 $f$를 항등함수처럼 보아 $f(${x1})=${x1}$로 놓고 $${t(b, x1, x2)}$로 더한 값이다.`,
  );
  if (n === 4) {
    const other = f[(x1 === u ? v : u) - 1];
    add(
      sum - fx1 + other,
      `$f(${u})<f(${v})$를 거꾸로 놓아 $f(${x1})=${other}$로 보고 $${t(b, other, x2)}$로 더한 값이다.`,
    );
  }
  const sw = swapped(...args);
  if (sw)
    add(
      sw.fx1 + c + x3,
      `항등함수와 상수함수를 바꾸어 $g$를 상수함수, $h$를 항등함수로 보아 $h(${c})=${c}$에서 $f(${a})=${c}$, $g(x)=${c}$로 놓으면 $f(${p})=${k}-${c}=${sw.fp}$, $f(${x1})=${sw.fx1}$이 되어 $${t(x3, sw.fx1, c)}$로 더한 값이다.`,
    );
  return out;
}
const shown = pickFour<Wrong>;

function* candidates(): Generator<A> {
  for (const n of [3, 4]) {
    const xs = upTo(n);
    const list: A[] = [];
    for (const a of xs)
      for (const b of xs) {
        if (a === b) continue;
        for (const p of xs) {
          if (p === a) continue;
          for (const q of xs)
            for (const fp of xs) {
              if (fp === b) continue;
              const k = fp + q;
              const restEl = xs.filter((x) => x !== a && x !== p);
              const restVal = xs.filter((x) => x !== b && x !== fp);
              // n=4 이면 남은 두 원소의 대소를 정하는 (다). 남은 값을 놓는 두 가지 가운데 하나를 고른다.
              const orders: [number, number][] =
                n === 3
                  ? [[0, 0]]
                  : [
                      [restEl[0], restEl[1]],
                      [restEl[1], restEl[0]],
                    ];
              // 답에 닿지 않는 c, x₃ 은 하나로 정한다: c 는 a, b 가 아닌 가장 작은 원소, x₃ 은 b, c 가 아닌 가장 큰 원소.
              const c = xs.find((x) => x !== a && x !== b)!;
              const x3 = [...xs].reverse().find((x) => x !== b && x !== c)!;
              for (const [u, v] of orders)
                for (const x1 of restEl)
                  for (const x2 of xs) {
                    if (x2 === b) continue;
                    void restVal;
                    list.push([n, a, b, c, p, q, k, u, v, x1, x2, x3, 0]);
                  }
            }
        }
      }
    // 보일 넷의 차례는 정답 번호마다 하나만 낸다(`picksByMark`).
    for (const x of spread(list, `h2-0303-three-kinds-${n}`)) {
      let all: Wrong[] = [];
      let sum = 0;
      try {
        all = wrongs(...(x as A));
        sum = solve(...(x as A)).sum;
      } catch {
        continue;
      }
      for (const o of picksByMark(
        all.map(([w]) => shownValue(w)),
        sum,
      ))
        yield [...x.slice(0, 12), o] as A;
    }
  }
}

export const threeKinds = spec<A>({
  key: "one-to-one-identity-constant-values",
  format: "객관식",
  difficulty: "응용",
  title: "일대일대응 · 항등함수 · 상수함수를 함께 준 함숫값",
  ability: "understanding",
  plan: "항등함수 g 로 g(b)=b 를 쓰고, 상수함수 h 는 h(c)=b 이면 모든 원소에서 b 임을 쓰며, 일대일대응 f 는 정해진 값을 빼고 남은 값을 남은 원소에 하나씩 놓는다.",
  why: "항등함수는 g(x)=x, 상수함수는 한 원소의 함숫값이 모든 원소의 함숫값이고, 일대일대응은 함숫값이 서로 다르고 X 를 다 채우므로 남은 원소의 함숫값이 정해진다.",
  concepts: [4, 5, 2],
  pre: [VALUE],
  bundle: "뜻으로 계수",
  idle: {
    slots: IDLE,
    why: "h(c)의 c 와 h(x₃)의 x₃ 은 상수함수의 함숫값이 어느 원소에서나 같아 답을 바꾸지 않는다 — 이 유형이 묻는 판단이다.",
  },
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "X 는 {1, 2, 3} · {1, 2, 3, 4}, f(a)=g(b)=h(c)에서 a≠b, (나)의 f(p)는 b 가 아닌 값, 묻는 f(x₁)은 마지막에 정해지는 원소",
    when: "조건을 만족하는 세 함수가 하나뿐이다. 묻는 g(x₂) · h(x₃)의 x₂ · x₃ 과 h(c)의 c 는 b 가 아니어서 오해마다 값이 바뀐다. 여섯까지의 오해로 끝까지 계산한 값 가운데 서로 다르고 정답과 다른 것이 넷 이상이고, 보일 넷은 그 가운데에서 고른다. 발문의 수를 바꾸면(c, x₃ 을 빼고) 답이 바뀌거나 조건이 성립하지 않는다.",
    branch: "원소가 셋 / 넷",
    load: "답 12 이하",
    each: candidates,
    test: (...args) => {
      const [n, , , , , , , , , x1, , , o] = args;
      let s;
      try {
        s = solve(...args);
      } catch {
        return "조건을 만족하는 함수가 하나가 아님";
      }
      const all = wrongs(...args);
      if (s.f[x1 - 1] === x1) return "f(x1)=x1";
      if (shown(all, o).length < 4) return "오답이 모자라거나 고를 차례가 없음";
      // c 와 x₃(idle)을 뺀 칸을 하나씩 바꾸어 답과 f(x₁)이 그대로면 그 칸이 답에 닿지 않는다.
      const slots = slotsOf(...args);
      const idle = new Set(IDLE);
      const base = `${s.sum}|${s.f[x1 - 1]}`;
      for (const [i, t] of slots.entries()) {
        if (idle.has(i)) continue;
        const next = slots.map((x, j) => (j === i ? String(Number(t) + 1) : x));
        try {
          const r = solveSlots(n - 3, next);
          if (`${r.sum}|${r.f[r.x1 - 1]}` === base)
            return "바꾸어도 답이 같은 칸";
        } catch {
          /* 조건이 서지 않으면 거절된 변조다. */
        }
      }
      return false;
    },
    audit: (...args) => {
      const [n, , b, c, , , , u, v, x1, x2, x3, o] = args;
      const { f, hv, sum } = solve(...args);
      if (hv !== b) return "h 의 값이 b 가 아님";
      const fx1 = f[x1 - 1];
      // 오해마다 묻는 식의 한 항만 바꾸어 다시 더한다. 바꾸어 읽은 풀이는 그 읽기로 f 를 다시 찾는다.
      const sw = swapped(...args);
      const want = new Set(
        [
          fx1 + x2 + x3,
          fx1 + b + b,
          fx1 + x2 + c,
          x1 + x2 + b,
          ...(n === 4 ? [f[(x1 === u ? v : u) - 1] + x2 + b] : []),
          ...(sw ? [sw.fx1 + c + x3] : []),
        ].map((w) => `$${w}$`),
      );
      for (const [w] of shown(wrongs(...args), o)) {
        if (!want.has(String(w))) return `오답 ${w} 가 어느 오해의 값과도 다름`;
        if (w === `$${sum}$`) return "오답이 정답과 같음";
      }
      return false;
    },
    twin: (...args) => args.slice(0, 12).join("|"),
    // f 의 정의역 원소 a, p, u, v, x₁ 은 이름일 뿐이다 — 바꿔 불러도 같은 문항이다(HC20303 검토 앞-1: 43 과 45).
    // 그래서 열쇠에는 f 의 값과 g 의 원소(b, q, k, x₂)와, x₁ 이 (다)의 작은 쪽인지 큰 쪽인지만 둔다. 답에 닿지 않는
    // h 의 인자 c, x₃ 도 뺀다. X 를 x → n+1−x 로 뒤집으면 (나)의 합은 2(n+1)−k, (다)의 대소는 거꾸로 된다.
    same: (n, _a, b, _c, _p, q, k, u, _v, x1, x2) => {
      const r = (x: number) => n + 1 - x;
      const side = n === 3 ? 0 : x1 === u ? 1 : 2;
      const one = [b, q, k, x2, side].join(",");
      const two = [r(b), r(q), 2 * (n + 1) - k, r(x2), side && 3 - side].join(
        ",",
      );
      return [`h2f3:three:${n}|${one < two ? one : two}`];
    },
    count: 10,
    // 묶음 «뜻으로 계수»에 더하는 판단: 일대일대응은 정해진 값을 뺀 남은 값을 남은 원소에 놓는다. 빼고 f 를
    // 항등함수처럼 보면 f(x₁)=x₁ 로 더한다(test 가 f(x₁)≠x₁ 을 지킨다).
    drop: (...args) => {
      const { f, sum } = solve(...args);
      const x1 = args[9];
      return `$${sum - f[x1 - 1] + x1}$`;
    },
  },
  make(...args) {
    const [n, a, b, c, p, q, k, u, v, x1, x2, x3, o] = args;
    const { f, sum } = solve(...args);
    const F = (x: number) => f[x - 1];
    const xs = upTo(n);
    const restEl = xs.filter((x) => x !== a && x !== p);
    const restVal = restEl.map(F).sort((s, t) => s - t);
    const last =
      n === 3
        ? `$f$는 일대일대응이므로 함숫값은 서로 다르고 $X$의 원소를 모두 가진다. 남은 원소 $${restEl[0]}$의 함숫값은 남은 값 $${restVal[0]}$이므로 $f(${restEl[0]})=${restVal[0]}$이다.`
        : `$f$는 일대일대응이므로 함숫값은 서로 다르고 $X$의 원소를 모두 가진다. 남은 원소 $${restEl[0]}$, $${restEl[1]}$의 함숫값은 남은 값 $${restVal[0]}$, $${restVal[1]}$이고, $f(${u})<f(${v})$이므로 $f(${u})=${restVal[0]}$, $f(${v})=${restVal[1]}$이다.`;
    return {
      branch: n === 3 ? "원소가 셋" : "원소가 넷",
      form: n - 3,
      slots: slotsOf(...args),
      answer: `$${sum}$`,
      steps: [
        `$g$는 항등함수이므로 $g(${b})=${b}$이다. $f(${a})=g(${b})=h(${c})$에서 $f(${a})=${b}$, $h(${c})=${b}$이고, $h$는 상수함수이므로 $X$의 모든 원소 $x$에 대하여 $h(x)=${b}$이다.`,
        `$f(${p})+g(${q})=${k}$에서 $g(${q})=${q}$이므로 $f(${p})=${k}-${q}=${F(p)}$이다.`,
        last,
        n === 3
          ? `따라서 $f(${x1})+g(${x2})+h(${x3})=${askSum(n, b, F(x1), x2)}=${sum}$이다.`
          : `따라서 $h(${x3})+f(${x1})+g(${x2})=${askSum(n, b, F(x1), x2)}=${sum}$이다.`,
      ],
      wrong: shown(wrongs(...args), o),
    };
  },
  check(slots, form, choices) {
    // 인쇄된 조건으로 일대일대응 f · 항등함수 g · 상수함수 h 를 모두 늘어놓아 하나뿐인 것을 찾아 묻는 값을 더한다.
    const { f, hv, sum, x1 } = solveSlots(form, slots.map(String));
    const ans = `$${sum}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return res(ans, [eq(`f(${x1})`, num(f[x1 - 1])), num(hv)]);
  },
});
