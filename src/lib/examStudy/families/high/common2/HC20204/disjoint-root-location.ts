/**
 * HC20204 T2 — A={x | x²−2ax+ma+c=0}(실근의 집합), B={x | 0<x<t} 가 서로소가 되도록 하는 실수 a 의 값의 범위
 * (심화상 객관식 · 묶음 Q). m=u+w, c=−uw 로 두어 D/4=(a−u)(a−w) 가 인수분해된다.
 *
 * 경우 넷을 모두 세워 합쳐야 한다: ① A=∅(D<0) ② 두 근이 모두 0 이하 ③ 두 근이 모두 t 이상(②③은 판별식 · 축 ·
 * 끝값의 세 조건) ④ 한 근은 0 이하, 다른 근은 t 이상(f(0)≤0, f(t)≤0). 끝 0, t 는 B 에 들지 않는다.
 * 고르는 문항에서는 ∅ · 양쪽 · 한쪽 경우가 모두 답을 바꾼다(빼면 범위가 달라진다). ②와 ③ 가운데 꼭 하나만 답에
 * 들고, 그 쪽이 갈래다.
 * x 를 t−x 로 바꾸면 B 는 그대로이고 a 가 t−a 로, (u, w) 가 (t−w, t−u) 로 바뀐 같은 문항이 된다 — 열쇠에서 지운다.
 *
 * 재검토 HC20204a(결정 12 · 붙임 2 의 3): x 와 a 를 함께 λ 배하면 (u, w, t) 가 (λu, λw, λt) 가 되어 같은 문항이다 — 240 · 242 ·
 * 244 가 그랬다. 차시의 겹침 열쇠는 발문 전체의 계수를 한 수로 나누어 보는데, 여기서는 a 의 계수와 상수항이 x 의 거듭제곱마다
 * 다른 배수로 바뀌어 그 열쇠로는 같아지지 않는다. «같은 수» 열쇠에 세 수를 최대공약수로 나눈 꼴을 더해 막고, 244 는 붙임의
 * 수(B 의 끝 2)가 답의 끝 23/8 로 «무거운 분수» 거름에 걸려 B 의 끝을 5 로 바꾼다. 242 는 붙임의 수가 같은 거름에
 * 걸리고, B 의 끝 2 로 바꾸면 243 을 뒤집은 꼴이 되며, 다른 수는 거름을 지나지 못해 뺐다(9문항).
 *
 * 범위는 유리수 끝을 가진 구간의 합으로 다룬다. 검산은 경우를 나누지 않고, 근이 0 또는 t 가 되거나 중근이 되는
 * a 를 사건점으로 잡아 사건점과 그 사이마다 실근을 근의 공식으로 구해 B 에 드는지 본다.
 */
import { int, n, need, res } from "../../check";
import { spec, type HighCase, type Wrong } from "../../spec";
import { loose, signed } from "./sets";

const KEY = "disjoint-root-location";
/** [u, w, t] — D/4=(a−u)(a−w), B=(0, t) */
type Args = [u: number, w: number, t: number];

/* ── 유리수와 구간의 합 ─────────────────────────────────────────────── */
type Rat = readonly [number, number];
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
const rat = (num: number, den = 1): Rat => {
  const [p, q] = den < 0 ? [-num, -den] : [num, den];
  const g = gcd(p, q) || 1;
  return [p / g, q / g];
};
const cmp = (x: Rat, y: Rat) => x[0] * y[1] - y[0] * x[1];
const texR = (x: Rat) =>
  x[1] === 1
    ? `${x[0]}`
    : `${x[0] < 0 ? "-" : ""}\\frac{${Math.abs(x[0])}}{${x[1]}}`;
/** 구간 — lo/hi 가 null 이면 끝이 없다 */
type Iv = { lo: Rat | null; hi: Rat | null; loC: boolean; hiC: boolean };
type Set_ = Iv[];
const ALL: Set_ = [{ lo: null, hi: null, loC: false, hiC: false }];
/** lo ≤ hi 가 아닌 빈 구간인가 */
const empty = (v: Iv) =>
  v.lo !== null &&
  v.hi !== null &&
  (cmp(v.lo, v.hi) > 0 || (cmp(v.lo, v.hi) === 0 && !(v.loC && v.hiC)));
/** 왼쪽 끝이 더 오른쪽인 쪽(같으면 열린 쪽) */
function maxLo(a: Iv, b: Iv): Pick<Iv, "lo" | "loC"> {
  if (a.lo === null) return b;
  if (b.lo === null) return a;
  const d = cmp(a.lo, b.lo);
  return d > 0 ? a : d < 0 ? b : { lo: a.lo, loC: a.loC && b.loC };
}
function minHi(a: Iv, b: Iv): Pick<Iv, "hi" | "hiC"> {
  if (a.hi === null) return b;
  if (b.hi === null) return a;
  const d = cmp(a.hi, b.hi);
  return d < 0 ? a : d > 0 ? b : { hi: a.hi, hiC: a.hiC && b.hiC };
}
function inter(S: Set_, T: Set_): Set_ {
  const out: Set_ = [];
  for (const a of S)
    for (const b of T) {
      const { lo, loC } = maxLo(a, b);
      const { hi, hiC } = minHi(a, b);
      const v: Iv = { lo, loC, hi, hiC };
      if (!empty(v)) out.push(v);
    }
  return norm(out);
}
/** 정렬하고 맞닿거나 겹치는 구간을 잇는다 */
function norm(S: Set_): Set_ {
  const xs = [...S].sort((a, b) =>
    a.lo === null
      ? -1
      : b.lo === null
        ? 1
        : cmp(a.lo, b.lo) || (a.loC ? -1 : b.loC ? 1 : 0),
  );
  const out: Iv[] = [];
  for (const v of xs) {
    const last = out.at(-1);
    if (last) {
      const touch =
        last.hi === null ||
        v.lo === null ||
        cmp(v.lo, last.hi) < 0 ||
        (cmp(v.lo, last.hi) === 0 && (last.hiC || v.loC));
      if (touch) {
        const far =
          last.hi === null
            ? last
            : v.hi === null
              ? v
              : cmp(v.hi, last.hi) > 0
                ? v
                : cmp(v.hi, last.hi) < 0
                  ? last
                  : { hi: v.hi, hiC: v.hiC || last.hiC };
        last.hi = far.hi;
        last.hiC = far.hiC;
        continue;
      }
    }
    out.push({ ...v });
  }
  return out;
}
const uni = (...Ss: Set_[]) => norm(Ss.flat());
const same = (S: Set_, T: Set_) => say(S) === say(T);
/** {a | k·a + d (관계) 0} */
function lin(k: number, d: number, rel: "ge" | "gt" | "le" | "lt"): Set_ {
  if (k === 0) {
    const ok =
      rel === "ge"
        ? d >= 0
        : rel === "gt"
          ? d > 0
          : rel === "le"
            ? d <= 0
            : d < 0;
    return ok ? ALL : [];
  }
  const b = rat(-d, k);
  const up = (rel === "ge" || rel === "gt") === k > 0; // a 가 b 보다 큰 쪽
  const closed = rel === "ge" || rel === "le";
  return up
    ? [{ lo: b, hi: null, loC: closed, hiC: false }]
    : [{ lo: null, hi: b, loC: false, hiC: closed }];
}
/** 범위의 글 — 빈 집합이면 null */
function say(S: Set_): string {
  return S.map((v) => {
    if (v.lo !== null && v.hi !== null && cmp(v.lo, v.hi) === 0)
      return `$a=${texR(v.lo)}$`;
    const l = v.lo && `${texR(v.lo)}${v.loC ? "\\le " : "<"}`;
    const h = v.hi && `${v.hiC ? "\\le " : "<"}${texR(v.hi)}`;
    if (l && h) return `$${l}a${h}$`;
    if (l) return `$a${v.loC ? "\\ge " : ">"}${texR(v.lo!)}$`;
    if (h) return `$a${h}$`;
    return "$a$는 모든 실수";
  }).join(" 또는 ");
}

/* ── 경우 ──────────────────────────────────────────────────────────── */
function cases(u: number, w: number, t: number) {
  const m = u + w;
  const c = -u * w;
  // f(0)=ma+c, f(t)=(m−2t)a+t²+c, D/4=(a−u)(a−w)
  const f0 = (rel: "ge" | "gt" | "le" | "lt") => lin(m, c, rel);
  const ft = (rel: "ge" | "gt" | "le" | "lt") => lin(m - 2 * t, t * t + c, rel);
  const Dlt: Set_ = [{ lo: rat(u), hi: rat(w), loC: false, hiC: false }];
  const Dle: Set_ = [{ lo: rat(u), hi: rat(w), loC: true, hiC: true }];
  const Dge: Set_ = [
    { lo: null, hi: rat(u), loC: false, hiC: true },
    { lo: rat(w), hi: null, loC: true, hiC: false },
  ];
  const axisLe0 = lin(1, 0, "le");
  const axisGeT = lin(1, -t, "ge");
  const E = Dlt;
  const L = inter(inter(Dge, axisLe0), f0("ge"));
  const R = inter(inter(Dge, axisGeT), ft("ge"));
  const S = inter(f0("le"), ft("le"));
  const answer = uni(E, L, R, S);
  return {
    m,
    c,
    E,
    L,
    R,
    S,
    answer,
    wrong: {
      noEmpty: uni(L, R, S),
      noStraddle: uni(E, L, R),
      noSide: uni(E, S),
      closed: uni(
        E,
        inter(inter(Dge, axisLe0), f0("gt")),
        inter(inter(Dge, axisGeT), ft("gt")),
        inter(f0("lt"), ft("lt")),
      ),
      double: uni(Dle, L, R, S),
      noAxis: uni(E, inter(Dge, f0("ge")), inter(Dge, ft("ge")), S),
    },
  };
}
/** k·a + d 의 글 */
function linTex(k: number, d: number): string {
  const head = k === 0 ? "" : k === 1 ? "a" : k === -1 ? "-a" : `${k}a`;
  if (!head) return `${d}`;
  return d === 0 ? head : `${head}${signed(d)}`;
}

function why(name: string, t: number, side: "L" | "R"): string {
  switch (name) {
    case "noEmpty":
      return "$A=\\varnothing$인 경우를 빠뜨렸다.";
    case "noStraddle":
      return `한 근은 $0$ 이하이고 다른 근은 $${t}$ 이상인 경우를 빠뜨렸다.`;
    case "noSide":
      return side === "L"
        ? "두 근이 모두 $0$ 이하인 경우를 빠뜨렸다."
        : `두 근이 모두 $${t}$ 이상인 경우를 빠뜨렸다.`;
    case "closed":
      return `근이 $0$ 또는 $${t}$인 경우도 $B$에 속한다고 보아 뺐다.`;
    case "double":
      return "판별식이 $0$인 경우도 $A=\\varnothing$으로 보아 넣었다.";
    default:
      return "두 근이 모두 한쪽에 있을 조건에서 축의 위치를 따지지 않았다.";
  }
}
const ORDER = [
  "noEmpty",
  "noStraddle",
  "noSide",
  "closed",
  "double",
  "noAxis",
] as const;
function wrongsOf(u: number, w: number, t: number): Wrong[] {
  const k = cases(u, w, t);
  const side = k.L.length ? "L" : "R";
  const right = say(k.answer);
  const seen = new Set([right]);
  const out: Wrong[] = [];
  for (const name of ORDER) {
    const v = say(k.wrong[name]);
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push([v, why(name, t, side)]);
  }
  return out;
}

/** 실수 r 을 분모 200 이하의 분수로 */
function toRat(r: number): Rat {
  for (let d = 1; d <= 200; d++) {
    const m = Math.round(r * d);
    if (Math.abs(m / d - r) < 1e-9) return rat(m, d);
  }
  throw Error("사건점이 분수가 아닙니다.");
}

function check(slots: readonly string[]) {
  const [m, c, t] = slots.map(int) as [number, number, number];
  need(t > 0);
  // 다른 길: f(x)=x²−2ax+ma+c 의 실근이 (0, t) 에 드는지는 중근이 되거나 근이 0 · t 를 지날 때만 바뀐다.
  const D = m * m + 4 * c; // a²−ma−c=0 의 판별식
  const events: number[] = [];
  if (D >= 0) events.push((m - Math.sqrt(D)) / 2, (m + Math.sqrt(D)) / 2);
  if (m !== 0) events.push(-c / m);
  if (m !== 2 * t) events.push(-(t * t + c) / (m - 2 * t));
  const pts = [...new Set(events.map((e) => Math.round(e * 1e9) / 1e9))].sort(
    (x, y) => x - y,
  );
  need(pts.length > 0);
  const ok = (a: number) => {
    const d = a * a - (m * a + c);
    if (d < -1e-12) return true;
    const r = Math.sqrt(Math.max(d, 0));
    return ![a - r, a + r].some((x) => x > 1e-9 && x < t - 1e-9);
  };
  // 사건점 사이와 바깥은 그 가운데 한 점으로, 사건점은 그 점으로 판정한다.
  const out: Set_ = [];
  const P = pts.map(toRat);
  const mids = [
    pts[0]! - 1,
    ...pts.slice(1).map((p, i) => (p + pts[i]!) / 2),
    pts.at(-1)! + 1,
  ];
  for (const [i, mid] of mids.entries())
    if (ok(mid))
      out.push({
        lo: i ? P[i - 1]! : null,
        hi: i < P.length ? P[i]! : null,
        loC: false,
        hiC: false,
      });
  for (const [i, p] of pts.entries())
    if (ok(p)) out.push({ lo: P[i]!, hi: P[i]!, loC: true, hiC: true });
  const S = norm(out);
  const ends = S.flatMap((v) => [v.lo, v.hi]).filter(
    (x): x is Rat => x !== null,
  );
  return res(say(S), ...ends.map((x) => n(x[0], x[1])));
}

export const disjointRootLocation = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화상",
  title: "실근의 집합과 구간이 서로소가 되는 범위",
  ability: "reasoning",
  plan: "A=∅ 인 경우, 두 근이 모두 B 밖의 한쪽에 있는 경우, 두 근이 B 의 양쪽에 있는 경우를 판별식 · 축 · 끝값으로 각각 구해 합친다.",
  why: "서로소인 경우는 A 가 공집합일 때와 실근이 B 밖에 있을 때로 나뉘고, 실근이 밖에 있는 경우도 한쪽인지 양쪽인지에 따라 조건이 달라 셋을 모두 합쳐야 한다.",
  concepts: [3, 8],
  pre: ["h1-02-26-c1", "h1-02-32-c1"],
  bundle: "Q",
  signed: true,
  prompt:
    "두 집합 $A=\\{x\\mid x^2-2ax+@a+@=0\\}$, $B=\\{x\\mid 0<x<@\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 실수 $a$의 값의 범위는? (단, $x$는 실수이다.)",
  args: [],
  more: {
    domain:
      "u<w 는 0 이 아닌 −10 ~ 12 의 정수(m=u+w, c=−uw, |m|≥2, |c|≤48), t 는 2 ~ 5. 근이 0, t 가 되는 a 는 분모 4 이하",
    when: "∅ · 양쪽 · 한쪽 경우가 모두 답을 바꾸고, 두 근이 한쪽에 있는 경우는 0 이하 · t 이상 가운데 하나만 답에 든다. 서로 다른 오답 범위가 넷 이상이다.",
    branch: "두 근이 모두 0 이하 / 두 근이 모두 t 이상",
    load: "경우 넷, 조건 아홉",
    each: (): Args[] => [
      [-5, 1, 4],
      [4, 8, 5],
      [-6, -2, 4],
      [2, 6, 2],
      [-8, -4, 2],
      [-10, -2, 2],
      [3, 9, 5],
      [-9, -3, 3],
      [3, 6, 4],
    ],
    test: (u, w, t) => {
      const k = cases(u, w, t);
      // 끝값은 분모 4 이하 — 근이 0, t 가 되는 a 가 무거운 분수이면 보기만 길어진다.
      const ends = [
        rat(-k.c, k.m),
        ...(k.m === 2 * t ? [] : [rat(-(t * t + k.c), k.m - 2 * t)]),
      ];
      if (ends.some((x) => x[1] > 4 || Math.abs(x[0] / x[1]) > 12))
        return "끝값이 무거운 분수이다";
      if (Math.abs(k.c) > 48) return "상수항이 크다";
      if (same(k.answer, k.wrong.noEmpty))
        return "A=∅ 인 경우가 답을 바꾸지 않는다";
      if (same(k.answer, k.wrong.noStraddle))
        return "양쪽인 경우가 답을 바꾸지 않는다";
      if (same(k.answer, k.wrong.noSide))
        return "한쪽인 경우가 답을 바꾸지 않는다";
      if (Boolean(k.L.length) === Boolean(k.R.length))
        return "두 근이 한쪽에 있는 경우가 둘 다이거나 없다";
      if (k.answer.length > 3) return "범위가 너무 잘게 나뉜다";
      if (wrongsOf(u, w, t).length < 4) return "서로 다른 오답이 넷보다 적다";
      return loose(build(u, w, t), (s) => check(s));
    },
    count: 10,
    twin: (...x) => canon(...x),
    // 같은 방정식은 B 의 끝만 바꾸어 다시 쓰지 않는다.
    same: (...x) => {
      const g = gcd(gcd(x[0], x[1]), x[2]) || 1;
      return [
        `Qroot:${canon(...x)}`,
        `QrootEq:${x[0]}|${x[1]}`,
        `QrootScaled:${canon(x[0] / g, x[1] / g, x[2] / g)}`,
      ];
    },
    // 묶음 Q 에 더하는 판단 «근의 위치» — A=∅ 만 보고 실근이 있는 경우를 빼면 남는 범위
    drop: (u, w) => `$${u}<a<${w}$`,
    audit: (...x) => {
      const c = build(...x);
      if (check(c.slots!.map(String)).answer !== say(cases(...x).answer))
        return "사건점마다 따져 본 범위가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

/** x 를 t−x 로 바꾼 문항((u, w) → (t−w, t−u))을 같게 보는 열쇠 */
function canon(u: number, w: number, t: number): string {
  const a = `${u}|${w}|${t}`;
  const b = `${t - w}|${t - u}|${t}`;
  return a < b ? a : b;
}

function build(u: number, w: number, t: number): HighCase {
  const k = cases(u, w, t);
  const { m, c } = k;
  const f0 = linTex(m, c);
  const ft = linTex(m - 2 * t, t * t + c);
  const got = (S: Set_) =>
    S.length ? `${say(S)}이다` : "이를 모두 만족시키는 $a$는 없다";
  const side = k.L.length ? "L" : "R";
  const answer = say(k.answer);
  return {
    branch: side === "L" ? "두 근이 모두 0 이하" : "두 근이 모두 t 이상",
    form: 0,
    slots: [m, c, t],
    answer,
    steps: [
      `$f(x)=x^2-2ax${m < 0 ? "" : "+"}${linTex(m, c)}$로 놓으면 $A$는 방정식 $f(x)=0$의 실근의 집합이다. $A$, $B$가 서로소이려면 $A=\\varnothing$이거나, $f(x)=0$의 실근이 모두 $0$ 이하 또는 $${t}$ 이상이어야 한다.`,
      `(i) $A=\\varnothing$: $\\frac{D}{4}=a^2${signed(-m)}a${signed(-c)}=(a${signed(-u)})(a${signed(-w)})<0$에서 $${u}<a<${w}$이다.`,
      `(ii) 두 근이 모두 $0$ 이하: 축에서 $a\\le 0$, $\\frac{D}{4}\\ge 0$에서 $a\\le ${u}$ 또는 $a\\ge ${w}$, $f(0)=${f0}\\ge 0$이어야 하므로 ${got(k.L)}.`,
      `(iii) 두 근이 모두 $${t}$ 이상: 축에서 $a\\ge ${t}$, $\\frac{D}{4}\\ge 0$, $f(${t})=${ft}\\ge 0$이어야 하므로 ${got(k.R)}.`,
      `(iv) 한 근은 $0$ 이하, 다른 근은 $${t}$ 이상: $f(0)=${f0}\\le 0$, $f(${t})=${ft}\\le 0$이어야 하므로 ${got(k.S)}.`,
      `(i) ~ (iv)를 합하면 구하는 범위는 ${answer}이다.`,
    ],
    wrong: wrongsOf(u, w, t),
  };
}
