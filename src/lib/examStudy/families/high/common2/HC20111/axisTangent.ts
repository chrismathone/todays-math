/**
 * 11-1 중심이 주어지고 한 축에 접하는 원 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 «축에 접하면 반지름 = 좌표».
 *
 * 판단 하나(총괄 ⑼ «어느 좌표가 반지름인가»): x축에 접하면 반지름 = |중심의 y좌표| · y축에 접하면 반지름 = |중심의 x좌표|.
 * 두 좌표의 절댓값이 같은 문항은 싣지 않는다(어느 좌표를 써도 같다). 묻는 것: 일반형 x²+y²+Ax+By+C=0 의 A+B+C.
 * 핵심 실수(실수대로 끝까지 셈한 값이 보기 · `audit` 이 인쇄된 수로 다시 셈해 견준다): ① 축과 좌표를 바꿈(이 값은 늘 정답과 다르다 —
 * `test` 가 지킨다) ② 중심의 부호 ③ 반지름의 제곱 대신 반지름을 뺌 ④ r² 을 빼지 않음 ⑤ 지름을 반지름으로.
 * 같은 원 열쇠는 차시 안에서 함께 쓰고, HC20110 이 쓴 원(`usedBefore`)은 뺀다.
 */
import { n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  circleKey,
  ft,
  gcd,
  general,
  pick,
  pt,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "axis-tangent-center";
/** 중심 (h, k) · 접하는 축(0 x축 · 1 y축) · 정답의 자리 */
type Args = [h: number, k: number, axis: number, pos: number];
const BRANCH = ["x축에 접함", "y축에 접함"] as const;
const AX = ["x", "y"] as const;

const radius = (h: number, k: number, axis: number) => Math.abs(axis ? h : k);
const sumOf = (h: number, k: number, r2: number) => {
  const [A, B, C] = general(h, k, r2);
  return A + B + C;
};

function slips(h: number, k: number, axis: number) {
  const r = radius(h, k, axis);
  const other = Math.abs(axis ? k : h);
  const [, , C] = general(h, k, r * r);
  const ax = AX[axis];
  const co = axis ? "y" : "x";
  return [
    {
      v: sumOf(h, k, other * other),
      why: `$${ax}$축에 접하는데 반지름의 길이를 중심의 $${co}$좌표의 절댓값 $${other}$로 보았다.`,
    },
    {
      v: sumOf(-h, -k, r * r),
      why: `중심을 $${pt(-h, -k)}$로 보아 $x$, $y$의 계수의 부호를 바꾸었다.`,
    },
    {
      v: -2 * h - 2 * k + (C + r * r - r),
      why: `상수항에서 반지름의 길이의 제곱 대신 반지름의 길이 $${r}$를 뺐다.`,
    },
    {
      v: -2 * h - 2 * k + (C + r * r),
      why: `상수항에서 반지름의 길이의 제곱을 빼지 않았다.`,
    },
    {
      v: sumOf(h, k, 4 * r * r),
      why: `반지름의 길이를 $${2 * r}$로 보아 지름의 길이를 썼다.`,
    },
    {
      v: -h - k + C,
      why: `전개할 때 $x$, $y$의 계수에서 $2$를 빠뜨려 $A=${ft(-h)}$, $B=${ft(-k)}$로 놓았다.`,
    },
  ];
}

function chosen(answer: number, list: ReturnType<typeof slips>, pos: number) {
  const seen = new Set([answer]);
  const uniq = list.filter((w) => !seen.has(w.v) && (seen.add(w.v), true));
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function solve(...[h, k, axis, pos]: Args) {
  const r = radius(h, k, axis);
  const answer = sumOf(h, k, r * r);
  const list = slips(h, k, axis);
  return { r, answer, list, wrongs: chosen(answer, list, pos) };
}

function bad(...a: Args): string | false {
  const [h, k] = a;
  if (!h || !k) return "중심이 축 위";
  if (Math.abs(h) === Math.abs(k)) return "두 좌표의 절댓값이 같음(총괄 ⑼)";
  const s = solve(...a);
  if (usedBefore(h, k, s.r * s.r)) return "HC20110 이 쓴 원";
  // 축과 좌표를 바꾼 값이 정답과 같으면 물음이 그 실수를 가리지 못한다(총괄 ⑼)
  if (s.list[0]!.v === s.answer) return "축을 바꾼 값이 정답과 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  if (!s.wrongs.some((w) => w.v === s.list[0]!.v))
    return "축을 바꾼 실수가 보기에 없다";
  return false;
}

function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [true, false].flatMap((neg) =>
      [0, 1].map((ax) =>
        list.filter(
          (a) => a[3] === p && a[2] === ax && solve(...a).answer < 0 === neg,
        ),
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [-6, 5, 0, 4],
  [-1, -4, 1, 3],
  [6, -4, 0, 2],
  [6, 2, 1, 0],
  [1, 5, 0, 1],
  [2, -6, 1, 4],
  [-5, -2, 0, 3],
  [-4, 2, 1, 2],
  [-4, -5, 0, 1],
  [6, 5, 1, 0],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= byPlace(
    pick(
      span(-6, 6).flatMap((h) =>
        span(-6, 6).flatMap((k) =>
          [0, 1].flatMap((axis) =>
            span(0, 4)
              .map((pos): Args => [h, k, axis, pos])
              .filter((a) => !bad(...a)),
          ),
        ),
      ),
      `${KEY}:pool`,
      3000,
    ),
  ));

export const axisTangent = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "중심이 주어지고 한 축에 접하는 원",
  ability: "calculation",
  plan: "x축에 접하면 반지름은 중심의 y좌표의 절댓값, y축에 접하면 중심의 x좌표의 절댓값이다 — 반지름을 정해 표준형을 쓰고 전개한다.",
  why: "원이 축에 접하면 중심에서 그 축까지의 거리가 반지름이다 — x축까지의 거리는 y좌표의 절댓값이다.",
  concepts: [1],
  pre: [],
  bundle: "축에 접하면 반지름 = 좌표",
  prompt: AX.map(
    (ax) =>
      `중심이 점 $(@, @)$이고 $${ax}$축에 접하는 원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$이라 할 때, $A+B+C$의 값은? (단, $A$, $B$, $C$는 상수이다.)`,
  ),
  args: [],
  more: {
    domain:
      "중심의 두 좌표는 0 이 아닌 -6 ~ 6 의 정수(절댓값이 다르다) · 접하는 축은 x축 / y축 · HC20110 이 쓴 원은 뺀다",
    when: "축과 좌표를 바꾼 값이 정답과 다르고 보기에 들며, 핵심 실수 넷의 값이 서로 다르고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "반지름 정하기 · 표준형 전개 한 번",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => `${solve(...a).answer}`,
    // 맞바꿈 · 부호 · 배수를 지운 꼴(첫 검토 fix-111a 3): 반지름이 되는 좌표와 다른 좌표의 절댓값의 비
    same: (h, k, axis) => {
      const [t, o] = axis ? [h, k] : [k, h];
      const g = gcd(Math.abs(t), Math.abs(o)) || 1;
      return [
        `h2f11:axtan:${Math.abs(t) / g}|${Math.abs(o) / g}`,
        circleKey(h, k, radius(h, k, axis) ** 2),
      ];
    },
    count: 10,
    audit(...a) {
      const [h, k, axis] = a;
      const s = solve(...a);
      // 다른 길: 인쇄될 수로 검산 쪽 셈을 부른다
      if (byText(axis, h, k) !== s.answer)
        return "정답을 다른 길로 구한 값과 다르다";
      const r = Math.abs(axis ? h : k);
      const o = Math.abs(axis ? k : h);
      const base = -2 * h - 2 * k + h * h + k * k;
      const redo = new Map<string, number>([
        ["절댓값 $", base - o * o],
        ["부호를 바꾸었다", 2 * h + 2 * k + h * h + k * k - r * r],
        ["대신 반지름의 길이 $", base - r],
        ["빼지 않았다", base],
        ["지름의 길이를", base - 4 * r * r],
        ["$2$를 빠뜨려", -h - k + h * h + k * k - r * r],
      ]);
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, axis] = a;
    const s = solve(...a);
    const [A, B, C] = general(h, k, s.r * s.r);
    const co = axis ? "x" : "y";
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const t = tail(A, B, C);
    return scrub({
      branch: BRANCH[axis],
      form: axis,
      slots: [h, k],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `원이 $${AX[axis]}$축에 접하므로 반지름의 길이는 중심의 $${co}$좌표의 절댓값이다. 곧 $r=|${ft(axis ? h : k)}|=${s.r}$이다.`,
        `원의 방정식은 $${standard(h, k, s.r * s.r)}$이고, 전개하면 $x^{2}+y^{2}${t}=0$이다.`,
        `따라서 $A=${ft(A)}$, $B=${ft(B)}$, $C=${ft(C)}$이므로 $A+B+C=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const [h, k] = slots.map((x) => Number(x));
    need(Number.isInteger(h) && Number.isInteger(k), "좌표가 아닙니다.");
    const r = Math.abs(form ? h! : k!);
    return res(n(byText(form, h!, k!)), [
      { name: "r", value: n(r) },
      { name: "C", value: n(h! * h! + k! * k! - r * r) },
    ]);
  },
});

/** 인쇄된 중심과 접하는 축으로: 반지름 = 축과 다른 좌표의 절댓값 → A+B+C */
function byText(axis: number, h: number, k: number): number {
  const r = Math.abs(axis ? h : k);
  need(r > 0, "원이 아닙니다.");
  return -2 * h - 2 * k + h * h + k * k - r * r;
}
