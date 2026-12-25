/**
 * 10-3 지름의 두 끝점으로 원의 방정식 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 V.
 *
 * 판단 하나: 지름의 두 끝점의 중점이 중심 · 두 끝점 사이의 거리의 절반이 반지름 → 표준형 → 일반형의 상수항.
 * 묻는 것: x²+y²+Ax+By+C=0 일 때 C(10-2 의 A+B+C 와 다른 물음).
 * 핵심 실수(`test` 가 실수대로 끝까지 셈한 값이 정답과 다름을 본다): ① 두 끝점 사이의 거리를 반지름으로 ② 중심을 두 좌표의
 * 합으로(2 로 나누지 않음) ③ 중심의 부호를 바꿈은 C 를 바꾸지 않으므로 이 물음의 실수가 아니다.
 * 두 끝점의 좌표의 합이 짝수인 것만 — 중심과 r² 이 정수.
 * 같은 원 열쇠는 차시 전체(10-1 · 10-2 · 10-4)와 함께: (|a|, |b|, r²) — 총괄 ⑽. 끝점을 맞바꾼 것도 같은 문항.
 * 검산은 인쇄된 두 끝점으로 (x−x₁)(x−x₂)+(y−y₁)(y−y₂)=0 을 세워 상수항을 읽는다(중심 · 반지름을 거치지 않는 길).
 */
import { E, n, need, put, res, val } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, general, pick, pt, scrub, span, standard } from "./kit";

const KEY = "circle-from-diameter-ends";
/** 지름의 두 끝점 P(x1, y1) · Q(x2, y2) */
type Args = [x1: number, y1: number, x2: number, y2: number];
const BRANCH = ["끝점이 축 위", "끝점이 축 위에 있지 않음"] as const;
const sqd = (v: number) => (v < 0 ? `(${ft(v)})^{2}` : `${ft(v)}^{2}`);

function solve(...[x1, y1, x2, y2]: Args) {
  const h = (x1 + x2) / 2;
  const k = (y1 + y2) / 2;
  const d2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const r2 = d2 / 4;
  const C = general(h, k, r2)[2];
  const slips = [
    // ① 두 끝점 사이의 거리를 반지름으로
    h * h + k * k - d2,
    // ② 중심을 두 좌표의 합으로
    (2 * h) ** 2 + (2 * k) ** 2 - r2,
  ];
  return { h, k, d2, r2, C, slips };
}

function bad(...a: Args): string | false {
  const [x1, y1, x2, y2] = a;
  const s = solve(...a);
  if ((x1 + x2) % 2 || (y1 + y2) % 2) return "중심이 정수가 아님";
  if (x1 === x2 && y1 === y2) return "두 점이 같음";
  if (!s.h && !s.k) return "중심이 원점";
  if (s.r2 > 40) return "반지름이 큼";
  if (x1 > x2 || (x1 === x2 && y1 > y2)) return "끝점을 맞바꾼 것(한쪽만)";
  if (s.slips.some((v) => v === s.C)) return "실수의 값이 정답과 같다";
  if ([x1, y1, x2, y2].map(Math.abs).includes(Math.abs(s.C)))
    return "답이 발문의 수와 같다";
  return false;
}

const onAxis = (a: Args) => a.some((v) => v === 0);
/** 갈래와 답의 부호가 차례로 돌게 */
function interleave(list: Args[]): Args[] {
  const lanes = [true, false].flatMap((ax) =>
    [true, false].map((neg) =>
      list.filter((a) => onAxis(a) === ax && solve(...a).C < 0 === neg),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= interleave(
    pick(
      span(-6, 6).flatMap((x1) =>
        span(-6, 6).flatMap((y1) =>
          span(-6, 6).flatMap((x2) =>
            span(-6, 6)
              .map((y2): Args => [x1, y1, x2, y2])
              .filter((a) => !bad(...a)),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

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
  ],
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 -6 ~ 6 의 정수 — 좌표의 합이 짝수(중심이 정수), 중심은 원점이 아니고 반지름의 제곱은 40 이하",
    when: "거리를 반지름으로 본 값 · 중심을 합으로 본 값이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: BRANCH.join(" / "),
    load: "중점 한 번 · 두 점 사이의 거리의 제곱 한 번 · 전개 한 번",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = solve(...a);
      return [circleKey(s.h, s.k, s.r2)];
    },
    count: 10,
    audit(...a) {
      // 다른 길: 두 끝점에서 원 위의 점을 보는 각이 직각 — (x−x₁)(x−x₂)+(y−y₁)(y−y₂)=0 의 상수항 x₁x₂+y₁y₂
      const [x1, y1, x2, y2] = a;
      return x1 * x2 + y1 * y2 !== solve(...a).C && "다른 길의 C 와 다르다";
    },
    // 묶음의 바탕(중심 · 반지름 ↔ 방정식)을 빼면 두 끝점 사이의 거리를 반지름으로 본다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [x1, y1, x2, y2] = a;
    const s = solve(...a);
    return scrub({
      branch: BRANCH[onAxis(a) ? 0 : 1],
      slots: [x1, y1, x2, y2],
      answer: `$${ft(s.C)}$`,
      steps: [
        `중심은 선분 $\\mathrm{PQ}$의 중점이므로 $${pt(s.h, s.k)}$이다.`,
        `반지름의 길이를 $r$라 하면 $r$는 $\\overline{\\mathrm{PQ}}$의 절반이고 $\\overline{\\mathrm{PQ}}^{2}=${sqd(x2 - x1)}+${sqd(y2 - y1)}=${s.d2}$이므로 $r^{2}=\\dfrac{${s.d2}}{4}=${s.r2}$이다.`,
        `원의 방정식은 $${standard(s.h, s.k, s.r2)}$이고, 상수항은 $${[s.h, s.k]
          .filter((v) => v)
          .map((v) => sqd(v))
          .join("+")}-${s.r2}=${ft(s.C)}$이다.`,
        `따라서 $C=${ft(s.C)}$이다.`,
      ],
    });
  },
  check(slots) {
    // 인쇄된 두 끝점으로 (x−x₁)(x−x₂)+(y−y₁)(y−y₂)=0 을 세워 상수항을 읽는다
    const [x1, y1, x2, y2] = slots.map((v) => Number(v));
    need(
      [x1, y1, x2, y2].every((v) => Number.isInteger(v)),
      "좌표가 정수가 아닙니다.",
    );
    need(x1 !== x2 || y1 !== y2, "두 점이 같습니다.");
    const s = E(`(x-(${x1}))(x-(${x2}))+(y-(${y1}))(y-(${y2}))`);
    const C = val(put(put(s, "x", 0), "y", 0));
    const d2 = (x2! - x1!) ** 2 + (y2! - y1!) ** 2;
    return res(n(Number(C.n), Number(C.d)), [n(d2)]);
  },
});
