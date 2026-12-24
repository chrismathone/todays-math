/**
 * HC20205 T1 — 두 정수 a, b 와 A={p, a², a+b}, B={q, 2a+u, b+v} 에서 A−B={p}, B−A={q} 일 때 모든 a+b 의 값의 합(심화상
 * 서술형 · 묶음 LD).
 *
 * 판단 셋이 얽힘(심화상): ① 두 조건을 함께 읽어 «A 의 나머지 둘과 B 의 나머지 둘이 같은 두 수»로 바꾼다(한 조건만으로는
 * 정해지지 않는다) ② 대응의 갈래 둘 — a+b=b+v 이면 a=v 로 정해지고 a²=2a+u 가 거짓이라 버림, a+b=2a+u · a²=b+v 이면
 * 이차방정식의 두 근 ③ 두 근을 두 조건에 함께 되넣는다 — 한 근은 A−B={p} 는 맞지만 B−A 가 {q} 가 아니어서 버린다.
 * 같은 문항: 두 근 · u · v 가 같은 것. 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { minus, norm, rosterTex, signed } from "./sets";

/** [근 t, u, p, q] — v=t²−t−u */
type A = [number, number, number, number];
const sameSet = (x: number[], y: number[]) => norm(x).join() === norm(y).join();
const setsT1 = (
  p: number,
  q: number,
  u: number,
  v: number,
  a: number,
  b: number,
) => ({
  A: norm([p, a * a, a + b]),
  B: norm([q, 2 * a + u, b + v]),
});
/**
 * 발문의 여섯 수 [p, q, u, v, A−B 의 원소, B−A 의 원소] 로 정수 a, b 를 찾은 (a, b). a 는 넉넉한 범위에서 모두 보고, b 는
 * a+b 가 B 에 들거나 A 의 다른 원소와 같아지는 값만 본다(a+b=b+v 인 a=v 이면 b 를 넉넉한 범위에서 모두 본다).
 */
export function solveT1([p, q, u, v, p2, q2]: readonly number[]) {
  const out: [number, number][] = [];
  const wide = [...Array(121)].map((_, i) => i - 60);
  for (let a = -40; a <= 40; a += 1)
    for (const b of a === v ? wide : norm([q - a, a + u, p - a, a * a - a])) {
      const { A, B } = setsT1(p, q, u, v, a, b);
      // 재검토 1: 발문이 n(A)=n(B)=3 을 준다 — 원소가 셋씩 서로 다른 것만
      if (A.length !== 3 || B.length !== 3) continue;
      if (sameSet(minus(A, B), [p2]) && sameSet(minus(B, A), [q2]))
        out.push([a, b]);
    }
  return out;
}
export function partsT1(t: number, u: number, p: number, q: number) {
  const v = t * t - t - u;
  const six = [p, q, u, v, p, q];
  const sol = solveT1(six);
  const pairs = [t, 1 - t].map((a) => [a, a + u] as [number, number]);
  const okA = (a: number, b: number) =>
    sameSet(minus(setsT1(p, q, u, v, a, b).A, setsT1(p, q, u, v, a, b).B), [p]);
  return {
    v,
    six,
    sol,
    pairs,
    okA,
    value: sol.reduce((s, [a, b]) => s + a + b, 0),
  };
}
export function errorsT1(t: number, u: number, p: number, q: number) {
  const T = partsT1(t, u, p, q);
  return {
    // 기준 3: A−B={p} 만 되넣음
    keep: T.pairs
      .filter(([a, b]) => T.okA(a, b))
      .reduce((s, [a, b]) => s + a + b, 0),
    // 기준 2: a+b=2a+u 를 b=a−u 로 풂 — 그 실수로 a²=b+v 를 풀고 두 조건에 되넣은 답(fix205a 2 · 남는 값이 없으면 null)
    sign: (() => {
      const D = 1 - 4 * (u - T.v);
      const r = Math.round(Math.sqrt(Math.max(0, D)));
      if (D < 0 || r * r !== D || (1 + r) % 2) return null;
      const both = (a: number, b: number) => {
        const s = setsT1(p, q, u, T.v, a, b);
        return sameSet(minus(s.A, s.B), [p]) && sameSet(minus(s.B, s.A), [q]);
      };
      const live = norm([(1 + r) / 2, (1 - r) / 2]).filter((a) =>
        both(a, a - u),
      );
      return live.length ? live.reduce((s, a) => s + 2 * a - u, 0) : null;
    })(),
    // 기준 4: a+b 대신 ab
    prod: T.sol.reduce((s, [a, b]) => s + a * b, 0),
  };
}

export const differenceTwoConditions = spec<A>({
  key: "difference-two-conditions",
  format: "서술형",
  difficulty: "심화상",
  title: "두 차집합이 함께 주어질 때 두 문자의 값",
  ability: "reasoning",
  plan: "두 조건을 함께 읽어 A, B 의 나머지 두 원소가 같다고 두고, 대응의 갈래마다 a, b 를 구한 뒤 두 조건에 함께 되넣는다.",
  why: "A−B 와 B−A 가 함께 주어지면 두 집합의 공통부분이 정해진다 — 한 조건만 되넣으면 다른 조건이 깨진 값이 남는다.",
  concepts: [3, 8],
  pre: [],
  bundle: "LD",
  signed: true,
  // fix205a 18: «모든 순서쌍 (a, b)에 대하여 a+b 의 값을 모두 더한 값»
  prompt:
    "두 정수 $a$, $b$와 두 집합 $A=\\{@, a^2, a+b\\}$, $B=\\{@, 2a+@, b+@\\}$에 대하여 $n(A)=n(B)=3$, $A-B=\\{@\\}$, $B-A=\\{@\\}$일 때, 모든 순서쌍 $(a, b)$에 대하여 $a+b$의 값을 모두 더한 값을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    // fix205a 10: 이차식 a²−a−(u+v)=0 은 t 가 정한다 — t 마다 한 문항(t=5, 6 이 들도록 v 를 넓혔다).
    domain:
      "t 2 ~ 6, u 는 −6 ~ 6 의 0 이 아닌 수, v=t²−t−u 는 −30 ~ 30 의 0 이 아닌 수, p · q 는 1 ~ 15",
    when: "남는 (a, b) 가 하나이고 버리는 근은 A−B 는 맞고 B−A 가 틀림 · a=v 갈래는 거짓 · 흔한 오류가 모두 정답과 다르다 · 수 하나를 1 키우면 합이 달라진다.",
    branch: "남는 근이 t / 1−t",
    load: "갈래 둘 · 근 둘",
    each: () => {
      const out: A[] = [];
      const nz = (lo: number, hi: number) =>
        [...Array(hi - lo + 1)].map((_, i) => lo + i).filter((x) => x !== 0);
      for (let t = -5; t <= 6; t += 1)
        for (const u of nz(-6, 6)) {
          const v = t * t - t - u;
          if (v === 0 || Math.abs(v) > 30) continue;
          for (let p = 1; p <= 15; p += 1)
            for (let q = 1; q <= 15; q += 1)
              if (p !== q) out.push([t, u, p, q]);
        }
      const key = ([t, u, p, q]: A) =>
        (t * 7 + u * 11 + p * 5 + q * 13 + 300) % 29;
      // 재검토(HC20205b) 1 · 7 은 글만 고친다 — 검토를 지난 다섯 문항(269 ~ 273)의 인자를 옛 차례 그대로 앞에 둔다
      const KEEP: A[] = [
        [5, 1, 1, 11],
        [2, 1, 2, 1],
        [3, -5, 8, 1],
        [4, -2, 14, 9],
        [6, 2, 1, 14],
      ];
      const byKey = (x: A, y: A) => key(x) - key(y);
      return [...KEEP.sort(byKey), ...out.sort(byKey)];
    },
    test: (t, u, p, q) => {
      if (t === 1 - t || t < 1 - t || t * t - t === 0) return "근의 차례";
      // 값싼 거름 먼저 — 두 근 가운데 꼭 하나만 두 조건을 함께 만족시키고, 다른 하나는 A−B 만 맞는다
      const v0 = t * t - t - u;
      const both = (a: number) => {
        const s = setsT1(p, q, u, v0, a, a + u);
        return [sameSet(minus(s.A, s.B), [p]), sameSet(minus(s.B, s.A), [q])];
      };
      const [r1, r2] = [both(t), both(1 - t)];
      if (r1[0] && r1[1] === r2[0] && r2[1]) return "남는 값이 하나가 아님";
      if (!(r1[0] && r2[0]) || r1[1] === r2[1])
        return "버리는 근이 A−B 에서 버려짐";
      const T = partsT1(t, u, p, q);
      if (T.v * T.v === 2 * T.v + u) return "a=v 갈래가 참";
      // A 의 원소가 둘인 갈래(a²=a+b=2a+u)를 «정수 a 가 없다» 한 줄로 막으려면 a²−2a−u=0 에 정수근이 없어야 한다
      if ([...Array(81)].some((_, i) => (i - 40) ** 2 - 2 * (i - 40) - u === 0))
        return "A 의 원소가 둘인 갈래에 정수근";
      if (T.sol.length !== 1) return "남는 값이 하나가 아님";
      const [ok] = T.sol;
      const bad = T.pairs.find(([a]) => a !== ok[0]);
      if (!bad || !T.pairs.some(([a, b]) => a === ok[0] && b === ok[1]))
        return "남는 값이 근에서 오지 않음";
      if (!T.okA(...bad)) return "버리는 근이 A−B 에서 버려짐";
      // 남는 값에서 A 와 B 의 원소가 셋씩 서로 다르다
      const s = setsT1(p, q, u, T.v, ...ok);
      if (s.A.length !== 3 || s.B.length !== 3) return "원소가 겹침";
      const e = errorsT1(t, u, p, q);
      if ([e.keep, e.sign, e.prod].includes(T.value) || T.value === 0)
        return "오류가 정답과 같음";
      const up = (x: number) => (x < 0 ? x - 1 : x + 1);
      const sumOf = (xs: [number, number][]) =>
        xs.reduce((z, [a, b]) => z + a + b, 0);
      if (
        T.six.some(
          (_, i) =>
            sumOf(solveT1(T.six.map((x, j) => (i === j ? up(x) : x)))) ===
            T.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (t) => `${t}`,
    same: (t) => [`T1:${t}`],
    // 묶음 LD 의 바탕(갈래 · 후보)만 하고 B−A 로 되넣지 않은 답
    drop: (t, u, p, q) => errorsT1(t, u, p, q).keep,
    audit: (t, u, p, q) => {
      const e = errorsT1(t, u, p, q);
      return (
        [e.keep, e.sign, e.prod].includes(partsT1(t, u, p, q).value) &&
        "기준의 흔한 오류가 정답과 같다"
      );
    },
  },
  make(t, u, p, q) {
    const T = partsT1(t, u, p, q);
    const e = errorsT1(t, u, p, q);
    const v = T.v;
    const [ok] = T.sol;
    const bad = T.pairs.find(([a]) => a !== ok[0])!;
    const so = setsT1(p, q, u, v, ...ok);
    const sb = setsT1(p, q, u, v, ...bad);
    const [x1, x2] = [`2a${signed(u)}`, `b${signed(v)}`];
    const extraB = minus(sb.B, sb.A).filter((x) => x !== q);
    const badWhy = extraB.length
      ? `$B$의 원소 ${extraB.map((x) => `$${x}$`).join(", ")}가 $A$에 속하지 않아 `
      : `$${q}\\in A$라서 `;
    return {
      branch: ok[0] === t ? "남는 근이 t" : "남는 근이 1−t",
      slots: T.six,
      answer: `$${T.value}$`,
      steps: [
        // 재검토 1: «A 의 원소가 둘이면» 줄 대신 n(A)=n(B)=3 으로 원소가 서로 다름을 쓴다
        `$n(A)=n(B)=3$이므로 $A$, $B$의 원소는 셋씩 서로 다르다. $A-B=\\{${p}\\}$, $B-A=\\{${q}\\}$이므로 $A$의 나머지 두 원소와 $B$의 나머지 두 원소는 같은 두 수이다.`,
        [
          `$a^2$, $a+b$는 각각 $${x1}$, $${x2}$ 가운데 하나와 같다.`,
          "두 원소 가운데 하나만 견주었다.",
          "공통부분이 두 원소임을 말로 써도 된다.",
          `조건 $B-A=\\{${q}\\}$ 없이 $A$의 원소만 보았다.`,
          undefined,
          { points: 2, evidence: `$a^2$, $a+b$ ↔ $${x1}$, $${x2}$` },
        ],
        // fix205a 16: a+b=b+v 인 대응을 버리는 판단을 기준 2 에 넣는다.
        [
          `$a+b=${x2}$이면 $a=${v}$인데 $a^2=${v * v}$, $${x1}=${2 * v + u}$이므로 맞지 않는다. 따라서 $a+b=${x1}$, $a^2=${x2}$이고, $b=a${signed(u)}$를 넣은 $a^2-a${signed(-(u + v))}=0$에서 $a=${T.pairs[0][0]}$, $b=${T.pairs[0][1]}$ 또는 $a=${T.pairs[1][0]}$, $b=${T.pairs[1][1]}$이다.`,
          "두 근을 구했으나 $a+b=b" +
            signed(v) +
            "$인 대응을 버리는 까닭을 쓰지 않았거나, 한 근의 값만 구했다.",
          "근의 공식으로 풀어도 된다.",
          `$a+b=${x1}$을 $b=a${signed(-u)}$로 풀었다(${e.sign === null ? "맞는 값이 없다" : `답 $${e.sign}$`}).`,
          undefined,
          {
            points: 2,
            evidence: `$a=${v}$인 대응을 버림 · $a=${t}$ · $a=${1 - t}$`,
          },
        ],
        `$a=${ok[0]}$, $b=${ok[1]}$이면 $A=${rosterTex(so.A)}$, $B=${rosterTex(so.B)}$이다.`,
        // fix205a 14: 버린 값에서 어느 원소가 어긋나는지 만점 문장에 적는다.
        [
          `$a=${bad[0]}$, $b=${bad[1]}$이면 ${badWhy}$B-A=${rosterTex(minus(sb.B, sb.A))}$이므로, 두 조건을 함께 만족시키는 것은 $a=${ok[0]}$, $b=${ok[1]}$뿐이다.`,
          "한 값만 되넣었다.",
          "구한 값마다 $A$, $B$를 나열해 견주어도 된다.",
          `$A-B=\\{${p}\\}$만 되넣었다(답 $${e.keep}$).`,
          undefined,
          // 재검토 7: 버린 값에서 어긋나는 원소를 볼 증거에 넣는다
          {
            points: 2,
            evidence: `$a=${bad[0]}$, $b=${bad[1]}$일 때 ${extraB.length ? `$${extraB[0]}\\notin A$` : `$${q}\\in A$`} · 남는 값 $a=${ok[0]}$, $b=${ok[1]}$`,
          },
        ],
        [
          `구하는 값은 $${T.value}$이다.`,
          "",
          "남는 값의 $a+b$를 쓰면 된다.",
          `$ab$의 값을 썼다(답 $${e.prod}$).`,
          undefined,
          // fix205a 13: 값의 실수는 답의 기준에서만 깎는다.
          {
            points: 1,
            evidence: `남는 순서쌍의 $a+b$를 더한 식 — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다`,
          },
        ],
        `따라서 모든 순서쌍 $(a, b)$에 대하여 $a+b$의 값을 모두 더한 값은 $${T.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const v = slots.map(int);
    need(v.length === 6);
    const [, , u, vv] = v;
    const sol = solveT1(v);
    const value = sol.reduce((s, [a, b]) => s + a + b, 0);
    // 채점 줄마다: B 의 두 원소의 식 / 두 근 / 남는 (a, b) / 합
    const w = u + vv;
    const D = 1 + 4 * w;
    const r = Math.round(Math.sqrt(Math.max(0, D)));
    need(r * r === D);
    return res(
      value,
      [E(`2a${signed(u)}`), E(`b${signed(vv)}`)],
      [(1 + r) / 2, (1 - r) / 2],
      sol.length ? sol[0] : [0],
      [value],
    );
  },
});
