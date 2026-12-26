/**
 * 16-4 중심이 원점이 아닌 원의 기울기가 주어진 접선 (응용 · 객관식 · 그림 없음). 설계 §3 · 묶음 «기울기».
 *
 * 판단: 기울기가 m 인 직선 y = mx + n 이 원 (x − a)² + (y − b)² = r² 에 접하면 중심 (a, b) 와 직선 mx − y + n = 0 사이의
 * 거리가 r 이다 → |ma − b + n| = r√(m² + 1) → n = b − ma ± r√(m² + 1) → 발문이 고른 쪽(y절편이 큰 것 / 작은 것).
 * 해설 · 오답 설명은 «평행이동» · «옮긴다»를 쓰지 않는다(총괄 HC20116 지시 1 — 뒤 차시).
 * 갈래: 기울기가 정수 / 분수(분수는 y절편이 유리수인 것만 — 지면의 수가 거칠지 않게). 묻는 쪽은 반씩.
 * 오답(같은 기울기의 직선 — 끝까지 셈함): 다른 쪽 접선 · b − ma 를 더하지 않음(원점 중심의 공식 그대로) · 중심의 부호를 바꿔 읽음 ·
 * x좌표의 부호만 바꿔 넣음(b + ma — 그래서 중심이 y축 위인 원은 빠진다). 근호가 남는 문항은 이 넷째 대신 «중심의 부호를 반대로 보고
 * 반대쪽 접선»을 둔다(첫 검토 1-2 — 근호 앞의 부호가 다른 보기가 둘이고 둘 다 짝이 있다). 정답의 자리는 공용 코드가 문항 차례로 돌린다.
 * 같은 문항 열쇠: `slopeKey(r², |p|, |q|)` — 중심만 다른 원은 16-1 · 16-3 · 16-8 의 원점 중심 문항과 같은 문항이다.
 */
import { E, eq, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  gcd2,
  is345,
  pick,
  pt,
  readEq,
  rootText,
  scrub,
  slopeKey,
  slopeScaled,
  slopeText,
  span,
  splitRoot,
  standard,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-slope-moved";
/** 갈래(0 정수 기울기 · 1 분수 기울기) · 묻는 쪽(0 y절편이 큰 것 · 1 작은 것) · 중심 · 반지름의 제곱 · 기울기 p/q */
type Args = [
  br: number,
  ask: number,
  h: number,
  k: number,
  R: number,
  p: number,
  q: number,
];
const BRANCH = ["기울기가 정수", "기울기가 분수"] as const;
const ASK = ["큰", "작은"] as const;

/** y절편 n = (base + c√N) / q 의 값과 글 */
type N = { base: number; c: number; N: number; q: number };
const valueOf = (n: N) => (n.base + n.c * Math.sqrt(n.N)) / n.q;
function nText(n: N): string {
  const [a, t] = splitRoot(n.N);
  const K = n.c * a;
  if (t === 1) return surd(n.base + K, n.q, 1).text;
  let [base, KK, den] = [n.base, K, n.q];
  const g = gcd2(gcd2(Math.abs(base), Math.abs(KK)), den) || 1;
  [base, KK, den] = [base / g, KK / g, den / g];
  const root = `${Math.abs(KK) === 1 ? "" : Math.abs(KK)}\\sqrt{${t}}`;
  const top =
    base === 0
      ? `${KK < 0 ? "-" : ""}${root}`
      : `${base}${KK < 0 ? "-" : "+"}${root}`;
  return den === 1 ? top : `\\dfrac{${top}}{${den}}`;
}
function lineText(p: number, q: number, n: N) {
  const m = `${slopeText(p, q, true)}x`;
  if (Math.abs(valueOf(n)) < 1e-12) return `y=${m}`;
  const t = nText(n);
  return `y=${m}${t.startsWith("-") ? t : `+${t}`}`;
}

type Cand = { n: N; why: string };
function solve(...g: Args) {
  const [, ask, h, k, R, p, q] = g;
  const s = ask ? -1 : 1;
  const S = p * p + q * q;
  // b − ma = (kq − ph)/q
  const N0 = k * q - p * h;
  const answer: N = { base: N0, c: s, N: R * S, q };
  const cands: Cand[] = [
    {
      n: { base: N0, c: -s, N: R * S, q },
      why: `두 접선 가운데 $y$절편이 ${ASK[1 - ask]} 것을 골랐다.`,
    },
    {
      n: { base: 0, c: s, N: R * S, q },
      why: "중심과 직선 사이의 거리를 쓰지 않고 중심이 원점인 원의 접선의 식을 그대로 썼다.",
    },
    {
      n: { base: -N0, c: s, N: R * S, q },
      why: "중심의 좌표의 부호를 바꿔 읽었다.",
    },
    // 근호가 남으면 근호 앞의 부호가 다른 보기가 다른 쪽 접선 하나뿐이라 짝으로 정답이 남는다 — 중심의 부호를 반대로 보고 반대쪽 접선을
    // 고른 것을 넣어 근호 앞의 부호가 다른 보기를 둘 다 짝이 있게 한다(첫 검토 1-2). 유리수로 합쳐지면 x좌표의 부호만 바꾼 것.
    isSq(R * S)
      ? {
          n: { base: k * q + p * h, c: s, N: R * S, q },
          why: "거리의 식에 중심을 넣을 때 $x$좌표의 부호만 바꿔 넣었다.",
        }
      : {
          n: { base: -N0, c: -s, N: R * S, q },
          why: `중심의 좌표의 부호를 바꿔 읽고, $y$절편이 ${ASK[1 - ask]} 것을 골랐다.`,
        },
  ];
  const seen = [valueOf(answer)];
  const wrongs: Cand[] = [];
  for (const w of cands) {
    if (seen.some((v) => Math.abs(v - valueOf(w.n)) < 1e-9)) continue;
    seen.push(valueOf(w.n));
    wrongs.push(w);
  }
  return { answer, wrongs, S, N0 };
}

const isSq = (v: number) => Math.round(Math.sqrt(v)) ** 2 === v;

function bad(...g: Args): string | false {
  const [br, ask, h, k, R, p, q] = g;
  if (br !== (q === 1 ? 0 : 1)) return "갈래와 기울기가 맞지 않음";
  if (ask !== 0 && ask !== 1) return "묻는 쪽";
  if (h === 0 && k === 0) return "중심이 원점";
  // x좌표의 부호만 바꾼 실수가 답과 같아지는 원(첫 검토 판에서도 빠졌다 — 넷째 보기를 바꿔도 그대로 뺀다)
  if (h === 0) return "중심이 y축 위";
  if (R < 2 || usedBefore(h, k, R)) return "앞 차시의 원";
  if (gcd2(Math.abs(p), q) !== 1) return "기울기가 약분됨";
  const s = solve(...g);
  if (br === 1 && !isSq(R * s.S)) return "분수 기울기의 y절편이 무리수";
  if (s.N0 === 0) return "중심이 원점을 지나는 기울기 m 의 직선 위";
  if (s.wrongs.length < 4) return "서로 다른 오답 넷이 없다";
  // 근호 앞의 부호 가드(첫 검토 1-2): 근호 앞의 부호가 정답과 다른 보기가 둘 이상이고, 저마다 같은 유리수 부분을 가진 바른 부호의 짝이 있다
  if (!isSq(R * s.S)) {
    const all = [s.answer, ...s.wrongs.map((w) => w.n)];
    const flip = all.filter((n) => n.c !== s.answer.c);
    if (flip.length < 2) return "근호 앞의 부호가 다른 보기가 하나뿐";
    if (
      !flip.every((f) =>
        all.some((n) => n.c === s.answer.c && n.base === f.base),
      )
    )
      return "짝이 없는 근호 앞의 부호 보기";
  }
  if (Math.abs(valueOf(s.answer)) > 30) return "y절편이 큼";
  return false;
}

const INT_SLOPES: [number, number][] = [1, -1, 2, -2, 3, -3].map((p) => [p, 1]);
const FRAC_SLOPES: [number, number][] = [
  [1, 2],
  [-1, 2],
  [1, 3],
  [-1, 3],
  [2, 3],
  [-2, 3],
  [3, 2],
  [-3, 2],
  [3, 4],
  [-3, 4],
  [4, 3],
  [-4, 3],
  [5, 12],
  [-5, 12],
  [1, 4],
  [-1, 4],
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const circles: [number, number, number][] = [];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const R of span(2, 30))
          if (!(h === 0 && k === 0) && !usedBefore(h, k, R))
            circles.push([h, k, R]);
    const lane = (
      br: number,
      ask: number,
      slopes: [number, number][],
      tag: string,
      want: (g: Args) => boolean = () => true,
    ) => {
      const list: Args[] = [];
      for (const [h, k, R] of pick(circles, `${KEY}:c:${tag}`, 300))
        for (const [p, q] of slopes) {
          const g: Args = [br, ask, h, k, R, p, q];
          if (!bad(...g) && want(g)) list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    const rational = (g: Args) => isSq(g[4] * (g[5] * g[5] + g[6] * g[6]));
    const frac345 = FRAC_SLOPES.filter(([p, q]) => is345(p, q));
    const fracRest = FRAC_SLOPES.filter(([p, q]) => !is345(p, q));
    // 갈래 · 묻는 쪽을 번갈아 · 정수 갈래에 유리수 답을 하나 · 3 : 4 : 5 는 넷째 자리마다만
    const lanes = [
      lane(0, 0, INT_SLOPES, "i0", (g) => !rational(g)),
      lane(1, 0, fracRest, "f0a"),
      lane(0, 1, INT_SLOPES, "i1", (g) => !rational(g)),
      lane(1, 0, frac345, "t0"),
      lane(0, 1, INT_SLOPES, "i1r", rational),
      lane(1, 0, fracRest, "f0b"),
      lane(0, 1, INT_SLOPES, "i1b", (g) => !rational(g)),
      lane(1, 1, fracRest, "f1"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

export const slopeTangentMoved = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "중심이 원점이 아닌 원의 기울기가 주어진 접선",
  ability: "understanding",
  plan: "기울기가 m 인 직선을 y = mx + n 으로 두고, 중심 (a, b) 와 이 직선 사이의 거리가 반지름과 같다는 식에서 n = b − ma ± r√(m² + 1) 을 구해 발문이 고른 쪽을 고른다.",
  why: "원의 접선은 중심과 직선 사이의 거리가 반지름과 같은 직선이다 — 중심이 원점이 아니면 거리의 식에 중심의 좌표가 들어가 y절편에 b − ma 가 더해진다.",
  concepts: [1],
  pre: [],
  bundle: "기울기",
  prompt: ASK.map(
    (w) => `원 $@$에 접하고 기울기가 $@$인 두 직선 가운데 $y$절편이 ${w} 것은?`,
  ),
  args: [],
  more: {
    domain:
      "중심 −4 ~ 4 의 정수 좌표(원점이 아님) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 기울기는 ±1, ±2, ±3 또는 분모가 2 · 3 · 4 · 12 인 분수(분수는 y절편이 유리수일 때만) · b − ma ≠ 0 · y절편 30 이하",
    when: "오답 넷(설명대로 끝까지 셈한 접선)이 서로 다르고 정답과도 다르다. 오답의 기울기는 정답과 같다.",
    branch: BRANCH.join(" / "),
    load: "점과 직선 사이의 거리 · 원의 중심과 반지름 · 기울기가 주어진 접선의 방정식 · 근호의 계산",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => [
      slopeKey(a[4], a[5], a[6]),
      slopeScaled(KEY, a[4], a[5], a[6]),
    ],
    count: 8,
    audit(...a) {
      const [, ask, h, k, R, p, q] = a;
      const got = byText(ask, standard(h, k, R), slopeText(p, q));
      if (got.line !== lineText(p, q, solve(...a).answer))
        return "인쇄된 수로 다시 구한 접선이 정답과 다르다";
      return false;
    },
    // 묶음의 바탕(중심과 직선 사이의 거리)을 빼면 원점 중심의 공식 그대로
    drop: (...a) => {
      const [, , , , , p, q] = a;
      const w = solve(...a).wrongs.find((x) => x.why.includes("원점"));
      return `$${lineText(p, q, (w ?? solve(...a).wrongs[0]!).n)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, h, k, R, p, q] = g;
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs.map((w) => [
      `$${lineText(p, q, w.n)}$`,
      w.why,
    ]);
    const m = slopeText(p, q);
    const mx = slopeText(p, q, true);
    const r = rootText(R);
    const m2 = q === 1 ? `${p * p}` : `\\dfrac{${p * p}}{${q * q}}`;
    const root = surd(1, q, s.S).text;
    const c = surd(1, q, R * s.S).text;
    // ma − b 의 글과 b − ma 의 글
    const shift = surd(-s.N0, q, 1).text;
    const base = surd(s.N0, q, 1).text;
    const inner = `n${shift.startsWith("-") ? shift : `+${shift}`}`;
    const chosen = lineText(p, q, s.answer);
    return scrub({
      branch: BRANCH[br]!,
      form: ask,
      slots: [standard(h, k, R), m],
      answer: `$${chosen}$`,
      wrong,
      steps: [
        `원 $${standard(h, k, R)}$의 중심은 $${pt(h, k)}$이고 반지름의 길이는 $r=${r}$이다.`,
        `기울기 $m=${m}$인 직선을 $y=${mx}x+n$, 곧 $${mx}x-y+n=0$이라 하면, 원에 접할 때 중심 $${pt(h, k)}$과 이 직선 사이의 거리가 $r$이므로 $\\dfrac{|${inner}|}{\\sqrt{m^{2}+1}}=r$이다.`,
        `$m^{2}+1=${m2}+1$이므로 $\\sqrt{m^{2}+1}=${root}$이고, $r\\sqrt{m^{2}+1}=${r}\\times ${root}=${c}$이다. 곧 $${inner}=${c}$ 또는 $${inner}=-${c}$이므로 $n=${base}+${c}$ 또는 $n=${base}-${c}$이다.`,
        `따라서 $y$절편이 ${ASK[ask]} 접선은 $${chosen}$이다.`,
      ],
    });
  },
  check([C0, m0], form) {
    const got = byText(form, String(C0), String(m0));
    // 사실: 반지름의 길이 · r√(m² + 1)
    return res(`$${got.line}$`, [eq("r", E(got.r)), E(got.c)]);
  },
});

/** 인쇄된 원과 기울기로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, C0: string, m0: string) {
  const c = readEq(C0.trim());
  need(
    Number.isInteger(c.h) && Number.isInteger(c.k) && Number.isInteger(c.r2),
    "원을 읽을 수 없습니다.",
  );
  const t = m0.trim();
  const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  const i = /^-?\d+$/.exec(t);
  need(!!f || !!i, "기울기를 읽을 수 없습니다.");
  const [p, q] = f
    ? [(f[1] ? -1 : 1) * Number(f[2]), Number(f[3])]
    : [Number(t), 1];
  const S = p * p + q * q;
  const n: N = {
    base: c.k * q - p * c.h,
    c: ask ? -1 : 1,
    N: c.r2 * S,
    q,
  };
  return {
    line: lineText(p, q, n),
    r: rootText(c.r2),
    c: surd(1, q, c.r2 * S).text,
  };
}
