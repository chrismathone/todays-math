/**
 * 10-8 중심이 축 위에 있고 두 점을 지나는 원 (응용 · 객관식 · 그림 없음). 설계 §3 · 묶음 X.
 *
 * 판단 하나: 중심을 (a, 0)(또는 (0, a))으로 놓고 두 점까지의 거리가 같다는 식을 세우면 제곱항이 지워져 a 의 일차방정식이 된다.
 * 묻는 것: 중심의 그 좌표 a 와 반지름의 길이 r 에 대하여 a+r² 또는 a−r²(물음 둘 — 답의 부호가 갈린다, 총괄 ⑾).
 * 핵심 실수(실수대로 끝까지 셈한 값이 보기 · `audit` 이 인쇄된 두 점으로 다시 셈해 견준다):
 * ① 일차방정식에서 a 의 부호를 바꿈 ② 중심의 좌표를 두 점의 그 좌표의 평균으로 봄(다른 좌표를 잊음) ③ r² 에서 다른 좌표의 제곱을 빠뜨림
 * ④ 중심을 원점으로 봄 ⑤ 선분 PQ 를 지름으로 봄.
 * 총괄 ⑦: 두 점의 다른 좌표의 절댓값이 같은 문항(제곱항이 그대로 지워져 쉬워진다)은 싣지 않는다(둘까지 허용 — 0).
 * 검산은 인쇄된 두 점으로 거리의 제곱이 같다는 식을 정확한 유리수로 풀어 a 와 r² 을 구한다.
 */
import { n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { circleKey, ft, pick, pt, scrub, span } from "./kit";
import { triKey } from "./threePoints";

const KEY = "circle-center-on-axis";
/** 꼴 0 = 중심이 x축 위 · 1 = y축 위. 점은 «축을 따르는 좌표 u, 다른 좌표 v» 로 둔다(꼴 1 은 인쇄할 때 맞바꾼다). */
type Args = [
  form: number,
  ask: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
  pos: number,
];
const BRANCH = ["중심이 x축 위", "중심이 y축 위"] as const;
const axis = (form: number) => (form ? "y" : "x");
const other = (form: number) => (form ? "x" : "y");

function core(...[, , u1, v1, u2, v2]: Args) {
  const a = (u1 * u1 + v1 * v1 - u2 * u2 - v2 * v2) / (2 * (u1 - u2));
  const r2 = (u1 - a) ** 2 + v1 * v1;
  return { a, r2 };
}

function slips(...args: Args) {
  const [form, ask, u1, v1, u2, v2] = args;
  const { a, r2 } = core(...args);
  const m = (u1 + u2) / 2;
  const d2 = (u1 - u2) ** 2 + (v1 - v2) ** 2;
  const X = axis(form);
  const sg = ask ? -1 : 1;
  const Y = other(form);
  const out = [
    {
      v: -a + sg * ((u1 + a) ** 2 + v1 * v1),
      why: `거리가 같다는 식을 풀 때 부호를 잘못 옮겨 중심의 $${X}$좌표를 $${ft(-a)}$로 구했다.`,
    },
    {
      v: m + sg * ((u1 - m) ** 2 + v1 * v1),
      why: `$${Y}$좌표를 잊고 중심의 $${X}$좌표를 두 점의 $${X}$좌표의 평균으로 보았다.`,
    },
    {
      v: a + sg * (u1 - a) ** 2,
      why: `반지름의 길이의 제곱에서 $${Y}$좌표의 차의 제곱을 빠뜨렸다.`,
    },
    {
      v: sg * (u1 * u1 + v1 * v1),
      why: `중심을 원점으로 보았다.`,
    },
    {
      v: m + (sg * d2) / 4,
      why: `선분 $\\mathrm{PQ}$를 지름으로 보아 그 중점을 중심으로 삼았다.`,
    },
  ].filter((w) => Number.isInteger(w.v));
  return { a, r2, answer: a + sg * r2, list: out };
}

function chosen(
  answer: number,
  list: { v: number; why: string }[],
  pos: number,
) {
  const seen = new Set([answer]);
  const uniq = list.filter((w) => !seen.has(w.v) && (seen.add(w.v), true));
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function solve(...a: Args) {
  const s = slips(...a);
  return { ...s, wrongs: chosen(s.answer, s.list, a[6]) };
}

function bad(...a: Args): string | false {
  const [, , u1, v1, u2, v2] = a;
  if (u1 === u2) return "두 점의 축 방향 좌표가 같음";
  if (u1 > u2) return "두 점을 맞바꾼 것(한쪽만)";
  if (!v1 && !v2) return "두 점이 다 축 위";
  if (Math.abs(v1) === Math.abs(v2)) return "다른 좌표의 절댓값이 같음(총괄 ⑦)";
  const s = solve(...a);
  if (!Number.isInteger(s.a)) return "중심이 정수가 아님";
  if (!s.a) return "중심이 원점";
  if (s.r2 > 60) return "반지름이 큼";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  return false;
}

function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [true, false].flatMap((neg) =>
      [0, 1].map((f) =>
        list.filter(
          (a) => a[6] === p && a[0] === f && solve(...a).answer < 0 === neg,
        ),
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= byPlace(
    pick(
      [0, 1].flatMap((form) =>
        [0, 1].flatMap((ask) =>
          span(-6, 6).flatMap((u1) =>
            span(-6, 6).flatMap((v1) =>
              span(-6, 6).flatMap((u2) =>
                span(-6, 6).flatMap((v2) =>
                  span(0, 4)
                    .map((pos): Args => [form, ask, u1, v1, u2, v2, pos])
                    .filter((a) => !bad(...a)),
                ),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      3000,
    ),
  ));

/** 인쇄할 점의 (x, y) */
const xy = (form: number, u: number, v: number): [number, number] =>
  form ? [v, u] : [u, v];

export const axisCenter = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "중심이 축 위에 있고 두 점을 지나는 원",
  ability: "calculation",
  plan: "중심을 축 위의 점 (a, 0) 으로 놓고 두 점까지의 거리의 제곱이 같다는 식을 세워 a 를 구한 뒤, 한 점까지의 거리의 제곱으로 r² 을 구한다.",
  why: "원 위의 두 점은 중심에서 같은 거리에 있다 — 거리의 제곱을 같다고 놓으면 a² 이 지워져 일차방정식이 된다.",
  concepts: [3],
  pre: [],
  bundle: "X",
  prompt: [0, 1].flatMap((f) =>
    ["+", "-"].map(
      (op) =>
        `두 점 $\\mathrm{P}(@, @)$, $\\mathrm{Q}(@, @)$를 지나고 중심이 $${f ? "y" : "x"}$축 위에 있는 원의 중심의 좌표를 $${f ? "(0, a)" : "(a, 0)"}$, 반지름의 길이를 $r$라 할 때, $a${op}r^{2}$의 값은?`,
    ),
  ),
  args: [],
  more: {
    domain:
      "두 점의 좌표는 -6 ~ 6 의 정수(축 방향 좌표가 다르고, 다른 좌표의 절댓값이 다르다), 중심은 원점이 아닌 정수, r² 은 60 이하",
    when: "핵심 실수 넷의 값이 정답과도, 서로도 다르고, 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "거리의 제곱 둘 · 일차방정식 하나",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => `${solve(...a).answer}`,
    same: (...args) => {
      const [form, , u1, v1, u2, v2] = args;
      const { a, r2 } = core(...args);
      const P = xy(form, u1, v1);
      const Q = xy(form, u2, v2);
      const C = xy(form, a, 0);
      return [triKey([P, Q], C[0], C[1]), circleKey(C[0], C[1], r2)];
    },
    count: 8,
    audit(...args) {
      const [form, ask, u1, v1, u2, v2] = args;
      const s = solve(...args);
      // 다른 길: 인쇄될 두 점으로 검산 쪽 풀이를 다시 부른다
      const P = xy(form, u1, v1);
      const Q = xy(form, u2, v2);
      const g = byEqual(form, P, Q);
      const sg = ask ? -1 : 1;
      if (g.a + sg * g.r2 !== s.answer)
        return "정답을 다른 길로 구한 값과 다르다";
      // 오답마다 까닭대로 인쇄될 수로 다시 셈한다
      const m = (u1 + u2) / 2;
      const redo = new Map<string, number>([
        ["부호를 잘못 옮겨", -g.a + sg * ((u1 + g.a) ** 2 + v1 * v1)],
        ["평균으로", m + sg * ((u1 - m) ** 2 + v1 * v1)],
        ["빠뜨렸다", g.a + sg * (u1 - g.a) ** 2],
        ["원점으로", sg * (u1 * u1 + v1 * v1)],
        ["지름으로", m + (sg * ((u1 - u2) ** 2 + (v1 - v2) ** 2)) / 4],
      ]);
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(조건으로 원을 정함)을 빼면 PQ 를 지름으로 본다 — 없으면 원점을 중심으로
    drop: (...a) => {
      const [, ask, u1, v1, u2, v2] = a;
      const sg = ask ? -1 : 1;
      const m = (u1 + u2) / 2;
      const d = m + (sg * ((u1 - u2) ** 2 + (v1 - v2) ** 2)) / 4;
      return `$${ft(Number.isInteger(d) && d !== solve(...a).answer ? d : sg * (u1 * u1 + v1 * v1))}$`;
    },
  },
  make(...args) {
    if (bad(...args)) throw Error("성립하지 않는 조건");
    const [form, ask, u1, v1, u2, v2] = args;
    const s = solve(...args);
    const P = xy(form, u1, v1);
    const Q = xy(form, u2, v2);
    const C = xy(form, s.a, 0);
    const X = axis(form);
    const sq = (d: number) => (d < 0 ? `(${ft(d)})^{2}` : `${ft(d)}^{2}`);
    const dist = (p: [number, number]) =>
      form
        ? `${sq(p[0])}+(${ft(p[1])}-a)^{2}`
        : `(${ft(p[0])}-a)^{2}+${sq(p[1])}`;
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    return scrub({
      branch: BRANCH[form],
      form: form * 2 + ask,
      slots: [...P, ...Q],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `중심의 $${X}$좌표를 $a$라 하면 $\\overline{\\mathrm{CP}}^{2}=\\overline{\\mathrm{CQ}}^{2}$이므로 $${dist(P)}=${dist(Q)}$이다.`,
        `전개하여 정리하면 $a=${ft(s.a)}$이므로 중심은 $\\mathrm{C}${pt(C[0], C[1])}$이다.`,
        `$r^{2}=\\overline{\\mathrm{CP}}^{2}=${sq(P[0] - C[0])}+${sq(P[1] - C[1])}=${ft(s.r2)}$이다.`,
        `따라서 $a${ask ? "-" : "+"}r^{2}=${ft(s.a)}${ask ? "-" : "+"}${ft(s.r2)}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form4) {
    const form = Math.floor(form4 / 2);
    const sg = form4 % 2 ? -1 : 1;
    const v = slots.map((x) => Number(x));
    need(
      v.every((x) => Number.isInteger(x)),
      "좌표가 아닙니다.",
    );
    const g = byEqual(form, [v[0]!, v[1]!], [v[2]!, v[3]!]);
    need(Number.isInteger(g.a) && Number.isInteger(g.r2), "정수가 아닙니다.");
    return res(n(g.a + sg * g.r2), [{ name: "a", value: n(g.a) }]);
  },
});

/** 인쇄된 두 점으로: 축 위의 중심 t 에 대하여 |CP|² = |CQ|² 를 t 의 일차식으로 풀어 t 와 r² */
function byEqual(form: number, P: [number, number], Q: [number, number]) {
  const at = (p: [number, number], t: number) =>
    form ? p[0] ** 2 + (p[1] - t) ** 2 : (p[0] - t) ** 2 + p[1] ** 2;
  // f(t) = at(P,t) − at(Q,t) 는 t 의 일차식: f(0) + t·(f(1) − f(0))
  const f0 = at(P, 0) - at(Q, 0);
  const f1 = at(P, 1) - at(Q, 1);
  need(f1 !== f0, "중심이 하나로 정해지지 않습니다.");
  const a = -f0 / (f1 - f0);
  return { a, r2: at(P, a) };
}
