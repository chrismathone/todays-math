/**
 * 심화하 · 서술형 — 구간별로 정의된 일차함수 f 에 대하여 (f∘f)(x) 를 구간별로 구하고, 방정식 (f∘f)(x)=x 의 모든 실근의 합을
 * 구하는 과정(설계 유형 18).
 * 결정적인 판단: ① 바깥 f 의 조각은 x 가 아니라 f(x) 가 경계 c 보다 작은지로 정해진다 — f(x)=c 가 되는 x 로 구간을 다시
 * 나눈다 ② 구간마다 알맞은 조각을 넣어 정리한다 ③ 구간마다 (f∘f)(x)=x 를 풀어 그 구간에 드는 근만 더한다.
 * 묶음 «구간별 합성 · 그래프»: 유형 17 은 f∘g=k 를 t 로 풀었고, 이 유형은 f∘f 의 식을 구간별로 직접 세운다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): f(x)=x 의 근만 더함(주기 2 인 두 수를 놓침) · x 의 경계 c 로만 나누어 같은 조각을 두 번 넣음 ·
 * 구간에 드는지 보지 않음(버리는 근이 있을 때만 — 주기 2 인 두 수가 있으면 버리는 근이 생기지 않았다, 실측).
 * 검산은 합성식을 쓰지 않는다 — f(x)=x 의 근(조각마다)과 f(x)=y, f(y)=x 인 두 수 x≠y(조각 둘씩 짝지어 연립)를 모은다.
 */
import { E, int, coef, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { linText, steady, wrap } from "./kit";

const PROMPT =
  "함수 $f(x)=\\begin{cases} @ & (@) \\\\ @ & (@) \\end{cases}$에 대하여 $(f\\circ f)(x)$를 구하고, 방정식 $(f\\circ f)(x)=x$의 모든 실근의 합을 구하는 과정을 서술하시오.";
/** f 의 두 조각 m₁x+n₁ (x<c) · m₂x+n₂ (x≥c) */
type A = [m1: number, n1: number, m2: number, n2: number, c: number];
/** 구간: 두 끝(없으면 ±∞)과 끝을 넣는가, 안쪽 · 바깥 조각(0 · 1) */
type Part = {
  lo: number;
  hi: number;
  loIn: boolean;
  hiIn: boolean;
  inner: number;
  outer: number;
  M: number;
  N: number;
};

export function partsPS(...[m1, n1, m2, n2, c]: A) {
  const ms = [m1, m2];
  const ns = [n1, n2];
  const parts: Part[] = [];
  const add = (
    lo: number,
    hi: number,
    loIn: boolean,
    hiIn: boolean,
    inner: number,
    outer: number,
  ) =>
    parts.push({
      lo,
      hi,
      loIn,
      hiIn,
      inner,
      outer,
      M: ms[outer]! * ms[inner]!,
      N: ms[outer]! * ns[inner]! + ns[outer]!,
    });
  // x<c: f(x)=m₁x+n₁ 이 c 보다 작은가
  const d1 = (c - n1) / m1;
  if (d1 < c) {
    if (m1 > 0) {
      add(-Infinity, d1, false, false, 0, 0);
      add(d1, c, true, false, 0, 1);
    } else {
      add(-Infinity, d1, false, true, 0, 1);
      add(d1, c, false, false, 0, 0);
    }
  } else add(-Infinity, c, false, false, 0, m1 * (c - 1) + n1 < c ? 0 : 1);
  // x≥c
  const d2 = (c - n2) / m2;
  if (d2 > c) {
    if (m2 > 0) {
      add(c, d2, true, false, 1, 0);
      add(d2, Infinity, true, false, 1, 1);
    } else {
      add(c, d2, true, true, 1, 1);
      add(d2, Infinity, false, false, 1, 0);
    }
  } else add(c, Infinity, true, false, 1, m2 * (c + 1) + n2 < c ? 0 : 1);
  const inside = (P: Part, x: number) =>
    (x > P.lo || (P.loIn && x === P.lo)) &&
    (x < P.hi || (P.hiIn && x === P.hi));
  const sol = (M: number, N: number) => (M === 1 ? NaN : N / (1 - M));
  const roots = parts.map((P) => {
    const x = sol(P.M, P.N);
    return { x, ok: !Number.isNaN(x) && inside(P, x) };
  });
  const sum = (v: number[]) => v.reduce((s, x) => s + x, 0);
  const value = sum(roots.filter((r) => r.ok).map((r) => r.x));
  // x 의 경계로만 나눈 식: x<c 에서 m₁(m₁x+n₁)+n₁, x≥c 에서 m₂(m₂x+n₂)+n₂
  const naive = [
    { M: m1 * m1, N: m1 * n1 + n1, ok: (x: number) => x < c },
    { M: m2 * m2, N: m2 * n2 + n2, ok: (x: number) => x >= c },
  ]
    .map((P) => ({ x: sol(P.M, P.N), ok: P.ok }))
    .filter((r) => !Number.isNaN(r.x) && r.ok(r.x))
    .map((r) => r.x);
  const fixed = [
    { x: n1 / (1 - m1), ok: (x: number) => x < c },
    { x: n2 / (1 - m2), ok: (x: number) => x >= c },
  ]
    .filter((r) => Number.isFinite(r.x) && r.ok(r.x))
    .map((r) => r.x);
  return {
    parts,
    roots,
    value,
    split: [d1 < c ? d1 : NaN, d2 > c ? d2 : NaN].filter(Number.isFinite),
    identity: parts.some((P) => P.M === 1 && P.N === 0),
    errors: {
      // 버리는 근이 없으면 범위를 보지 않아도 같은 답이라 오해로 세지 않는다
      noCheck: roots.some((r) => !Number.isNaN(r.x) && !r.ok)
        ? sum(roots.filter((r) => !Number.isNaN(r.x)).map((r) => r.x))
        : NaN,
      xOnly: sum(naive),
      fixedOnly: sum(fixed),
    },
  };
}
const slotsOf = (...[m1, n1, m2, n2, c]: A) => [
  linText(m1, n1),
  `x<${c}`,
  linText(m2, n2),
  `x\\ge ${c}`,
];
const rangeTex = (P: Part) =>
  P.lo === -Infinity
    ? `x${P.hiIn ? "\\le " : "<"}${P.hi}`
    : P.hi === Infinity
      ? `x${P.loIn ? "\\ge " : ">"}${P.lo}`
      : `${P.lo}${P.loIn ? "\\le " : "<"}x${P.hiIn ? "\\le " : "<"}${P.hi}`;

/** 인쇄된 칸으로 f(x)=x 의 근과 f 의 주기 2 인 두 수를 모아 더한다(합성식을 쓰지 않는다) */
function solveSlots(slots: readonly string[], roots: number[] = []) {
  const c1 = /^x<(-?\d+)$/.exec(slots[1].replace(/\s+/g, ""));
  const c2 = /^x\\ge(-?\d+)$/.exec(slots[3].replace(/\s+/g, ""));
  need(!!c1 && !!c2 && c1[1] === c2[1], "경계");
  const c = Number(c1![1]);
  const lin = (s: string) => {
    const p = E(s);
    return [int(coef(p, "x", 1)), int(coef(p, "x", 0))] as const;
  };
  const pieces = [lin(slots[0]), lin(slots[2])];
  need(
    pieces.every(([m]) => m !== 0),
    "기울기",
  );
  const piece = (x: number) => (x < c - 1e-12 ? 0 : 1);
  const f = (x: number) => pieces[piece(x)]![0] * x + pieces[piece(x)]![1];
  const found: number[] = [];
  const keep = (x: number) => {
    if (!found.some((y) => Math.abs(y - x) < 1e-9)) found.push(x);
  };
  for (let i = 0; i < 2; i++) {
    const [m, n] = pieces[i]!;
    // f(x)=x
    if (m !== 1) {
      const x = n / (1 - m);
      if (piece(x) === i) keep(x);
    } else need(n !== 0, "f(x)=x 가 끝없이 많다");
    for (let j = 0; j < 2; j++) {
      // y=mᵢx+nᵢ (x 는 조각 i), x=mⱼy+nⱼ (y 는 조각 j)
      const [mj, nj] = pieces[j]!;
      const det = 1 - m * mj;
      if (det === 0) {
        need(Math.abs(mj * n + nj) > 1e-12, "주기 2 인 수가 끝없이 많다");
        continue;
      }
      const x = (mj * n + nj) / det;
      const y = m * x + n;
      if (
        piece(x) === i &&
        piece(y) === j &&
        Math.abs(f(x) - y) < 1e-9 &&
        Math.abs(f(y) - x) < 1e-9
      )
        keep(x);
    }
  }
  roots.push(...found);
  return found.reduce((s, x) => s + x, 0);
}

export const pieceSelf = spec<A>({
  key: "piecewise-self-compose-formula",
  format: "서술형",
  difficulty: "심화하",
  title: "구간별 함수 f∘f 의 식과 (f∘f)(x)=x",
  ability: "reasoning",
  plan: "f(x) 가 경계 c 와 같아지는 x 로 구간을 다시 나누고, 구간마다 안쪽 · 바깥쪽 조각을 넣어 (f∘f)(x) 를 정리한 뒤, (f∘f)(x)=x 를 구간마다 풀어 구간에 드는 근만 더한다.",
  why: "바깥 f 의 조각은 f(x) 의 값으로 정해진다 — x 가 c 보다 작아도 f(x) 는 c 보다 클 수 있어, f(x)=c 인 x 에서 식이 바뀐다.",
  concepts: [5],
  pre: [],
  bundle: "구간별 합성 · 그래프",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "두 조각의 기울기는 ±1 · ±2 · ±3(서로 다름), 상수항 −9 ~ 9, 경계 c 는 −3 ~ 3. f(x)=c 인 x 가 정수",
    when: "(f∘f) 의 구간이 셋 이상이고 끝없이 많은 근이 없다. 주기 2 인 두 수(f(a)=b, f(b)=a, a≠b)가 있다. x 의 경계로만 나눈 값 · f(x)=x 의 근만 더한 값이 정답과 다르다. 답은 정수. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "구간 셋 / 구간 넷",
    load: "근의 절댓값 20 이하",
    each: () => {
      const out: A[] = [];
      const ns = [
        -9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      ];
      for (const [m1, n1, m2, n2, c] of grid(
        [-3, -2, -1, 1, 2, 3],
        ns,
        [-3, -2, -1, 1, 2, 3],
        ns,
        [-3, -2, -1, 0, 1, 2, 3],
      ))
        if (m1 !== m2) out.push([m1, n1, m2, n2, c]);
      return spread(out, "h2-0305-piece-self");
    },
    test: (...a) => {
      const [m1, n1, m2, n2, c] = a;
      if ((c - n1) % m1 !== 0 || (c - n2) % m2 !== 0) return "경계가 정수 아님";
      // x≥c 에서 f(c)=c 이고 기울기가 음수이면 x=c 한 점만 바깥 조각이 달라 구간이 점 하나가 된다
      if ((c - n2) / m2 === c && m2 < 0) return "경계에서 한 점";
      const t = partsPS(...a);
      if (t.parts.length < 3) return "구간이 적음";
      if (t.identity) return "근이 끝없이 많음";
      if (t.parts.some((P) => P.M === 1)) return "기울기 1 인 구간";
      // 주기 2 인 두 수가 있어야 f(x)=x 만 풀어서는 답이 나오지 않는다(이때 버리는 근은 생기지 않는다 — 실측)
      if (Math.abs(t.value - t.errors.fixedOnly) < 1e-9)
        return "주기 2 인 수가 없음";
      if (t.roots.some((r) => Math.abs(r.x) > 20)) return "수가 큼";
      if (!Number.isInteger(t.value) || t.value === 0)
        return "답이 정수가 아니거나 0";
      if (t.parts[0]!.N === 0) return "첫 구간의 상수항이 0";
      if (Object.values(t.errors).some((v) => Math.abs(v - t.value) < 1e-9))
        return "오해의 답이 정답과 같음";
      const slots = slotsOf(m1, n1, m2, n2, c);
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (Math.abs(solveSlots(slots) - t.value) > 1e-9) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (s) => solveSlots(s).toFixed(6)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // x 축 · y 축으로 같은 만큼 옮긴 f(x−h)+h 는 같은 문항이다 — 경계를 0 으로 옮겨 잰다. 같은 비로 늘린 λf(x/λ) 도 같다
    // (상수항을 최대공약수로 나눈다).
    same: (m1, n1, m2, n2, c) => {
      const [u, v] = [n1 + m1 * c - c, n2 + m2 * c - c];
      const g = (a: number, b: number): number =>
        b ? g(b, a % b) : Math.abs(a);
      const d = g(u, v) || 1;
      // x 와 y 의 부호를 함께 바꾼 −f(−x) 는 두 조각이 자리를 바꾸고 상수항의 부호가 바뀐다(fix305a 10 — 134 · 136).
      // 열쇠는 제 것과 거울의 것 가운데 작은 쪽으로 잡는다.
      const both = (name: string, k: readonly number[]) => {
        const [a1, b1, a2, b2] = k;
        const own = `${a1}|${b1}|${a2}|${b2}`;
        const mirror = `${a2}|${-b2!}|${a1}|${-b1!}`;
        return `h2f5:${name}:${own < mirror ? own : mirror}`;
      };
      return [
        both("pself", [m1, u, m2, v]),
        both("pselfs", [m1, u / d, m2, v / d]),
        both("pselfp", [m1, n1, m2, n2]),
      ];
    },
    count: 8,
    // 묶음에 더하는 판단: f(x) 의 값으로 바깥 조각을 고른다. 빼면 x 의 경계로만 나눈다.
    drop: (...a) => `$${partsPS(...a).errors.xOnly}$`,
    audit: (...a) => {
      const t = partsPS(...a);
      // 구간마다 가운데의 한 점에서 f(f(x)) 를 직접 계산해 식과 맞댄다.
      const [m1, n1, m2, n2, c] = a;
      const f = (x: number) => (x < c ? m1 * x + n1 : m2 * x + n2);
      for (const P of t.parts) {
        const lo = P.lo === -Infinity ? P.hi - 3 : P.lo;
        const hi = P.hi === Infinity ? P.lo + 3 : P.hi;
        for (const x of [lo + (hi - lo) / 3, lo + ((hi - lo) * 2) / 3])
          if (Math.abs(f(f(x)) - (P.M * x + P.N)) > 1e-9)
            return `구간 ${rangeTex(P)} 의 식이 다르다`;
      }
      for (const [name, v] of Object.entries(t.errors))
        if (Math.abs(v - t.value) < 1e-9)
          return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(...a) {
    const [m1, n1, m2, n2, c] = a;
    const t = partsPS(...a);
    const ms = [m1, m2];
    const ns = [n1, n2];
    const piece = (i: number) => linText(ms[i]!, ns[i]!);
    const splitLine = (left: boolean) => {
      const [m, n] = left ? [m1, n1] : [m2, n2];
      const d = (c - n) / m;
      const inside = left ? d < c : d > c;
      const head = `$${left ? `x<${c}` : `x\\ge ${c}`}$일 때 $f(x)=${piece(left ? 0 : 1)}$이고, $f(x)=${c}$인 $x$는 $${d}$`;
      return inside
        ? `${head}이므로 $x=${d}$를 경계로 $f(x)$와 $${c}$의 대소가 바뀐다.`
        : `${head}로 이 범위 밖이므로 $f(x)$는 이 범위에서 늘 $${c}$${(left ? m1 * (c - 1) + n1 < c : m2 * (c + 1) + n2 < c) ? "보다 작다" : " 이상이다"}.`;
    };
    const partLine = (P: Part) =>
      `$${rangeTex(P)}$일 때 $f(x)${P.outer === 0 ? "<" : "\\ge "}${c}$이므로 $(f\\circ f)(x)=${ms[P.outer] === 1 ? "" : ms[P.outer] === -1 ? "-" : ms[P.outer]}(${piece(P.inner)})${ns[P.outer]! === 0 ? "" : ns[P.outer]! > 0 ? `+${ns[P.outer]}` : ns[P.outer]}=${linText(P.M, P.N)}$`;
    const rootLine = (P: Part, i: number) => {
      const r = t.roots[i]!;
      return `$${rangeTex(P)}$에서 $${linText(P.M, P.N)}=x$이면 $x=${fmtQ(P.N, 1 - P.M)}$${r.ok ? "이고, 이 값은 이 범위에 든다." : "이지만 이 범위에 들지 않는다."}`;
    };
    const kept = t.roots.filter((r) => r.ok).map((r) => r.x);
    return {
      branch: t.parts.length === 3 ? "구간 셋" : "구간 넷",
      slots: slotsOf(m1, n1, m2, n2, c),
      answer: `$${t.value}$`,
      steps: [
        `바깥 $f$의 식은 $f(x)$가 $${c}$보다 작은지로 정해지므로, $f(x)=${c}$이 되는 $x$로 구간을 다시 나눈다.`,
        [
          `${splitLine(true)} ${splitLine(false)}`,
          "구간은 나누었으나 끝의 등호를 잘못 넣었다.",
          "그래프 $y=f(x)$와 직선 $y=" + c + "$의 교점으로 나누어도 된다.",
          `$x$의 경계 $${c}$로만 나누었다(답 $${t.errors.xOnly}$).`,
          undefined,
          { points: 2, evidence: `$f(x)=${c}$인 $x$` },
        ],
        [
          `${t.parts.map(partLine).join(", ")}이다.`,
          "구간의 반 이상에서 식을 맞게 구했으나 나머지 구간의 식이 틀리거나 빠졌다.",
          "구간마다 서로 다른 두 점에서 $f(f(x))$의 값을 구해 일차식을 정해도 된다.",
          "바깥 식의 계수를 안쪽 식의 상수항에 곱하지 않았다.",
          undefined,
          { points: 2, evidence: "구간마다의 $(f\\circ f)(x)$" },
        ],
        [
          `${t.parts.map(rootLine).join(" ")}`,
          "",
          "구간에 드는지 적지 않았어도 구간마다의 방정식을 풀어 근을 모두 구했으면 만점이다. $f(x)=x$의 근과 $f(a)=b$, $f(b)=a$인 두 수 $a\\neq b$를 따로 구해도 된다.",
          Number.isNaN(t.errors.noCheck)
            ? `$f(x)=x$의 근만 구했다(답 $${t.errors.fixedOnly}$).`
            : `구간에 드는지 확인하지 않았다(답 $${t.errors.noCheck}$).`,
          undefined,
          { points: 1, evidence: "구간마다 구한 근" },
        ],
        // 합은 답 기준에서만 본다 — 기준 3 의 만점 글에는 두지 않고 해설의 끝 줄에 둔다(fix305b 4)
        `따라서 모든 실근의 합은 $${kept.length > 1 ? `${kept.map(wrapQ).join("+")}=` : ""}${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    // f(x)=x 의 근과 주기 2 인 두 수를 조각마다 연립해 모은다(합성식을 쓰지 않는다).
    const roots: number[] = [];
    const v = solveSlots(slots.map(String), roots);
    need(Number.isInteger(Math.round(v * 1e9) / 1e9), "합이 정수가 아님");
    // 단계마다 발문에서 다시 구한 수: f(x)=c 인 x(나뉘는 점), 첫 구간의 상수항, 답
    const c = Number(
      /^x<(-?\d+)$/.exec(String(slots[1]).replace(/\s+/g, ""))![1],
    );
    const lin = (s: string) => {
      const p = E(s);
      return [int(coef(p, "x", 1)), int(coef(p, "x", 0))] as const;
    };
    const [m1, n1] = lin(String(slots[0]));
    const [m2, n2] = lin(String(slots[2]));
    const d1 = (c - n1) / m1;
    const d2 = (c - n2) / m2;
    const split = d1 < c ? d1 : d2;
    // 첫 구간(가장 왼쪽)의 식: 아주 작은 x 에서 f(f(x)) 를 두 점으로 잰 일차식
    const f = (x: number) => (x < c ? m1 * x + n1 : m2 * x + n2);
    const x0 = Math.min(c, d1, d2) - 10;
    const slope = f(f(x0)) - f(f(x0 - 1));
    const N0 = f(f(x0)) - slope * x0;
    return res(
      num(Math.round(v)),
      [num(split)],
      [E(linText(slope, N0))],
      // 기준 3 은 근을 모두 구했는지만 본다 — 합은 답 기준에서(fix305b 4)
      roots.map((x) => frac(x)),
    );
  },
});

/** 유리수 근을 분수의 수로(분모 1 ~ 30) */
function frac(x: number) {
  for (let d = 1; d <= 30; d++)
    if (Math.abs(x * d - Math.round(x * d)) < 1e-9)
      return num(Math.round(x * d), d);
  throw Error("근이 유리수가 아닙니다.");
}

/** n/d 를 정수 또는 기약분수로 */
function fmtQ(n: number, d: number) {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
  const k = g(n, d) * Math.sign(d);
  const [p, q] = [n / k, d / k];
  return q === 1 ? `${p}` : `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${q}}`;
}
function wrapQ(x: number) {
  if (Number.isInteger(x)) return wrap(x);
  for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const n = Math.round(x * d);
    if (Math.abs(n / d - x) < 1e-9) {
      const t = `\\frac{${Math.abs(n)}}{${d}}`;
      return n < 0 ? `\\left(-${t}\\right)` : t;
    }
  }
  return `${x}`;
}
