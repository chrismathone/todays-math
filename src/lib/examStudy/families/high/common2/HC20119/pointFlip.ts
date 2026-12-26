/**
 * 19-1 점의 대칭이동 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «점» · 총괄 HC20119 지시 2.
 *
 * 판단: x축 (x, −y) · y축 (−x, y) · 원점 (−x, −y) · 직선 y = x (y, x). 같은 대칭이동을 두 번 하면 처음 점으로 돌아온다.
 * 갈래: 한 번(바로 · 조건) / 두 번 잇달아(바로 · 되돌리기). 두 번은 늘 직선 y = x 와 축 하나 — 두 축이나 원점이 끼면 차례가 답을 바꾸지
 * 않는다(지시 2). 좌표를 바로 묻는 꼴(바로)은 절반. 묻는 것은 a + b 또는 ab.
 * 핵심 실수(`test`): 다른 대칭(축을 바꿈 · y = x 를 원점이나 y = −x 로) · 차례를 바꿈 · 한 번만 함 · 대칭이동하지 않음 · 조건 꼴에서 더할 수를 뺌 —
 * 그 값이 정답과 같으면 뺀다. 대칭이동해도 그대로인 점(좌표의 절댓값이 같거나 0)은 고르지 않는다.
 * 대칭의 이름(«$x$축» …)은 수식 기호를 품어 발문의 자리에 넣을 수 없으므로 꼴이 정한다(`FORMS`).
 * 같은 문항 열쇠: 그림 전체를 뒤집거나 맞바꾼 것 — `h2f19:pt:…`(`pointsKey`).
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  minusText,
  par,
  pick,
  plusText,
  pointsKey,
  pt,
  scrub,
  span,
} from "./kit";

const KEY = "reflect-point";
/** 꼴(`FORMS` 의 차례) · 주어진 점 (e, f) · 더할 수 (p, q) */
type Args = [form: number, e: number, f: number, p: number, q: number];
const BRANCH = ["한 번", "두 번 잇달아"] as const;
type P2 = [number, number];

/** 무리(0 한 번 · 바로 · 1 한 번 · 조건 · 2 두 번 · 바로 · 3 두 번 · 되돌리기) · 대칭 k(두 번이면 축 0 · 1) · 차례(두 번 — 0 축 먼저) · 물음(0 a + b · 1 ab · 2 2a + b) */
type Form = { fam: number; k: number; order: number; ask: number };
const FORMS: Form[] = [];
/**
 * 두 번 · 바로는 2a + b 만 묻는다: a + b · ab 는 두 좌표를 맞바꿔도 같아, 마지막의 y = x 대칭이동을 빼먹거나 원점으로 읽어도
 * 값이 같다(그래서 이 무리가 한 문항도 남지 않았다). a − b 는 y = −x 대칭이동에 같아 원점으로 읽은 실수를 못 가른다.
 * 두 번 · 되돌리기도 y = x 를 먼저 한 꼴(차례 1)은 a + b · ab 로는 같은 까닭으로 다 빠져 2a + b 를 더 둔다.
 * 한 번 · 바로의 ab 는 x축 · y축 대칭이 같은 곱을 내고(원점 · y = x 는 처음 점과 같은 곱) 늘 빠져 2a + b 로 바꾼다.
 */
const ASK_OF = [[0, 2], [0, 1], [2], [0, 1, 2]];
for (const fam of [0, 1, 2, 3])
  for (const k of fam < 2 ? [0, 1, 2, 3] : [0, 1])
    for (const order of fam < 2 ? [0] : [0, 1])
      for (const ask of ASK_OF[fam]!) FORMS.push({ fam, k, order, ask });

/** 두 번 잇달아의 먼저 · 이어서 */
const steps2 = (k: number, order: number): [number, number] =>
  order === 0 ? [k, 3] : [3, k];
const askOf = (ask: number, a: number, b: number) =>
  ask === 0 ? a + b : ask === 1 ? a * b : 2 * a + b;
/** y = −x 대칭(직선 y = x 를 잘못 읽은 값) */
const anti = (x: number, y: number): P2 => [-y, -x];
const go = (k: number, [x, y]: P2) => flip(k, x, y);

function solve(...g: Args) {
  const [form, e, f, p, q] = g;
  const { fam, k, order, ask } = FORMS[form]!;
  const v = (pnt: P2) => askOf(ask, pnt[0], pnt[1]);
  const slips: Record<string, number> = {};
  let ab: P2;
  if (fam === 0) {
    ab = go(k, [e, f]);
    for (const k2 of [0, 1, 2, 3])
      if (k2 !== k) slips[`mirror${k2}`] = v(go(k2, [e, f]));
    slips.anti = v(anti(e, f));
    slips.still = v([e, f]);
  } else if (fam === 1) {
    // P(a + p, b + q) 를 대칭이동한 점이 Q(e, f) → P 는 Q 를 같은 대칭이동한 점
    const [X, Y] = go(k, [e, f]);
    ab = [X - p, Y - q];
    for (const k2 of [0, 1, 2, 3])
      if (k2 !== k) {
        const [x2, y2] = go(k2, [e, f]);
        slips[`mirror${k2}`] = v([x2 - p, y2 - q]);
      }
    slips.still = v([e - p, f - q]);
    slips.addBack = v([X + p, Y + q]);
  } else {
    const [k1, k2] = steps2(k, order);
    if (fam === 2) {
      ab = go(k2, go(k1, [e, f]));
      slips.order = v(go(k1, go(k2, [e, f])));
      // y = x 를 원점으로 읽음
      const o = (kk: number) => (kk === 3 ? 2 : kk);
      slips.origin = v(go(o(k2), go(o(k1), [e, f])));
    } else {
      // 먼저 k1, 이어서 k2 를 한 점이 Q(e, f) → P 는 Q 를 k2, 이어서 k1 로 되돌린 점
      ab = go(k1, go(k2, [e, f]));
      slips.order = v(go(k2, go(k1, [e, f])));
    }
    slips.first = v(go(k1, [e, f]));
    slips.second = v(go(k2, [e, f]));
    slips.still = v([e, f]);
  }
  return { a: ab[0], b: ab[1], answer: v(ab), slips };
}

function bad(...g: Args): string | false {
  const [form, e, f, p, q] = g;
  const F = FORMS[form];
  if (!F) return "꼴";
  if (e === 0 || f === 0 || Math.abs(e) === Math.abs(f))
    return "대칭이동해도 그대로이거나 축 위";
  if (F.fam === 1 && (p === 0 || q === 0)) return "더할 수가 0";
  if (F.fam !== 1 && (p !== 0 || q !== 0)) return "쓰지 않는 칸";
  const s = solve(...g);
  if (s.a === 0 || s.b === 0) return "구한 점이 축 위";
  if (Math.abs(s.a) > 9 || Math.abs(s.b) > 9) return "구한 점이 멂";
  if (s.answer === 0 || Math.abs(s.answer) > 40) return "답이 0 이거나 큼";
  for (const [key, w] of Object.entries(s.slips))
    if (w === s.answer) return `실수(${key})의 값이 정답과 같다`;
  const printed = F.fam === 1 ? [p, q, e, f] : [e, f];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const e of span(-7, 7))
      for (const f of span(-7, 7))
        for (const [form, F] of FORMS.entries()) {
          const push = (g: Args) => {
            if (!bad(...g)) list.push(g);
          };
          if (F.fam === 1)
            for (const p of span(-5, 5))
              for (const q of span(-5, 5)) push([form, e, f, p, q]);
          else push([form, e, f, 0, 0]);
        }
    const lane = (fam: number, ask: number, tag: string) =>
      pick(
        list.filter((g) => {
          const F = FORMS[g[0]]!;
          // 두 번은 물음 대신 차례로 가른다(두 번 · 바로는 물음이 하나)
          return F.fam === fam && (fam < 2 ? F.ask : F.order) === ask;
        }),
        `${KEY}:${tag}`,
        30,
      );
    // 네 무리를 고르게 — 갈래(한 번 · 두 번 잇달아)마다 바로 · 조건(되돌리기)이 번갈아 온다
    const lanes = [
      lane(1, 0, "c0"),
      lane(3, 1, "d1"),
      lane(0, 2, "o1"),
      lane(2, 0, "t0"),
      lane(1, 1, "c1"),
      lane(3, 0, "d0"),
      lane(0, 0, "o0"),
      lane(2, 1, "t1"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

function slotsOf(...g: Args): string[] {
  const [form, e, f, p, q] = g;
  if (FORMS[form]!.fam === 1)
    return [`(${plusText("a", p)}, ${plusText("b", q)})`, pt(e, f)];
  return [pt(e, f)];
}

const ASKS = [
  "$a+b$의 값을 구하시오.",
  "$ab$의 값을 구하시오.",
  "$2a+b$의 값을 구하시오.",
];
const PROMPTS = FORMS.map(({ fam, k, order, ask }) => {
  const [k1, k2] = steps2(k, order);
  const head = [
    `점 $\\mathrm{P}@$를 ${about(k)} 대칭이동한 점의 좌표를 $(a, b)$라 할 때,`,
    `점 $\\mathrm{P}@$를 ${about(k)} 대칭이동한 점이 $\\mathrm{Q}@$일 때, 상수 $a$, $b$에 대하여`,
    `점 $\\mathrm{P}@$를 먼저 ${about(k1)} 대칭이동한 다음, 이어서 ${about(k2)} 대칭이동한 점의 좌표를 $(a, b)$라 할 때,`,
    `점 $\\mathrm{P}(a, b)$를 먼저 ${about(k1)} 대칭이동한 다음, 이어서 ${about(k2)} 대칭이동한 점이 $\\mathrm{Q}@$일 때,`,
  ][fam]!;
  return `${head} ${ASKS[ask]}`;
});

export const pointFlip = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "점의 대칭이동",
  ability: "calculation",
  plan: "대칭의 종류에 따라 x좌표 · y좌표의 부호를 바꾸거나 두 좌표를 맞바꾼다. 조건으로 주어진 점은 같은 대칭이동을 한 번 더 해 되돌리고, 두 번 잇달아 한 것은 차례대로(되돌릴 때는 거꾸로) 한다.",
  why: "x축 · y축 · 원점에 대한 대칭이동은 좌표의 부호를, 직선 y = x 에 대한 대칭이동은 두 좌표의 자리를 바꾼다 — 같은 대칭이동을 두 번 하면 처음 점으로 돌아오고, 직선 y = x 가 낀 두 대칭이동은 차례를 바꾸면 다른 점이 된다.",
  concepts: [1],
  pre: [],
  bundle: "점",
  prompt: PROMPTS,
  args: [],
  more: {
    domain:
      "주어진 점 −7 ~ 7 · 좌표가 0 이 아니고 두 좌표의 절댓값이 다르다 · 더할 수 −5 ~ 5 이고 0 이 아니다 · 구한 점은 축 위가 아니고 −9 ~ 9 · 답은 0 이 아니고 절댓값 40 이하 · 두 번 잇달아는 축 하나와 직선 y = x · 바로 묻는 꼴은 절반",
    when: "다른 대칭(축을 바꿈 · y = x 를 원점이나 y = −x 로)의 값 · 차례를 바꾼 값 · 한 번만 한 값 · 대칭이동하지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "점의 대칭이동 · 되돌리기 · 잇단 대칭이동의 차례",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [form, e, f, p, q] = a;
      const { fam, k, order } = FORMS[form]!;
      if (fam === 0) return [`h2f19:pt:0|${pointsKey(k, [[e, f]])}`];
      if (fam === 1)
        return [
          `h2f19:pt:1|${pointsKey(k, [
            [p, q],
            [e, f],
          ])}`,
        ];
      return [`h2f19:pt:${fam}|${order}|${pointsKey(k, [[e, f]], true)}`];
    },
    count: 8,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 대칭이동하지 않은 값
    drop: (...a) => `$${solve(...a).slips.still}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, e, f, p, q] = g;
    const { fam, k, order, ask } = FORMS[form]!;
    const s = solve(...g);
    const steps: string[] = [];
    const rule = (kk: number) =>
      kk === 3
        ? `${about(3)} 대칭이동하면 점 $(x, y)$는 두 좌표를 맞바꾼 점 $(y, x)$로 옮겨진다.`
        : `${about(kk)} 대칭이동하면 점 $(x, y)$는 점 $${["(x, -y)", "(-x, y)", "(-x, -y)"][kk]}$로 옮겨진다.`;
    if (fam === 0) {
      steps.push(rule(k));
      steps.push(
        `점 $\\mathrm{P}${pt(e, f)}$를 대칭이동한 점은 $${pt(s.a, s.b)}$이므로 $a=${s.a}$, $b=${s.b}$이다.`,
      );
    } else if (fam === 1) {
      steps.push(rule(k));
      steps.push(
        `같은 대칭이동을 두 번 하면 처음 점으로 돌아오므로, 점 $\\mathrm{P}$는 점 $\\mathrm{Q}${pt(e, f)}$를 ${about(k)} 대칭이동한 점 $${pt(s.a + p, s.b + q)}$이다.`,
      );
      steps.push(
        `$${plusText("a", p)}=${s.a + p}$, $${plusText("b", q)}=${s.b + q}$에서 $a=${minusText(s.a + p, p)}=${s.a}$, $b=${minusText(s.b + q, q)}=${s.b}$이다.`,
      );
    } else {
      const [k1, k2] = steps2(k, order);
      if (fam === 2) {
        const [u, v] = go(k1, [e, f]);
        steps.push(
          `먼저 ${about(k1)} 대칭이동하면 점 $\\mathrm{P}${pt(e, f)}$는 점 $${pt(u, v)}$로 옮겨진다.`,
        );
        steps.push(
          `이어서 ${about(k2)} 대칭이동하면 점 $${pt(u, v)}$는 점 $${pt(s.a, s.b)}$로 옮겨지므로 $a=${s.a}$, $b=${s.b}$이다.`,
        );
      } else {
        const [u, v] = go(k2, [e, f]);
        steps.push(
          "같은 대칭이동을 두 번 하면 처음 점으로 돌아오므로, 나중에 한 대칭이동부터 거꾸로 되돌린다.",
        );
        steps.push(
          `점 $\\mathrm{Q}${pt(e, f)}$를 ${about(k2)} 대칭이동하면 점 $${pt(u, v)}$이고, 이 점을 ${about(k1)} 대칭이동하면 점 $${pt(s.a, s.b)}$이므로 $a=${s.a}$, $b=${s.b}$이다.`,
        );
      }
    }
    steps.push(
      ask === 0
        ? `따라서 $a+b=${s.a}+${par(s.b)}=${s.answer}$이다.`
        : ask === 1
          ? `따라서 $ab=${s.a}\\times ${par(s.b)}=${s.answer}$이다.`
          : `따라서 $2a+b=2\\times ${par(s.a)}+${par(s.b)}=${s.answer}$이다.`,
    );
    return scrub({
      branch: BRANCH[fam < 2 ? 0 : 1],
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

/** 인쇄된 점과 발문의 꼴로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const point = (t: string) => {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(t.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    return [Number(m![1]), Number(m![2])] as P2;
  };
  const F = FORMS[form];
  need(!!F, "꼴을 읽을 수 없습니다.");
  const { fam, k, order, ask } = F!;
  const move = (kk: number, [x, y]: P2): P2 =>
    kk === 0 ? [x, -y] : kk === 1 ? [-x, y] : kk === 2 ? [-x, -y] : [y, x];
  const [k1, k2] = order === 0 ? [k, 3] : [3, k];
  let ab: P2;
  if (fam === 0) ab = move(k, point(slots[0]!));
  else if (fam === 1) {
    const m = /^\(a([+-]\d+), b([+-]\d+)\)$/.exec(slots[0]!.trim());
    need(!!m, "점 P 를 읽을 수 없습니다.");
    const [X, Y] = move(k, point(slots[1]!));
    ab = [X - Number(m![1]), Y - Number(m![2])];
  } else if (fam === 2) ab = move(k2, move(k1, point(slots[0]!)));
  else ab = move(k1, move(k2, point(slots[0]!)));
  const [a, b] = ab;
  return {
    a,
    b,
    answer: ask === 0 ? a + b : ask === 1 ? a * b : 2 * a + b,
  };
}
