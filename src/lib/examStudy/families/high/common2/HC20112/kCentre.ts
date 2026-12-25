/**
 * 12-4 문자가 든 원의 중심이 그리는 도형 (응용 — 첫 검토 fix-112a 11: 완전제곱식 · k 지우기 · 교점의 세 단계 · 단답형 · 그림 없음). 설계 §3 · 묶음 «중심 · 매개변수».
 *
 * 판단: x² + y² − 2(pk+q)x − 2(rk+s)y + (c₂k² + c₁k + c₀) = 0 을 완전제곱식으로 고치면 중심 (pk+q, rk+s) ·
 * 반지름의 길이의 제곱 α(k−u)² + v (v > 0) → 모든 실수 k 에서 원이다(총괄 답 4 — 해설에 한 줄로 까닭을 쓴다. 판별식은 다음 단원이라 쓰지 않는다).
 * 중심의 두 좌표에서 k 를 지우면 직선. 갈래: 두 좌표 모두 k / 한 좌표만 k(좌표축에 평행한 직선).
 * 묻는 것: 그 직선과 직선 y = 2x 의 교점 (a, b) 의 a + b(y = x 로 두면 한 좌표만 k 인 갈래의 답 2q 가 x 의 계수 −2q 와 같아 발문에 답이 보인다) / (두 좌표 모두 k 일 때만) x절편과 y절편의 합.
 * 핵심 실수(`test`): 중심의 부호를 바꿈(답의 부호가 바뀐다) · x, y 의 계수를 2 로 나누지 않음(답이 두 배) — 답이 0 이 아니면 다르다.
 * 같은 문항: k 를 −k 로 · x, y 맞바꿈 · 좌표의 부호 — 열쇠는 자취의 직선 |a|, |b| (작은 것부터) · |c| 를 공약수로 나눈 것.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { ft, gcd, pick, poly, scrub, span, sqText } from "./kit";

const KEY = "k-centre-locus";
/** 중심 (pk+q, rk+s) · 반지름의 제곱 α(k−u)² + v · 묻는 것(0 y=2x 와의 교점 · 1 절편의 합) */
type Args = [
  p: number,
  q: number,
  r: number,
  s: number,
  al: number,
  u: number,
  v: number,
  ask: number,
];
const BRANCH = [
  "중심의 두 좌표가 모두 k 의 식",
  "중심의 한 좌표만 k 의 식",
] as const;
const ASK = [
  "이 도형과 직선 $y=2x$의 교점의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하시오.",
  "이 도형의 $x$절편과 $y$절편의 합을 구하시오.",
] as const;

/** 방정식의 좌변 글: x², y², kx, x, ky, y, k², k, 상수 */
function lhsOf(
  p: number,
  q: number,
  r: number,
  s: number,
  c2: number,
  c1: number,
  c0: number,
) {
  return `x^{2}+y^{2}${tailOf(
    poly([
      [-2 * p, "kx"],
      [-2 * q, "x"],
      [-2 * r, "ky"],
      [-2 * s, "y"],
      [c2, "k^{2}"],
      [c1, "k"],
      [c0, ""],
    ]),
  )}`;
}
const tailOf = (t: string) =>
  t === "0" ? "" : t.startsWith("-") ? t : `+${t}`;

/** 자취의 직선 ax + by + c = 0 (공약수로 나누고 x 의 계수 — 없으면 y 의 계수 — 를 양수로) */
function locus(
  p: number,
  q: number,
  r: number,
  s: number,
): [number, number, number] {
  const raw: [number, number, number] =
    p === 0 ? [1, 0, -q] : r === 0 ? [0, 1, -s] : [r, -p, p * s - r * q];
  const g = gcd(gcd(Math.abs(raw[0]), Math.abs(raw[1])), Math.abs(raw[2])) || 1;
  const sign = Math.sign(raw[0] || raw[1]);
  return raw.map((x) => x / g / sign) as [number, number, number];
}
/** 직선 ax+by+c=0 에서 묻는 값(없으면 NaN) */
function value([a, b, c]: readonly number[], ask: number) {
  if (ask === 0) return a + 2 * b === 0 ? NaN : (-3 * c) / (a + 2 * b);
  return a === 0 || b === 0 ? NaN : -c / a - c / b;
}

function solve(...g: Args) {
  const [p, q, r, s, al, u, v, ask] = g;
  const c2 = p * p + r * r - al;
  const c1 = 2 * p * q + 2 * r * s + 2 * al * u;
  const c0 = q * q + s * s - al * u * u - v;
  const line = locus(p, q, r, s);
  const answer = value(line, ask);
  // 중심의 부호를 바꿈 · 2 로 나누지 않음
  const slips = [
    value(locus(-p, -q, -r, -s), ask),
    value(locus(2 * p, 2 * q, 2 * r, 2 * s), ask),
  ];
  return { c2, c1, c0, line, answer, slips };
}

function bad(...g: Args): string | false {
  const [p, , r, , al, , v, ask] = g;
  const s = solve(...g);
  if (p === 0 && r === 0) return "중심이 움직이지 않음";
  if (ask === 1 && (p === 0 || r === 0))
    return "축에 평행한 직선에는 절편이 하나";
  if (al === 0 && v <= 0) return "원이 아님";
  if (!Number.isFinite(s.answer) || !Number.isInteger(s.answer))
    return "답이 정수가 아님";
  if (
    ask === 1 &&
    (!Number.isInteger(s.line[2] / s.line[0]) ||
      !Number.isInteger(s.line[2] / s.line[1]))
  )
    return "절편이 정수가 아님";
  if (s.answer === 0) return "답이 0";
  // 첫 검토(fix-112a 2): 자취가 x + y = c 꼴이면 그 위의 모든 점에서 a + b = −c 라 교점을 구하지 않아도 답이 나온다
  if (ask === 0 && s.line[0] === s.line[1])
    return "자취가 x + y = c 꼴이라 교점 없이 a + b 가 정해진다";
  // 발문의 수(계수 · y=2x 의 2)와 답이 같으면 고르지 않는다(more.ts 의 echoes)
  const printed = [2 * p, 2 * g[1], 2 * r, 2 * g[3], s.c2, s.c1, s.c0, 2].map(
    Math.abs,
  );
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  if (s.slips.some((x) => x === s.answer)) return "실수의 값이 정답과 같다";
  if (Math.abs(s.c2) > 6 || Math.abs(s.c1) > 12 || Math.abs(s.c0) > 30)
    return "계수가 큼";
  if (s.c2 === 0 && s.c1 === 0) return "상수항에 k 가 없음";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lane = (a: Args) => (a[0] && a[2] ? a[7] : 2);
  const lanes = [0, 1, 2].map((l) => list.filter((a) => lane(a) === l));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/**
 * 첫 검토(fix-112a)를 지난 조건. 검토의 18(x² + y² − 2kx − 4x + 2ky + 6y + 6k + 7 = 0 — 자취가 x + y + 1 = 0 이라 교점을 구하지 않아도
 * a + b 가 정해지고, 20 의 원을 옮긴 꼴)은 검토의 새 방정식 x² + y² − 4kx − 2x + 2ky + 6y + 4k² + 6k + 5 = 0 으로 바꿨다(답 −3).
 */
const REVIEWED: Args[] = [
  [-1, -1, -1, 4, 2, 0, 1, 0],
  [0, -4, 1, -2, 2, -1, 4, 0],
  [1, -4, -2, -2, 1, 1, 2, 1],
  [0, 1, -1, 0, 1, 2, 5, 0],
  [2, 1, -1, -3, 1, -2, 1, 0],
  [0, 2, -2, -1, 2, 0, 6, 0],
  [1, -4, -1, -3, 2, -1, 4, 1],
  [0, 3, 1, -3, 2, 1, 2, 0],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-2, 2)
        .flatMap((p) =>
          span(-4, 4).flatMap((q) =>
            span(-2, 2).flatMap((r) =>
              span(-4, 4).flatMap((s) =>
                [0, 1, 2].flatMap((al) =>
                  span(-2, 2).flatMap((u) =>
                    span(1, 6).flatMap((v) =>
                      [0, 1].map((ask): Args => [
                        p,
                        q,
                        r,
                        s,
                        al,
                        al ? u : 0,
                        v,
                        ask,
                      ]),
                    ),
                  ),
                ),
              ),
            ),
          ),
        )
        .filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

/** k 의 일차식 글 */
const lin = (c: number, d: number) =>
  poly([
    [c, "k"],
    [d, ""],
  ]);
/** 완전제곱 (x − (pk+q))² 의 글 */
const sq = (v: string, c: number, d: number) =>
  c === 0
    ? sqText(v, d)
    : `(${poly([
        [1, v],
        [-c, "k"],
        [-d, ""],
      ])})^{2}`;

export const kCentre = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "문자가 든 원의 중심이 그리는 도형",
  ability: "calculation",
  plan: "방정식을 완전제곱식으로 고쳐 중심의 좌표를 k 의 식으로 쓰고, 반지름의 길이의 제곱이 모든 k 에서 양수임을 본다. 중심의 두 좌표에서 k 를 지워 x, y 의 관계식을 얻는다.",
  why: "중심의 좌표가 k 의 일차식이면 k 를 지운 관계식은 일차방정식이다 — 한 좌표에만 k 가 있으면 다른 좌표가 일정해 좌표축에 평행한 직선이다.",
  concepts: [1, 5],
  pre: [],
  bundle: "중심 · 매개변수",
  prompt: [
    ...ASK.map(
      (q) =>
        `실수 $k$의 값에 관계없이 방정식 $@=0$은 원을 나타낸다. $k$의 값이 변할 때 이 원의 중심이 그리는 도형은 직선이다. ${q}`,
    ),
  ],
  args: [],
  more: {
    domain:
      "중심 (pk+q, rk+s) 의 p, r 는 -2 ~ 2, q, s 는 -4 ~ 4 · 반지름의 제곱 α(k−u)² + v 의 α 는 0 ~ 2, u 는 -2 ~ 2, v 는 1 ~ 6 · 방정식의 k², k, 상수의 계수는 6 · 12 · 30 이하 · 답은 0 이 아닌 정수",
    when: "중심의 부호를 바꾼 값(답의 부호가 바뀜) · 2 로 나누지 않은 값(답이 두 배)이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식으로 중심과 반지름 · 모든 k 에서 원임을 확인 · k 를 지움",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [x, y, c] = solve(...a).line;
      const [m, n] = [Math.abs(x), Math.abs(y)].sort((i, j) => i - j);
      return [`h2f12:kcentre:${m},${n}|${Math.abs(c)}`];
    },
    count: 8,
    audit(...a) {
      const s = solve(...a);
      const got = byText(lhsOf(a[0], a[1], a[2], a[3], s.c2, s.c1, s.c0), a[7]);
      return got.value !== s.answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(중심을 k 의 식으로)에서 부호를 놓치면
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [p, q, r, s, al, u, v, ask] = g;
    const z = solve(...g);
    const lhs = lhsOf(p, q, r, s, z.c2, z.c1, z.c0);
    const R = poly([
      [p * p + r * r - z.c2, "k^{2}"],
      [2 * p * q + 2 * r * s - z.c1, "k"],
      [q * q + s * s - z.c0, ""],
    ]);
    const pos =
      al === 0
        ? `우변은 $${v}$로 양수이므로`
        : `우변은 $${R}${u === 0 ? "" : `=${al === 1 ? "" : al}${sqText("k", u)}+${v}`}$이고 $${al === 1 ? "" : al}${sqText("k", u)}\\ge0$이므로 항상 양수이다. 곧`;
    const [X, Y] = [lin(p, q), lin(r, s)];
    const [a, b, c] = z.line;
    const lineText = `${poly([
      [a, "x"],
      [b, "y"],
      [c, ""],
    ])}=0`;
    const path =
      p === 0 || r === 0
        ? `중심의 좌표를 $(x, y)$라 하면 $x=${X}$, $y=${Y}$이다. 중심의 ${p === 0 ? "$x$" : "$y$"}좌표는 $k$의 값에 관계없이 $${ft(p === 0 ? q : s)}$이므로, 중심이 그리는 도형은 직선 $${p === 0 ? "x" : "y"}=${ft(p === 0 ? q : s)}$이다.`
        : `중심의 좌표를 $(x, y)$라 하면 $x=${X}$, $y=${Y}$이고, 두 식에서 $k$를 지우면 $${lineText}$이다.`;
    const t = z.answer / 3;
    const last =
      ask === 0
        ? `이 직선과 직선 $y=2x$의 교점은 $(${ft(t)}, ${ft(2 * t)})$이므로 $a+b=${ft(z.answer)}$이다.`
        : `이 직선의 $x$절편은 $${ft(-c / a)}$, $y$절편은 $${ft(-c / b)}$이므로 그 합은 $${ft(z.answer)}$이다.`;
    return scrub({
      branch: BRANCH[p && r ? 0 : 1]!,
      form: ask,
      slots: [lhs],
      answer: `$${ft(z.answer)}$`,
      steps: [
        `주어진 방정식을 완전제곱식으로 고치면 $${sq("x", p, q)}+${sq("y", r, s)}=${R}$이다.`,
        `${pos} 실수 $k$의 값에 관계없이 원이고, 그 중심은 $(${X}, ${Y})$이다.`,
        path,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(String(slots[0]), form);
    return res(num(got.value), [got.path, E(got.rText), ...got.centre]);
  },
});

/** 인쇄된 방정식으로(저작 쪽 셈을 부르지 않는다): 항을 읽어 중심 · 반지름의 제곱 · 자취를 다시 셈한다 */
function byText(lhs: string, ask: number) {
  const t: Record<string, number> = {};
  for (const m of lhs.matchAll(/([+-]?)([^+-]+)/g)) {
    const r = /^(\d*)(x\^\{2\}|y\^\{2\}|k\^\{2\}|kx|ky|k|x|y)?$/.exec(m[2]!);
    need(!!r && (r[1] !== "" || r[2] !== undefined), "항을 읽을 수 없습니다.");
    const key = r![2] ?? "";
    need(!(key in t), "같은 항이 두 번 있습니다.");
    t[key] = (m[1] === "-" ? -1 : 1) * (r![1] === "" ? 1 : Number(r![1]));
  }
  need(t["x^{2}"] === 1 && t["y^{2}"] === 1, "원의 방정식 꼴이 아닙니다.");
  const g = (k: string) => t[k] ?? 0;
  const [p, q, r, s] = [-g("kx") / 2, -g("x") / 2, -g("ky") / 2, -g("y") / 2];
  // 반지름의 제곱 A k² + B k + C 가 모든 k 에서 양수
  const [A, B, C] = [
    p * p + r * r - g("k^{2}"),
    2 * p * q + 2 * r * s - g("k"),
    q * q + s * s - g(""),
  ];
  need(
    A > 0 ? B * B < 4 * A * C : A === 0 && B === 0 && C > 0,
    "모든 k 에서 원이 아닙니다.",
  );
  need(p !== 0 || r !== 0, "중심이 움직이지 않습니다.");
  const line =
    p === 0 ? [1, 0, -q] : r === 0 ? [0, 1, -s] : [r, -p, p * s - r * q];
  const val =
    ask === 0
      ? (-3 * line[2]!) / (line[0]! + 2 * line[1]!)
      : -line[2]! / line[0]! - line[2]! / line[1]!;
  need(Number.isFinite(val), "답이 없습니다.");
  // 사실: 두 좌표 모두 k 이면 공약수로 나눈 자취의 직선(해설에 쓴 꼴) · 한 좌표만 k 이면 그 일정한 좌표
  const h =
    gcd(gcd(Math.abs(line[0]!), Math.abs(line[1]!)), Math.abs(line[2]!)) || 1;
  const sg = Math.sign(line[0]! || line[1]!) * h;
  return {
    value: val,
    path:
      p === 0 || r === 0
        ? num(p === 0 ? q : s)
        : E(`(${line[0]! / sg})x+(${line[1]! / sg})y+(${line[2]! / sg})`),
    rText: `(${A})k^{2}+(${B})k+(${C})`,
    // 중심의 두 좌표(해설의 «x=…», «y=…»)
    centre: [
      { name: "x", value: E(`(${p})k+(${q})`) },
      { name: "y", value: E(`(${r})k+(${s})`) },
    ],
  };
}
