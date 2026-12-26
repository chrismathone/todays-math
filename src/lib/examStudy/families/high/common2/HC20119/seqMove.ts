/**
 * 19-6 대칭이동과 평행이동 (응용 · 단답형 · 그림 없음). 설계 `2 · 묶음 «잇단 이동» · 총괄 HC20119 지시 7.
 *
 * 판단: 두 이동을 잇달아 할 때는 «먼저» 한 이동의 결과에 «이어서» 할 이동을 한다 — 차례를 바꾸면 결과가 달라진다(평행이동한 뒤
 * x축 대칭이면 y 쪽 옮김의 부호까지 바뀐다). 점은 좌표를 차례로 옮기고, 직선은 식에 차례로 넣고, 원은 중심만 차례로 옮긴다.
 * 갈래: 점(옮긴 점이 주어지고 평행이동의 m, n 을 묻는다 → m + n · 2m + n — 직선 y = x 대칭은 차례를 바꾸면 m, n 이 맞바뀌어
 * m + n · mn 이 그대로이고, 원점 대칭은 m, n 의 부호가 함께 바뀌어 mn 이 그대로이며, y = x 의 m − n 은 원점 대칭의 m − n 과 늘 같아
 * 실수를 못 가른다. 그래서 2m + n 을 묻는다) / 도형(직선 ax + by + k = 0 · 원 (x − h)² + (y − j)² = k 를
 * 옮긴 도형이 점을 지난다 → k). 차례는 «먼저 평행이동, 이어서 대칭» 과 «먼저 대칭, 이어서 평행이동» 을 반씩.
 * 핵심 실수(`test`): ④ 차례를 바꿈 · 대칭이동하지 않음 · 다른 대칭 · (도형) x 대신 x + m 을 넣음 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 점 · 옮김 · 계수를 함께 부호 뒤집기와 맞바꿈으로 지운 꼴 — `h2f19:sq:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  gcd2,
  minusText,
  par,
  pick,
  pointsKey,
  poly,
  pt,
  readLine,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "reflect-and-translate";
/**
 * 무엇(0 점 · 1 직선 · 2 원) · 차례(0 평행이동 → 대칭 · 1 대칭 → 평행이동) · 대칭(0 x축 · 1 y축 · 2 원점 · 3 y = x) · 묻는 것(점만: 0 m + n · 1 2m + n) ·
 * 옮김 (m, n) · 점: 처음 점 (p, q) / 직선: 계수 (a, b) / 원: 중심 (h, j) · 도형이 지나는 점 (s, t)(점은 0, 0)
 */
type Args = [
  kind: number,
  order: number,
  k: number,
  ask: number,
  m: number,
  n: number,
  f1: number,
  f2: number,
  s: number,
  t: number,
];
const BRANCH = ["점", "도형"] as const;
const STILL = 4;
type P2 = [number, number];

const go = (mk: number, x: number, y: number): P2 =>
  mk === STILL ? [x, y] : flip(mk, x, y);
/** 차례 order · 대칭 mk · 옮김 (m, n) 으로 점을 옮긴다 */
function T(
  order: number,
  mk: number,
  m: number,
  n: number,
  x: number,
  y: number,
): P2 {
  if (order === 0) return go(mk, x + m, y + n);
  const [a, b] = go(mk, x, y);
  return [a + m, b + n];
}
/** T 를 되돌린다 */
function Tinv(
  order: number,
  mk: number,
  m: number,
  n: number,
  X: number,
  Y: number,
): P2 {
  if (order === 0) {
    const [a, b] = go(mk, X, Y);
    return [a - m, b - n];
  }
  return go(mk, X - m, Y - n);
}

/** 점 갈래: 처음 점 · 옮긴 점에서 (m, n) */
function moveOf(
  order: number,
  mk: number,
  p: number,
  q: number,
  X: number,
  Y: number,
): P2 {
  if (order === 0) {
    const [a, b] = go(mk, X, Y);
    return [a - p, b - q];
  }
  const [a, b] = go(mk, p, q);
  return [X - a, Y - b];
}
/** 점 갈래의 옮긴 점 */
const target = (g: Args): P2 => {
  const [, order, k, , m, n, p, q] = g;
  return T(order, k, m, n, p, q);
};

/** 차례 order · 대칭 mk · 옮김 부호 sg 로 셈한 값 */
function valueAt(g: Args, order: number, mk: number, sg = 1): number {
  const [kind, , , ask, m, n, f1, f2, s, t] = g;
  if (kind === 0) {
    const [X, Y] = target(g);
    const [mm, nn] = moveOf(order, mk, f1, f2, X, Y);
    return ask === 0 ? mm + nn : 2 * mm + nn;
  }
  const [u, v] = Tinv(order, mk, sg * m, sg * n, s, t);
  if (kind === 1) return -(f1 * u + f2 * v);
  return (u - f1) ** 2 + (v - f2) ** 2;
}

function solve(...g: Args) {
  const [kind, order, k] = g;
  const value = valueAt(g, order, k);
  const slips: [string, number][] = [
    ["order", valueAt(g, 1 - order, k)],
    ["still", valueAt(g, order, STILL)],
  ];
  for (const k2 of [0, 1, 2, 3])
    if (k2 !== k) slips.push([`mirror${k2}`, valueAt(g, order, k2)]);
  if (kind > 0) slips.push(["sign", valueAt(g, order, k, -1)]);
  return { value, slips };
}

function bad(...g: Args): string | false {
  const [kind, order, k, ask, m, n, f1, f2, s, t] = g;
  if (kind < 0 || kind > 2) return "무엇";
  if (order !== 0 && order !== 1) return "차례";
  if (k < 0 || k > 3) return "대칭";
  if (!m || !n || Math.abs(m) > 4 || Math.abs(n) > 4) return "옮김";
  if (kind === 0) {
    if (ask !== 0 && ask !== 1) return "묻는 것";
    if (!f1 || !f2) return "점이 축 위";
    if (s || t) return "쓰지 않는 칸";
    const [X, Y] = target(g);
    if (!X || !Y || Math.abs(X) > 9 || Math.abs(Y) > 9) return "옮긴 점";
  } else {
    if (ask !== 0) return "묻는 것";
    if (!s || !t) return "점이 축 위";
    if (kind === 1) {
      if (f1 <= 0 || !f2 || gcd2(f1, Math.abs(f2)) !== 1) return "직선의 꼴";
      if (f1 === Math.abs(f2)) return "기울기가 ±1";
    } else {
      if (!f1 || !f2) return "중심이 축 위";
      if (Math.abs(f1) === Math.abs(f2)) return "중심이 직선 y = ±x 위";
      const [H, J] = T(order, k, m, n, f1, f2);
      const mid = order === 0 ? [f1 + m, f2 + n] : [];
      if (!H || !J || mid.includes(0)) return "옮긴 중심이 축 위((x − 0)² 꼴)";
      if (s === H || t === J) return "0 을 더하는 식";
      if (usedBefore(f1, f2, (s - H) ** 2 + (t - J) ** 2))
        return "앞 차시의 원";
    }
  }
  const v = solve(...g);
  if (!Number.isFinite(v.value) || v.value === 0) return "답이 0";
  if (Math.abs(v.value) > 60) return "답이 큼";
  if (kind === 2 && v.value > 60) return "원이 큼";
  for (const [key, w] of v.slips)
    if (w === v.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (
    kind === 0 ? [f1, f2, ...target(g)] : [m, n, f1, f2, s, t]
  ).map(Math.abs);
  if (printed.includes(Math.abs(v.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    const moves = span(-4, 4).filter(Boolean);
    for (const order of [0, 1])
      for (const k of [0, 1, 2, 3])
        for (const m of moves)
          for (const n of moves) {
            for (const p of span(-5, 5))
              for (const q of span(-5, 5))
                for (const ask of [0, 1]) {
                  const g: Args = [0, order, k, ask, m, n, p, q, 0, 0];
                  if (!bad(...g)) list.push(g);
                }
            for (const kind of [1, 2])
              for (const f1 of span(-4, 4))
                for (const f2 of span(-4, 4))
                  for (const s of span(-4, 4))
                    for (const t of span(-4, 4)) {
                      const g: Args = [kind, order, k, 0, m, n, f1, f2, s, t];
                      if (!bad(...g)) list.push(g);
                    }
          }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    const is =
      (kind: number, order: number, ask = 0, ks = [0, 1, 2, 3]) =>
      (g: Args) =>
        g[0] === kind && g[1] === order && g[3] === ask && ks.includes(g[2]);
    // 점 넷(차례 반씩 · m + n 둘 · 2m + n 둘) · 직선 둘 · 원 둘(차례 하나씩). 대칭은 줄마다 나눠 한쪽에 몰리지 않게
    const lanes = [
      lane(is(0, 0, 0, [0, 1]), "p00"),
      lane(is(1, 1, 0, [3]), "l1"),
      lane(is(0, 1, 1, [2, 3]), "p11"),
      lane(is(2, 0, 0, [0, 1]), "c0"),
      lane(is(0, 0, 1, [3]), "p01"),
      lane(is(2, 1, 0, [2]), "c1"),
      lane(is(0, 1, 0, [0, 1]), "p10"),
      lane(is(1, 0, 0, [0, 1, 2]), "l0"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 직선 ax + by + k = 0 의 글 */
const kLine = (a: number, b: number, c = 0) =>
  `${poly([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ])}+k=0`;
/** (x − h)² + (y − j)² 의 글 */
const sq = (h: number, j: number) =>
  `(${minusText("x", h)})^{2}+(${minusText("y", j)})^{2}`;
function slotsOf(...g: Args): string[] {
  const [kind, , , , m, n, f1, f2, s, t] = g;
  if (kind === 0) return [pt(f1, f2), pt(...target(g))];
  return [
    kind === 1 ? kLine(f1, f2) : `${sq(f1, f2)}=k`,
    String(m),
    String(n),
    pt(s, t),
  ];
}
const formOf = (kind: number, order: number, k: number, ask: number) =>
  ((kind * 2 + order) * 4 + k) * 2 + ask;
const MOVE_LETTERS =
  "$x$축의 방향으로 $m$만큼, $y$축의 방향으로 $n$만큼 평행이동";
const MOVE_SLOTS =
  "$x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동";
const FORMS = [0, 1, 2].flatMap((kind) =>
  [0, 1].flatMap((order) =>
    [0, 1, 2, 3].flatMap((k) =>
      [0, 1].map((ask) => {
        const mv = kind === 0 ? MOVE_LETTERS : MOVE_SLOTS;
        const steps =
          order === 0
            ? `먼저 ${mv}하고, 이어서 ${about(k)} 대칭이동`
            : `먼저 ${about(k)} 대칭이동하고, 이어서 ${mv}`;
        if (kind === 0)
          return `점 $@$를 ${steps}하였더니 점 $@$가 되었다. 상수 $m$, $n$에 대하여 ${ask === 0 ? "$m+n$" : "$2m+n$"}의 값을 구하시오.`;
        const what = kind === 1 ? "직선" : "원";
        return `${what} $@$를 ${steps}한 ${what}이 점 $@$를 지날 때, ${kind === 1 ? "상수" : "양수"} $k$의 값을 구하시오.`;
      }),
    ),
  ),
);
const PUT = [
  "$y$ 대신 $-y$를",
  "$x$ 대신 $-x$를",
  "$x$ 대신 $-x$, $y$ 대신 $-y$를",
  "$x$ 대신 $y$, $y$ 대신 $x$를",
];
/** «p + m» 꼴의 글(글자 앞 부호 sg) */
const withLetter = (c: number, sg: number, letter: string) =>
  `${c}${sg < 0 ? "-" : "+"}${letter}`;
/** 대칭 k 로 옮긴 (x 쪽 · y 쪽) 의 글 — 각 쪽은 (수, 글자의 부호, 글자) */
function flipText(
  k: number,
  x: [number, number, string],
  y: [number, number, string],
) {
  const neg = ([c, s, l]: [number, number, string]): [
    number,
    number,
    string,
  ] => [-c, -s, l];
  const [a, b] =
    k === 0
      ? [x, neg(y)]
      : k === 1
        ? [neg(x), y]
        : k === 2
          ? [neg(x), neg(y)]
          : [y, x];
  return `(${withLetter(...a)}, ${withLetter(...b)})`;
}
/** 계수 c × (inner) 의 글 */
const times = (c: number, inner: string, first: boolean) =>
  `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}(${inner})`;
const turn = (k: number, a: number, b: number): P2 =>
  k === 0 ? [a, -b] : k === 1 ? [-a, b] : k === 2 ? [-a, -b] : [b, a];

export const seqMove = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "대칭이동과 평행이동",
  ability: "calculation",
  plan: "«먼저» 한 이동의 결과에 «이어서» 할 이동을 한다 — 점은 좌표를 차례로 옮기고, 직선은 식에 차례로 넣고, 원은 중심만 차례로 옮긴 뒤 주어진 조건으로 상수를 구한다.",
  why: "이 문항에서는 평행이동과 대칭이동의 차례를 바꾸면 결과가 달라진다. 평행이동한 뒤에 대칭이동하면 옮긴 양까지 대칭이동되기 때문이다.",
  concepts: [2],
  pre: [],
  bundle: "잇단 이동",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "옮김 m, n 은 0 이 아닌 −4 ~ 4 · 점: 처음 점 −5 ~ 5(축 위가 아님) · 옮긴 점의 좌표는 0 이 아니고 절댓값 9 이하 / 직선 ax + by + k = 0(1 ≤ a ≤ 4 · 서로소 · a ≠ |b|) · 원 (x − h)² + (y − j)² = k(중심 −4 ~ 4 · 축 위 · y = ±x 위가 아님 · 앞 차시가 쓴 원은 뺀다) · 지나는 점 −4 ~ 4(축 위가 아님) · 답은 0 이 아니고 절댓값 60 이하",
    when: "차례를 바꾼 값 · 대칭이동하지 않은 값 · 다른 대칭의 값 · (도형) x 대신 x + m 을 넣은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "평행이동 · 대칭이동 · 직선과 원의 방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [kind, order, k, ask, m, n, f1, f2, s, t] = a;
      const pts: P2[] =
        kind === 0
          ? [[f1, f2], target(a), [1, 1]]
          : [
              [m, n],
              [f1, f2],
              [s, t],
            ];
      return [`h2f19:sq:${kind}|${order}|${ask}|${pointsKey(k, pts)}`];
    },
    count: 8,
    audit(...a) {
      const got = byText(formOf(a[0], a[1], a[2], a[3]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(차례)을 빼면 차례를 바꿔 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [kind, order, k, ask, m, n, f1, f2, s, t] = g;
    const v = solve(...g);
    const steps: string[] = [];
    if (kind === 0) {
      const [p, q] = [f1, f2];
      const [X, Y] = target(g);
      const [mm, nn] = moveOf(order, k, p, q, X, Y);
      if (order === 0) {
        steps.push(
          `먼저 평행이동하면 점 $${pt(p, q)}$는 점 $(${withLetter(p, 1, "m")}, ${withLetter(q, 1, "n")})$로 옮겨지고, 이어서 ${about(k)} 대칭이동하면 점 $${flipText(k, [p, 1, "m"], [q, 1, "n"])}$로 옮겨진다.`,
        );
      } else {
        const [P, Q] = flip(k, p, q);
        steps.push(
          `먼저 ${about(k)} 대칭이동하면 점 $${pt(p, q)}$는 점 $${pt(P, Q)}$로 옮겨지고, 이어서 평행이동하면 점 $(${withLetter(P, 1, "m")}, ${withLetter(Q, 1, "n")})$로 옮겨진다.`,
        );
      }
      steps.push(
        `이 점이 $${pt(X, Y)}$이므로 $m=${mm}$, $n=${nn}$이고, ${ask === 0 ? `$m+n=${mm}+${par(nn)}=${v.value}$` : `$2m+n=2\\times${par(mm)}+${par(nn)}=${v.value}$`}이다.`,
      );
    } else if (kind === 1) {
      const [a, b] = [f1, f2];
      if (order === 0) {
        const c1 = -(a * m + b * n);
        const [A, B] = turn(k, a, b);
        steps.push(
          `먼저 평행이동하면 $x$ 대신 $${minusText("x", m)}$, $y$ 대신 $${minusText("y", n)}$를 넣어 $${times(a, minusText("x", m), true)}${times(b, minusText("y", n), false)}+k=0$, 곧 $${kLine(a, b, c1)}$이다.`,
          `이어서 ${about(k)} 대칭이동하면 ${PUT[k]} 넣어 $${kLine(A, B, c1)}$이다.`,
          `이 직선이 점 $${pt(s, t)}$를 지나므로 $x=${s}$, $y=${t}$를 넣으면 $${poly(
            [
              [A * s, ""],
              [B * t, ""],
              [c1, ""],
            ],
          )}+k=0$이고, $k=${v.value}$이다.`,
        );
      } else {
        const [A, B] = turn(k, a, b);
        const c2 = -(A * m + B * n);
        steps.push(
          `먼저 ${about(k)} 대칭이동하면 ${PUT[k]} 넣어 $${kLine(A, B)}$이다.`,
          `이어서 평행이동하면 $x$ 대신 $${minusText("x", m)}$, $y$ 대신 $${minusText("y", n)}$를 넣어 $${times(A, minusText("x", m), true)}${times(B, minusText("y", n), false)}+k=0$, 곧 $${kLine(A, B, c2)}$이다.`,
          `이 직선이 점 $${pt(s, t)}$를 지나므로 $x=${s}$, $y=${t}$를 넣으면 $${poly(
            [
              [A * s, ""],
              [B * t, ""],
              [c2, ""],
            ],
          )}+k=0$이고, $k=${v.value}$이다.`,
        );
      }
    } else {
      const [h, j] = [f1, f2];
      const mid: P2 = order === 0 ? [h + m, j + n] : flip(k, h, j);
      const [H, J] = T(order, k, m, n, h, j);
      steps.push(
        `원을 옮기면 중심만 옮겨지고 반지름의 길이는 그대로이다. ${
          order === 0
            ? `먼저 평행이동하면 중심 $${pt(h, j)}$는 $${pt(...mid)}$로, 이어서 ${about(k)} 대칭이동하면 $${pt(H, J)}$로 옮겨진다.`
            : `먼저 ${about(k)} 대칭이동하면 중심 $${pt(h, j)}$는 $${pt(...mid)}$로, 이어서 평행이동하면 $${pt(H, J)}$로 옮겨진다.`
        }`,
        `옮긴 원은 $${sq(H, J)}=k$이고, 이 원이 점 $${pt(s, t)}$를 지나므로 $${par(s - H)}^{2}+${par(t - J)}^{2}=k$, 곧 $k=${v.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[kind === 0 ? 0 : 1]!,
      form: formOf(kind, order, k, ask),
      slots: slotsOf(...g),
      answer: `$${v.value}$`,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return got.moved === undefined
      ? res(num(got.answer), [eq("m", got.m!), eq("n", got.n!)])
      : res(num(got.answer), [E(got.moved)], [eq("k", got.answer)]);
  },
});

const readPt = (s: string): P2 => {
  const r = /^\((-?\d+), (-?\d+)\)$/.exec(s.trim());
  need(!!r, "점을 읽을 수 없습니다.");
  return [Number(r![1]), Number(r![2])];
};
/** 인쇄된 도형 · 옮김 · 점과 발문의 꼴(무엇 · 차례 · 대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(
  form: number,
  slots: string[],
): { answer: number; moved?: string; m?: number; n?: number } {
  const ask = form % 2;
  const k = Math.floor(form / 2) % 4;
  const order = Math.floor(form / 8) % 2;
  const kind = Math.floor(form / 16);
  const mir = (x: number, y: number): P2 =>
    k === 0 ? [x, -y] : k === 1 ? [-x, y] : k === 2 ? [-x, -y] : [y, x];
  if (kind === 0) {
    const [p, q] = readPt(slots[0]!);
    const [X, Y] = readPt(slots[1]!);
    let m: number;
    let n: number;
    if (order === 0) {
      const [a, b] = mir(X, Y);
      [m, n] = [a - p, b - q];
    } else {
      const [a, b] = mir(p, q);
      [m, n] = [X - a, Y - b];
    }
    return { answer: ask === 0 ? m + n : 2 * m + n, m, n };
  }
  const [m, n] = [Number(slots[1]), Number(slots[2])];
  need(Number.isInteger(m) && Number.isInteger(n), "옮김을 읽을 수 없습니다.");
  const [s, t] = readPt(slots[3]!);
  if (kind === 1) {
    const [lhs, rhs, ...rest] = slots[0]!.trim().split("=");
    need(!rest.length && lhs!.endsWith("+k"), "직선을 읽을 수 없습니다.");
    const [a, b, c0] = readLine(`${lhs!.slice(0, -2)}=${rhs}`);
    // 식에 차례로 넣는다: 평행이동은 상수항을 −(Am + Bn) 만큼, 대칭은 계수를 바꾼다
    let [A, B, C] = [a, b, c0];
    const move = () => {
      C -= A * m + B * n;
    };
    const turnIt = () => {
      [A, B] = mir(A, B);
    };
    if (order === 0) {
      move();
      turnIt();
    } else {
      turnIt();
      move();
    }
    const answer = -(A * s + B * t + C);
    return {
      answer,
      moved: `${poly([
        [A, "x"],
        [B, "y"],
        [C, ""],
      ])}+k`,
    };
  }
  const r = /^\(x([+-]\d+)\)\^\{2\}\+\(y([+-]\d+)\)\^\{2\}=k$/.exec(
    slots[0]!.trim(),
  );
  need(!!r, "원을 읽을 수 없습니다.");
  const [h, j] = [-Number(r![1]), -Number(r![2])];
  let [H, J] = order === 0 ? [h + m, j + n] : mir(h, j);
  [H, J] = order === 0 ? mir(H, J) : [H + m, J + n];
  return {
    answer: (s - H) ** 2 + (t - J) ** 2,
    moved: sq(H, J),
  };
}
