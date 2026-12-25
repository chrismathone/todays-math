/**
 * 13-6 두 원의 교점을 지나는 원 가운데 넓이가 가장 작은 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «길이».
 *
 * 판단: 두 교점을 지나는 원 가운데 넓이가 가장 작은 원은 두 교점을 이은 선분, 곧 공통현을 지름으로 한다 → 중심은 공통현의 중점이고,
 * 두 원의 중심은 저마다 두 교점에서 같은 거리에 있어 공통현의 수직이등분선 위에 있으므로(총괄 3) 그 중점은 첫 원의 중심에서 공통현에
 * 내린 수선의 발 → 반지름의 제곱은 r² − d².
 * 묻는 것: 넓이 kπ 의 k / 중심의 좌표의 합.
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 공통현의 길이를 반지름으로 봄(④) · 첫 원의 넓이 · 중심을 첫 원의 중심으로 ·
 * 중심을 두 원의 중심의 중점으로.
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:`(차시 공용).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chordOnAxis,
  ft,
  gcd,
  general,
  pairKey,
  poly,
  pt,
  readEq,
  rootText,
  samplePairs,
  scrub,
  standard,
  tail,
} from "./kit";

const KEY = "two-circle-smallest-circle";
/** 묻는 것(0 넓이 · 1 중심의 좌표의 합) · 두 원 */
type Args = [
  ask: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
];
const ASK = ["넓이", "중심"] as const;

type Circle = {
  A: number;
  B: number;
  C: number;
  h: number;
  k: number;
  r2: number;
};
const asCircle = (h: number, k: number, R: number): Circle => {
  const [A, B, C] = general(h, k, R);
  return { A, B, C, h, k, r2: R };
};

/** 두 원(인쇄된 글에서 읽은 것과 같은 꼴)으로 공통현 · 수선의 발 · 반지름의 제곱 · 실수의 값 */
function core(c1: Circle, c2: Circle, ask: number) {
  const [a0, b0, c0] = [c1.A - c2.A, c1.B - c2.B, c1.C - c2.C];
  const g0 =
    gcd(gcd(a0, b0), c0) * (a0 < 0 || (a0 === 0 && b0 < 0) ? -1 : 1) || 1;
  const [a, b, c] = [a0 / g0, b0 / g0, c0 / g0];
  const s = a * a + b * b;
  const n1 = a * c1.h + b * c1.k + c;
  const t = n1 / s;
  const [X, Y] = [c1.h - t * a, c1.k - t * b];
  const d2 = (n1 * n1) / s;
  const m2 = c1.r2 - d2;
  const answer = ask ? X + Y : m2;
  // ④ 공통현의 길이를 반지름으로 · 첫 원의 넓이 · 첫 원의 중심 · 두 중심의 중점
  // 검토 HC20113a 가 — 다른 원의 반지름으로 r² − d² · 두 중심의 중점을 공통현의 중점으로 · 제곱근을 빠뜨림
  const D2 = (c1.h - c2.h) ** 2 + (c1.k - c2.k) ** 2;
  const slips = ask
    ? [c1.h + c1.k, (c1.h + c2.h) / 2 + (c1.k + c2.k) / 2]
    : [4 * m2, c1.r2, c2.r2, c2.r2 - d2, c1.r2 - D2 / 4, Math.sqrt(m2)];
  return { a, b, c, s, n1, t, X, Y, d2, m2, answer, slips };
}

const solve = (...g: Args) => {
  const [ask, h1, k1, R1, h2, k2, R2] = g;
  return core(asCircle(h1, k1, R1), asCircle(h2, k2, R2), ask);
};

const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9;

function bad(...g: Args): string | false {
  const [, h1, k1, R1, h2, k2, R2] = g;
  if (chordOnAxis(h1, k1, R1, h2, k2, R2)) return "공통현이 좌표축";
  const s = solve(...g);
  if (!(s.m2 > 0)) return "공통현이 없음";
  if (!isInt(s.m2)) return "반지름의 제곱이 정수가 아님";
  if (!isInt(s.X) || !isInt(s.Y)) return "중심이 정수 좌표가 아님";
  // 중심이 한 원의 중심과 같으면 그 원이 곧 넓이가 가장 작은 원이라 «주어진 원»이다
  if ((s.X === h1 && s.Y === k1) || (s.X === h2 && s.Y === k2))
    return "구하는 원의 중심이 주어진 원의 중심";
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  if ([A1, B1, C1, A2, B2, C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (s.answer === 0 || Math.abs(s.answer) > 99) return "답이 0 이거나 큼";
  if (s.slips.some((v) => isInt(v) && v === s.answer))
    return "실수의 값이 정답과 같다";
  if ([A1, B1, C1, A2, B2, C2].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((ask) => list.filter((a) => a[0] === ask));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 검토(HC20113a)를 지난 조건. 55(반지름의 제곱이 1 — 제곱근을 빠뜨려도 정답 · «1π») · 57(두 반지름이 같아 다른 원의 반지름 · 두 중심의 중점으로도 정답)을 검토의 새 수로 바꿨다. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [0, -1, -2, 7, 3, 2, 23],
  [1, -1, 3, 11, 3, 3, 3],
  [0, -3, 3, 26, 0, 0, 20],
  [1, -4, -4, 19, -2, -4, 11],
  [0, 3, -2, 23, 2, -1, 29],
  [1, -2, 1, 12, -2, 3, 24],
  [0, 2, 1, 16, -1, 4, 22],
  [1, 0, 4, 28, -3, -2, 13],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    samplePairs(KEY, 200, 25)
      .flatMap((c) => [0, 1].map((ask): Args => [ask, ...c]))
      .filter((a) => !bad(...a)),
  ));

/** 수선의 발을 구하는 셈(검토 HC20113a 마): 기울어진 공통현은 수직인 직선과 연립, 축에 평행하면 중심과 한 좌표가 같다 */
function foot(s: ReturnType<typeof core>, h1: number, k1: number) {
  if (s.b === 0)
    return `공통현이 $y$축에 평행하므로 수선의 발은 중심과 $y$좌표가 같아 $y=${ft(s.Y)}$이고, 공통현의 방정식에서 $x=${ft(s.X)}$이므로 수선의 발은 $${pt(s.X, s.Y)}$이다.`;
  if (s.a === 0)
    return `공통현이 $x$축에 평행하므로 수선의 발은 중심과 $x$좌표가 같아 $x=${ft(s.X)}$이고, 공통현의 방정식에서 $y=${ft(s.Y)}$이므로 수선의 발은 $${pt(s.X, s.Y)}$이다.`;
  // 점 (h1, k1) 을 지나고 공통현에 수직인 직선: bx − ay + (ak1 − bh1) = 0
  const [p, q, r] = [s.b, -s.a, s.a * k1 - s.b * h1];
  const g = gcd(gcd(p, q), r) * (p < 0 ? -1 : 1) || 1;
  const perp = `${poly([
    [p / g, "x"],
    [q / g, "y"],
    [r / g, ""],
  ])}=0`;
  return `공통현의 기울기가 $${ft(-s.a / s.b)}$이므로 점 $${pt(h1, k1)}$를 지나고 공통현에 수직인 직선은 $${perp}$이다. 공통현의 방정식과 연립하면 $x=${ft(s.X)}$, $y=${ft(s.Y)}$이므로 수선의 발은 $${pt(s.X, s.Y)}$이다.`;
}

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const smallestCircle = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 원의 교점을 지나는 원 가운데 넓이가 가장 작은 원",
  ability: "calculation",
  plan: "두 교점을 지나는 원 가운데 넓이가 가장 작은 원은 공통현을 지름으로 하는 원이다. 공통현의 방정식을 구하고, 한 원의 중심에서 공통현에 내린 수선의 발(공통현의 중점)을 중심으로, r² − d² 를 반지름의 제곱으로 한다.",
  why: "두 점을 지나는 원의 지름은 두 점 사이의 거리보다 짧을 수 없다 — 두 교점을 이은 공통현이 지름일 때 넓이가 가장 작다. 두 원의 중심은 두 교점에서 같은 거리에 있어 공통현의 수직이등분선 위에 있으므로, 그 중점은 한 원의 중심에서 공통현에 내린 수선의 발이다.",
  concepts: [2, 5],
  pre: [],
  bundle: "길이",
  prompt: [
    "두 원 $@$, $@$의 두 교점을 지나는 원 가운데 넓이가 가장 작은 원의 넓이를 $k\\pi$라 할 때, 상수 $k$의 값을 구하시오.",
    "두 원 $@$, $@$의 두 교점을 지나는 원 가운데 넓이가 가장 작은 원의 중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 구하는 원의 중심은 정수 좌표로 주어진 원의 중심과 다르다 · 반지름의 제곱이 정수 · 계수 30 이하",
    when: "공통현의 길이를 반지름으로 본 값 · 주어진 원의 넓이 · 첫 원의 중심 · 두 중심의 중점으로 셈한 값이 정답과 다르다.",
    branch: ASK.join(" / "),
    load: "두 식 빼기 · 공통현이 지름 · 수선의 발 · r² − d²",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 8,
    audit(...a) {
      const [ask, h1, k1, R1, h2, k2, R2] = a;
      const got = core(
        readEq(circleText(h1, k1, R1)),
        readEq(circleText(h2, k2, R2)),
        ask,
      );
      return (
        Math.abs(got.answer - solve(...a).answer) > 1e-9 &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(공통현이 지름 · 수직이등분)을 빼면 공통현의 길이를 반지름으로 · 첫 원의 중심으로 본 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, h1, k1, R1, h2, k2, R2] = g;
    const s = solve(...g);
    const first = circleText(h1, k1, R1);
    const second = circleText(h2, k2, R2);
    const line = `${poly([
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const r = Math.round(Math.sqrt(s.s));
    const dist =
      r * r === s.s
        ? `$d=${r === 1 ? `|${s.n1}|` : `\\dfrac{|${s.n1}|}{${r}}`}=${ft(Math.abs(s.n1) / r)}$`
        : `$d=\\dfrac{|${s.n1}|}{\\sqrt{${s.s}}}$이므로 $d^{2}=${ft(s.d2)}$`;
    return scrub({
      branch: ASK[ask]!,
      form: ask,
      slots: [first, second],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 원의 교점은 두 방정식을 모두 만족시키므로 두 식을 변끼리 빼어 정리하면 공통현의 방정식 $${line}$을 얻는다.`,
        `두 교점을 지나는 원의 지름은 두 교점 사이의 거리보다 짧을 수 없으므로, 넓이가 가장 작은 원은 공통현을 지름으로 하는 원이고 그 중심은 공통현의 중점이다.`,
        `두 원의 중심은 저마다 두 교점에서 같은 거리에 있으므로 공통현의 수직이등분선 위에 있다. 곧 첫 원의 중심 $${pt(h1, k1)}$에서 공통현에 내린 수선의 발이 공통현의 중점이다.`,
        foot(s, h1, k1),
        ...(ask
          ? []
          : [
              `첫 원은 $${standard(h1, k1, R1)}$이므로 반지름의 길이는 $r=${rootText(R1)}$이고, 중심과 공통현 사이의 거리를 $d$라 하면 ${dist}이다. 구하는 원의 반지름의 길이의 제곱은 $r^{2}-d^{2}=${R1}-${ft(s.d2)}=${ft(s.m2)}$이다.`,
            ]),
        ask
          ? `따라서 구하는 원의 중심의 좌표는 $${pt(s.X, s.Y)}$이므로 $a+b=${ft(s.answer)}$이다.`
          : `따라서 구하는 원의 넓이는 $${ft(s.m2)}\\pi$이므로 $k=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const got = core(readEq(String(c1)), readEq(String(c2)), form);
    need(got.m2 > 0, "공통현이 없습니다.");
    need(isInt(got.answer), "정수가 아닙니다.");
    // 사실: 공통현의 방정식(좌변) · 구하는 원의 반지름의 제곱(넓이) 또는 수선의 발의 좌표(중심 — 검토 HC20113a 마: 중심만 물으면 반지름을 셈하지 않는다)
    return res(num(Math.round(got.answer)), [
      E(`(${got.a})x+(${got.b})y+(${got.c})`),
      ...(form
        ? [eq("x", num(Math.round(got.X))), eq("y", num(Math.round(got.Y)))]
        : [eq("r^{2}-d^{2}", num(Math.round(got.m2)))]),
    ]);
  },
});
