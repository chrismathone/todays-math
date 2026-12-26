/**
 * HC20205 A4 — U={p, q, a²+sa} 의 부분집합 A={q, a+t} 에서 Aᶜ={p} 일 때 모든 실수 a 의 값의 합(응용 단답형 · 묶음 LC).
 * Aᶜ={p} 이면 p∉A 이고 U 의 나머지 원소 a²+sa 는 A 에 속한다. 또 A⊂U 이므로 a+t 는 U 의 원소 — 곧 a²+sa=a+t 이거나
 * (a²+sa=q 이면) a+t=q 이다. 이차방정식의 두 근 가운데 a²+sa=p 가 되는 근은 U={p, q} · Aᶜ=∅ 가 되어 버린다.
 *
 * 두 근 r₁, r₂ 는 0 이 아닌 정수(s=1−r₁−r₂ · t=−r₁r₂), p=버리는 근+t. 같은 문항: 남는 근 · 버리는 근이 같은 것.
 * 흔한 잘못: 버리지 않음(합 1−s) — 정답과 다르다. 발문의 수 하나를 1 키우면 합이 달라지는 조건만 둔다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { rosterTex, signed } from "./sets";

/** [남는 근, 버리는 근, q] */
type A = [number, number, number];
const EPS = 1e-9;
/** 실수의 모임 — 가까운 수는 하나로 */
const setOf = (xs: number[]) =>
  xs.filter((x, i) => xs.findIndex((y) => Math.abs(x - y) < EPS) === i);
const has = (xs: number[], v: number) => xs.some((x) => Math.abs(x - v) < EPS);
const roots = (b: number, c: number) => {
  const D = b * b - 4 * c;
  return D < 0 ? [] : setOf([(-b - Math.sqrt(D)) / 2, (-b + Math.sqrt(D)) / 2]);
};
/**
 * 발문의 여섯 수 [U 의 둘(p, q), a 의 계수 s, A 의 수 q', 더하는 수 t, Aᶜ 의 원소 p'] 에서 조건을 만족시키는 실수 a 를
 * 모두 찾는다. a 의 후보는 두 원소가 같아지는 등식들의 해뿐이다(그 밖의 a 에서는 U 의 원소 셋이 모두 다르고 a+t 가 U 에
 * 들지 않는다).
 */
export function solveA4([p, q, s, q2, t, p2]: readonly number[]) {
  const cand = setOf([
    p - t,
    q - t,
    q2 - t,
    p2 - t,
    ...roots(s - 1, -t),
    ...[p, q, q2, p2].flatMap((v) => roots(s, -v)),
  ]);
  return cand.filter((a) => {
    const U = setOf([p, q, a * a + s * a]);
    const A = setOf([q2, a + t]);
    if (!A.every((x) => has(U, x))) return false;
    const C = U.filter((x) => !has(A, x));
    return C.length === 1 && Math.abs(C[0] - p2) < EPS;
  });
}
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export function partsA4(ok: number, rej: number, q: number) {
  const [s, t] = [1 - ok - rej, -ok * rej];
  const p = rej + t;
  const six = [p, q, s, q, t, p];
  const sol = solveA4(six);
  return { s, t, p, six, sol, value: sumOf(sol) };
}

export const complementGivenLetter = spec<A>({
  key: "complement-given-letter",
  format: "단답형",
  difficulty: "응용",
  title: "여집합이 주어질 때 전체집합의 문자",
  ability: "reasoning",
  plan: "Aᶜ 에 들지 않는 U 의 원소는 A 에 속하고, A 의 원소는 U 에 속함을 써서 a 의 후보를 구한 뒤 되넣어 확인한다.",
  why: "여집합은 전체집합 안에서 정해진다 — A 의 원소 a+t 도 U 안에 있어야 하고, 되넣으면 U 가 줄어 Aᶜ 가 달라질 수 있다.",
  concepts: [1, 2, 8],
  pre: [],
  bundle: "LC",
  signed: true,
  prompt:
    "전체집합 $U=\\{@, @, a^2+@a\\}$의 부분집합 $A=\\{@, a+@\\}$에 대하여 $A^{C}=\\{@\\}$일 때, 모든 실수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain: "두 근은 −5 ~ 6 의 0 이 아닌 정수, q 는 1 ~ 12, p 는 1 ~ 15",
    when: "버리는 근이 있고 남는 a 가 하나 · s, t 가 0 이 아님 · 수 하나를 1 키우면 합이 달라진다.",
    branch: "버리는 근이 작은 쪽 / 큰 쪽",
    load: "후보 셋",
    each: () => {
      const out: A[] = [];
      for (let ok = -5; ok <= 6; ok += 1)
        for (let rej = -5; rej <= 6; rej += 1)
          for (let q = 1; q <= 12; q += 1)
            if (ok && rej && ok !== rej) out.push([ok, rej, q]);
      const key = ([a, b, c]: A) => (a * 7 + b * 11 + c * 5 + 100) % 23;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (ok, rej, q) => {
      const t = partsA4(ok, rej, q);
      if (!t.s || !t.t || t.s === 1) return "계수가 0";
      if (t.p < 1 || t.p > 15 || t.p === q) return "p 의 자리";
      if (t.sol.length !== 1 || Math.abs(t.sol[0] - ok) > EPS)
        return "남는 a 가 하나가 아님";
      if (ok + t.t === q) return "원소가 겹침";
      if (t.value === ok + rej) return "버리지 않아도 같음";
      const up = (v: number) => (v < 0 ? v - 1 : v + 1);
      if (
        t.six.some(
          (_, i) =>
            Math.abs(
              sumOf(solveA4(t.six.map((x, j) => (i === j ? up(x) : x)))) -
                t.value,
            ) < EPS,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    // fix205a 8: 두 근이 같으면(남는 근과 버리는 근이 맞바뀌어도) 같은 이차식이므로 같은 문항이다.
    twin: (ok, rej) => `${Math.min(ok, rej)}:${Math.max(ok, rej)}`,
    same: (ok, rej) => [`A4:${Math.min(ok, rej)}:${Math.max(ok, rej)}`],
    // 묶음 LC 의 바탕(후보 구하기)만 하고 되넣어 버리지 않은 답
    drop: (ok, rej) => ok + rej,
  },
  make(ok, rej, q) {
    const t = partsA4(ok, rej, q);
    const [lo, hi] = [Math.min(ok, rej), Math.max(ok, rej)];
    const f = `a^2${signed(t.s)}a`.replace(/([+-])1a/, "$1a");
    const x = q - t.t;
    return {
      branch: rej < ok ? "버리는 근이 작은 쪽" : "버리는 근이 큰 쪽",
      slots: t.six,
      answer: `$${t.value}$`,
      steps: [
        `$A^{C}=\\{${t.p}\\}$이므로 $${t.p}\\notin A$이고, $U$의 나머지 원소 $${q}$, $${f}$은 $A$에 속한다. 또 $A\\subset U$이므로 $a${signed(t.t)}$는 $U$의 원소이다.`,
        `$${f}=${q}$이면 $U$의 원소는 $${t.p}$, $${q}$뿐이므로 $a${signed(t.t)}=${q}$, 곧 $a=${x}$이다. 그런데 $a=${x}$이면 $${f}=${x * x + t.s * x}$이므로 맞지 않는다.`,
        `$${f}=a${signed(t.t)}$이면 $a^2${signed(t.s - 1)}a${signed(-t.t)}=0$에서 $(a${signed(-lo)})(a${signed(-hi)})=0$이므로 $a=${lo}$ 또는 $a=${hi}$이다.`,
        `$a=${rej}$이면 $${f}=${t.p}$이므로 $U=${rosterTex([t.p, q])}$, $A=${rosterTex([q, t.p])}$이고 $A^{C}=\\varnothing$이므로 맞지 않는다. $a=${ok}$이면 $U=${rosterTex([t.p, q, ok + t.t])}$, $A=${rosterTex([q, ok + t.t])}$이므로 $A^{C}=\\{${t.p}\\}$이다.`,
        `따라서 $a=${ok}$이고, 구하는 합은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 6);
    const sol = solveA4(v);
    const total = sumOf(sol);
    need(Math.abs(total - Math.round(total)) < EPS, "합이 정수가 아니다");
    return res(Math.round(total));
  },
});
