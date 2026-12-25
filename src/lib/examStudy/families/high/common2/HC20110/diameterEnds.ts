/**
 * 10-3 지름의 두 끝점으로 원의 방정식 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 V.
 *
 * 판단 하나: 지름의 두 끝점의 중점이 중심 · 두 끝점 사이의 거리의 절반이 반지름 → 표준형 → 일반형의 상수항.
 * 묻는 것: x²+y²+Ax+By+C=0 일 때 C, 또는 A+B+C(fix-110a ⑥ — 중심의 부호를 반대로 본 실수는 C 를 바꾸지 않으므로
 * 넷은 A+B+C 를 묻는다. 그때 A+B 가 0 이면 그 실수가 가려지지 않으니 싣지 않는다).
 * 핵심 실수(`test` 가 실수대로 끝까지 셈한 값이 정답과 다름을 본다): ① 두 끝점 사이의 거리를 반지름으로 ② 중심을 두 좌표의
 * 합으로(2 로 나누지 않음) ③ 중심의 부호를 바꿈(A+B+C 물음에서만 — C 는 그대로다).
 * 두 끝점의 좌표의 합이 짝수인 것만 — 중심과 r² 이 정수.
 * 같은 원 열쇠는 차시 전체(10-1 · 10-2 · 10-4)와 함께: (|a|, |b|, r²) — 총괄 ⑽. 끝점을 맞바꾼 것도 같은 문항.
 * 같은 문항 열쇠: 지름의 절반 (|dx|, |dy|) 를 맞바꿈 · 배수를 지워 — 평행이동 · 대칭이동 · 닮음이면 같은 셈이다(fix-110a ⑤).
 * 검산은 인쇄된 두 끝점으로 (x−x₁)(x−x₂)+(y−y₁)(y−y₂)=0 을 세워 상수항을 읽는다(중심 · 반지름을 거치지 않는 길).
 */
import { E, n, need, put, q, res, val } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, gcd, general, pt, scrub, standard, tail } from "./kit";

const KEY = "circle-from-diameter-ends";
/** 지름의 두 끝점 P(x1, y1) · Q(x2, y2) · 물음(0 C · 1 A+B+C) */
type Args = [x1: number, y1: number, x2: number, y2: number, ask: number];
const BRANCH = ["끝점이 축 위", "끝점이 축 위에 있지 않음"] as const;
const sqd = (v: number) => (v < 0 ? `(${ft(v)})^{2}` : `${ft(v)}^{2}`);

function solve(...[x1, y1, x2, y2, ask]: Args) {
  const h = (x1 + x2) / 2;
  const k = (y1 + y2) / 2;
  const d2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const r2 = d2 / 4;
  const C = general(h, k, r2)[2];
  // 중심 (u, v) · 반지름의 제곱 w 로 본 물음의 값
  const of = (u: number, v: number, w: number) =>
    (ask ? -2 * u - 2 * v : 0) + u * u + v * v - w;
  const answer = of(h, k, r2);
  const slips = [
    // ① 두 끝점 사이의 거리를 반지름으로
    of(h, k, d2),
    // ② 중심을 두 좌표의 합으로
    of(2 * h, 2 * k, r2),
    // ③ 중심의 부호를 바꿈(C 물음에서는 정답과 같다 — A+B+C 물음에서만 센다)
    ...(ask ? [of(-h, -k, r2)] : []),
  ];
  return { h, k, d2, r2, C, answer, slips };
}

function bad(...a: Args): string | false {
  const [x1, y1, x2, y2, ask] = a;
  const s = solve(...a);
  if ((x1 + x2) % 2 || (y1 + y2) % 2) return "중심이 정수가 아님";
  if (x1 === x2 && y1 === y2) return "두 점이 같음";
  if (!s.h && !s.k) return "중심이 원점";
  if (s.r2 > 40) return "반지름이 큼";
  if (x1 > x2 || (x1 === x2 && y1 > y2)) return "끝점을 맞바꾼 것(한쪽만)";
  if (ask && s.h + s.k === 0)
    return "A+B 가 0 — 중심의 부호를 반대로 본 실수가 가려지지 않는다";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if ([x1, y1, x2, y2].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

const onAxis = (a: Args) => a.slice(0, 4).some((v) => v === 0);
/**
 * 첫 검토(HC20110a)를 지난 여덟 조건으로 닫는다 — 겹친 셋(33 · 35 · 36)은 Q 를 바꾸고(33 · 36 은 검토의 Q, 35 는 검토의 Q(5, 3) 이
 * 10-14 의 원(중심 (1, −2) · 반지름의 제곱 25)과 같은 원 열쇠라, 차시의 다른 원과 겹치지 않는 P(−3, 7) · Q(−1, −5)), 넷(30 · 33 · 35 · 36)은 A+B+C 를 묻는다.
 * 순서는 옛 판이 뽑은 차례.
 */
const REVIEWED: Args[] = [
  [-4, -3, 0, 5, 1],
  [-5, 5, 5, -1, 0],
  [-6, 5, 0, 3, 0],
  [-6, -6, 2, -4, 1],
  [-2, 6, 0, -4, 0],
  [-3, 7, -1, -5, 1],
  [0, -2, 4, 8, 1],
  [-1, -4, 1, -6, 0],
];

export const diameterEnds = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "지름의 두 끝점으로 원의 방정식",
  ability: "calculation",
  plan: "두 끝점의 중점을 중심으로, 두 끝점 사이의 거리의 절반을 반지름으로 하여 (x−a)²+(y−b)²=r² 을 세우고 전개한다.",
  why: "지름의 두 끝점은 중심에서 같은 거리에 마주 있다 — 중심은 그 중점이고 반지름은 두 끝점 사이의 거리의 절반이다.",
  concepts: [1],
  pre: [],
  bundle: "V",
  prompt: [
    `두 점 $\\mathrm{P}(@, @)$, $\\mathrm{Q}(@, @)$를 지름의 양 끝점으로 하는 원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$이라 할 때, 상수 $C$의 값을 구하시오.`,
    `두 점 $\\mathrm{P}(@, @)$, $\\mathrm{Q}(@, @)$를 지름의 양 끝점으로 하는 원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$이라 할 때, $A+B+C$의 값을 구하시오. (단, $A$, $B$, $C$는 상수이다.)`,
  ],
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 -6 ~ 8 의 정수 — 좌표의 합이 짝수(중심이 정수), 중심은 원점이 아니고 반지름의 제곱은 40 이하 · 물음은 C 또는 A+B+C(넷)",
    when: "거리를 반지름으로 본 값 · 중심을 합으로 본 값(A+B+C 물음은 중심의 부호를 바꾼 값까지)이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: BRANCH.join(" / "),
    load: "중점 한 번 · 두 점 사이의 거리의 제곱 한 번 · 전개 한 번",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = solve(...a);
      const [x1, y1, x2, y2] = a;
      const [u, v] = [Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2];
      const g = gcd(u, v) || 1;
      const half = [u / g, v / g].sort((p, q) => p - q).join("|");
      return [circleKey(s.h, s.k, s.r2), `h2f10:de:${half}`];
    },
    count: 8,
    audit(...a) {
      // 다른 길: 두 끝점에서 원 위의 점을 보는 각이 직각 — (x−x₁)(x−x₂)+(y−y₁)(y−y₂)=0 의 상수항 x₁x₂+y₁y₂
      const [x1, y1, x2, y2, ask] = a;
      const C = x1 * x2 + y1 * y2;
      const got = ask ? -(x1 + x2) - (y1 + y2) + C : C;
      return got !== solve(...a).answer && "다른 길로 구한 값과 다르다";
    },
    // 묶음의 바탕(중심 · 반지름 ↔ 방정식)을 빼면 두 끝점 사이의 거리를 반지름으로 본다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [x1, y1, x2, y2, ask] = a;
    const s = solve(...a);
    const [A, B] = general(s.h, s.k, s.r2);
    return scrub({
      branch: BRANCH[onAxis(a) ? 0 : 1],
      form: ask,
      slots: [x1, y1, x2, y2],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심은 선분 $\\mathrm{PQ}$의 중점이므로 $${pt(s.h, s.k)}$이다.`,
        `반지름의 길이를 $r$라 하면 $r$는 $\\overline{\\mathrm{PQ}}$의 절반이고 $\\overline{\\mathrm{PQ}}^{2}=${sqd(x2 - x1)}+${sqd(y2 - y1)}=${s.d2}$이므로 $r^{2}=\\dfrac{${s.d2}}{4}=${s.r2}$이다.`,
        `원의 방정식은 $${standard(s.h, s.k, s.r2)}$이고, 상수항은 $${[s.h, s.k]
          .filter((v) => v)
          .map((v) => sqd(v))
          .join("+")}-${s.r2}=${ft(s.C)}$이다.`,
        ask
          ? `전개하면 $x^{2}+y^{2}${tail(A!, B!, s.C)}=0$이므로 $A=${ft(A!)}$, $B=${ft(B!)}$, $C=${ft(s.C)}$이고, $A+B+C=${ft(s.answer)}$이다.`
          : `따라서 $C=${ft(s.C)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    // 인쇄된 두 끝점으로 (x−x₁)(x−x₂)+(y−y₁)(y−y₂)=0 을 세워 계수를 읽는다
    const [x1, y1, x2, y2] = slots.map((v) => Number(v));
    need(
      [x1, y1, x2, y2].every((v) => Number.isInteger(v)),
      "좌표가 정수가 아닙니다.",
    );
    need(x1 !== x2 || y1 !== y2, "두 점이 같습니다.");
    const s = E(`(x-(${x1}))(x-(${x2}))+(y-(${y1}))(y-(${y2}))`);
    const C = val(put(put(s, "x", 0), "y", 0));
    const at = (x: number, y: number) => val(put(put(s, "x", x), "y", y));
    // x 의 계수: (f(1,0) − f(−1,0)) / 2
    const A = at(1, 0).sub(at(-1, 0)).mul(q(1, 2));
    const B = at(0, 1).sub(at(0, -1)).mul(q(1, 2));
    const v = form ? A.add(B).add(C) : C;
    const d2 = (x2! - x1!) ** 2 + (y2! - y1!) ** 2;
    return res(n(Number(v.n), Number(v.d)), [n(d2)]);
  },
});
