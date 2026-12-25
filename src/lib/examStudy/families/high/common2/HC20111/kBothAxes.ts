/**
 * 11-4 문자가 든 원이 두 축에 접할 때 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «일반형과 접할 조건».
 *
 * 판단: 완전제곱식으로 중심 (k+p, αk+β) · r² 을 k 의 식으로 나타내고, 두 축에 접하므로 |k+p| = |αk+β| = r.
 * |a| = |b| 에서 a = b 또는 a = −b — 두 경우에서 k 가 하나씩 나온다(α ≠ ±1). 그 k 마다 r² = a² 인지(접하는지),
 * r² > 0 인지(원인지)를 보아 버릴 것을 버린다(총괄 답 ⑤ · ②).
 * 갈래 셋 = 두 k 가 모두 맞는다(합) · a = −b 에서 나온 k 만 맞는다 · a = b 에서 나온 k 만 맞는다.
 * 앞의 둘은 a = b 만 본 답이 틀린다 — 갈래를 3 · 3 · 2 로 두어 a = −b 까지 보아야 맞는 문항이 절반을 넘는다(총괄 답 ⑤).
 * 묻는 것은 모두 «모든 실수 k 의 값의 합»(한 갈래에 k 가 하나여도 같은 물음 — 갈래가 발문에서 드러나지 않게).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ④ 조건 하나만(|a| = |b| 만 보고 접하는지 확인하지 않음 — 두 k 의 합)
 * · a = b 만 봄(마지막 갈래에서는 정답과 같다 — 그 갈래가 소수인 까닭).
 * 검산은 인쇄된 글의 k 에 정수를 차례로 넣어 다시 읽고 두 축에 접하는 k 를 모두 찾아 더한다.
 */
import { E, coefOf, n, need, put, q, res, val } from "../../check";
import { spec } from "../../spec";
import { ft, pick, poly, scrub, span, usedBefore } from "./kit";

const KEY = "both-axes-tangent-parameter";
/**
 * α(중심의 y좌표의 k 의 계수) · a = b 의 k · a = −b 의 k · r² 의 k² 계수를 정하는 t(±1) · 맞는 쪽(0 a = b · 1 a = −b) · e.
 * 상수항은 (k+p)² + t(k−v)(k−e) — v 는 맞는 쪽의 k. e 가 다른 쪽의 k 이면 두 k 가 모두 맞는다.
 */
type Args = [
  alpha: number,
  kp: number,
  km: number,
  t: number,
  side: number,
  e: number,
];
const BRANCH = [
  "두 k 가 모두 맞는다",
  "a = −b 의 k 만 맞는다",
  "a = b 의 k 만 맞는다",
] as const;

const signed = (s: string) => (s.startsWith("-") ? s : `+${s}`);
const lin = (c1: number, c0: number) =>
  poly([
    [c1, "k"],
    [c0, ""],
  ]);

function solve(...[alpha, kp, km, t, side, e]: Args) {
  const p2 = (alpha - 1) * kp - (1 + alpha) * km;
  const b2 = -(1 + alpha) * km - (alpha - 1) * kp;
  const [p, beta] = [p2 / 2, b2 / 2];
  const v = side ? km : kp;
  const o = side ? kp : km;
  const both = e === o;
  const branch = both ? 0 : side ? 1 : 2;
  // C(k) = (k+p)² + t(k−v)(k−e)
  const c2 = 1 + t;
  const c1 = 2 * p - t * (v + e);
  const c0 = p * p + t * v * e;
  const a = (k: number) => k + p;
  const b = (k: number) => alpha * k + beta;
  const C = (k: number) => c2 * k * k + c1 * k + c0;
  const r2 = (k: number) => a(k) ** 2 + b(k) ** 2 - C(k);
  // r²(k) = R2 k² + R1 k + R0
  const R = [
    1 + alpha * alpha - c2,
    2 * p + 2 * alpha * beta - c1,
    p * p + beta * beta - c0,
  ];
  const answer = both ? kp + km : v;
  return {
    p,
    beta,
    v,
    o,
    both,
    branch,
    c2,
    c1,
    c0,
    a,
    b,
    r2,
    R,
    answer,
    p2,
    b2,
  };
}

/** 인쇄할 x²+y² 뒤의 글 */
function slotText(...a: Args): string {
  const [alpha] = a;
  const s = solve(...a);
  return signed(
    poly([
      [-2, "kx"],
      [-2 * s.p, "x"],
      [-2 * alpha, "ky"],
      [-2 * s.beta, "y"],
      [s.c2, "k^{2}"],
      [s.c1, "k"],
      [s.c0, ""],
    ]),
  );
}

/** 완전제곱식의 좌변 (x−a(k))²+(y−b(k))² — 해설과 검산이 같은 글을 쓴다 */
const lhsText = (a1: number, a0: number, b1: number, b0: number) =>
  `(x${signed(lin(-a1, -a0))})^{2}+(y${signed(lin(-b1, -b0))})^{2}`;

function bad(...a: Args): string | false {
  const [alpha, kp, km, , side, e] = a;
  if (kp === km) return "두 k 가 같다";
  const s = solve(...a);
  if (s.p2 % 2 || s.b2 % 2) return "중심의 좌표가 정수가 아님";
  if (s.both && side) return "두 k 가 모두 맞는 갈래는 한 번만";
  if (e === s.v && !s.both) return "e 가 맞는 k 와 같음";
  if (!s.a(s.v)) return "맞는 k 에서 반지름이 0";
  if (s.both && !s.a(s.o)) return "다른 k 에서 반지름이 0";
  if (!s.answer) return "답이 0";
  // ④ 조건 하나만 — |a| = |b| 의 두 k 를 모두 더함
  if (!s.both && kp + km === s.answer) return "조건 하나만 본 값이 정답과 같다";
  // a = b 만 봄 — 앞의 두 갈래에서는 정답과 달라야 한다
  if (s.branch !== 2 && kp === s.answer) return "a = b 만 본 값이 정답과 같다";
  if (Math.abs(s.p) > 9 || Math.abs(s.beta) > 12) return "중심의 상수가 큼";
  if (Math.abs(s.c1) > 40 || Math.abs(s.c0) > 80) return "상수항이 큼";
  if (!s.c0) return "상수항의 상수가 0";
  const nums = (slotText(...a).match(/\d+/g) ?? []).map(Number);
  if (nums.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  for (const k of s.both ? [s.v, s.o] : [s.v])
    if (usedBefore(s.a(k), s.b(k), s.a(k) ** 2)) return "HC20110 이 쓴 원";
  void alpha;
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1, 2].map((br) =>
    list.filter((a) => solve(...a).branch === br),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건 */
const REVIEWED: Args[] = [
  [3, 1, -4, 1, 0, -4],
  [-2, 3, -1, -1, 1, -3],
  [-3, -1, -2, 1, 0, 3],
  [-3, 3, -2, -1, 0, -2],
  [3, 4, 3, -1, 1, 5],
  [3, 4, -2, -1, 0, -1],
  [-3, -1, 3, -1, 1, 0],
  [-3, 1, 2, -1, 0, -2],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      [-3, -2, 2, 3].flatMap((alpha) =>
        span(-4, 4).flatMap((kp) =>
          span(-4, 4).flatMap((km) =>
            [-1, 1].flatMap((t) =>
              [0, 1].flatMap((side) =>
                span(-5, 5)
                  .map((e): Args => [alpha, kp, km, t, side, e])
                  .filter((a) => !bad(...a)),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      600,
    ),
  ));

/** 인쇄된 글의 k 에 정수를 넣어 중심과 r² 을 읽는다(원이 아니어도 읽는다) */
function readAt(text: string, k: number) {
  const s = put(E(`x^{2}+y^{2}${text}`), "k", k);
  const half = q(1, 2);
  const a = coefOf(s, "x").mul(half).neg();
  const b = coefOf(s, "y").mul(half).neg();
  const C = val(put(put(s, "x", 0), "y", 0));
  const r2 = a.mul(a).add(b.mul(b)).sub(C);
  const num = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
  return { a: num(a), b: num(b), r2: num(r2) };
}
/** 두 축에 접하는 정수 k 모두 */
function byText(text: string): number[] {
  const hits: number[] = [];
  for (let k = -200; k <= 200; k++) {
    const c = readAt(text, k);
    if (c.r2 > 0 && c.a * c.a === c.r2 && c.b * c.b === c.r2) hits.push(k);
  }
  return hits;
}

export const kBothAxes = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "문자가 든 원이 두 축에 접할 때",
  ability: "calculation",
  plan: "완전제곱식으로 중심과 반지름의 제곱을 k 의 식으로 나타내고, 두 축에 접하므로 |중심의 x좌표| = |중심의 y좌표| = r 로 놓는다. a = b 와 a = −b 에서 나온 k 마다 r² = a² 인지, 원이 되는지 확인한다.",
  why: "두 축에 접하는 원은 중심의 두 좌표의 절댓값이 같고 그 값이 반지름이다 — |a| = |b| 에는 a = b 와 a = −b 두 경우가 있고, 그렇게 나온 k 에서 반지름이 정말 그 값인지는 따로 확인해야 한다.",
  concepts: [3],
  pre: [],
  bundle: "일반형과 접할 조건",
  prompt: [
    "방정식 $x^{2}+y^{2}@=0$이 나타내는 원이 $x$축과 $y$축에 동시에 접하도록 하는 모든 실수 $k$의 값의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심 (k+p, αk+β) · α 는 ±2 · ±3 · a = b 와 a = −b 의 k 는 -4 ~ 4 의 서로 다른 정수 · 상수항은 (k+p)² + t(k−v)(k−e) · HC20110 이 쓴 원은 뺀다",
    when: "|a| = |b| 의 두 k 를 다 더한 값(조건 하나만)이 한 k 만 맞는 갈래에서 정답과 다르다. 앞의 두 갈래는 a = b 만 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 한 번 · |a| = |b| 두 경우 · k 마다 r² 확인",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    // k 를 옮기거나(k → k + s) 뒤집어도(k → −k 와 x · y 의 부호를 함께) 같은 문항, y 의 부호를 바꾸면 α 의 부호와 a = b · a = −b 가
    // 맞바뀐다 — α 의 크기 · t · d = (다른 k) − (맞는 k) 의 크기 · d 의 부호를 곱한 e − (맞는 k).
    // 같은 원 열쇠는 쓰지 않는다: 두 축에 접하는 원은 반지름마다 하나뿐이라 11-2 · HC20110 이 반지름 1 ~ 9 를 다 쓴다 —
    // 이 유형의 원은 풀이의 한 걸음이고 문항을 가르는 것은 k 의 짜임이다(HC20110 이 쓴 원은 `test` 가 여전히 뺀다).
    same: (...a) => {
      const [alpha, , , t, , e] = a;
      const s = solve(...a);
      const d = s.o - s.v;
      const f = s.both ? "both" : `one|${Math.sign(d) * (e - s.v)}`;
      return [`h2f11:kboth:${Math.abs(alpha)}|${t}|${Math.abs(d)}|${f}`];
    },
    // 11-3 에 더한 판단(|a| = |b| 의 두 경우 · k 마다 접하는지 확인)을 뺀 값 — 앞 두 갈래는 a = b 만, 마지막 갈래는 확인 없이 두 k 의 합
    drop: (...a) => {
      const [, kp, km] = a;
      const s = solve(...a);
      return `$${ft(s.branch === 2 ? kp + km : kp)}$`;
    },
    count: 8,
    audit(...a) {
      const got = byText(slotText(...a));
      const s = solve(...a);
      const want = s.both ? [s.v, s.o] : [s.v];
      return (
        (got.length !== want.length ||
          got.reduce((x, y) => x + y, 0) !== s.answer) &&
        "k 를 넣어 다시 읽은 값과 다르다"
      );
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [alpha, kp, km] = a;
    const s = solve(...a);
    const slot = slotText(...a);
    const lhs = lhsText(1, s.p, alpha, s.beta);
    const rhs = poly([
      [s.R[0]!, "k^{2}"],
      [s.R[1]!, "k"],
      [s.R[2]!, ""],
    ]);
    const A = lin(1, s.p);
    const B = lin(alpha, s.beta);
    const pt = (k: number) => `(${ft(s.a(k))}, ${ft(s.b(k))})`;
    const look = (k: number) => {
      const r2 = s.r2(k);
      const head = `$k=${ft(k)}$이면 중심은 $${pt(k)}$이고 $r^{2}=${ft(r2)}$이다.`;
      if (r2 <= 0)
        return `${head} 반지름의 길이의 제곱이 $0$ 이하이므로 원이 아니다.`;
      if (r2 !== s.a(k) ** 2)
        return `${head} 중심의 좌표의 절댓값 $${Math.abs(s.a(k))}$의 제곱 $${s.a(k) ** 2}$과 다르므로 두 축에 접하지 않는다.`;
      return `${head} 이 값이 $${Math.abs(s.a(k))}^{2}$이므로 두 축에 접한다.`;
    };
    const last = s.both
      ? `따라서 구하는 $k$의 값은 $${ft(kp)}$, $${ft(km)}$이고 그 합은 $${ft(s.answer)}$이다.`
      : `따라서 구하는 $k$의 값은 $${ft(s.v)}$ 하나뿐이고 그 합은 $${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[s.branch],
      form: 0,
      slots: [slot],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `$x^{2}+y^{2}${slot}=0$을 완전제곱식으로 나타내면 $${lhs}=${rhs}$이므로 중심은 $(${A}, ${B})$, 반지름의 길이의 제곱은 $r^{2}=${rhs}$이다.`,
        `원이 $x$축과 $y$축에 동시에 접하므로 반지름의 길이는 중심의 $x$좌표의 절댓값, $y$좌표의 절댓값과 같다. 곧 $|${A}|=|${B}|=r$이다.`,
        `$|${A}|=|${B}|$에서 $${A}=${B}$ 또는 $${A}=${lin(-alpha, -s.beta)}$이므로 $k=${ft(kp)}$ 또는 $k=${ft(km)}$이다.`,
        look(kp),
        look(km),
        last,
      ],
    });
  },
  check([slot]) {
    const t = String(slot);
    const hits = byText(t);
    need(hits.length > 0, "두 축에 접하는 k 가 없습니다.");
    // 사실: 완전제곱식의 좌변과 r² 의 k 의 식(k = 0, 1, 2 에서 읽어 맞춘다)
    const [c0, c1, c2] = [0, 1, 2].map((k) => readAt(t, k));
    const lhs = lhsText(c1!.a - c0!.a, c0!.a, c1!.b - c0!.b, c0!.b);
    const R2 = (c2!.r2 - 2 * c1!.r2 + c0!.r2) / 2;
    const R1 = c1!.r2 - c0!.r2 - R2;
    const rhs = poly([
      [R2, "k^{2}"],
      [R1, "k"],
      [c0!.r2, ""],
    ]);
    return res(n(hits.reduce((x, y) => x + y, 0)), [E(lhs), E(rhs)]);
  },
});
