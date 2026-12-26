/**
 * 11-11 두 축에 접하고 한 점을 지나는 원(과정) (기본 · 서술형 · 그림 없음). 설계 §3 · 묶음 «두 축과 한 점».
 *
 * 판단: 점의 사분면이 곧 원의 사분면 → 중심 (±r, ±r) → 점을 넣어 r² − 2(X+Y)r + X² + Y² = 0 → 두 근이 모두 양수라 원이 둘.
 * 11-5 · 11-6 과 같은 셈이라 점 열쇠(부호 · 맞바꿈 · 배수를 지운 꼴)를 함께 쓴다(총괄 답 ③). 11-5 · 11-6 은 반지름이 무리수인 점만
 * 썼으므로, 원의 방정식을 쓰는 이 유형은 반지름이 정수인 점(2XY 가 제곱수 — 서로소인 X, Y 에서 (1, 2) · (1, 8) · (2, 9) · (8, 9) ·
 * (1, 18) · (2, 25))을 쓴다. 두 축에 접하는 원은 반지름마다 하나라 같은 원 열쇠는 쓰지 않는다(11-4 · 11-8 과 같은 까닭) —
 * HC20110 이 쓴 원(반지름 2 · 3)은 나오지 않는다.
 * 묻는 것: 두 원의 넓이의 합 Sπ 의 S / 두 원의 반지름의 길이의 차 — 점마다 정해 둔다(큰 수가 나오는 쪽을 피했다).
 * 채점(총괄 답 ⑪): 원 하나만 구한 답안은 근을 구하는 기준의 절반 · 구한 원에 점을 넣어 맞는지만 본 답안은 그 기준의 점수가 없다.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ③ 사분면을 점과 다르게(이웃한 사분면이면 실근이 없다) ④ 원을 하나만.
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import { pointKey } from "./pointBoth";
import { ft, pick, pt, scrub } from "./kit";

const KEY = "point-both-axes-written";
/** 점의 x좌표 · y좌표 · 묻는 것(0 넓이의 합 · 1 반지름의 차) */
type Args = [x0: number, y0: number, ask: number];
const BRANCH = ["제1사분면", "제2사분면", "제3사분면", "제4사분면"] as const;
const quadOf = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
const WORD = (s: number) => (s > 0 ? "양수" : "음수");

/** 반지름이 정수인 점(서로소 · 작은 것 먼저)과 묻는 것 */
const BASE: [number, number, number][] = [
  [1, 2, 0],
  [1, 8, 0],
  [2, 9, 0],
  [8, 9, 1],
  [1, 18, 1],
  [2, 25, 1],
];

function solve(...[x0, y0, ask]: Args) {
  const [sx, sy] = [Math.sign(x0), Math.sign(y0)];
  const [X, Y] = [Math.abs(x0), Math.abs(y0)];
  const L = X + Y;
  const M = X * X + Y * Y;
  const d = Math.sqrt(2 * X * Y);
  const [r1, r2] = [L - d, L + d];
  const answer = ask ? r2 - r1 : r1 * r1 + r2 * r2;
  // ④ 원을 하나만 — 넓이의 합이면 한 원의 넓이, 차이면 셈이 서지 않는다
  const slips = ask ? [NaN] : [r1 * r1, r2 * r2];
  // ③ 이웃한 사분면: r² − 2(X − Y)r + M = 0 의 판별 — 늘 음수라 실근이 없다
  const nearDisc = (X - Y) ** 2 - M;
  return { sx, sy, X, Y, L, M, r1, r2, answer, slips, nearDisc };
}

function bad(...a: Args): string | false {
  const [x0, y0] = a;
  if (!x0 || !y0) return "점이 축 위 — 원이 하나";
  const s = solve(...a);
  if (!Number.isInteger(s.r1) || s.r1 <= 0) return "반지름이 양의 정수가 아님";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if (s.nearDisc >= 0) return "이웃한 사분면에도 원이 있다";
  if ([s.X, s.Y].includes(s.answer)) return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [1, 2, 3, 4].map((qd) =>
    list.filter((a) => quadOf(a[0], a[1]) === qd),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건 */
const REVIEWED: Args[] = [
  [2, 1, 0],
  [-2, 25, 1],
  [-1, -18, 1],
  [9, -8, 1],
  [8, 1, 0],
  [-9, 2, 0],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      BASE.flatMap(([u, v, ask]) =>
        [
          [u, v],
          [v, u],
        ].flatMap(([p, q]) =>
          [1, -1].flatMap((sx) =>
            [1, -1].map((sy): Args => [sx * p!, sy * q!, ask]),
          ),
        ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      48,
    ),
  ));

/** 중심 (sx·r, sy·r) 인 원의 좌변 */
const lhs = (sx: number, sy: number, r: number | string) =>
  `(x${sx > 0 ? "-" : "+"}${r})^{2}+(y${sy > 0 ? "-" : "+"}${r})^{2}`;

export const pointWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "두 축에 접하고 한 점을 지나는 원(과정)",
  ability: "calculation",
  plan: "점이 있는 사분면으로 중심 (±r, ±r) 의 부호를 정해 원의 방정식을 세우고, 점을 넣어 r 의 이차방정식을 푼다. 두 근이 모두 양수임을 확인해 두 원의 방정식을 쓰고 묻는 값을 구한다.",
  why: "두 축에 접하는 원은 두 접점을 뺀 나머지가 모두 한 사분면 위에 있으므로 그 원이 지나는 점의 사분면이 곧 중심의 사분면이다 — 반지름은 이차방정식의 양수인 근이고 그런 원이 둘이다.",
  concepts: [2, 4],
  pre: [],
  bundle: "두 축과 한 점",
  prompt: [
    "점 $@$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 방정식을 구하고, 두 원의 넓이의 합을 $S\\pi$라 할 때 $S$의 값을 구하는 과정을 서술하시오.",
    "점 $@$를 지나고 $x$축과 $y$축에 동시에 접하는 두 원의 방정식을 구하고, 두 원의 반지름의 길이의 차를 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "반지름이 정수인 점 여섯(서로소 (1, 2) · (1, 8) · (2, 9) · (8, 9) · (1, 18) · (2, 25)) × 맞바꿈 × 사분면 넷 · 물음은 점마다 정함 · 점 열쇠는 11-5 · 11-6 과 함께",
    when: "원을 하나만 구한 값이 정답과 다르고, 이웃한 사분면에 중심을 잡으면 실근이 없다.",
    branch: BRANCH.join(" / "),
    load: "부호 정하기 · 원의 방정식 · 이차방정식 풀기 · 두 근의 부호 확인",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (x0, y0) => [pointKey(x0, y0)],
    count: 6,
    audit(...a) {
      const [x0, y0, ask] = a;
      return (
        byText(x0, y0, ask).value !== solve(...a).answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(원이 둘)을 빼면 한 원만 본 값
    drop: (...a) => {
      const s = solve(...a);
      return `$${ft(Number.isNaN(s.slips[0]!) ? s.r1 : s.slips[0]!)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [x0, y0, ask] = a;
    const s = solve(...a);
    const q = quadOf(x0, y0);
    const P = pt(x0, y0);
    const C = `(${s.sx > 0 ? "" : "-"}r, ${s.sy > 0 ? "" : "-"}r)`;
    const eq = `r^{2}-${2 * s.L}r+${s.M}=0`;
    const put = `(${ft(x0)}${s.sx > 0 ? "-" : "+"}r)^{2}+(${ft(y0)}${s.sy > 0 ? "-" : "+"}r)^{2}=r^{2}`;
    const [c1, c2] = [s.r1, s.r2].map((r) => `${lhs(s.sx, s.sy, r)}=${r * r}`);
    const last = ask
      ? `따라서 두 원의 반지름의 길이의 차는 $${s.r2}-${s.r1}=${ft(s.answer)}$이다.`
      : `따라서 두 원의 넓이의 합은 $${s.r1 === 1 ? "" : s.r1 * s.r1}\\pi+${s.r2 * s.r2}\\pi=${s.answer}\\pi$이므로 $S=${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[q - 1]!,
      form: ask,
      slots: [P],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 축에 접하는 원은 두 접점을 뺀 나머지가 모두 한 사분면 위에 있으므로, 원이 지나는 점의 사분면에서 중심의 부호를 정하고 점을 넣어 반지름을 구한다.`,
        [
          `원이 제$${q}$사분면 위의 점 $${P}$를 지나므로 중심도 제$${q}$사분면 위에 있어 중심의 $x$좌표는 ${WORD(s.sx)}, $y$좌표는 ${WORD(s.sy)}이다. 반지름의 길이를 $r$라 하면 중심은 $${C}$이고 원의 방정식은 $${lhs(s.sx, s.sy, "r")}=r^{2}$이다. 점 $${P}$를 지나므로 $${put}$이고, 정리하면 $${eq}$이다.`,
          `중심을 $(\\pm r, \\pm r)$ 꼴로 놓았으나 점을 넣어 정리한 이차방정식이 틀렸다.`,
          `중심을 $(a, b)$로 놓고 $|a|=|b|=r$와 점의 사분면에서 부호를 정해도 된다. 원의 방정식을 일반형으로 놓고 $y=0$(또는 $x=0$)을 넣은 이차방정식이 중근을 가질 조건을 써도 되고, 접점이나 중심의 다른 좌표를 미지수로 한 이차방정식이어도 된다.`,
          `점의 사분면과 다른 사분면에 중심을 잡았다. 이웃한 사분면이면 실근이 없다.`,
          undefined,
          { evidence: "반지름이나 중심 · 접점의 좌표에 대한 이차방정식" },
        ],
        [
          `$${eq}$을 풀면 $(r-${s.r1})(r-${s.r2})=0$에서 $r=${s.r1}$ 또는 $r=${s.r2}$이다. 두 근이 모두 양수이므로 조건을 만족하는 원은 두 개이다.`,
          `근 하나만 구해 원을 하나만 구했다. 이 기준의 점수를 반만 준다.`,
          `근의 공식으로 풀어도 된다. 두 양수를 반지름의 길이로 바르게 썼으면 근의 부호를 따로 적지 않아도 만점이다.`,
          `구한 원에 점을 넣어 맞는지만 확인하고 근을 구하지 않았다. 이 경우는 이 기준의 점수를 주지 않는다.`,
          undefined,
          { evidence: "두 근" },
        ],
        [
          `구하는 두 원의 방정식은 $${c1}$, $${c2}$이다.`,
          `앞 기준과 관계없이 두 원 가운데 하나의 방정식을 틀리게 썼다. 앞 기준에서 원을 하나만 구했거나 중심의 부호를 잘못 잡은 답은, 그 결과로 쓴 방정식이 바르면 여기서 다시 깎지 않는다.`,
          `원의 방정식을 일반형으로 써도 된다.`,
          `반지름의 길이를 우변에 그대로 써서 제곱을 빠뜨렸다.`,
          undefined,
          { evidence: "두 원의 방정식" },
        ],
        last,
      ],
    });
  },
  check([p], form) {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(String(p));
    need(!!m, "점을 읽을 수 없습니다.");
    const [x0, y0] = [Number(m![1]), Number(m![2])];
    const got = byText(x0, y0, form);
    const [sx, sy] = [Math.sign(x0), Math.sign(y0)];
    return res(
      n(got.value),
      // 사실: 반지름의 이차방정식(좌변) · 두 근 · 두 원의 방정식(좌변)
      [E(`r^{2}-${2 * got.L}r+${x0 * x0 + y0 * y0}`)],
      got.roots.map((r) => ({ name: "r", value: n(r) })),
      got.roots.map((r) => E(lhs(sx, sy, r))),
    );
  },
});

/** 네 사분면의 중심 (±r, ±r) 을 모두 넣어 양수인 실근을 모은 뒤 묻는 값을 셈한다 */
function byText(x0: number, y0: number, ask: number) {
  const roots: number[] = [];
  let found = 0;
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      // (x₀ − sx r)² + (y₀ − sy r)² = r² → r² − 2(sx x₀ + sy y₀) r + x₀² + y₀² = 0
      const L = sx * x0 + sy * y0;
      const M = x0 * x0 + y0 * y0;
      const disc = L * L - M;
      if (disc < 0) continue;
      for (const r of [L - Math.sqrt(disc), L + Math.sqrt(disc)])
        if (r > 0) {
          roots.push(r);
          found = L;
        }
    }
  need(roots.length === 2, "원이 둘이 아닙니다.");
  roots.sort((u, v) => u - v);
  const v = ask ? roots[1]! - roots[0]! : roots[0]! ** 2 + roots[1]! ** 2;
  const value = Math.round(v);
  need(Math.abs(value - v) < 1e-9, "정수가 아닙니다.");
  return { value, roots, L: found };
}
