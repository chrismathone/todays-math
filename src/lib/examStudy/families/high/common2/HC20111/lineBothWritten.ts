/**
 * 11-13 두 축에 접하는 원의 중심이 직선 위에 있을 때(과정) (심화상 · 서술형 · 그림 없음). 설계 §3 · 묶음 «두 축과 직선».
 *
 * 판단: 두 축에 접하는 원의 중심은 (±r, ±r) (r > 0) — 네 경우를 직선 px + qy = c 에 넣으면 r 이 하나씩 나온다.
 * (r, r) · (−r, −r) 은 r = c/(p + q) · r = −c/(p + q) 로 꼭 하나가 음수 → 버린다. (r, −r) · (−r, r) 도 그렇다.
 * 그래서 원은 둘이고, 버리는 경우가 늘 둘 있다(설계 §6.2 · 총괄 답 ② — 버리는 까닭을 해설 · 채점에 모두 쓴다).
 * 묻는 것: 두 원의 넓이의 합 Sπ 의 S. 넓이는 x · y 의 부호를 바꾼 직선에서도 같지만, 채점 줄의 사실(경우마다의 r · 남는 원의 방정식)이
 * 부호에 따라 달라 변조 시험을 지난다.
 * 직선이 원점을 지나면(원이 없다) · 기울기가 ±1 이면(한 쌍의 경우가 모두 성립하지 않는다) 싣지 않는다(총괄 답 ⑥ 의 «따로 본다» — 11-8 이 맡는다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ④ y = x 위의 경우만 봄 · r ≤ 0 인 경우를 버리지 않고 |r| 로 모두 더함.
 * 같은 문항 열쇠는 11-8 과 같은 (|p|, |q|) — 두 유형이 같은 직선을 쓰지 않게 한다.
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import { ft, gcd, pick, poly, scrub, span, usedBefore } from "./kit";

const KEY = "line-center-both-axes-written";
/** 직선 px + qy = c */
type Args = [p: number, q: number, c: number];
const BRANCH = [
  "중심이 제1 · 3사분면 쪽에 하나",
  "중심이 제2 · 4사분면 쪽에 하나",
] as const;

/** 네 경우 (sx·r, sy·r) 마다 r = c/(sx p + sy q) */
function cases(p: number, q: number, c: number) {
  return [
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const k = sx! * p + sy! * q;
    return { sx: sx!, sy: sy!, k, r: c / k };
  });
}

function solve(...[p, q, c]: Args) {
  const all = cases(p, q, c);
  const kept = all.filter((e) => e.r > 0);
  const answer = kept.reduce((t, e) => t + e.r * e.r, 0);
  // ④ y = x 위의 경우만 · r ≤ 0 을 남겨 |r| 로 모두 더함
  const slips = [
    all
      .slice(0, 2)
      .filter((e) => e.r > 0)
      .reduce((t, e) => t + e.r * e.r, 0),
    all.reduce((t, e) => t + e.r * e.r, 0),
  ];
  return { all, kept, answer, slips };
}

function bad(...a: Args): string | false {
  const [p, q, c] = a;
  if (!c) return "원점을 지나는 직선";
  if (!p || !q) return "축에 평행한 직선";
  if (Math.abs(p) === Math.abs(q)) return "기울기가 ±1";
  if ([p, q, c].reduce((x, y) => gcd(x, Math.abs(y)), 0) !== 1)
    return "공약수가 있는 식";
  if (p < 0) return "x 의 계수를 양수로";
  const s = solve(...a);
  if (s.kept.length !== 2) return "원이 둘이 아님";
  for (const e of s.kept) {
    if (!Number.isInteger(e.r)) return "반지름이 정수가 아님";
    if (e.r > 12) return "원이 큼";
    if (usedBefore(e.sx * e.r, e.sy * e.r, e.r * e.r))
      return "HC20110 이 쓴 원";
  }
  if (s.kept[0]!.r === s.kept[1]!.r) return "두 원의 반지름이 같음";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if ([p, q, c].map(Math.abs).includes(s.answer))
    return "답이 발문의 수와 같다";
  return false;
}

function branchOf(...a: Args) {
  // 두 원 가운데 반지름이 큰 원의 중심이 제1 · 3사분면(y = x 위)이면 0
  const s = solve(...a);
  const big = s.kept.reduce((x, y) => (y.r > x.r ? y : x));
  return big.sx === big.sy ? 0 : 1;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((br) => list.filter((a) => branchOf(...a) === br));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건. 검토의 96(x−7y−72=0)은 95 와 맞바꿈 · 배수로 같아 8x−3y−55=0 으로 바꿨다(S = 146) — 검토가 준 5x−9y−28=0 은 원 (x−2)²+(y+2)²=4 가 HC20110 이 쓴 원이라 쓰지 못했다 */
const REVIEWED: Args[] = [
  [8, -1, -63],
  [2, 7, -45],
  [1, -6, -35],
  [7, 1, -48],
  [8, -3, 55],
  [7, 9, 16],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(1, 9).flatMap((p) =>
        span(-9, 9).flatMap((q) =>
          span(-90, 90)
            .map((c): Args => [p, q, c])
            .filter((a) => !bad(...a)),
        ),
      ),
      `${KEY}:pool`,
      800,
    ),
  ));

/** 인쇄할 직선 px + qy − c = 0 */
const lineText = (p: number, q: number, c: number) =>
  `${poly([
    [p, "x"],
    [q, "y"],
    [-c, ""],
  ])}=0`;
/** 중심 (sx·r, sy·r) 의 글 */
const centerText = (sx: number, sy: number) =>
  `(${sx > 0 ? "" : "-"}r, ${sy > 0 ? "" : "-"}r)`;
/** 중심 (h, k) 인 원의 좌변 */
const lhs = (h: number, k: number) =>
  `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^{2}+(y${k > 0 ? "-" : "+"}${Math.abs(k)})^{2}`;

export const lineBothWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "두 축에 접하는 원의 중심이 직선 위에 있을 때(과정)",
  ability: "reasoning",
  plan: "두 축에 접하는 원의 중심을 (±r, ±r) (r > 0) 의 네 경우로 놓고 각각 직선의 방정식에 넣어 r 을 구한다. r > 0 이 아닌 경우를 까닭과 함께 버리고, 남는 원의 넓이를 더한다.",
  why: "두 축에 접하는 원은 반지름이 r 이면 중심이 (±r, ±r) 이다 — 반지름은 양수이므로 직선에 넣어 나온 r 이 0 이하인 경우는 원이 되지 않는다.",
  concepts: [2],
  pre: [],
  bundle: "두 축과 직선",
  prompt: [
    "중심이 직선 $@$ 위에 있고 $x$축과 $y$축에 동시에 접하는 모든 원의 넓이의 합을 $S\\pi$라 할 때, $S$의 값을 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "직선 px + qy = c · p 는 1 ~ 9 · q 는 0 이 아닌 -9 ~ 9(|p| ≠ |q|) · c 는 0 이 아닌 -90 ~ 90 · 공약수 없음 · 반지름은 12 이하의 서로 다른 정수 · HC20110 이 쓴 원은 뺀다",
    when: "y = x 위의 경우만 본 값 · r ≤ 0 인 경우를 버리지 않고 모두 더한 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "경우 나누기 넷 · 직선과 연립 · 반지름의 부호로 버리기 · 넓이의 합",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    // 11-8 과 같은 열쇠 — 두 유형이 같은 직선을 쓰지 않는다
    // 맞바꿈까지 지운다(첫 검토 fix-111a 3) — 작은 계수의 절댓값을 먼저
    same: (p, q) => [
      `h2f11:lineboth:${[Math.abs(p), Math.abs(q)].sort((x, y) => x - y).join("|")}`,
    ],
    count: 6,
    audit(...a) {
      const [p, q, c] = a;
      return (
        byText(lineText(p, q, c)).value !== solve(...a).answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(|a| = |b| 의 두 경우)에서 한 경우만 보면 y = x 위의 원만 남는다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, q, c] = a;
    const s = solve(...a);
    const line = lineText(p, q, c);
    const one = (e: (typeof s.all)[number]) => {
      const sub = `${poly([
        [e.sx * p, "r"],
        [e.sy * q, "r"],
      ])}=${c}`;
      const kr = e.k === 1 ? "" : e.k === -1 ? "-" : `${e.k}`;
      const mid = e.k === 1 ? "" : `, 곧 $${kr}r=${c}$에서 $r=${ft(e.r)}$`;
      const head = `중심이 $${centerText(e.sx, e.sy)}$이면 $${sub}$${mid}`;
      return e.r > 0
        ? `${head}이다.`
        : `${head}인데, 반지름은 양수이므로 이 경우는 버린다.`;
    };
    const [e1, e2, e3, e4] = s.all as [
      (typeof s.all)[number],
      (typeof s.all)[number],
      (typeof s.all)[number],
      (typeof s.all)[number],
    ];
    const [k1, k2] = s.kept as [(typeof s.all)[number], (typeof s.all)[number]];
    const circle = (e: typeof k1) =>
      `${lhs(e.sx * e.r, e.sy * e.r)}=${e.r * e.r}`;
    const sq = (e: typeof k1) => (e.r === 1 ? "" : `${e.r * e.r}`);
    return scrub({
      branch: BRANCH[branchOf(...a)]!,
      slots: [line],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 축에 동시에 접하는 원의 반지름의 길이를 $r$ $(r>0)$라 하면 중심은 $(r, r)$, $(-r, -r)$, $(r, -r)$, $(-r, r)$ 가운데 하나이므로, 네 경우를 차례로 직선의 방정식에 넣는다.`,
        [
          `(ⅰ) ${one(e1)} (ⅱ) ${one(e2)}`,
          `중심이 직선 $y=x$ 위에 있는 경우의 식을 세웠으나 $r$의 값을 잘못 구했다.`,
          `중심을 $(a, a)$로 놓고 $a$를 구한 뒤 $r=|a|$로 써도 된다. 이때 원은 하나로 정해진다.`,
          `직선의 방정식에 넣을 때 중심의 좌표의 부호를 바꾸어 넣었다.`,
          undefined,
          { evidence: "중심이 직선 y=x 위인 경우의 r" },
        ],
        [
          `(ⅲ) ${one(e3)} (ⅳ) ${one(e4)}`,
          `중심이 직선 $y=-x$ 위에 있는 경우의 식을 세웠으나 $r$의 값을 잘못 구했다.`,
          `중심을 $(a, -a)$로 놓고 $a$를 구한 뒤 $r=|a|$로 써도 된다.`,
          `중심이 직선 $y=-x$ 위에 있는 경우를 다루지 않았다. 이 경우는 이 기준의 점수를 주지 않는다.`,
          undefined,
          { evidence: "중심이 직선 y=-x 위인 경우의 r" },
        ],
        [
          `$r>0$인 경우만 남으므로 조건을 만족하는 원은 두 개이고, 반지름의 길이는 각각 $${k1.r}$, $${k2.r}$이다. 그 방정식은 $${circle(k1)}$, $${circle(k2)}$이다.`,
          `두 경우를 다 구했으나 남길 원 가운데 하나만 남겼다. 이 기준의 점수를 반만 준다. 앞 기준에서 원을 하나만 구한 답은 남긴 원이 바르면 여기서 다시 깎지 않는다.`,
          `$r>0$인 경우만 남겨 두 원의 반지름의 길이(또는 중심)를 바르게 정했으면 만점이다. 원의 방정식은 쓰지 않아도 된다.`,
          `$r\\le0$인 값을 버리지 않아 원을 넷으로 보았다.`,
          undefined,
          { evidence: "남는 두 원의 반지름의 길이" },
        ],
        `따라서 두 원의 넓이의 합은 $${sq(k1)}\\pi+${sq(k2)}\\pi=${s.answer}\\pi$이므로 $S=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([line]) {
    const got = byText(String(line));
    return res(
      n(got.value),
      // 사실: 경우마다의 r(부호까지) · 남는 두 원의 방정식(좌변)
      got.rs.slice(0, 2).map((r) => ({ name: "r", value: n(r) })),
      got.rs.slice(2).map((r) => ({ name: "r", value: n(r) })),
      got.circles.map((t) => E(t)),
    );
  },
});

/** 인쇄된 직선의 양변을 읽어 (±t, ±t) 를 넣고 양수인 t 만 남긴다 */
function byText(line: string) {
  const [lhsText, rhsText] = line.split("=");
  need(rhsText !== undefined, "직선의 방정식을 읽을 수 없습니다.");
  const m = /^(\d*)x([+-]\d*)y([+-]\d+)$/.exec(lhsText!);
  need(!!m && rhsText === "0", "직선을 읽을 수 없습니다.");
  const num = (t: string) =>
    t === "" || t === "+" ? 1 : t === "-" ? -1 : Number(t);
  const [p, q, k] = [num(m![1]!), num(m![2]!), Number(m![3])];
  const rs: number[] = [];
  const circles: string[] = [];
  let value = 0;
  for (const [sx, sy] of [
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ] as const) {
    const coef = sx * p + sy * q;
    need(coef !== 0, "중심이 없는 경우가 있습니다.");
    const r = -k / coef;
    rs.push(r);
    if (r > 0) {
      value += r * r;
      circles.push(`(x-(${sx * r}))^{2}+(y-(${sy * r}))^{2}`);
    }
  }
  need(circles.length === 2, "원이 둘이 아닙니다.");
  return { value, rs, circles };
}
