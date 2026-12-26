/**
 * 19-7 대칭이동한 직선과 다른 도형 (응용 · 단답형 · 그림 없음). 설계 `2 · 묶음 «위치» · 총괄 HC20119 지시 8.
 *
 * 판단: 대칭이동한 직선의 방정식을 먼저 쓰고, 그 직선과 다른 도형의 관계를 식으로 옮긴다.
 * 갈래: 이등분(직선 y = mx + k 를 대칭이동한 직선이 원의 넓이를 이등분 — 원의 중심을 지난다 → k) /
 *       수직 · 평행(직선 kx + by + c = 0 을 대칭이동한 직선이 주어진 직선과 수직 또는 평행 → k).
 * 기울기: x축 · y축 대칭은 기울기의 부호가 바뀌고, 원점 대칭은 그대로이며, 직선 y = x 대칭은 x 와 y 가 맞바뀌어 기울기가 역수가 된다.
 * 수직 · 평행 갈래의 처음 직선을 y = kx + c 로 두면 답이 늘 주어진 직선의 계수와 같아져(기울기가 정수인 직선만 남는다) y 의 계수 b 를
 * 2 ~ 4 로 둔 kx + by + c = 0 으로 준다. 원점 대칭은 기울기를 바꾸지 않아 이 갈래에 두지 않는다.
 * 핵심 실수(`test`): ① 대칭이동하지 않음 · 다른 대칭 · ② 직선 y = x 대칭의 기울기를 «−역수»로 · 수직과 평행을 바꿈 — 그 값이 정답과
 *   같으면 뺀다(수직 · 평행 갈래에서 x축 · y축 대칭은 기울기가 같아 서로의 실수로 세지 않는다).
 * 같은 문항 열쇠: 중심 · 기울기를 부호 뒤집기와 맞바꿈으로 지운 꼴(이등분) · 대칭의 갈래 · 관계 · 계수의 절댓값(수직 · 평행) — `h2f19:lf:…`.
 */
import { E, eq, minus, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  gcd2,
  general,
  pick,
  pointsKey,
  poly,
  pt,
  readEq,
  readLine,
  scrub,
  span,
  tail,
  usedBefore,
} from "./kit";

const KEY = "reflected-line-relation";
/**
 * 갈래(0 이등분 · 1 수직 · 평행) · 대칭(0 x축 · 1 y축 · 2 원점 · 3 y = x) ·
 * 이등분: 기울기 m · 중심 (h, j) · 반지름의 제곱 r² · 0 · 0 /
 * 수직 · 평행: 관계(0 수직 · 1 평행) · 처음 직선 kx + by + c = 0 의 b, c · 주어진 직선 a2x + b2y + c2 = 0 의 a2, b2, c2
 */
type Args = [
  br: number,
  k: number,
  f1: number,
  f2: number,
  f3: number,
  f4: number,
  f5: number,
  f6: number,
];
const BRANCH = ["이등분", "수직 · 평행"] as const;
const STILL = 4;

/** 분수 n/d 의 글(기약분수, 정수면 정수) */
function fracText(n: number, d: number) {
  const g = gcd2(Math.abs(n), Math.abs(d)) || 1;
  const [a, b] = [(n / g) * Math.sign(d), Math.abs(d) / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}

/** 이등분: 대칭 mk 로 옮긴 직선이 중심을 지날 때의 k(처음 직선은 중심을 되돌린 점을 지난다) */
function bisectK(g: Args, mk: number) {
  const [, , m, h, j] = g;
  const [u, v] = mk === STILL ? [h, j] : flip(mk, h, j);
  return v - m * u;
}
/** 대칭이 기울기에 하는 일 — 0 축(부호) · 1 그대로 · 2 y = x(역수) · 3 실수 ②(−역수) */
const KIND_OF = [0, 0, 1, 2];
/**
 * 처음 직선 kx + by + c = 0(기울기 −k/b)을 대칭이동한 직선의 기울기가 관계 rel 로 p 와 맞도록 하는 k — 정수가 아니면 NaN.
 * 대칭이동한 기울기: 축 k/b · 그대로 −k/b · y = x −b/k · 실수 ② b/k.
 */
function relK(kind: number, rel: number, p: number, b: number) {
  const want = rel === 1 ? p : -1 / p;
  const k =
    kind === 0
      ? b * want
      : kind === 1
        ? -b * want
        : kind === 2
          ? -b / want
          : b / want;
  const r = Math.round(k);
  return Math.abs(k - r) < 1e-9 ? r : NaN;
}

function solve(...g: Args) {
  const [br, k] = g;
  if (br === 0) {
    const value = bisectK(g, k);
    const slips: [string, number][] = [["still", bisectK(g, STILL)]];
    for (const k2 of [0, 1, 2, 3])
      if (k2 !== k) slips.push([`mirror${k2}`, bisectK(g, k2)]);
    return { value, slips };
  }
  const [, , rel, b, , a2, b2] = g;
  const p = -a2 / b2;
  const kind = KIND_OF[k]!;
  const value = relK(kind, rel, p, b);
  const slips: [string, number][] = [
    ["still", relK(1, rel, p, b)],
    ["relation", relK(kind, 1 - rel, p, b)],
  ];
  if (kind === 0) slips.push(["asDiag", relK(2, rel, p, b)]);
  else
    slips.push(
      ["asAxis", relK(0, rel, p, b)],
      ["negInverse", relK(3, rel, p, b)],
    );
  return { value, slips };
}

function bad(...g: Args): string | false {
  const [br, k, f1, f2, f3, f4, f5, f6] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (k < 0 || k > 3) return "대칭";
  if (br === 0) {
    const [m, h, j, r2] = [f1, f2, f3, f4];
    if (f5 || f6) return "쓰지 않는 칸";
    if (!m || Math.abs(m) === 1 || Math.abs(m) > 4) return "기울기";
    if (!h || !j || Math.abs(h) === Math.abs(j))
      return "중심이 축 위 · y = ±x 위";
    if (r2 <= 0) return "반지름";
    if (!(h * h + j * j - r2)) return "상수항 0";
    if (usedBefore(h, j, r2)) return "앞 차시의 원";
  } else {
    const [rel, b, c, a2, b2, c2] = [f1, f2, f3, f4, f5, f6];
    if (k === 2) return "원점 대칭은 기울기를 바꾸지 않는다";
    if (rel !== 0 && rel !== 1) return "관계";
    if (Math.abs(b) < 2 || Math.abs(b) > 4) return "처음 직선의 y 의 계수";
    if (!c) return "처음 직선의 상수항";
    if (a2 <= 0 || !b2 || gcd2(a2, Math.abs(b2)) !== 1)
      return "주어진 직선의 꼴";
    if (a2 === Math.abs(b2)) return "기울기가 ±1";
    if (!c2) return "주어진 직선이 원점을 지남";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (br === 1 && Math.abs(s.value) === Math.abs(f2))
    return "처음 직선의 기울기가 ±1";
  if (Math.abs(s.value) > 30) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (
    br === 0 ? [f1, ...general(f2, f3, f4)] : [f2, f3, f4, f5, f6]
  ).map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const k of [0, 1, 2, 3]) {
      for (const m of [-4, -3, -2, 2, 3, 4])
        for (const h of span(-5, 5))
          for (const j of span(-5, 5))
            for (const r2 of [5, 8, 10, 13, 17, 20, 25]) {
              const g: Args = [0, k, m, h, j, r2, 0, 0];
              if (!bad(...g)) list.push(g);
            }
      for (const rel of [0, 1])
        for (const b of [-4, -3, -2, 2, 3, 4])
          for (const c of [-3, -2, -1, 1, 2, 3])
            for (const a2 of span(1, 5))
              for (const b2 of span(-5, 5))
                for (const c2 of [-3, -1, 2, 4]) {
                  const g: Args = [1, k, rel, b, c, a2, b2, c2];
                  if (!bad(...g)) list.push(g);
                }
    }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    // 이등분은 대칭마다 하나 · 수직 · 평행은 (축 · y = x) × (수직 · 평행) 하나씩
    const lanes = [
      lane((g) => g[0] === 0 && g[1] === 0, "b0"),
      lane((g) => g[0] === 1 && g[1] < 2 && g[2] === 0, "ap"),
      lane((g) => g[0] === 0 && g[1] === 3, "b3"),
      lane((g) => g[0] === 1 && g[1] === 3 && g[2] === 1, "dq"),
      lane((g) => g[0] === 0 && g[1] === 1, "b1"),
      lane((g) => g[0] === 1 && g[1] === 3 && g[2] === 0, "dp"),
      lane((g) => g[0] === 0 && g[1] === 2, "b2"),
      lane((g) => g[0] === 1 && g[1] < 2 && g[2] === 1, "aq"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** y = mx + k 의 글(m 은 수) */
const yLine = (m: number) => `y=${poly([[m, "x"]])}+k`;
/** «kx» 뒤에 잇는 by + c(첫 항도 부호를 붙인다) */
const after = (b: number, c: number) => {
  const t = poly([
    [b, "y"],
    [c, ""],
  ]);
  return t.startsWith("-") ? t : `+${t}`;
};
/** 처음 직선 kx + by + c = 0 의 좌변 */
const kLhs = (b: number, c: number) => `kx${after(b, c)}`;
/** 직선 a2x + b2y + c2 = 0 의 좌변 */
const lhs2 = (a2: number, b2: number, c2: number) =>
  poly([
    [a2, "x"],
    [b2, "y"],
    [c2, ""],
  ]);
function slotsOf(...g: Args): string[] {
  const [br, , f1, f2, f3, f4, f5, f6] = g;
  if (br === 0) {
    const [A, B, C] = general(f2, f3, f4);
    return [yLine(f1), `x^{2}+y^{2}${tail(A, B, C)}=0`];
  }
  return [`${kLhs(f2, f3)}=0`, `${lhs2(f4, f5, f6)}=0`];
}
const formOf = (br: number, k: number, rel: number) => (br * 2 + rel) * 4 + k;
const FORMS = [0, 1].flatMap((br) =>
  [0, 1].flatMap((rel) =>
    [0, 1, 2, 3].map((k) =>
      br === 0
        ? `직선 $@$를 ${about(k)} 대칭이동한 직선이 원 $@$의 넓이를 이등분할 때, 상수 $k$의 값을 구하시오.`
        : `직선 $@$를 ${about(k)} 대칭이동한 직선이 직선 $@$와 ${rel === 0 ? "수직" : "평행"}일 때, 상수 $k$의 값을 구하시오.`,
    ),
  ),
);
const PUT = [
  "$y$ 대신 $-y$를",
  "$x$ 대신 $-x$를",
  "$x$ 대신 $-x$, $y$ 대신 $-y$를",
  "$x$ 대신 $y$, $y$ 대신 $x$를",
];
/** (x − h)² + (y − j)² 의 글 */
const stdLhs = (h: number, j: number) =>
  `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^{2}+(y${j > 0 ? "-" : "+"}${Math.abs(j)})^{2}`;
/** 기울기 ±q/k · ±k/q 의 글 */
const fracK = (sign: number, top: string, bottom: string) =>
  `${sign < 0 ? "-" : ""}\\frac{${top}}{${bottom}}`;

export const lineAndFigure = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "대칭이동한 직선과 다른 도형",
  ability: "calculation",
  plan: "대칭이동한 직선의 방정식을 먼저 쓰고, 원의 넓이를 이등분하면 원의 중심을 지난다는 것 · 두 기울기가 모두 정해질 때 수직이면 기울기의 곱이 −1, 평행이면 기울기가 같다는 것으로 상수를 구한다.",
  why: "직선이 원의 넓이를 이등분하려면 원의 중심을 지나야 한다. 두 기울기가 모두 정해질 때 수직이면 그 곱은 −1이다. 축 대칭은 기울기의 부호를 바꾸고 직선 y = x 대칭은 기울기가 0이 아닐 때 역수로 바꾼다.",
  concepts: [2],
  pre: [],
  bundle: "위치",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "이등분: y = mx + k(m = ±2 ~ ±4) · 원의 중심 −5 ~ 5(축 위 · y = ±x 위가 아님 · 앞 차시가 쓴 원은 뺀다) / 수직 · 평행: kx + by + c = 0(b = ±2 ~ ±4 · c = ±1 ~ ±3) · 주어진 직선 a2x + b2y + c2 = 0(1 ≤ a2 ≤ 5 · 서로소 · a2 ≠ |b2| · c2 ≠ 0) · 원점 대칭은 기울기를 바꾸지 않아 두지 않는다 · 답은 0 이 아닌 정수(절댓값 30 이하 · 처음 직선의 기울기가 ±1 이 아님)",
    when: "대칭이동하지 않은 값 · 다른 대칭의 값 · 직선 y = x 대칭의 기울기를 −역수로 한 값 · 수직과 평행을 바꾼 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 원의 중심 · 두 직선의 수직 · 평행 조건",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, k, f1, f2, f3, f4, f5, f6] = a;
      if (br === 0) {
        const [u, w] = [Math.abs(f2), Math.abs(f3)].sort((x, y) => x - y);
        return [
          `h2f19:lf:0|${pointsKey(k, [
            [f2, f3],
            [1, f1],
          ])}|${f2 * f2 + f3 * f3 - f4}`,
          // 같은 원은 한 번(19-4 와 같은 열쇠 — 차시 안 다른 유형도)
          `h2f19:circle:${u}|${w}|${f4}`,
        ];
      }
      return [
        `h2f19:lf:1|${KIND_OF[k]}|${f1}|${[f2, f3, f4, f5, f6].map(Math.abs).join(",")}`,
      ];
    },
    count: 8,
    audit(...a) {
      const got = byText(
        formOf(a[0], a[1], a[0] === 1 ? a[2] : 0),
        slotsOf(...a),
      );
      return got !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 처음 직선으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, k, f1, f2, f3, f4, f5, f6] = g;
    const v = solve(...g);
    const steps: string[] = [];
    if (br === 0) {
      const [m, h, j, r2] = [f1, f2, f3, f4];
      const [A, B, C] = general(h, j, r2);
      const sub = [
        `-y=${poly([[m, "x"]])}+k`,
        `y=${m === -1 ? "-" : m}(-x)+k`,
        `-y=${m === -1 ? "-" : m}(-x)+k`,
        `x=${poly([[m, "y"]])}+k`,
      ][k]!;
      const moved = [
        `y=${poly([[-m, "x"]])}-k`,
        `y=${poly([[-m, "x"]])}+k`,
        `y=${poly([[m, "x"]])}-k`,
        `x=${poly([[m, "y"]])}+k`,
      ][k]!;
      const put =
        k === 3
          ? `${h}=${m * j}+k`
          : `${j}=${k === 2 ? m * h : -m * h}${k === 1 ? "+" : "-"}k`;
      steps.push(
        `원 $x^{2}+y^{2}${tail(A, B, C)}=0$을 고치면 $${stdLhs(h, j)}=${r2}$이므로 중심은 $${pt(h, j)}$이다. 직선이 원의 넓이를 이등분하려면 원의 중심을 지나야 한다.`,
        `직선 $${yLine(m)}$의 ${PUT[k]} 넣으면 $${sub}$, 곧 대칭이동한 직선은 $${moved}$이다.`,
        `이 직선이 중심 $${pt(h, j)}$를 지나므로 $x=${h}$, $y=${j}$를 넣으면 $${put}$이고, $k=${v.value}$이다.`,
      );
    } else {
      const [rel, b, c, a2, b2, c2] = [f1, f2, f3, f4, f5, f6];
      const pText = fracText(-a2, b2);
      const absB = String(Math.abs(b));
      // 대칭이동한 직선의 식과 기울기의 글
      const [sub, moved, slope] =
        k === 0
          ? [
              `kx${b < 0 ? "-" : "+"}${absB}(-y)${c < 0 ? "" : "+"}${c}=0`,
              `${kLhs(-b, c)}=0`,
              fracK(Math.sign(b), "k", absB),
            ]
          : k === 1
            ? [
                `k(-x)${after(b, c)}=0`,
                `-${kLhs(b, c)}=0`,
                fracK(Math.sign(b), "k", absB),
              ]
            : [
                `ky${b < 0 ? "" : "+"}${b}x${c < 0 ? "" : "+"}${c}=0`,
                `${poly([[b, "x"]])}+ky${c < 0 ? "" : "+"}${c}=0`,
                fracK(-Math.sign(b), absB, "k"),
              ];
      if (k === 3)
        steps.push(
          rel === 1
            ? "$k=0$이면 대칭이동한 직선은 $y$축과 평행하므로 주어진 직선과 평행하지 않다. 따라서 $k\\ne 0$이다."
            : "$k=0$이면 대칭이동한 직선은 $y$축과 평행하고, 주어진 직선은 $x$축과 평행하지 않으므로 수직이 아니다. 따라서 $k\\ne 0$이다.",
        );
      steps.push(
        `직선 $${kLhs(b, c)}=0$의 ${PUT[k]} 넣으면 $${sub}$, 곧 $${moved}$이므로 대칭이동한 직선의 기울기는 $${slope}$이다.`,
        `직선 $${lhs2(a2, b2, c2)}=0$의 기울기는 $${pText}$이다.`,
        rel === 1
          ? `두 직선이 평행하면 기울기가 같으므로 $${slope}=${pText}$이고, $k=${v.value}$이다.`
          : `두 직선이 수직이면 기울기의 곱이 $-1$이므로 $${slope.startsWith("-") ? `\\left(${slope}\\right)` : slope}\\times${pText.startsWith("-") ? `\\left(${pText}\\right)` : pText}=-1$이고, $k=${v.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, k, br === 1 ? f1 : 0),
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
    // 인쇄된 수 가운데 답에 닿지 않는 것(원의 상수항 · 처음 직선과 주어진 직선의 상수항)도 해설에 그대로 있어야 한다
    const br = Math.floor(form / 8);
    if (br === 0) {
      const { h, k, r2 } = readEq(String(slots[1]));
      return res(num(got), [eq("k", got)], [eq(stdLhs(h, k), r2)]);
    }
    // «좌변 − 우변» 으로 — 우변을 바꾼 변조도 해설과 어긋난다
    const side = (s: string) => {
      const [l, r = "0"] = s.split("=");
      return minus(E(l!), E(r));
    };
    return res(
      num(got),
      [eq("k", got)],
      [side(String(slots[0]))],
      [side(String(slots[1]))],
    );
  },
});

/** 인쇄된 직선 · 원과 발문의 꼴(갈래 · 관계 · 대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]): number {
  const k = form % 4;
  const rel = Math.floor(form / 4) % 2;
  const br = Math.floor(form / 8);
  if (br === 0) {
    const r = /^y=(-?\d*)x\+k$/.exec(slots[0]!.trim());
    need(!!r, "직선을 읽을 수 없습니다.");
    const m = r![1] === "" ? 1 : r![1] === "-" ? -1 : Number(r![1]);
    const { h, k: j } = readEq(slots[1]!);
    // 중심을 같은 대칭이동으로 되돌린 점이 처음 직선 위에 있다
    const [u, v] =
      k === 0 ? [h, -j] : k === 1 ? [-h, j] : k === 2 ? [-h, -j] : [j, h];
    return v - m * u;
  }
  const r = /^kx([+-]\d+)y[+-]\d+=0$/.exec(slots[0]!.trim());
  need(!!r, "직선을 읽을 수 없습니다.");
  const b = Number(r![1]);
  const [a2, b2] = readLine(slots[1]!);
  const p = -a2 / b2;
  const want = rel === 1 ? p : -1 / p;
  // 처음 기울기 −k/b · 대칭이동한 기울기: 축은 k/b · y = x 는 −b/k
  const kk = k < 2 ? b * want : k === 2 ? -b * want : -b / want;
  return Math.round(kk * 1e9) / 1e9;
}
