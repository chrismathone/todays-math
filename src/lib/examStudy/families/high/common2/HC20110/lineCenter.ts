/**
 * 10-9 중심이 직선 위에 있고 두 점을 지나는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 X.
 *
 * 판단 하나: 중심을 직선 y=mx+c 위의 점 (t, mt+c) 로 놓고 두 점까지의 거리의 제곱이 같다는 식을 세우면 t² 이 지워져 t 의 일차방정식이 된다.
 * 갈래: 기울기 양 / 음. 묻는 것: 중심 (a, b) · 반지름 r 에 대하여 a+b+r² 또는 a+b−r²(물음 둘 — 답의 부호가 갈린다, 총괄 ⑾).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 중심의 y좌표를 mt 로 놓아 y절편을 빠뜨림 ② t 의 부호를 바꿈.
 * 총괄 ⑥: 10-7 · 10-15 와 점 열쇠(평행이동 · 대칭을 지운 모양)와 같은 원 열쇠를 함께 쓴다.
 * 검산은 인쇄된 두 점과 직선으로 거리의 제곱의 차를 t 의 일차식으로 보아 정확히 푼다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, pick, poly, pt, scrub, span } from "./kit";
import { triKey } from "./threePoints";

const KEY = "circle-center-on-line";
type Args = [
  m: number,
  c: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ask: number,
];
const BRANCH = ["기울기가 양수", "기울기가 음수"] as const;

/** 직선 y=mx+c 위의 중심 t 에 대하여 |CP|² − |CQ|² = 0 을 푼다 */
function centerOn(m: number, c: number, P: number[], Q: number[]) {
  const d = (p: number[], t: number) =>
    (p[0]! - t) ** 2 + (p[1]! - m * t - c) ** 2;
  const f0 = d(P, 0) - d(Q, 0);
  const f1 = d(P, 1) - d(Q, 1);
  if (f1 === f0) return undefined;
  const t = -f0 / (f1 - f0);
  return { t, b: m * t + c, r2: d(P, t) };
}

function solve(...[m, c, x1, y1, x2, y2, ask]: Args) {
  const sg = ask ? -1 : 1;
  const g = centerOn(m, c, [x1, y1], [x2, y2]);
  if (!g) return undefined;
  const answer = g.t + g.b + sg * g.r2;
  const slips: number[] = [];
  // ① y절편을 빠뜨림 — 중심 (t, mt)
  const s1 = centerOn(m, 0, [x1, y1], [x2, y2]);
  if (s1) slips.push(s1.t + s1.b + sg * s1.r2);
  // ② t 의 부호를 바꿈
  const t2 = -g.t;
  slips.push(t2 + m * t2 + c + sg * ((x1 - t2) ** 2 + (y1 - m * t2 - c) ** 2));
  return { ...g, answer, slips };
}

function bad(...a: Args): string | false {
  const [m, c, x1, y1, x2, y2] = a;
  if (x1 > x2 || (x1 === x2 && y1 >= y2)) return "두 점의 차례(한쪽만)";
  if (!c) return "직선이 원점을 지남";
  const s = solve(...a);
  if (!s) return "중심이 하나로 정해지지 않음";
  if (![s.t, s.b].every(Number.isInteger)) return "중심이 정수가 아님";
  if (!s.t) return "중심의 x좌표가 0";
  if (s.r2 > 65) return "반지름이 큼";
  if (y1 === m * x1 + c || y2 === m * x2 + c) return "점이 직선 위";
  if (s.slips.some((v) => Math.abs(v - s.answer) < 1e-9))
    return "실수의 값이 정답과 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [true, false].flatMap((pos) =>
    [true, false].map((neg) =>
      list.filter((a) => a[0] > 0 === pos && solve(...a)!.answer < 0 === neg),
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
      [-3, -2, -1, 1, 2, 3].flatMap((m) =>
        span(-4, 4).flatMap((c) =>
          span(-5, 5).flatMap((x1) =>
            span(-5, 5).flatMap((y1) =>
              span(-5, 5).flatMap((x2) =>
                span(-5, 5).flatMap((y2) =>
                  [0, 1]
                    .map((ask): Args => [m, c, x1, y1, x2, y2, ask])
                    .filter((a) => !bad(...a)),
                ),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

const sq = (v: number) => (v < 0 ? `(${ft(v)})^{2}` : `${ft(v)}^{2}`);
const lineText = (m: number, c: number) =>
  poly([
    [m, "x"],
    [c, ""],
  ]);

export const lineCenter = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "중심이 직선 위에 있고 두 점을 지나는 원",
  ability: "calculation",
  plan: "중심을 직선 위의 점 (t, mt+c) 로 놓고 두 점까지의 거리의 제곱이 같다는 식을 세워 t 를 구한 뒤 반지름의 제곱을 구한다.",
  why: "중심이 직선 위에 있으면 두 좌표가 한 문자로 나타난다 — 거리의 제곱이 같다는 식에서 t² 이 지워져 일차방정식이 된다.",
  concepts: [3],
  pre: [],
  bundle: "X",
  prompt: ["+", "-"].map(
    (op) =>
      `두 점 $\\mathrm{P}(@, @)$, $\\mathrm{Q}(@, @)$를 지나고 중심이 직선 $y=@$ 위에 있는 원의 중심의 좌표를 $(a, b)$, 반지름의 길이를 $r$라 할 때, $a+b${op}r^{2}$의 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "직선 y=mx+c: m 은 ±1 · ±2 · ±3, c 는 0 이 아닌 -4 ~ 4 · 두 점의 좌표는 -5 ~ 5(직선 위가 아님) · 중심은 정수, r² 은 65 이하",
    when: "y절편을 빠뜨린 값 · t 의 부호를 바꾼 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "거리의 제곱 둘 · 일차방정식 하나",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , x1, y1, x2, y2] = a;
      const s = solve(...a)!;
      return [
        triKey(
          [
            [x1, y1],
            [x2, y2],
          ],
          s.t,
          s.b,
        ),
        circleKey(s.t, s.b, s.r2),
      ];
    },
    count: 8,
    audit(...a) {
      // 다른 길: 중심은 선분 PQ 의 수직이등분선과 직선의 교점 — 수직이등분선 (x2−x1)x+(y2−y1)y = (|Q|²−|P|²)/2 에 y=mx+c 를 넣는다
      const [m, c, x1, y1, x2, y2] = a;
      const s = solve(...a)!;
      const u = x2 - x1;
      const v = y2 - y1;
      const w = (x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1) / 2;
      const t = (w - v * c) / (u + v * m);
      return Math.abs(t - s.t) > 1e-9 && "수직이등분선으로 구한 중심과 다르다";
    },
    // 묶음의 바탕(조건으로 원을 정함)을 빼면 y절편을 빠뜨린다 — 없으면 t 의 부호
    drop: (...a) => `$${ft(solve(...a)!.slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [m, c, x1, y1, x2, y2, ask] = a;
    const s = solve(...a)!;
    const cy = lineText(m, c).replace(/x/, "t");
    const op = ask ? "-" : "+";
    return scrub({
      branch: BRANCH[m > 0 ? 0 : 1],
      form: ask,
      slots: [x1, y1, x2, y2, lineText(m, c)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심을 $\\mathrm{C}(t, ${cy})$라 하면 $\\overline{\\mathrm{CP}}^{2}=\\overline{\\mathrm{CQ}}^{2}$이므로 $(${ft(x1)}-t)^{2}+\\{${ft(y1)}-(${cy})\\}^{2}=(${ft(x2)}-t)^{2}+\\{${ft(y2)}-(${cy})\\}^{2}$이다.`,
        `전개하여 정리하면 $t^{2}$의 항이 지워져 $t=${ft(s.t)}$이고, 중심은 $${pt(s.t, s.b)}$이다.`,
        `$r^{2}=\\overline{\\mathrm{CP}}^{2}=${sq(x1 - s.t)}+${sq(y1 - s.b)}=${ft(s.r2)}$이다.`,
        `따라서 $a+b${op}r^{2}=${ft(s.t)}${s.b < 0 ? "" : "+"}${ft(s.b)}${op}${ft(s.r2)}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    // 인쇄된 두 점과 직선의 기울기 · 절편으로 t 의 일차식을 정확히 푼다
    const [x1, y1, x2, y2] = slots.slice(0, 4).map((v) => Number(v));
    const line = String(slots[4]).replace(/\s/g, "");
    const mm = /^(-?\d*)x([+-]\d+)?$/.exec(line);
    need(!!mm, "직선의 식을 읽을 수 없습니다.");
    const m = mm![1] === "" ? 1 : mm![1] === "-" ? -1 : Number(mm![1]);
    const c = mm![2] ? Number(mm![2]) : 0;
    const g = centerOn(m, c, [x1!, y1!], [x2!, y2!]);
    need(!!g, "중심이 하나로 정해지지 않습니다.");
    const v = g!.t + g!.b + (form ? -1 : 1) * g!.r2;
    need(Number.isInteger(v), "정수가 아닙니다.");
    return res(n(v), [{ name: "t", value: n(g!.t) }]);
  },
});
