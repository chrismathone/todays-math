/**
 * 18-1 점의 평행이동 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «점» · 총괄 HC20118 지시 1.
 *
 * 판단: x축의 방향으로 m, y축의 방향으로 n 만큼 옮기는 평행이동은 점 (x, y) 를 (x + m, y + n) 으로 옮긴다. 규칙은 «점 A 를 점 B 로 옮기는
 * 평행이동» 처럼 점 하나의 짝으로 주고(m, n 은 좌표의 차), 말로 바로 주는 문항은 절반까지.
 * 갈래: 옮긴 점(P 를 옮긴 점 Q(a, b)) / 옮기기 전 점(옮겨서 Q 가 되는 점 P(a, b)). 묻는 것은 ab — 합이면 m, n 을 맞바꿔도 같은 값이 된다.
 * 핵심 실수(`test`): 거꾸로 옮김 · x 만 옮김 · y 만 옮김 · m, n 을 맞바꿈 · 옮기지 않음 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 평행이동 · 부호 · 맞바꿈으로 같아지는 그림은 (|m|, |n|) 이 같다 — `h2f18:pt:…`.
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  minusText,
  moveKey,
  par,
  pick,
  plusText,
  pt,
  scrub,
  span,
} from "./kit";

const KEY = "translate-point";
/** 꼴(0 짝 · 옮긴 점 · 1 짝 · 옮기기 전 · 2 말 · 옮긴 점 · 3 말 · 옮기기 전) · 옮김 (m, n) · 주어진 점 (e, f) · 규칙의 점 A */
type Args = [
  form: number,
  m: number,
  n: number,
  e: number,
  f: number,
  a1: number,
  b1: number,
];
const BRANCH = ["옮긴 점", "옮기기 전 점"] as const;

function solve(...g: Args) {
  const [form, m, n, e, f] = g;
  const back = form % 2 === 1;
  const s = back ? -1 : 1;
  const [a, b] = [e + s * m, f + s * n];
  const slips: Record<string, number> = {
    reverse: (e - s * m) * (f - s * n),
    xOnly: (e + s * m) * f,
    yOnly: e * (f + s * n),
    swap: (e + s * n) * (f + s * m),
    still: e * f,
  };
  return { a, b, answer: a * b, slips };
}

function bad(...g: Args): string | false {
  const [form, m, n, e, f, a1, b1] = g;
  if (form < 0 || form > 3) return "꼴";
  if (m === 0 || n === 0) return "한 성분이 0";
  if (e === 0 || f === 0) return "주어진 점이 축 위";
  const s = solve(...g);
  if (s.a === 0 || s.b === 0) return "구한 점이 축 위";
  if (Math.abs(s.a) > 9 || Math.abs(s.b) > 9) return "구한 점이 멂";
  if (Math.abs(s.answer) > 40) return "답이 큼";
  if (form < 2) {
    const [a2, b2] = [a1 + m, b1 + n];
    if (a1 === 0 || b1 === 0 || a2 === 0 || b2 === 0)
      return "규칙의 점이 축 위";
    if (Math.abs(a2) > 9 || Math.abs(b2) > 9) return "규칙의 점이 멂";
    if ((a1 === e && b1 === f) || (a2 === e && b2 === f))
      return "규칙의 점이 주어진 점";
    if ((a1 === s.a && b1 === s.b) || (a2 === s.a && b2 === s.b))
      return "규칙의 점이 구한 점";
  }
  for (const [key, w] of Object.entries(s.slips))
    if (w === s.answer) return `실수(${key})의 값이 정답과 같다`;
  const printed = form < 2 ? [a1, b1, a1 + m, b1 + n, e, f] : [m, n, e, f];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

/** 규칙의 점 A — (m, n, e, f) 에서 정한다(A 를 옮겨도 같은 문항이므로 고를 까닭이 없다) */
const ruleA = (
  m: number,
  n: number,
  e: number,
  f: number,
): [number, number] => [
  ((((e * 7 + n * 3) % 9) + 9) % 9) - 4,
  ((((f * 5 + m * 2) % 9) + 9) % 9) - 4,
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const m of span(-5, 5))
      for (const n of span(-5, 5))
        for (const e of span(-6, 6))
          for (const f of span(-6, 6))
            for (const form of [0, 1, 2, 3]) {
              const [a1, b1] = form < 2 ? ruleA(m, n, e, f) : [0, 0];
              const g: Args = [form, m, n, e, f, a1, b1];
              if (!bad(...g)) list.push(g);
            }
    const lane = (form: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === form),
        `${KEY}:${tag}`,
        30,
      );
    // 짝 꼴을 앞에 두 번 — 말로 주는 문항은 절반 아래
    const lanes = [
      lane(0, "p0"),
      lane(1, "p1"),
      lane(2, "w0"),
      lane(0, "p0b"),
      lane(1, "p1b"),
      lane(3, "w1"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

function slotsOf(...g: Args): string[] {
  const [form, m, n, e, f, a1, b1] = g;
  if (form < 2) return [pt(a1, b1), pt(a1 + m, b1 + n), pt(e, f)];
  return [pt(e, f), String(m), String(n)];
}

const ASK = "$ab$의 값을 구하시오.";
const RULE = "점 $\\mathrm{A}@$를 점 $\\mathrm{B}@$로 옮기는 평행이동에 의하여";
const MOVE = "$x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동";

export const pointMove = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "점의 평행이동",
  ability: "calculation",
  plan: "규칙의 두 점의 좌표의 차로 x축 · y축의 방향으로 옮기는 양을 읽고, 옮긴 점은 그 양을 더해서, 옮기기 전 점은 그 양을 빼서 구한다.",
  why: "평행이동은 모든 점을 같은 방향 · 같은 거리만큼 옮긴다 — 한 점이 옮겨진 자리에서 읽은 좌표의 차가 다른 모든 점에도 그대로 쓰인다.",
  concepts: [1],
  pre: [],
  bundle: "점",
  prompt: [
    `${RULE} 점 $\\mathrm{P}@$가 점 $\\mathrm{Q}(a, b)$로 옮겨질 때, ${ASK}`,
    `${RULE} 점 $\\mathrm{P}(a, b)$가 점 $\\mathrm{Q}@$로 옮겨질 때, ${ASK}`,
    `점 $\\mathrm{P}@$를 ${MOVE}한 점이 $\\mathrm{Q}(a, b)$일 때, ${ASK}`,
    `점 $\\mathrm{P}(a, b)$를 ${MOVE}한 점이 $\\mathrm{Q}@$일 때, ${ASK}`,
  ],
  args: [],
  more: {
    domain:
      "옮김 (m, n) 은 −5 ~ 5 이고 0 이 아니다 · 주어진 점 −6 ~ 6 · 구한 점 · 규칙의 점은 축 위가 아니고 −9 ~ 9 · 답 ab 는 0 이 아니고 절댓값 40 이하 · 규칙을 점의 짝으로 주는 꼴이 절반 넘게",
    when: "거꾸로 옮긴 값 · x 만 · y 만 옮긴 값 · m, n 을 맞바꾼 값 · 옮기지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "점의 평행이동 · 좌표의 차",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => [`h2f18:pt:${moveKey(a[1], a[2])}`],
    count: 8,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮김)을 빼면 주어진 점의 좌표의 곱
    drop: (...a) => `$${solve(...a).slips.still}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, m, n, e, f, a1, b1] = g;
    const s = solve(...g);
    const back = form % 2 === 1;
    const steps: string[] = [];
    if (form < 2) {
      const [a2, b2] = [a1 + m, b1 + n];
      steps.push(
        `점 $\\mathrm{A}${pt(a1, b1)}$가 점 $\\mathrm{B}${pt(a2, b2)}$로 옮겨지므로 $x$좌표는 $${a2}-${par(a1)}=${m}$만큼, $y$좌표는 $${b2}-${par(b1)}=${n}$만큼 바뀐다. 곧 이 평행이동은 점 $(x, y)$를 점 $(${plusText("x", m)}, ${plusText("y", n)})$로 옮긴다.`,
      );
    } else
      steps.push(
        `이 평행이동은 점 $(x, y)$를 점 $(${plusText("x", m)}, ${plusText("y", n)})$로 옮긴다.`,
      );
    if (!back)
      steps.push(
        `점 $\\mathrm{P}${pt(e, f)}$를 옮기면 $a=${plusText(e, m)}=${s.a}$, $b=${plusText(f, n)}=${s.b}$이다.`,
      );
    else
      steps.push(
        `점 $\\mathrm{P}(a, b)$를 옮긴 점 $(${plusText("a", m)}, ${plusText("b", n)})$이 $\\mathrm{Q}${pt(e, f)}$이므로 $a=${minusText(e, m)}=${s.a}$, $b=${minusText(f, n)}=${s.b}$이다.`,
      );
    steps.push(`따라서 $ab=${s.a}\\times ${par(s.b)}=${s.answer}$이다.`);
    return scrub({
      branch: BRANCH[back ? 1 : 0],
      form,
      slots: slotsOf(...g),
      answer: `$${s.answer}$`,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(num(got.answer), [eq("a", got.a)], [eq("b", got.b)]);
  },
});

/** 인쇄된 점 · 수로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const point = (t: string) => {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(t.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    return [Number(m![1]), Number(m![2])] as const;
  };
  let m: number, n: number, e: number, f: number;
  if (form < 2) {
    const [x1, y1] = point(slots[0]!);
    const [x2, y2] = point(slots[1]!);
    [m, n] = [x2 - x1, y2 - y1];
    [e, f] = point(slots[2]!);
  } else {
    [e, f] = point(slots[0]!);
    [m, n] = [Number(slots[1]), Number(slots[2])];
    need(
      Number.isInteger(m) && Number.isInteger(n),
      "옮김을 읽을 수 없습니다.",
    );
  }
  const s = form % 2 === 1 ? -1 : 1;
  const [a, b] = [e + s * m, f + s * n];
  return { a, b, answer: a * b };
}
