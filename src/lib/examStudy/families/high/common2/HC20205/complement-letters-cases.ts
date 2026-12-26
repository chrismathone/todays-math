/**
 * HC20205 M2 — U={p₁, p₂, p₃, p₄} 의 부분집합 A={c, a+u, a²+v} 에서 Aᶜ={p₄} 일 때 모든 실수 a 의 값의 합(심화중 서술형 ·
 * 묶음 LC).
 *
 * 판단 둘 이상(심화중): ① Aᶜ={p₄} 이면 A=U−{p₄} — A 의 원소는 셋이고 U 안에 있다 ② a+u 가 U 의 어느 원소인지로 갈래 —
 * c 이면 A 의 원소가 둘 이하로 줄고, p₄ 이면 p₄∈A 라 맞지 않으므로 남은 둘 ③ 갈래마다 되넣어 a²+v 가 남은 원소인지 확인 —
 * U 밖이면 A⊄U, U 안의 다른 원소이면 A 가 겹치거나 p₄ 를 품어 Aᶜ 가 달라진다(버리는 까닭이 문항마다 갈린다).
 * 같은 문항: 두 갈래의 a 와 버리는 까닭이 같은 것. 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다.
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { listMath, minus, norm, rosterTex, signed } from "./sets";

/** [남는 a, 버리는 갈래의 원소 자리(0 · 1), u, v, c, p₄] — U 의 나머지 둘은 남는 a 로 만든다 */
type A = [number, number, number, number, number, number];
const EPS = 1e-9;
const setOf = (xs: number[]) =>
  xs.filter((x, i) => xs.findIndex((y) => Math.abs(x - y) < EPS) === i);
const has = (xs: number[], v: number) => xs.some((x) => Math.abs(x - v) < EPS);
const sqrts = (c: number) =>
  c < 0 ? [] : setOf([-Math.sqrt(c), Math.sqrt(c)]);
/**
 * 발문의 여덟 수 [U 의 넷, A 의 상수 c, u, v, Aᶜ 의 원소] 로 조건을 만족시키는 실수 a 를 모두 찾는다. a 의 후보는 원소끼리
 * 같아지는 등식의 해뿐이다(그 밖의 a 에서는 a+u 가 U 에 들지 않는다).
 */
export function solveM2(v8: readonly number[]) {
  const [U, [c, u, v, q]] = [v8.slice(0, 4), v8.slice(4)];
  const consts = [...U, c, q];
  const cand = setOf([
    ...consts.map((k) => k - u),
    ...consts.flatMap((k) => sqrts(k - v)),
    ...[
      (1 - Math.sqrt(1 - 4 * (v - u))) / 2,
      (1 + Math.sqrt(1 - 4 * (v - u))) / 2,
    ].filter(Number.isFinite),
  ]);
  return cand.filter((a) => {
    const uu = setOf(U);
    const A = setOf([c, a + u, a * a + v]);
    if (!A.every((x) => has(uu, x))) return false;
    const C = uu.filter((x) => !has(A, x));
    return C.length === 1 && Math.abs(C[0] - q) < EPS;
  });
}
export function partsM2(
  ok: number,
  side: number,
  u: number,
  v: number,
  c: number,
  q: number,
) {
  // 남는 a 에서 a+u · a²+v 가 U 의 두 원소가 된다
  const [x, y] = [ok + u, ok * ok + v];
  const U = norm([c, x, y, q]);
  const rest = minus(U, [c, q]);
  const eight = [...U, c, u, v, q];
  const sol = solveM2(eight);
  const [c1, c2] = [rest[0] - u, rest[1] - u];
  const bad = ok === c1 ? c2 : c1;
  const badSq = bad * bad + v;
  const why = !U.includes(badSq)
    ? "U 밖"
    : badSq === c || badSq === bad + u
      ? "겹침"
      : "Aᶜ 달라짐";
  return {
    x,
    y,
    U,
    rest,
    eight,
    sol,
    c1,
    c2,
    bad,
    badSq,
    why,
    side,
    value: sol.reduce((s, t) => s + t, 0),
  };
}
export function errorsM2(
  ok: number,
  side: number,
  u: number,
  v: number,
  c: number,
  q: number,
) {
  const t = partsM2(ok, side, u, v, c, q);
  const okA = (a: number) => solveM2(t.eight).includes(a);
  // fix205a 2: 기준 2 의 실수는 맞는 값이 나오는 갈래(a+u=p)에서 a=p+u 로 푼 것 — 다른 갈래는 바르게 풀고 되넣는다.
  // 그 실수를 끝까지 적용한 답이다(남는 값이 없으면 null — «맞는 값이 없다»).
  const pOk = ok + u;
  const signed_ = [pOk + u, t.bad].filter(okA);
  return {
    pOk,
    sign: signed_.length ? signed_.reduce((s, w) => s + w, 0) : null,
    // 기준 3: U 밖 · 겹침을 보지 않고 두 값을 더함
    keep: t.c1 + t.c2,
    // 기준 4: a 대신 a+u 의 값을 답으로
    shift: t.value + u,
    // 기준 1: a+u=p₄ 갈래도 남김
    withQ: t.value + (q - u),
  };
}

export const complementLettersCases = spec<A>({
  key: "complement-letters-cases",
  format: "서술형",
  difficulty: "심화중",
  title: "여집합이 주어질 때 원소의 대응으로 나눈 문자의 값",
  ability: "reasoning",
  plan: "Aᶜ={p₄} 에서 A=U−{p₄} 를 구하고, a+u 가 U 의 어느 원소인지로 나눈 뒤 a²+v 를 되넣어 U 밖 · 겹침인 값을 버린다.",
  why: "여집합이 주어지면 A 가 정해지고, 문자로 쓴 원소는 U 안의 남은 원소여야 한다 — 되넣으면 다른 원소가 U 밖으로 나가거나 겹친다.",
  concepts: [2, 8],
  pre: [],
  bundle: "LC",
  signed: true,
  prompt:
    "전체집합 $U=\\{@, @, @, @\\}$의 부분집합 $A=\\{@, a+@, a^2+@\\}$에 대하여 $A^{C}=\\{@\\}$일 때, 모든 실수 $a$의 값의 합을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "남는 a 는 −4 ~ 4 의 0 이 아닌 정수, u · v 는 −4 ~ 4 의 0 이 아닌 수, U 의 원소는 1 ~ 20",
    when: "남는 값이 하나 · 흔한 오류가 모두 정답과 다름 · 수 하나를 1 키우면 합이 달라진다.",
    branch: "버리는 까닭이 U 밖 / 겹침 · Aᶜ 달라짐",
    load: "갈래 둘",
    each: () => {
      const out: A[] = [];
      const nz = (lo: number, hi: number) =>
        [...Array(hi - lo + 1)].map((_, i) => lo + i).filter((x) => x !== 0);
      for (const ok of nz(-4, 4))
        for (const u of nz(-4, 4))
          for (const v of nz(-4, 4))
            for (let c = 1; c <= 20; c += 1)
              for (let q = 1; q <= 20; q += 1) out.push([ok, 0, u, v, c, q]);
      const key = ([ok, , u, v, c, q]: A) =>
        (ok * 7 + u * 11 + v * 5 + c * 3 + q * 13 + 400) % 31;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (ok, side, u, v, c, q) => {
      const t = partsM2(ok, side, u, v, c, q);
      if (
        new Set([c, t.x, t.y, q]).size !== 4 ||
        t.U.some((w) => w < 1 || w > 20)
      )
        return "U 의 꼴";
      if (t.sol.length !== 1 || t.sol[0] !== ok) return "남는 값이 하나가 아님";
      if (t.value === 0 || Math.abs(t.badSq) > 40) return "합이 0 · 수가 큼";
      const e = errorsM2(ok, side, u, v, c, q);
      if ([e.sign, e.keep, e.shift, e.withQ].includes(t.value))
        return "오류가 정답과 같음";
      const up = (x: number) => (x < 0 ? x - 1 : x + 1);
      const sumOf = (xs: number[]) => xs.reduce((s, w) => s + w, 0);
      if (
        t.eight.some(
          (_, i) =>
            Math.abs(
              sumOf(solveM2(t.eight.map((x, j) => (i === j ? up(x) : x)))) -
                t.value,
            ) < EPS,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (ok, side, u, v, c, q) => {
      const t = partsM2(ok, side, u, v, c, q);
      return `${t.c1}:${t.c2}:${t.why}`;
    },
    same: (ok, side, u, v, c, q) => {
      const t = partsM2(ok, side, u, v, c, q);
      return [`M2:${t.c1}:${t.c2}`];
    },
    // 묶음 LC 의 바탕(후보 구하기)만 하고 U 밖 · 겹침을 버리지 않은 답
    drop: (ok, side, u, v, c, q) => errorsM2(ok, side, u, v, c, q).keep,
    audit: (ok, side, u, v, c, q) => {
      const t = partsM2(ok, side, u, v, c, q);
      const e = errorsM2(ok, side, u, v, c, q);
      return (
        [e.keep, e.sign, e.shift].includes(t.value) &&
        "기준의 흔한 오류가 정답과 같다"
      );
    },
  },
  make(ok, side, u, v, c, q) {
    const t = partsM2(ok, side, u, v, c, q);
    const e = errorsM2(ok, side, u, v, c, q);
    const [r1, r2] = t.rest;
    const badA = norm([c, t.bad + u, t.badSq]);
    const reason =
      t.why === "U 밖"
        ? `$${t.badSq}\\notin U$이다`
        : `$A=${rosterTex(badA)}$, $A^{C}=${rosterTex(minus(t.U, badA))}$이다`;
    // 재검토(HC20205b) 7: 볼 증거에 버린 값에서 어긋나는 원소 하나를 적는다
    const badAc = minus(t.U, badA);
    const other = badAc.find((x) => x !== q);
    const badPiece =
      t.why === "U 밖"
        ? `$${t.badSq}\\notin U$`
        : other !== undefined
          ? `$${other}\\notin A$`
          : `$${q}\\in A$`;
    return {
      branch:
        t.why === "U 밖"
          ? "버리는 까닭이 U 밖"
          : "버리는 까닭이 겹침 · Aᶜ 달라짐",
      slots: t.eight,
      answer: `$${t.value}$`,
      steps: [
        `$A^{C}=\\{${q}\\}$이므로 $A$는 $U$에서 $${q}$를 뺀 집합이다.`,
        [
          `$A$의 원소는 ${listMath(norm([c, r1, r2]))}이다.`,
          "",
          "$U$의 원소 가운데 $A^{C}$에 없는 것을 모아도 된다.",
          `$${q}$도 $A$에 넣었다.`,
          undefined,
          { points: 1, evidence: `$A=${rosterTex([c, r1, r2])}$` },
        ],
        `$a${signed(u)}=${c}$이면 $A$의 원소가 둘 이하이고, $a${signed(u)}=${q}$이면 $${q}\\in A$이므로 $a${signed(u)}$는 $${r1}$ 또는 $${r2}$이다.`,
        [
          // fix205a 14 · 15: 만점 문장에 갈래를 적고, a² 이 든 원소부터 견주는 풀이도 받는다.
          `$a${signed(u)}=${r1}$이면 $a=${t.c1}$이고, $a${signed(u)}=${r2}$이면 $a=${t.c2}$이다.`,
          "한 갈래의 값만 구했다.",
          `$a^2${signed(v)}$이 $U$의 어느 원소인지부터 나누어 구한 후보를 $a${signed(u)}$로 걸러도 만점이다.`,
          `$a${signed(u)}=${e.pOk}$을 $a=${e.pOk + u}$로 풀었다(${e.sign === null ? "맞는 값이 없다" : `답 $${e.sign}$`}).`,
          undefined,
          { points: 2, evidence: `$a=${t.c1}$ · $a=${t.c2}$` },
        ],
        `$a=${ok}$이면 $a^2${signed(v)}=${t.y}$이므로 $A=${rosterTex(norm([c, r1, r2]))}$이다.`,
        [
          // fix205a 14: 버리는 값에서 어느 원소가 어긋나는지 만점 문장에 적는다.
          `$a=${t.bad}$이면 $a^2${signed(v)}=${t.badSq}$이므로 ${reason}. 되넣어 맞는 값은 $a=${ok}$뿐이다.`,
          "한 값만 되넣어 확인했다.",
          "구한 값마다 $A$를 나열해 견주어도 된다.",
          `되넣지 않고 두 값을 더했다(답 $${e.keep}$).`,
          undefined,
          {
            points: 2,
            evidence: `$a=${t.bad}$일 때 ${badPiece} · 남는 값 $a=${ok}$`,
          },
        ],
        [
          `구하는 합은 $${t.value}$이다.`,
          "",
          "남는 값을 더하면 된다.",
          `$a${signed(u)}$의 값을 답으로 썼다(답 $${e.shift}$).`,
          undefined,
          // fix205a 13: 합의 값 실수는 답의 기준에서만 깎는다.
          {
            points: 1,
            evidence: `남는 값을 더한 식 — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `따라서 모든 실수 $a$의 값의 합은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 8);
    const [c, u, q] = [v[4], v[5], v[7]];
    const a = minus(v.slice(0, 4), [q]);
    const rest = minus(a, [c]);
    need(rest.length === 2);
    const sol = solveM2(v);
    const value = sol.reduce((s, x) => s + x, 0);
    // 채점 줄마다: A / 두 갈래의 a / 남는 a / 합
    return res(
      value,
      a,
      rest.map((r) => r - u),
      sol.length ? sol : [E(`a${signed(u)}`)],
      [value],
    );
  },
});
