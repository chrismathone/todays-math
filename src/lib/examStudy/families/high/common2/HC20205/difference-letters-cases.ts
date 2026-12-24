/**
 * HC20205 H4 — A={k, a+u, a²+v}, B={m₁, m₂, a+w} 에서 A−B={k} 일 때 모든 실수 a 의 값의 합(심화하 서술형 · 묶음 LD).
 *
 * 판단 둘 이상(심화하): ① A−B={k} 이면 k∉B 이고 a+u, a²+v 는 B 에 속한다 ② a+u 가 B 의 어느 원소와 같은지로 갈래 —
 * a+u≠a+w 이므로 m₁ 또는 m₂(그리고 a+u=k 로 A 의 원소가 겹치는 갈래는 따로 본다) ③ 갈래마다 되넣어 a²+v 가 B 에
 * 드는지 · a+w 가 k 가 되지 않는지 확인 — a²+v 가 B 밖이면 A−B 가 커져 버린다.
 * 같은 문항: 두 갈래의 a 의 값이 같은 것. 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { minus, norm, rosterTex, signed } from "./sets";

/** [k, u, v, m₁, m₂, w] */
type A = [number, number, number, number, number, number];
/** 발문의 일곱 수 [A 의 상수 k, u, v, B 의 상수 m₁, m₂, w, A−B 의 원소] 로 정의대로 찾은 a 의 목록 */
export function solveH4([k, u, v, m1, m2, w, k2]: readonly number[]) {
  // a+u 가 B 의 원소이거나 A 의 다른 원소와 같아야 하므로 a 의 후보는 아래뿐이다(a+u=a+w 는 u≠w 이면 없음)
  const cand = norm([m1 - u, m2 - u, k - u]);
  if (u === w) return [];
  return cand.filter((a) => {
    const A = norm([k, a + u, a * a + v]);
    const B = norm([m1, m2, a + w]);
    const d = minus(A, B);
    return d.length === 1 && d[0] === k2;
  });
}
export function partsH4(
  k: number,
  u: number,
  v: number,
  m1: number,
  m2: number,
  w: number,
) {
  const seven = [k, u, v, m1, m2, w, k];
  const sol = solveH4(seven);
  const [c1, c2] = [m1 - u, m2 - u];
  return { seven, sol, c1, c2, value: sol.reduce((s, x) => s + x, 0) };
}
export function errorsH4(
  k: number,
  u: number,
  v: number,
  m1: number,
  m2: number,
  w: number,
) {
  const t = partsH4(k, u, v, m1, m2, w);
  const ok = (a: number) => {
    const d = minus(norm([k, a + u, a * a + v]), norm([m1, m2, a + w]));
    return d.length === 1 && d[0] === k;
  };
  // fix205a 2: 기준 2 의 실수는 맞는 값이 나오는 갈래(a+u=m)에서 a=m+u 로 푼 것 — 다른 갈래는 바르게 풀고 되넣는다.
  // 그 실수를 끝까지 적용한 답이다(남는 값이 없으면 null — «맞는 값이 없다»).
  const mOk = t.sol[0] === t.c1 ? m1 : m2;
  const other = t.sol[0] === t.c1 ? t.c2 : t.c1;
  const signed_ = [mOk + u, other].filter(ok);
  return {
    mOk,
    sign: signed_.length ? signed_.reduce((s, x) => s + x, 0) : null,
    // 기준 3: 되넣지 않음
    keep: t.c1 + t.c2,
    // 기준 4: a 대신 a+u 의 값을 답으로
    shift: t.value + u,
  };
}

export const differenceLettersCases = spec<A>({
  key: "difference-letters-cases",
  format: "서술형",
  difficulty: "심화하",
  title: "차집합이 주어질 때 원소의 대응으로 나눈 문자의 값",
  ability: "reasoning",
  plan: "A−B={k} 에서 A 의 나머지 원소가 B 에 속함을 쓰고, a+u 가 B 의 어느 원소와 같은지로 나누어 a 를 구한 뒤 되넣어 확인한다.",
  why: "차집합이 주어지면 나머지 원소가 B 의 어느 원소와 같은지 갈래를 나누고, 구한 값을 되넣으면 다른 원소가 B 밖으로 나가 차집합이 커질 수 있다.",
  concepts: [3, 8],
  pre: [],
  bundle: "LD",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, a+@, a^2+@\\}$, $B=\\{@, @, a+@\\}$에 대하여 $A-B=\\{@\\}$일 때, 모든 실수 $a$의 값의 합을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "k, m₁ < m₂ 는 1 ~ 12, u · w 는 −3 ~ 4 의 0 이 아닌 서로 다른 수, v 는 −3 ~ 3 의 0 이 아닌 수",
    when: "두 갈래 가운데 하나만 남음 · 흔한 오류가 모두 정답과 다름 · 수 하나를 1 키우면 합이 달라진다.",
    branch: "남는 갈래가 m₁ / m₂",
    load: "후보 셋",
    each: () => {
      const out: A[] = [];
      const nz = (lo: number, hi: number) =>
        [...Array(hi - lo + 1)].map((_, i) => lo + i).filter((x) => x !== 0);
      for (let k = 1; k <= 12; k += 1)
        for (let m1 = 1; m1 <= 12; m1 += 1)
          for (let m2 = m1 + 1; m2 <= 12; m2 += 1) {
            if (k === m1 || k === m2) continue;
            for (const u of nz(-3, 4))
              for (const v of nz(-3, 3))
                for (const w of nz(-3, 4))
                  if (u !== w) out.push([k, u, v, m1, m2, w]);
          }
      const key = ([k, u, v, m1, m2, w]: A) =>
        (k * 7 + u * 11 + v * 5 + m1 * 3 + m2 * 13 + w * 17 + 400) % 29;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (k, u, v, m1, m2, w) => {
      const t = partsH4(k, u, v, m1, m2, w);
      if (t.sol.length !== 1 || ![t.c1, t.c2].includes(t.sol[0]))
        return "남는 값이 하나가 아님";
      if (t.value === 0) return "합이 0";
      // 남는 a 에서 A 의 세 원소가 서로 다르고 a²+v 가 B 에 든다(«a²+v∈B» 라는 줄이 참이도록)
      const a = t.sol[0];
      if (
        new Set([k, a + u, a * a + v]).size !== 3 ||
        ![m1, m2, a + w].includes(a * a + v)
      )
        return "원소가 겹침";
      const e = errorsH4(k, u, v, m1, m2, w);
      if ([e.sign, e.keep, e.shift].includes(t.value))
        return "오류가 정답과 같음";
      const up = (x: number) => (x < 0 ? x - 1 : x + 1);
      if (
        t.seven.some(
          (_, i) =>
            solveH4(t.seven.map((x, j) => (i === j ? up(x) : x))).reduce(
              (s, x) => s + x,
              0,
            ) === t.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (k, u, v, m1, m2, w) => {
      const t = partsH4(k, u, v, m1, m2, w);
      return `${t.c1}:${t.c2}`;
    },
    same: (k, u, v, m1, m2, w) => {
      const t = partsH4(k, u, v, m1, m2, w);
      return [`H4:${t.c1}:${t.c2}`];
    },
    // 묶음 LD 의 바탕(후보 구하기)만 하고 되넣어 버리지 않은 답
    drop: (k, u, v, m1, m2, w) => errorsH4(k, u, v, m1, m2, w).keep,
    audit: (k, u, v, m1, m2, w) => {
      const t = partsH4(k, u, v, m1, m2, w);
      return (
        errorsH4(k, u, v, m1, m2, w).keep === t.value &&
        "되넣지 않은 오류가 정답과 같다"
      );
    },
  },
  make(k, u, v, m1, m2, w) {
    const t = partsH4(k, u, v, m1, m2, w);
    const e = errorsH4(k, u, v, m1, m2, w);
    const ok = t.sol[0];
    const bad = ok === t.c1 ? t.c2 : t.c1;
    const z = k - u;
    const sqOf = (a: number) => a * a + v;
    const show = (a: number) => {
      const A = norm([k, a + u, sqOf(a)]);
      const B = norm([m1, m2, a + w]);
      return { A, B, d: minus(A, B) };
    };
    const [s1, s2] = [show(ok), show(bad)];
    const zs = show(z);
    const extra = s2.d.filter((x) => x !== k);
    // 재검토(HC20205b) 7: 볼 증거에 버린 값에서 어긋나는 원소 하나를 적는다
    const badPiece = extra.length ? `$${extra[0]}\\notin B$` : `$${k}\\in B$`;
    const badWhy = extra.length
      ? `${extra.map((x) => (x === sqOf(bad) ? `$a^2${signed(v)}=${x}$` : x === bad + u ? `$a${signed(u)}=${x}$` : `$${x}$`)).join(", ")}가 $B$에 속하지 않아 `
      : `$a${signed(w)}=${k}$가 되어 $${k}\\in B$이므로 `;
    return {
      branch: ok === t.c1 ? "남는 갈래가 m₁" : "남는 갈래가 m₂",
      slots: t.seven,
      answer: `$${t.value}$`,
      steps: [
        `$A-B=\\{${k}\\}$이므로 $A$의 원소 가운데 $${k}$만 $B$에 속하지 않는다.`,
        [
          `$${k}\\notin B$이고, $a${signed(u)}$, $a^2${signed(v)}$은 $B$의 원소이다.`,
          "두 원소 가운데 하나만 $B$에 속한다고 보았다.",
          "같은 뜻을 말로 써도 된다.",
          `$${k}$도 $B$에 속한다고 보았다.`,
          undefined,
          {
            points: 2,
            evidence: `$a${signed(u)}\\in B$ · $a^2${signed(v)}\\in B$`,
          },
        ],
        `$a${signed(u)}\\ne a${signed(w)}$이므로 $a${signed(u)}$는 $${m1}$ 또는 $${m2}$이다. ($a${signed(u)}=${k}$이면 $a=${z}$, $A-B=${rosterTex(zs.d)}$이므로 맞지 않는다.)`,
        [
          // fix205a 14 · 15: 만점 문장에 갈래를 적고, a² 이 든 원소부터 견주는 풀이도 받는다.
          `$a${signed(u)}=${m1}$이면 $a=${t.c1}$이고, $a${signed(u)}=${m2}$이면 $a=${t.c2}$이다.`,
          "한 갈래의 값만 구했다.",
          `$a^2${signed(v)}$이 $B$의 어느 원소와 같은지부터 나누어 구한 후보를 $a${signed(u)}\\in B$로 걸러도 만점이다.`,
          `$a${signed(u)}=${e.mOk}$을 $a=${e.mOk + u}$로 풀었다(${e.sign === null ? "맞는 값이 없다" : `답 $${e.sign}$`}).`,
          undefined,
          { points: 2, evidence: `$a=${t.c1}$ · $a=${t.c2}$` },
        ],
        `$a=${ok}$이면 $A=${rosterTex(s1.A)}$, $B=${rosterTex(s1.B)}$이고 $A-B=\\{${k}\\}$이다.`,
        [
          // fix205a 14: 버리는 값에서 어느 원소가 어긋나는지 만점 문장에 적는다.
          `$a=${bad}$이면 ${badWhy}$A-B=${rosterTex(s2.d)}$이므로, 되넣어 맞는 값은 $a=${ok}$뿐이다.`,
          "한 값만 되넣어 확인했다.",
          "구한 값마다 $A$, $B$를 나열해 견주어도 된다.",
          `되넣지 않고 두 값을 더했다(답 $${e.keep}$).`,
          undefined,
          {
            points: 2,
            evidence: `$a=${bad}$일 때 ${badPiece} · 남는 값 $a=${ok}$`,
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
    need(v.length === 7);
    const [k, u, sq, m1, m2] = v;
    const sol = solveH4(v);
    const value = sol.reduce((s, x) => s + x, 0);
    // 채점 줄마다: a+u / 두 갈래의 a / 남는 a / 합
    return res(
      value,
      [E(`a${signed(u)}`)],
      [m1 - u, m2 - u],
      sol.length ? sol : [k + sq],
      [value],
    );
  },
});
