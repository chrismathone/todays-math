/**
 * 10-10 원의 넓이를 이등분하는 직선 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 Y.
 *
 * 판단 하나: 직선이 원의 넓이를 이등분하면 그 직선은 원의 중심을 지난다 — 일반형을 완전제곱식으로 바꾸어 중심을 찾는다.
 * 갈래: 꼴 0 원 하나(기울기가 주어진 직선 y=mx+k 의 k) · 꼴 1 두 원(두 원의 넓이를 함께 이등분하는 직선 y=mx+n 의 m+n — 두 중심을 지난다).
 * 총괄 ⑧: 두 원의 중심은 다르다 · 직선은 원점을 지나지 않는다(n, k ≠ 0) · 문자가 둘인 직선은 꼴 1 에서만(두 조건으로 하나로 정해진다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 중심의 부호를 바꾸어 읽음 ② (꼴 1) 기울기를 x 의 차 ÷ y 의 차로.
 * 검산은 인쇄된 원의 글을 다시 읽어(`readCircle`) 중심을 정확한 유리수로 구한다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  pick,
  poly,
  pt,
  readCircle,
  scrub,
  span,
  standard,
  tail,
} from "./kit";

const KEY = "area-bisecting-line";
/** 꼴 0: [0, m, a1, b1, r1², 0, 0, 0] · 꼴 1: [1, 0, a1, b1, r1², a2, b2, r2²] */
type Args = [
  form: number,
  m: number,
  a1: number,
  b1: number,
  s1: number,
  a2: number,
  b2: number,
  s2: number,
];
const BRANCH = ["원 하나", "두 원"] as const;

function solve(...[form, m, a1, b1, , a2, b2]: Args) {
  if (form === 0) {
    const k = b1 - m * a1;
    return { answer: k, slope: m, icpt: k, slips: [-b1 + m * a1] };
  }
  const sl = (b2 - b1) / (a2 - a1);
  const ic = b1 - sl * a1;
  const flipSl = (-b2 + b1) / (-a2 + a1);
  const flip = flipSl + (-b1 - flipSl * -a1);
  const inv = (a2 - a1) / (b2 - b1);
  return {
    answer: sl + ic,
    slope: sl,
    icpt: ic,
    slips: [flip, inv + (b1 - inv * a1)],
  };
}

function bad(...a: Args): string | false {
  const [form, m, a1, b1, s1, a2, b2, s2] = a;
  if (!a1 || !b1) return "중심이 축 위";
  if (form === 0) {
    if (!m) return "기울기가 0";
    if (a2 || b2 || s2) return "꼴 0 의 남는 칸";
  } else {
    if (m) return "꼴 1 의 남는 칸";
    if (a1 === a2 && b1 === b2) return "두 중심이 같음";
    if (a1 === a2 || b1 === b2) return "두 중심을 잇는 직선이 축에 평행";
    if (a1 > a2) return "두 원을 맞바꾼 것(한쪽만)";
    if (!a2 || !b2) return "중심이 축 위";
    if (s1 === s2) return "두 원의 반지름이 같음";
  }
  const s = solve(...a);
  if (![s.slope, s.icpt].every(Number.isInteger)) return "직선이 정수가 아님";
  if (!s.icpt) return "직선이 원점을 지남(총괄 ⑧)";
  if (s.slips.some((v) => Math.abs(v - s.answer) < 1e-9))
    return "실수의 값이 정답과 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((f) =>
    [true, false].map((neg) =>
      list.filter((a) => a[0] === f && solve(...a).answer < 0 === neg),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
const R2 = [4, 9, 16, 5, 10];
let pool: Args[] | undefined;
const all = () =>
  (pool ??= interleave(
    pick(
      [
        ...[-3, -2, -1, 1, 2, 3].flatMap((m) =>
          span(-5, 5).flatMap((a1) =>
            span(-5, 5).flatMap((b1) =>
              R2.map((s1): Args => [0, m, a1, b1, s1, 0, 0, 0]),
            ),
          ),
        ),
        ...span(-4, 4).flatMap((a1) =>
          span(-4, 4).flatMap((b1) =>
            span(-4, 4).flatMap((a2) =>
              span(-4, 4).flatMap((b2) =>
                [
                  [4, 9],
                  [9, 16],
                  [5, 10],
                  [16, 4],
                ].map(([s1, s2]): Args => [1, 0, a1, b1, s1!, a2, b2, s2!]),
              ),
            ),
          ),
        ),
      ].filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

const circleText = (h: number, k: number, r2: number) =>
  tail(...general(h, k, r2));

export const bisectLine = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원의 넓이를 이등분하는 직선",
  ability: "reasoning",
  plan: "원의 넓이를 이등분하는 직선은 원의 중심을 지난다 — 일반형을 완전제곱식으로 바꾸어 중심을 찾고, 직선이 그 점(두 원이면 두 점)을 지난다는 조건을 쓴다.",
  why: "원은 중심에 대하여 대칭이므로 중심을 지나는 직선만 넓이를 반으로 나눈다.",
  concepts: [2, 3],
  pre: [],
  bundle: "Y",
  prompt: [
    `직선 $y=@+k$가 원 $x^{2}+y^{2}@=0$의 넓이를 이등분할 때, 상수 $k$의 값을 구하시오.`,
    `직선 $y=mx+n$이 두 원 $x^{2}+y^{2}@=0$, $x^{2}+y^{2}@=0$의 넓이를 모두 이등분할 때, 상수 $m$, $n$에 대하여 $m+n$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심은 축 위에 있지 않은 정수 좌표, 반지름의 제곱은 4 · 9 · 16 · 5 · 10 · 꼴 0 의 기울기 ±1 · ±2 · ±3 · 꼴 1 의 두 중심은 다르고 잇는 직선이 축에 평행하지 않다",
    when: "직선이 원점을 지나지 않고, 중심의 부호를 바꾼 값 · 기울기를 뒤집은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 한두 번 · 직선의 식 하나",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (form, m, a1, b1, s1, a2, b2, s2) => [
      form === 0
        ? `h2f10:bisect:0|${m}|${a1}|${b1}|${s1}`
        : `h2f10:bisect:1|${[`${a1},${b1},${s1}`, `${a2},${b2},${s2}`].sort().join("|")}`,
    ],
    count: 10,
    audit(...a) {
      // 다른 길: 인쇄된 원의 글을 검산 쪽으로 다시 읽는다
      const [form, m, a1, b1, s1, a2, b2, s2] = a;
      const got = form
        ? byCenters(circleText(a1, b1, s1), circleText(a2, b2, s2))
        : byOne(poly([[m, "x"]]), circleText(a1, b1, s1));
      return got !== solve(...a).answer && "글을 다시 읽어 구한 값과 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [form, m, a1, b1, s1, a2, b2, s2] = a;
    const s = solve(...a);
    const t1 = circleText(a1, b1, s1);
    if (form === 0) {
      const mx = poly([[m, "x"]]);
      return scrub({
        branch: BRANCH[0],
        form: 0,
        slots: [mx, t1],
        answer: `$${ft(s.answer)}$`,
        steps: [
          `$x^{2}+y^{2}${t1}=0$을 완전제곱식으로 나타내면 $${standard(a1, b1, s1)}$이므로 중심은 $${pt(a1, b1)}$이다.`,
          `원의 넓이를 이등분하는 직선은 원의 중심을 지나므로 $${ft(b1)}=${ft(m)}\\times${a1 < 0 ? `(${ft(a1)})` : ft(a1)}+k$이다.`,
          `따라서 $k=${ft(s.answer)}$이다.`,
        ],
      });
    }
    const t2 = circleText(a2, b2, s2);
    return scrub({
      branch: BRANCH[1],
      form: 1,
      slots: [t1, t2],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 원을 완전제곱식으로 나타내면 $${standard(a1, b1, s1)}$, $${standard(a2, b2, s2)}$이므로 중심은 $${pt(a1, b1)}$, $${pt(a2, b2)}$이다.`,
        `직선은 두 중심을 모두 지나므로 기울기는 $m=\\dfrac{${ft(b2)}-${b1 < 0 ? `(${ft(b1)})` : ft(b1)}}{${ft(a2)}-${a1 < 0 ? `(${ft(a1)})` : ft(a1)}}=${ft(s.slope)}$이다.`,
        `$y=${poly([[s.slope, "x"]])}+n$이 점 $${pt(a1, b1)}$을 지나므로 $n=${ft(s.icpt)}$이다.`,
        `따라서 $m+n=${ft(s.slope)}${s.icpt < 0 ? "" : "+"}${ft(s.icpt)}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const v = form
      ? byCenters(String(slots[0]), String(slots[1]))
      : byOne(String(slots[0]), String(slots[1]));
    // 사실: 각 원의 반지름의 제곱 — 중심은 답(직선)이 지킨다
    const facts = (form ? [slots[0], slots[1]] : [slots[1]]).flatMap((t) => {
      const c = readCircle(`x^{2}+y^{2}${String(t)}`);
      return [c.r2].map((q) => n(Number(q.n) / Number(q.d)));
    });
    return res(n(v), facts);
  },
});

/** 인쇄된 원 하나와 기울기 글 `mx` — 중심을 지나는 k */
function byOne(mx: string, circle: string): number {
  const c = readCircle(`x^{2}+y^{2}${circle}`);
  const t = mx.replace(/x$/, "");
  const m = t === "" ? 1 : t === "-" ? -1 : Number(t);
  need(Number.isFinite(m), "기울기를 읽을 수 없습니다.");
  const a = Number(c.a.n) / Number(c.a.d);
  const b = Number(c.b.n) / Number(c.b.d);
  return b - m * a;
}
/** 인쇄된 두 원 — 두 중심을 지나는 직선의 m+n */
function byCenters(c1: string, c2: string): number {
  const p = readCircle(`x^{2}+y^{2}${c1}`);
  const q2 = readCircle(`x^{2}+y^{2}${c2}`);
  const [x1, y1, x2, y2] = [p.a, p.b, q2.a, q2.b].map(
    (v) => Number(v.n) / Number(v.d),
  );
  need(x1 !== x2, "두 중심을 잇는 직선이 y축에 평행합니다.");
  const m = (y2! - y1!) / (x2! - x1!);
  return m + (y1! - m * x1!);
}
