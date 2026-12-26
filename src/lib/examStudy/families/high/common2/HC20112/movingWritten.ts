/**
 * 12-11 원 위의 점으로 정해지는 점의 자취(과정) (응용 — 첫 검토 fix-112a 11: 12-5 · 12-6 과 같은 일에 전개만 더함 · 서술형 · 그림 없음). 설계 §3 · 묶음 «움직이는 점».
 *
 * 판단: 원(일반형)을 완전제곱식으로 → P(s, t) · 구하는 점 (x, y) → 관계식(내분점 · 무게중심) → s, t 를 x, y 로 →
 * 원의 방정식에 넣어 정리 → 표준형 → 전개해 일반형의 계수.
 * 갈래: 선분 AP 의 m : n 내분점(m ≠ n) / 삼각형 ABP 의 무게중심. 묻는 것: 자취의 방정식 x² + y² + ax + by + c = 0 의 a + b + c.
 * 채점(첫 검토 HC20111 의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다(0 점은 실수 칸) · 앞 기준의 틀린 식을 바르게
 * 이어 간 답은 뒤 기준에서 다시 깎지 않는다 · 중심은 내분점(무게중심)으로, 반지름은 m/(m+n) 배(1/3 배)로 바로 구하는 풂도 받는다(총괄 답 10).
 * 핵심 실수(`test`): ④ 반지름을 처음 원의 것 그대로 · ⑤ 내분의 비를 거꾸로(내분점) · 3 으로 나누지 않음(무게중심).
 * 같은 문항 열쇠: 12-5 의 내분점 꼴 · 12-6 의 무게중심 꼴 · 자취의 원.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  circleKey,
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readCircle,
  scrub,
  seg,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "moving-point-locus-written";
/** 갈래(0 내분점 · 1 무게중심) · 처음 원의 중심 (h, k) · 반지름의 제곱 R² · A(a₁, a₂) · B(b₁, b₂)(무게중심만) · 비 m : n(내분점만) */
type Args = [
  br: number,
  h: number,
  k: number,
  R2: number,
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  m: number,
  n: number,
];
const BRANCH = ["내분점", "무게중심"] as const;
const RATIOS: readonly [number, number][] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];
const ASK =
  "자취의 방정식을 $x^{2}+y^{2}+ax+by+c=0$ 꼴로 나타낼 때 $a+b+c$의 값을 구하는 과정을 서술하시오. (단, $a$, $b$, $c$는 상수이다.)";

const value = (X: number, Y: number, r2: number) =>
  -2 * X - 2 * Y + X * X + Y * Y - r2;

/** 자취의 중심 · 반지름의 제곱(내분점: (nA + mC)/(m+n) · m²R²/(m+n)² / 무게중심: (A + B + C)/3 · R²/9) */
function locus(...[br, h, k, R2, a1, a2, b1, b2, m, n]: Args) {
  return br
    ? { X: (a1 + b1 + h) / 3, Y: (a2 + b2 + k) / 3, r2: R2 / 9 }
    : {
        X: (n * a1 + m * h) / (m + n),
        Y: (n * a2 + m * k) / (m + n),
        r2: (m * m * R2) / (m + n) ** 2,
      };
}

function solve(...a: Args) {
  const [br, h, k, R2, a1, a2, b1, b2, m, n] = a;
  const L = locus(...a);
  const answer = value(L.X, L.Y, L.r2);
  // ④ 반지름을 그대로 · ⑤ 비를 거꾸로(내분점) · 3 으로 나누지 않음(무게중심)
  const other = br
    ? value(a1 + b1 + h, a2 + b2 + k, R2)
    : (() => {
        const r = locus(0, h, k, R2, a1, a2, 0, 0, n, m);
        return value(r.X, r.Y, r.r2);
      })();
  const slips = [
    value(L.X, L.Y, R2),
    other,
    -2 * L.X - 2 * L.Y + L.X ** 2 + L.Y ** 2 + L.r2,
  ];
  return { ...L, answer, slips, C: h * h + k * k - R2, b: [b1, b2] };
}

/** 직선 AB 가 원과 만나면 P 가 직선 AB 위에 오는 때를 뺀다고 밝힌다(12-6 과 같은 판정) */
function meets(
  h: number,
  k: number,
  R2: number,
  a1: number,
  a2: number,
  b1: number,
  b2: number,
) {
  const [dx, dy] = [b1 - a1, b2 - a2];
  const cross = dx * (k - a2) - dy * (h - a1);
  return cross * cross <= R2 * (dx * dx + dy * dy);
}

function bad(...a: Args): string | false {
  const [br, h, k, R2, a1, a2, b1, b2, m, n] = a;
  const s = solve(...a);
  if (![s.X, s.Y, s.r2].every(Number.isInteger))
    return "자취의 원이 정수가 아님";
  const d2 = (a1 - h) ** 2 + (a2 - k) ** 2;
  if (d2 === R2 || d2 === 0) return "정점이 원 위 · 중심";
  if (br && ((b1 - h) ** 2 + (b2 - k) ** 2 === R2 || (a1 === b1 && a2 === b2)))
    return "B 가 원 위 · A 와 같음";
  if (Math.abs(s.C) > 60) return "상수항이 큼";
  // 첫 검토(fix-112a 6): 두 점의 좌표의 합이 (0, 0) 이면 두 점을 빠뜨리고 원의 좌표만 3 으로 나눠도 답이 맞는다
  if (br && a1 + b1 === 0 && a2 + b2 === 0) return "두 점의 좌표의 합이 (0, 0)";
  if (usedBefore(h, k, R2) || usedBefore(s.X, s.Y, s.r2))
    return "앞 차시가 쓴 원";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if (s.answer === 0 || Math.abs(s.answer) > 60) return "답이 0 이거나 큼";
  const printed = [2 * h, 2 * k, s.C, a1, a2, ...(br ? [b1, b2] : [m, n])].map(
    Math.abs,
  );
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((br) => list.filter((a) => a[0] === br));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/**
 * 첫 검토(fix-112a)를 지난 조건. 검토의 73(A(2, −2) · B(−2, 2) — 두 점의 좌표의 합이 (0, 0) 이라 두 점을 빠뜨려도 답이 맞음)은
 * A(−5, −4) · B(−4, 1) 로 바꿨다(원은 그대로 · 답 13). 검토가 준 A(−2, 2) · B(−4, −8) 은 답 9 가 원의 상수항 −9 와 같아(풀지 않고 고를 수 있음) 쓰지 못했다.
 */
const REVIEWED: Args[] = [
  [0, 2, 3, 18, -4, 3, 0, 0, 1, 2],
  [1, 0, -3, 18, 2, -4, -2, -5, 1, 1],
  [0, 1, 1, 27, -2, 1, 0, 0, 2, 1],
  [1, 0, 3, 18, -5, -4, -4, 1, 1, 1],
  [0, 2, -1, 54, -1, -4, 0, 0, 1, 2],
  [1, -3, -1, 36, -5, 4, -4, 3, 1, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave([
    ...pick(
      RATIOS.flatMap(([m, n]) =>
        span(1, 100)
          .filter((R2) => Number.isInteger((m * m * R2) / (m + n) ** 2))
          .flatMap((R2) =>
            span(-3, 3).flatMap((h) =>
              span(-3, 3).flatMap((k) =>
                span(-5, 5).flatMap((p) =>
                  span(-5, 5).map((q): Args => [0, h, k, R2, p, q, 0, 0, m, n]),
                ),
              ),
            ),
          ),
      ).filter((a) => !bad(...a)),
      `${KEY}:inner`,
      3000,
    ),
    ...pick(
      [9, 18, 36, 45, 72, 81]
        .flatMap((R2) =>
          span(-3, 3).flatMap((h) =>
            span(-3, 3).flatMap((k) =>
              span(-5, 5).flatMap((a1) =>
                span(-5, 5).flatMap((a2) =>
                  span(-5, 5).flatMap((b1) =>
                    span(-5, 5).map((b2): Args => [
                      1,
                      h,
                      k,
                      R2,
                      a1,
                      a2,
                      b1,
                      b2,
                      1,
                      1,
                    ]),
                  ),
                ),
              ),
            ),
          ),
        )
        .filter(
          (a) =>
            (a[4] + a[6] + a[1]) % 3 === 0 &&
            (a[5] + a[7] + a[2]) % 3 === 0 &&
            !bad(...a),
        ),
      `${KEY}:centroid`,
      3000,
    ),
  ]));

/** 더하는 식의 글(0 인 항은 쓰지 않는다 — 첫 검토 fix-112a 10). 남는 항이 하나 이하이면 빈 글 */
const sumOf = (vs: readonly number[]) => {
  const ts = vs.filter((v) => v !== 0);
  if (ts.length < 2) return "";
  return `${ts.map((v, i) => (i && v > 0 ? `+${ft(v)}` : ft(v))).join("")}=`;
};
/** 일반형 원의 좌변 글 */
const circleText = (h: number, k: number, R2: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R2))}`;
/** 분수 꼴 글: 분모가 1 이면 분자만 */
const over = (top: string, d: number) =>
  d === 1 ? top : `\\dfrac{${top}}{${d}}`;
/** 구하는 점의 좌표 v 로 원 위의 점의 좌표를 쓴 글: (d·v − w)/m */
const back = (v: string, d: number, w: number, m: number) =>
  over(
    poly([
      [d, v],
      [-w, ""],
    ]),
    m,
  );

export const movingWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "원 위의 점으로 정해지는 점의 자취(과정)",
  ability: "reasoning",
  plan: "처음 원을 완전제곱식으로 고친다. 원 위의 점을 P(s, t), 구하는 점을 (x, y) 로 놓고 내분점(무게중심)의 공식으로 x, y 를 s, t 로 쓴 뒤 거꾸로 s, t 를 x, y 로 나타내 원의 방정식에 넣는다. 정리한 표준형을 전개해 계수를 읽는다.",
  why: "구하는 점은 원 위의 점의 좌표를 일차식으로 옮긴 자리라서 원의 방정식에 그 일차식을 넣으면 x, y 의 원의 방정식이 된다 — 중심은 같은 식으로 옮겨지고 반지름은 비만큼 줄어든다.",
  concepts: [1, 4],
  pre: [],
  bundle: "움직이는 점",
  prompt: [
    `원 $@=0$ 위를 움직이는 점 $${P("P")}$와 점 $${P("A")}@$에 대하여, 선분 $${seg("AP")}$ 위의 점 $${P("Q")}$가 $${seg("AQ")}:${seg("QP")}=@:@$를 만족시킬 때 점 $${P("Q")}$의 자취의 방정식을 구하고, 그 ${ASK}`,
    `원 $@=0$ 위를 움직이는 점 $${P("P")}$와 두 점 $${P("A")}@$, $${P("B")}@$에 대하여 삼각형 $\\mathrm{ABP}$의 무게중심 $${P("G")}$의 자취의 방정식을 구하고, 그 ${ASK}`,
    `원 $@=0$ 위를 움직이는 점 $${P("P")}$와 두 점 $${P("A")}@$, $${P("B")}@$에 대하여 삼각형 $\\mathrm{ABP}$의 무게중심 $${P("G")}$의 자취의 방정식을 구하고, 그 ${ASK.replace("(단, $a$, $b$, $c$는 상수이다.)", "(단, $a$, $b$, $c$는 상수이고, 점 $\\mathrm{P}$는 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있지 않다.)")}`,
  ],
  args: [],
  more: {
    domain:
      "처음 원의 중심은 -3 ~ 3 의 정수 좌표 · 정점은 -5 ~ 5 의 정수 좌표(원 위 · 중심은 아님) · 내분의 비 1 : 2, 2 : 1, 1 : 3, 3 : 1, 2 : 3, 3 : 2 · 무게중심은 반지름의 제곱 9 · 18 · 36 · 45 · 72 · 81 · 자취의 중심 · 반지름의 제곱이 정수 · 앞 차시가 쓴 원은 뺀다",
    when: "반지름을 그대로 둔 값 · 비를 거꾸로(3 으로 나누지 않은) 본 값 · 반지름의 제곱을 상수항에 더한 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 내분점(무게중심)의 좌표 · 거꾸로 풀어 원에 넣음 · 전개",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, h, k, R2, a1, a2, b1, b2, m, n] = a;
      const s = solve(...a);
      const d2 = (a1 - h) ** 2 + (a2 - k) ** 2;
      if (!br) {
        const g = gcd(d2, R2);
        return [
          `h2f12:inner:${m}:${n}|${d2 / g}|${R2 / g}`,
          circleKey(s.X, s.Y, s.r2),
        ];
      }
      const ab = (a1 - b1) ** 2 + (a2 - b2) ** 2;
      const [p, q] = [d2, (b1 - h) ** 2 + (b2 - k) ** 2].sort((x, y) => x - y);
      const g = [ab, p!, q!, R2].reduce((x, y) => gcd(x, y));
      return [
        `h2f12:centroid:${ab / g}|${p! / g}|${q! / g}|${R2 / g}`,
        circleKey(s.X, s.Y, s.r2),
      ];
    },
    count: 6,
    audit(...a) {
      const [br, h, k, R2, a1, a2, b1, b2, m, n] = a;
      const got = br
        ? byText(circleText(h, k, R2), [pt(a1, a2), pt(b1, b2)], 1, 1)
        : byText(circleText(h, k, R2), [pt(a1, a2)], m, n);
      return got.value !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(반지름도 비만큼 줄어든다)을 빼면 반지름을 그대로 둔 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [br, h, k, R2, a1, a2, b1, b2, m, n] = a;
    const s = solve(...a);
    const Q = br ? "G" : "Q";
    // 내분점: x = (ms + n a₁)/(m+n) → s = ((m+n)x − n a₁)/m · 무게중심: x = (s + a₁ + b₁)/3 → s = 3x − (a₁ + b₁)
    const [d, wx, wy, mm] = br
      ? [3, a1 + b1, a2 + b2, 1]
      : [m + n, n * a1, n * a2, m];
    const sx = back("x", d, wx, mm);
    const sy = back("y", d, wy, mm);
    const fwd = (v: string, w: number) =>
      over(
        poly(
          br
            ? [
                [1, v],
                [w, ""],
              ]
            : [
                [m, v],
                [w, ""],
              ],
        ),
        d,
      );
    const how = br
      ? `점 $${P("G")}$는 삼각형 $\\mathrm{ABP}$의 무게중심이므로`
      : `점 $${P("Q")}$는 선분 $${seg("AP")}$를 $${m}:${n}$${n === 3 ? "으로" : "로"} 내분하므로`;
    // 넣은 식은 바깥 괄호 하나만 둔다(첫 검토 fix-112a 10 — 분수이면 크게)
    const sq = (sv: string, c: number) => {
      const big = sv.includes("\\dfrac");
      const body = `${sv}${c === 0 ? "" : c > 0 ? `-${c}` : `+${-c}`}`;
      return big ? `\\left(${body}\\right)^{2}` : `(${body})^{2}`;
    };
    const put = `${sq(sx, h)}+${sq(sy, k)}=${R2}`;
    const [A, B, C] = general(s.X, s.Y, s.r2);
    const note = br && meets(h, k, R2, a1, a2, b1, b2);
    return scrub({
      branch: BRANCH[br]!,
      form: br ? (note ? 2 : 1) : 0,
      slots: br
        ? [circleText(h, k, R2), pt(a1, a2), pt(b1, b2)]
        : [circleText(h, k, R2), pt(a1, a2), m, n],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `주어진 원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R2)}$이다. 점 $${P("P")}$의 좌표를 $(s, t)$, 점 $${P(Q)}$의 좌표를 $(x, y)$로 놓는다.`,
        [
          `${how} $x=${fwd("s", wx)}$, $y=${fwd("t", wy)}$이다. 곧 $s=${sx}$, $t=${sy}$이다.`,
          `점 $${P(Q)}$의 좌표를 $s$, $t$로 바르게 썼으나 $s$, $t$를 $x$, $y$로 거꾸로 나타내는 계산이 틀렸다.`,
          br
            ? `$s$, $t$를 따로 구하지 않고 무게중심의 좌표의 식을 그대로 원의 방정식에 넣을 꼴로 써도 된다. 자취의 중심이 처음 원의 중심과 두 점 $${P("A")}$, $${P("B")}$의 무게중심임을 써서 구했으면 이 기준의 점수를 준다.`
            : `$s$, $t$를 따로 구하지 않고 내분점의 좌표의 식을 그대로 원의 방정식에 넣을 꼴로 써도 된다. 자취의 중심이 점 $${P("A")}$와 처음 원의 중심을 잇는 선분의 내분점임을 써서 구했으면 이 기준의 점수를 준다.`,
          br
            ? `무게중심의 좌표를 세 꼭짓점의 좌표의 합으로 보고 $3$으로 나누지 않았다.`
            : `내분의 비를 거꾸로 써 $x=${over(
                poly([
                  [n, "s"],
                  [m * a1, ""],
                ]),
                d,
              )}$로 세웠다.`,
          undefined,
          { evidence: "원 위의 점의 좌표를 $x$, $y$로 나타낸 식" },
        ],
        [
          `점 $${P("P")}$는 원 위의 점이므로 $${standard(h, k, R2).replace(/x/g, "s").replace(/y/g, "t")}$에 넣으면 $${put}$이고, ${mm === 1 ? `양변을 $${d * d}$로 나누어` : `양변에 $\\left(\\dfrac{${mm}}{${d}}\\right)^{2}$을 곱하여`} 정리하면 $${standard(s.X, s.Y, s.r2)}$이다.${note ? ` 점 $${P("P")}$가 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있을 때의 점은 자취에서 빠진다.` : ""}`,
          `넣어 정리했으나 중심의 좌표나 반지름의 길이의 제곱 가운데 하나를 잘못 구했다. 앞 기준의 식이 틀렸어도 그 식을 바르게 넣어 정리했으면 여기서 다시 깎지 않는다.`,
          br
            ? `자취의 중심은 처음 원의 중심과 두 점 $${P("A")}$, $${P("B")}$를 꼭짓점으로 하는 삼각형의 무게중심이고 반지름의 길이는 처음 원의 $\\dfrac{1}{3}$배라는 것으로 바로 구해도 된다.${note ? " 자취에서 빠지는 점을 적지 않아도 깎지 않는다." : ""}`
            : `자취의 중심은 점 $${P("A")}$와 처음 원의 중심을 잇는 선분을 $${m}:${n}$${n === 3 ? "으로" : "로"} 내분하는 점이고 반지름의 길이는 처음 원의 $\\dfrac{${m}}{${d}}$배라는 것으로 바로 구해도 된다.`,
          `중심만 옮기고 반지름의 길이를 처음 원의 것 그대로 두었다.`,
          undefined,
          { evidence: "자취의 표준형" },
        ],
        [
          `전개하면 $x^{2}+y^{2}${tail(A, B, C)}=0$이므로 $a=${ft(A)}$, $b=${ft(B)}$, $c=${ft(C)}$이다.`,
          `전개했으나 계수 가운데 하나의 부호나 값을 잘못 읽었다. 앞 기준의 표준형이 틀렸어도 그 식을 바르게 전개했으면 여기서 다시 깎지 않는다.`,
          `표준형의 중심 $(p, q)$와 반지름의 길이의 제곱 $r^{2}$으로 $a=-2p$, $b=-2q$, $c=p^{2}+q^{2}-r^{2}$을 바로 써도 된다.`,
          `우변의 반지름의 길이의 제곱을 옮기지 않고 상수항에 더했다.`,
          undefined,
          { evidence: "자취의 일반형" },
        ],
        `따라서 $a+b+c=${sumOf([A, B, C])}${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const got =
      form >= 1
        ? byText(String(slots[0]), [String(slots[1]), String(slots[2])], 1, 1)
        : byText(
            String(slots[0]),
            [String(slots[1])],
            Number(slots[2]),
            Number(slots[3]),
          );
    // 채점 줄마다의 사실: 원 위의 점의 좌표(s, t) · 자취의 표준형 · 자취의 일반형
    return res(
      num(got.value),
      [eq("s", E(got.sx)), eq("t", E(got.sy))],
      [E(`(x-(${got.X}))^{2}+(y-(${got.Y}))^{2}`)],
      [
        E(
          `x^{2}+y^{2}+(${-2 * got.X})x+(${-2 * got.Y})y+(${got.X ** 2 + got.Y ** 2 - got.r2})`,
        ),
      ],
    );
  },
});

/**
 * 인쇄된 원 · 점 · 비로(저작 쪽 셈을 부르지 않는다). 점이 하나이면 선분 AP 의 m : n 내분점, 둘이면 삼각형 ABP 의 무게중심:
 * 원 위의 점 (s, t) 를 구하는 점 (x, y) 로 거꾸로 쓴 일차식을 처음 원의 방정식에 넣어 x², y² 의 계수로 나눈 원.
 */
function byText(circle: string, pts: string[], m: number, n: number) {
  const c = readCircle(circle);
  const toN = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
  const [h, k, R2] = [toN(c.a), toN(c.b), toN(c.r2)];
  const ps = pts.map((s) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  });
  need(m > 0 && n > 0, "비가 맞지 않습니다.");
  // s = (D·x − W)/M 꼴: (D x − W)/M 를 (s − h)² + (t − k)² = R² 에 넣으면 중심 x = (W + M h)/D · 반지름의 제곱 M² R² / D²
  const [D, M] = ps.length === 2 ? [3, 1] : [m + n, m];
  const W =
    ps.length === 2
      ? [ps[0]![0] + ps[1]![0], ps[0]![1] + ps[1]![1]]
      : [n * ps[0]![0], n * ps[0]![1]];
  const X = (W[0]! + M * h) / D;
  const Y = (W[1]! + M * k) / D;
  const r2 = (M * M * R2) / (D * D);
  need(r2 > 0, "원이 아닙니다.");
  return {
    X,
    Y,
    r2,
    sx: back("x", D, W[0]!, M),
    sy: back("y", D, W[1]!, M),
    value: -2 * X - 2 * Y + X * X + Y * Y - r2,
  };
}
