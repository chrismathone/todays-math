/**
 * 12-6 원 위의 점과 두 정점이 만드는 삼각형의 무게중심의 자취 (응용 · 객관식 · 그림 없음). 설계 §3 · 묶음 «움직이는 점».
 *
 * 판단: 원 (x−h)² + (y−k)² = R² 위의 점 P(s, t) · 정점 A, B → 무게중심 G(x, y) 는 x = (a₁+b₁+s)/3, y = (a₂+b₂+t)/3 →
 * s = 3x − a₁ − b₁, t = 3y − a₂ − b₂ 를 원에 넣고 9 로 나눈다 → 중심 ((a₁+b₁+h)/3, (a₂+b₂+k)/3) · 반지름의 제곱 R²/9.
 * 총괄 답 2: 직선 AB 가 원과 만나면 그 점에서는 삼각형이 생기지 않는다 — 발문의 (단, …) 에 «점 P 는 직선 AB 위에 있지 않다» 를 쓴다.
 * 만나지 않으면 뺄 것이 없어 (단, …) 을 쓰지 않는다. 발문은 «G 는 한 원 위를 움직인다» 로 써서 두 경우가 모두 참이다.
 * 갈래(묻는 것): 원의 넓이 kπ 의 k / 원의 중심 (a, b) 의 a + b.
 * 오답(끝까지 셈한 값): 넓이 — ④ 반지름을 그대로 · 반지름의 제곱을 3 으로 나눔 · 중점으로 보아 2 로 나눔 · 반지름을 2/3 배 · 제곱을 빠뜨림 /
 * 중심 — 3 으로 나누지 않음 · 처음 원의 중심 · 원의 중심을 넣지 않음 · 원의 중심의 부호를 바꿈 · 두 점의 중점.
 * 넓이는 오답이 거의 다 정답보다 커서 정답이 앞 번호에 선다 — ⑤ 는 중심의 물음이 맡는다.
 * 같은 문항: 옮기기 · 돌리기 · 뒤집기 · 늘이기 · A, B 맞바꿈 — 열쇠는 |AB|², |AC|², |BC|²(두 개는 작은 것부터) · R² 를 공약수로 나눈 것.
 */
import { E, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  P,
  circleKey,
  ft,
  gcd,
  pick,
  pt,
  readCircle,
  scrub,
  span,
  standard,
  usedBefore,
} from "./kit";

const KEY = "centroid-locus";
/** 원의 중심 (h, k) · 반지름의 제곱 R² · A(a₁, a₂) · B(b₁, b₂) · 묻는 것(0 넓이 · 1 중심) · 정답의 자리 */
type Args = [
  h: number,
  k: number,
  R2: number,
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  ask: number,
  pos: number,
];
const BRANCH = ["넓이", "중심"] as const;
const ASK = [
  "이 원의 넓이를 $k\\pi$라 할 때, 상수 $k$의 값은?",
  "이 원의 중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값은?",
] as const;
const R2S = [9, 18, 36, 45, 72, 81, 144];

type Slip = { v: number; why: string };
function slips(...a: Args): Slip[] {
  const [h, k, R2, a1, a2, b1, b2, ask] = a;
  if (ask === 0)
    return [
      {
        v: R2,
        why: "무게중심이 움직이는 원의 반지름의 길이를 처음 원의 반지름의 길이 그대로 보았다.",
      },
      {
        v: R2 / 3,
        why: "반지름의 길이를 $3$으로 나누어야 하는데 반지름의 길이의 제곱을 $3$으로 나누었다.",
      },
      {
        v: R2 / 4,
        why: "무게중심 대신 선분의 중점처럼 보아 반지름의 길이를 $2$로 나누었다.",
      },
      {
        v: (4 * R2) / 9,
        why: "반지름의 길이를 처음 원의 반지름의 길이의 $\\dfrac{2}{3}$배로 보았다.",
      },
      {
        v: Math.sqrt(R2) / 3,
        why: "반지름의 길이를 구한 뒤 제곱을 빠뜨려 그대로 $k$로 썼다.",
      },
    ];
  const S = a1 + b1 + h + a2 + b2 + k;
  return [
    { v: S, why: "세 점의 좌표를 더한 뒤 $3$으로 나누지 않았다." },
    {
      v: h + k,
      why: "무게중심이 움직이는 원의 중심을 처음 원의 중심으로 보았다.",
    },
    {
      v: (a1 + b1 + a2 + b2) / 3,
      why: "원 위의 점 대신 원점을 넣어 두 점의 좌표만 더해 $3$으로 나누었다.",
    },
    {
      v: (S - 2 * (h + k)) / 3,
      why: "처음 원의 중심의 좌표의 부호를 바꾸어 넣었다.",
    },
    {
      v: (a1 + b1 + a2 + b2) / 2,
      why: "무게중심 대신 두 점 $\\mathrm{A}$, $\\mathrm{B}$의 중점을 원의 중심으로 보았다.",
    },
  ];
}

function chosen(answer: number, list: Slip[], pos: number) {
  const seen = new Set([answer]);
  const uniq = list.filter(
    (w) => Number.isInteger(w.v) && !seen.has(w.v) && (seen.add(w.v), true),
  );
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function solve(...a: Args) {
  const [h, k, R2, a1, a2, b1, b2, ask, pos] = a;
  const X = (a1 + b1 + h) / 3;
  const Y = (a2 + b2 + k) / 3;
  const r2 = R2 / 9;
  const answer = ask ? X + Y : r2;
  const list = slips(...a);
  return { X, Y, r2, answer, list, wrongs: chosen(answer, list, pos) };
}

/** 직선 AB 가 원과 만나는가(만나면 (단, …) 을 쓴다) */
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
  const [h, k, R2, a1, a2, b1, b2, ask] = a;
  const s = solve(...a);
  if (a1 === b1 && a2 === b2) return "두 점이 같음";
  if (![s.X, s.Y, s.r2].every(Number.isInteger))
    return "자취의 원이 정수가 아님";
  if (usedBefore(h, k, R2) || usedBefore(s.X, s.Y, s.r2))
    return "앞 차시가 쓴 원";
  if (s.answer === 0) return "답이 0";
  if ([h, k, R2, a1, a2, b1, b2].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  // 넓이는 ④(반지름을 그대로)가, 중심은 «3 으로 나누지 않음»이 보기에 든다
  if (!s.wrongs.some((w) => w.why === s.list[0]!.why))
    return "핵심 실수가 보기에 없다";
  if (ask === 1 && Math.abs(s.answer) > 12) return "답이 큼";
  return false;
}

function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [0, 1].map((ask) => list.filter((a) => a[8] === p && a[7] === ask)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [2, 1, 81, -4, -4, -4, 0, 1, 4],
  [0, 3, 72, -3, 0, 3, -3, 0, 0],
  [3, 3, 45, 0, 0, 3, 3, 1, 3],
  [-3, -2, 144, -4, -2, -2, 1, 0, 1],
  [0, 3, 72, 0, -3, 3, 3, 1, 2],
  [1, 3, 36, 1, -1, 1, -2, 0, 0],
  [3, 3, 45, 0, 2, -3, -2, 1, 2],
  [-2, -3, 81, 4, -4, -2, -2, 0, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= byPlace(
    pick(
      R2S.flatMap((R2) =>
        span(-3, 3).flatMap((h) =>
          span(-3, 3).flatMap((k) =>
            span(-4, 4).flatMap((a1) =>
              span(-4, 4).flatMap((a2) =>
                span(-4, 4)
                  .filter((b1) => (a1 + b1 + h) % 3 === 0)
                  .flatMap((b1) =>
                    span(-4, 4)
                      .filter((b2) => (a2 + b2 + k) % 3 === 0)
                      .flatMap((b2) =>
                        [0, 1].flatMap((ask) =>
                          span(0, 4).map((pos): Args => [
                            h,
                            k,
                            R2,
                            a1,
                            a2,
                            b1,
                            b2,
                            ask,
                            pos,
                          ]),
                        ),
                      ),
                  ),
              ),
            ),
          ),
        ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      4000,
    ),
  ));

const NOTE =
  "(단, 점 $\\mathrm{P}$는 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있지 않다.)";

export const centroidLocus = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "원 위의 점과 두 정점이 만드는 삼각형의 무게중심의 자취",
  ability: "calculation",
  plan: "원 위의 점을 P(s, t), 무게중심을 G(x, y) 로 놓고 무게중심의 공식으로 x, y 를 s, t 로 쓴다. 거꾸로 s, t 를 x, y 로 나타내 원의 방정식에 넣고 9 로 나눈다.",
  why: "무게중심은 원 위의 점의 좌표를 1/3 배 한 것에 두 정점의 몫을 더한 자리다 — 그래서 자취도 원이고, 반지름은 1/3 배, 중심은 세 점 A, B, (처음 원의 중심) 의 무게중심이다.",
  concepts: [1, 4],
  pre: [],
  bundle: "움직이는 점",
  prompt: [0, 1].flatMap((ask) =>
    ["", ` ${NOTE}`].map(
      (note) =>
        `원 $@$ 위를 움직이는 점 $${P("P")}$와 두 점 $${P("A")}@$, $${P("B")}@$에 대하여 삼각형 $${P("ABP")}$의 무게중심 $${P("G")}$는 한 원 위를 움직인다. ${ASK[ask]!}${note}`,
    ),
  ),
  args: [],
  more: {
    domain:
      "처음 원의 중심은 -3 ~ 3 의 정수 좌표 · 반지름의 제곱 9 · 18 · 36 · 45 · 72 · 81 · 144 · 두 점은 -4 ~ 4 의 정수 좌표(무게중심의 자취의 중심이 정수) · 앞 차시가 쓴 원은 뺀다",
    when: "핵심 실수(넓이는 반지름을 그대로 · 중심은 3 으로 나누지 않음)의 값이 보기에 들고, 오답 넷이 서로 다른 정수이며 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "무게중심의 좌표 · 거꾸로 풀어 원에 넣음 · 9 로 나눔",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => `${solve(...a).answer}|${a[7]}`,
    same: (...a) => {
      const [h, k, R2, a1, a2, b1, b2] = a;
      const s = solve(...a);
      const ab = (a1 - b1) ** 2 + (a2 - b2) ** 2;
      const [p, q] = [
        (a1 - h) ** 2 + (a2 - k) ** 2,
        (b1 - h) ** 2 + (b2 - k) ** 2,
      ].sort((x, y) => x - y);
      const g = [ab, p!, q!, R2].reduce((x, y) => gcd(x, y));
      return [
        `h2f12:centroid:${ab / g}|${p! / g}|${q! / g}|${R2 / g}`,
        circleKey(s.X, s.Y, s.r2),
      ];
    },
    count: 8,
    audit(...a) {
      const [h, k, R2, a1, a2, b1, b2, ask] = a;
      const s = solve(...a);
      const got = byText(standard(h, k, R2), pt(a1, a2), pt(b1, b2), ask);
      if (got.value !== s.answer) return "정답을 다른 길로 구한 값과 다르다";
      // 오답을 인쇄된 수로 다시 셈한다
      const S = a1 + b1 + a2 + b2 + h + k;
      const redo = new Map<string, number>(
        ask
          ? [
              ["나누지 않았다", S],
              ["처음 원의 중심으로", h + k],
              ["원점을 넣어", (a1 + b1 + a2 + b2) / 3],
              ["부호를 바꾸어", (a1 + b1 + a2 + b2 - h - k) / 3],
              ["중점을 원의 중심으로", (a1 + b1 + a2 + b2) / 2],
            ]
          : [
              ["그대로 보았다", R2],
              ["제곱을 $3$으로", R2 / 3],
              ["$2$로 나누었다", R2 / 4],
              ["배로 보았다", (4 * R2) / 9],
              ["제곱을 빠뜨려", Math.sqrt(R2) / 3],
            ],
      );
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(거꾸로 풀어 원에 넣음)을 빼면 처음 원을 그대로 둔 값(넓이) · 3 으로 나누지 않은 값(중심)
    drop: (...a) => `$${ft(solve(...a).list[0]!.v)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, R2, a1, a2, b1, b2, ask] = a;
    const s = solve(...a);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const note = meets(h, k, R2, a1, a2, b1, b2);
    const lin = (c: number) => (c === 0 ? "" : c > 0 ? `+${c}` : `${c}`);
    const last = ask
      ? `따라서 중심의 좌표는 $${pt(s.X, s.Y)}$이므로 $a+b=${ft(s.answer)}$이다.`
      : `따라서 반지름의 길이의 제곱이 $${ft(s.r2)}$이므로 원의 넓이는 $${ft(s.r2)}\\pi$이고 $k=${ft(s.r2)}$이다.`;
    return scrub({
      branch: BRANCH[ask]!,
      form: ask * 2 + (note ? 1 : 0),
      slots: [standard(h, k, R2), pt(a1, a2), pt(b1, b2)],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `점 $${P("P")}$의 좌표를 $(s, t)$, 점 $${P("G")}$의 좌표를 $(x, y)$라 하면 $x=\\dfrac{s${lin(a1 + b1)}}{3}$, $y=\\dfrac{t${lin(a2 + b2)}}{3}$이다.`,
        `곧 $s=3x${lin(-(a1 + b1))}$, $t=3y${lin(-(a2 + b2))}$이고, 점 $${P("P")}$는 원 위의 점이므로 $${standard(h, k, R2).replace(/x/g, "s").replace(/y/g, "t")}$에 넣어 양변을 $9$로 나누면 $${standard(s.X, s.Y, s.r2)}$이다.${
          note
            ? ` 점 $${P("P")}$가 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있을 때는 삼각형이 생기지 않아 그때의 점은 빠지지만, 점 $${P("G")}$는 모두 이 원 위에 있다.`
            : ""
        }`,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      String(slots[0]),
      String(slots[1]),
      String(slots[2]),
      form >= 2 ? 1 : 0,
    );
    // 자취의 원(중심 · 반지름의 제곱) — 중심을 묻는 문항에서도 반지름이 해설에 닿는다
    return res(n(got.value), [
      E(`(x-(${got.X}))^{2}+(y-(${got.Y}))^{2}`),
      n(got.r2),
    ]);
  },
});

/** 인쇄된 원 · 두 점으로(저작 쪽 셈을 부르지 않는다): 무게중심의 자취는 중심 (A + B + C)/3, 반지름의 제곱 R²/9 */
function byText(circle: string, A: string, B: string, ask: number) {
  const [lhs, rhs] = circle.split("=");
  need(!!lhs && !!rhs, "원의 방정식을 읽을 수 없습니다.");
  const c = readCircle(`${lhs}-(${rhs})`);
  const toN = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
  const [h, k, R2] = [toN(c.a), toN(c.b), toN(c.r2)];
  const read = (s: string) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  };
  const [p, q] = [read(A), read(B)];
  need(p[0] !== q[0] || p[1] !== q[1], "두 점이 같습니다.");
  const X = (p[0] + q[0] + h) / 3;
  const Y = (p[1] + q[1] + k) / 3;
  return { X, Y, r2: R2 / 9, value: ask ? X + Y : R2 / 9 };
}
