/**
 * 19-3 직선의 대칭이동 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «도형» · 총괄 HC20119 지시 4.
 *
 * 판단: 대칭이동한 직선 위의 점 (x, y) 를 같은 대칭이동으로 되돌린 점은 처음 직선 위에 있다. 그래서 x축 대칭은 y 대신 −y, y축 대칭은
 * x 대신 −x, 원점 대칭은 둘 다, 직선 y = x 대칭은 x 와 y 를 맞바꿔 넣는다(점 (x, y) 를 y = x 에 대하여 대칭이동한 점이 (y, x) 이기 때문).
 * 갈래: 축 · 원점 / 직선 y = x. 묻는 것: 상수 k 가 든 직선을 대칭이동한 직선이 주어진 점을 지날 때 k · 대칭이동한 직선의 y절편 · x절편.
 * 직선은 원점을 지나지 않고, 기울기가 ±1 이 아니며(y = x 대칭이 제자리이거나 기울기만 바뀌는 직선), 축에 평행하지 않다(지시 4).
 * 핵심 실수(`test`): 대칭이동하지 않음 · 다른 대칭(축을 바꿈 · 원점 · y = x) — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 계수 (a, b) · 점을 함께 부호 뒤집기와 맞바꿈으로 지운 꼴 — `h2f19:ln:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  gcd2,
  lineOf,
  pick,
  pointsKey,
  poly,
  pt,
  readLine,
  scrub,
  span,
} from "./kit";

const KEY = "reflect-line";
/** 묻는 것(0 지나는 점의 k · 1 y절편 · 2 x절편) · 대칭(0 x축 · 1 y축 · 2 원점 · 3 y = x) · 직선 a, b, c(묻는 것 0 이면 c 자리는 0) · 점 (p, q) */
type Args = [
  ask: number,
  k: number,
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
];
const BRANCH = ["축 · 원점", "직선 y = x"] as const;
const STILL = 4;

/** 대칭 mk 로 옮긴 직선 A x + B y + c = 0 의 (A, B) — x 대신 · y 대신 넣는 것으로 */
function coefs(mk: number, a: number, b: number): [number, number] {
  if (mk === 0) return [a, -b];
  if (mk === 1) return [-a, b];
  if (mk === 2) return [-a, -b];
  if (mk === 3) return [b, a];
  return [a, b];
}

function valueAt(g: Args, mk: number): number {
  const [ask, , a, b, c, p, q] = g;
  const [A, B] = coefs(mk, a, b);
  if (ask === 0) return -(A * p + B * q);
  const [xi, yi] = [-c / A, -c / B];
  const v = ask === 1 ? yi : ask === 2 ? xi : xi + yi;
  if (ask === 3 && !(Number.isInteger(xi) && Number.isInteger(yi))) return NaN;
  return Number.isInteger(v) ? v : NaN;
}

function solve(...g: Args) {
  const k = g[1];
  const value = valueAt(g, k);
  const slips: [string, number][] = [["still", valueAt(g, STILL)]];
  for (const k2 of [0, 1, 2, 3])
    if (k2 !== k) slips.push([`mirror${k2}`, valueAt(g, k2)]);
  return { value, slips };
}

function bad(...g: Args): string | false {
  const [ask, k, a, b, c, p, q] = g;
  if (ask < 0 || ask > 3) return "묻는 것";
  if (k < 0 || k > 3) return "대칭";
  if (a <= 0 || b === 0 || gcd2(a, Math.abs(b)) !== 1) return "직선의 꼴";
  if (a === Math.abs(b)) return "기울기가 ±1";
  if (ask === 0) {
    if (c !== 0) return "k 자리";
    if (p === 0 || q === 0) return "점이 축 위";
  } else {
    if (c === 0) return "직선이 원점을 지남";
    if (p !== 0 || q !== 0) return "쓰지 않는 칸";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (Math.abs(s.value) > 30) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (ask === 0 ? [a, b, p, q] : [a, b, c]).map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const k of [0, 1, 2, 3])
      for (const a of span(1, 5))
        for (const b of span(-5, 5)) {
          if (!b) continue;
          for (const p of span(-5, 5))
            for (const q of span(-5, 5)) {
              const g: Args = [0, k, a, b, 0, p, q];
              if (!bad(...g)) list.push(g);
            }
          for (const c of span(-9, 9))
            for (const ask of [1, 2, 3]) {
              const g: Args = [ask, k, a, b, c, 0, 0];
              if (!bad(...g)) list.push(g);
            }
        }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    const axis = (g: Args) => g[1] < 3;
    // 갈래마다 넷 — 지나는 점 둘 · 절편 둘. 축 · 원점 갈래는 대칭이 하나에 몰리지 않게 x축 · y축 · 원점을 줄로 나눈다.
    // 축 · 원점의 절편 하나는 늘 다른 대칭이나 대칭이동하지 않은 값과 같아(x축 대칭은 x절편을 바꾸지 않는다 …) 두 절편의 합을 묻는다.
    // 직선 y = x 의 두 절편의 합은 대칭이동하지 않은 직선의 합과 같아 절편 하나를 묻는다.
    const lanes = [
      lane((g) => g[1] === 0 && g[0] === 0, "x0"),
      lane((g) => !axis(g) && g[0] === 0, "d0"),
      lane((g) => g[1] === 1 && g[0] === 3, "y3"),
      lane((g) => !axis(g) && g[0] === 1, "d1"),
      lane((g) => g[1] === 2 && g[0] === 0, "o0"),
      lane((g) => !axis(g) && g[0] === 0, "d0b"),
      lane((g) => axis(g) && g[1] !== 1 && g[0] === 3, "a3"),
      lane((g) => !axis(g) && g[0] === 2, "d2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 직선 ax + by + k = 0 의 글 */
const kLine = (a: number, b: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
  ])}+k=0`;
function slotsOf(...g: Args): string[] {
  const [ask, , a, b, c, p, q] = g;
  return ask === 0 ? [kLine(a, b), pt(p, q)] : [lineOf(a, b, c)];
}
const formOf = (ask: number, k: number) => ask * 4 + k;
const FORMS = [0, 1, 2, 3].flatMap((ask) =>
  [0, 1, 2, 3].map((k) =>
    ask === 0
      ? `직선 $@$를 ${about(k)} 대칭이동한 직선이 점 $@$를 지날 때, 상수 $k$의 값을 구하시오.`
      : `직선 $@$를 ${about(k)} 대칭이동한 직선의 ${["", "$y$절편", "$x$절편", "$x$절편과 $y$절편의 합"][ask]}을 구하시오.`,
  ),
);

/** 계수 × 넣는 글(−x 처럼 부호가 든 글은 괄호로) — 앞의 부호까지 */
function times(c: number, v: string, first: boolean) {
  const sign = c < 0 ? "-" : first ? "" : "+";
  const abs = Math.abs(c);
  const body = v.startsWith("-")
    ? `${abs === 1 ? "" : abs}(${v})`
    : `${abs === 1 ? "" : abs}${v}`;
  return `${sign}${body}`;
}
/** «x 대신 −x 를» 처럼 바뀌는 것만(«x 대신 x» 는 쓰지 않는다) */
const putText = (k: number) =>
  [
    "$y$ 대신 $-y$를",
    "$x$ 대신 $-x$를",
    "$x$ 대신 $-x$, $y$ 대신 $-y$를",
    "$x$ 대신 $y$, $y$ 대신 $x$를",
  ][k]!;
/** 대칭 k 에서 x 대신 · y 대신 넣는 글 */
const PUT: [string, string][] = [
  ["x", "-y"],
  ["-x", "y"],
  ["-x", "-y"],
  ["y", "x"],
];

export const lineFlip = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "직선의 대칭이동",
  ability: "calculation",
  plan: "대칭이동한 직선 위의 점을 같은 대칭이동으로 되돌리면 처음 직선 위에 있다는 것으로 x 대신 · y 대신 넣을 식을 정하고, 정리한 직선으로 묻는 값을 구한다.",
  why: "x축 대칭은 y 의 부호를, y축 대칭은 x 의 부호를, 원점 대칭은 둘의 부호를 바꾸고, 직선 y = x 대칭은 x 와 y 를 맞바꾼다 — 그 까닭은 대칭이동한 점을 다시 대칭이동하면 처음 점으로 돌아오기 때문이다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "직선 ax + by + c = 0(1 ≤ a ≤ 5 · b ≠ 0 · 서로소 · a ≠ |b| — 기울기 ±1 과 축에 평행한 직선 없음 · 절편을 물으면 c ≠ 0 · |c| ≤ 9) · 지나는 점 −5 ~ 5(축 위가 아님) · 답은 0 이 아닌 정수(절댓값 30 이하)",
    when: "대칭이동하지 않은 값 · 다른 대칭(축을 바꿈 · 원점 · y = x)의 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 직선의 절편",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [ask, k, aa, b, c, p, q] = a;
      // 대칭이동한 직선이 같으면(처음 직선 · 대칭이 달라도) 같은 직선을 두 번 셈한다 — 부호를 맞춘 계수로 한 번
      const [A, B] = coefs(k, aa, b);
      const s = A < 0 ? -1 : 1;
      const moved = ask === 0 ? [] : [`h2f19:lnm:${s * A}|${s * B}|${s * c}`];
      return [
        ...moved,
        `h2f19:ln:${ask}|${pointsKey(k, [
          [aa, b],
          [p, q],
        ])}|${Math.abs(c)}`,
      ];
    },
    count: 8,
    audit(...a) {
      const got = byText(formOf(a[0], a[1]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 처음 직선으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, k, a, b, c, p, q] = g;
    const s = solve(...g);
    const [A, B] = coefs(k, a, b);
    const [px, py] = PUT[k]!;
    const back =
      k === 3
        ? "직선 $y=x$에 대하여 대칭이동하면 두 좌표가 맞바뀌므로, 대칭이동한 직선 위의 점 $(x, y)$를 다시 대칭이동한 점 $(y, x)$가 처음 직선 위에 있다."
        : `대칭이동한 점을 다시 같은 대칭이동을 하면 처음 점으로 돌아오므로, 대칭이동한 직선 위의 점 $(x, y)$를 다시 ${about(k)} 대칭이동한 점 $(${px}, ${py})$가 처음 직선 위에 있다.`;
    const tail = ask === 0 ? "+k" : c > 0 ? `+${c}` : `${c}`;
    const subst = `${times(a, px, true)}${times(b, py, false)}${tail}`;
    const moved =
      poly([
        [A, "x"],
        [B, "y"],
      ]) + tail;
    const steps: string[] = [
      `${back} 그래서 처음 직선의 방정식의 ${putText(k)} 넣는다.`,
      `대칭이동한 직선의 방정식은 $${subst}=0$, 곧 $${moved}=0$이다.`,
    ];
    if (ask === 0)
      steps.push(
        `이 직선이 점 $${pt(p, q)}$를 지나므로 $x=${p}$, $y=${q}$를 넣으면 $${poly(
          [
            [A * p, ""],
            [B * q, ""],
          ],
        )}+k=0$이고, $k=${s.value}$이다.`,
      );
    else if (ask === 1)
      steps.push(
        `$x=0$을 넣으면 $${poly([
          [B, "y"],
          [c, ""],
        ])}=0$이므로 $y$절편은 $${s.value}$이다.`,
      );
    else if (ask === 2)
      steps.push(
        `$y=0$을 넣으면 $${poly([
          [A, "x"],
          [c, ""],
        ])}=0$이므로 $x$절편은 $${s.value}$이다.`,
      );
    else {
      const [xi, yi] = [-c / A, -c / B];
      steps.push(
        `$y=0$을 넣으면 $${poly([
          [A, "x"],
          [c, ""],
        ])}=0$이므로 $x$절편은 $${xi}$이고, $x=0$을 넣으면 $${poly([
          [B, "y"],
          [c, ""],
        ])}=0$이므로 $y$절편은 $${yi}$이다.`,
        `따라서 두 절편의 합은 $${xi}+${yi < 0 ? `(${yi})` : yi}=${s.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[k < 3 ? 0 : 1]!,
      form: formOf(ask, k),
      slots: slotsOf(...g),
      answer: `$${s.value}$`,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return Math.floor(form / 4) === 0
      ? res(num(got.answer), [E(got.moved)], [eq("k", got.answer)])
      : res(num(got.answer), [E(got.moved)]);
  },
});

/** 인쇄된 직선 · 점과 발문의 꼴(대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const ask = Math.floor(form / 4);
  const k = form % 4;
  const turn = (a: number, b: number): [number, number] =>
    k === 0 ? [a, -b] : k === 1 ? [-a, b] : k === 2 ? [-a, -b] : [b, a];
  if (ask === 0) {
    // «ax+by+k=0» 꼴만 읽는다
    const [lhs, rhs, ...rest] = slots[0]!.trim().split("=");
    need(!rest.length && lhs!.endsWith("+k"), "직선을 읽을 수 없습니다.");
    const [a, b, c0] = readLine(`${lhs!.slice(0, -2)}=${rhs}`);
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(slots[1]!.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    const [p, q] = [Number(m![1]), Number(m![2])];
    const [A, B] = turn(a, b);
    return {
      answer: -(A * p + B * q) - c0,
      moved:
        poly([
          [A, "x"],
          [B, "y"],
        ]) + "+k",
    };
  }
  const [a, b, c] = readLine(slots[0]!);
  const [A, B] = turn(a, b);
  return {
    answer: ask === 1 ? -c / B : ask === 2 ? -c / A : -c / A - c / B,
    moved: poly([
      [A, "x"],
      [B, "y"],
      [c, ""],
    ]),
  };
}
