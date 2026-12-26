/**
 * 19-9 도형의 대칭이동(과정) (기본 · 서술형 · 그림 없음). 설계 `2 · 묶음 «도형» · 총괄 HC20119 지시 10(18-9 의 채점 짜임을 따른다).
 *
 * 판단: 대칭이동한 도형 위의 점 (x, y) 를 다시 같은 대칭이동을 하면 처음 점으로 돌아오므로, 그 점(x축이면 (x, −y) · 직선 y = x 면 (y, x))
 * 이 처음 도형 위에 있다 — 그래서 처음 식의 x, y 대신 그 좌표를 넣은 식이 대칭이동한 도형의 방정식이다. 발문이 이 까닭을 쓰라고 한다.
 * 갈래: 원(일반형으로 주고 대칭이동한 원의 일반형 계수로 2a + b + c) / 직선(대칭이동한 직선의 y절편). 셋씩.
 *   원에서 a + b + c 를 묻지 않는 까닭: 직선 y = x 대칭은 a, b 를 맞바꿀 뿐이라 a + b + c 가 처음 원과 같아 «대칭이동하지 않음»을 못 가른다.
 *   a − b + c 도 묻지 않는다: 직선 y = x 대칭(b, a)과 원점 대칭(−a, −b)이 같은 값을 내 ② 의 실수를 못 가른다.
 *   직선에서 y축 대칭을 두지 않는 까닭: y축 대칭은 y절편을 바꾸지 않는다.
 * 채점(18-9 와 같은 짜임): 기준 1 의 만점은 «대칭이동한 도형 위의 점 (x, y) 를 다시 대칭이동한 점이 처음 도형 위에 있다» — 결론(넣는다)만 쓴
 * 답은 부분 점수. 중심을 대칭이동한 풀이(원) · 두 점을 대칭이동한 풀이(직선)는 기준 1 에서 부분 점수, 기준 2 는 식이 맞으면 점수.
 * 흔한 오류는 그 문항의 수로 실제로 나오는 값만(① 축을 바꿈 · ② y = x 를 원점으로 · 일차항을 맞바꾸며 부호까지 · x절편을 구함).
 * 같은 문항 열쇠: 원 `h2f19:cw:…`(같은 원은 한 번) · 직선 `h2f19:lw:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  gcd2,
  general,
  lineOf,
  par,
  pick,
  pointsKey,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "reflect-written";
/** 갈래(0 원 · 1 직선) · 대칭(0 x축 · 1 y축 · 2 원점 · 3 y = x) · 원: h, j, r² / 직선: a, b, c */
type Args = [br: number, k: number, u1: number, u2: number, u3: number];
const BRANCH = ["원", "직선"] as const;
const STILL = 4;

/** 대칭 mk 에서 x · y 대신 넣는 글 */
const PUT_XY: [string, string][] = [
  ["x", "-y"],
  ["-x", "y"],
  ["-x", "-y"],
  ["y", "x"],
];
const PUT = [
  "$y$ 대신 $-y$를",
  "$x$ 대신 $-x$를",
  "$x$ 대신 $-x$, $y$ 대신 $-y$를",
  "$x$ 대신 $y$, $y$ 대신 $x$를",
];
/** 대칭 mk 로 옮긴 일차항의 계수 (x 의 계수, y 의 계수) — 5 는 직선 y = −x 의 실수 */
function turn(mk: number, a: number, b: number): [number, number] {
  if (mk === 0) return [a, -b];
  if (mk === 1) return [-a, b];
  if (mk === 2) return [-a, -b];
  if (mk === 3) return [b, a];
  if (mk === 5) return [-b, -a];
  return [a, b];
}

/** 원: 대칭 mk 로 옮긴 원의 (a, b, c) · 직선: 대칭 mk 로 옮긴 직선의 (a, b, c) */
function coefsAt(g: Args, mk: number): [number, number, number] {
  const [br, , u1, u2, u3] = g;
  if (br === 0) {
    const [A, B, C] = general(u1, u2, u3);
    return [...turn(mk, A, B), C];
  }
  return [...turn(mk, u1, u2), u3];
}
function valueAt(g: Args, mk: number) {
  const [a, b, c] = coefsAt(g, mk);
  return g[0] === 0 ? 2 * a + b + c : -c / b;
}

/** 흔한 오류(기준 1) — 그 문항의 대칭에서 실제로 하기 쉬운 넣기 */
const SLIP1: Record<number, number> = { 0: 1, 1: 0, 2: 1, 3: 2 };
function solve(...g: Args) {
  const [br, k] = g;
  const value = valueAt(g, k);
  const slips: [string, number][] = [
    ["still", valueAt(g, STILL)],
    ["slip1", valueAt(g, SLIP1[k]!)],
  ];
  if (k === 3) slips.push(["minusDiag", valueAt(g, 5)]);
  if (br === 1) {
    const [a, , c] = coefsAt(g, k);
    slips.push(["xIntercept", -c / a]);
  }
  return { value, slips };
}

function bad(...g: Args): string | false {
  const [br, k, u1, u2, u3] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (k < 0 || k > 3) return "대칭";
  if (br === 0) {
    if (k === 2) return "원은 x축 · y축 · y = x";
    const [h, j, R] = [u1, u2, u3];
    if (!h || !j || Math.abs(h) === Math.abs(j))
      return "중심이 축 위 · y = ±x 위";
    if (usedBefore(h, j, R)) return "앞 차시의 원";
    if (general(h, j, R)[2] === 0) return "일반형의 상수항이 0";
  } else {
    if (k === 1) return "y축 대칭은 y절편을 바꾸지 않는다";
    const [a, b, c] = [u1, u2, u3];
    if (a <= 0 || b === 0 || gcd2(a, Math.abs(b)) !== 1) return "직선의 꼴";
    if (a === Math.abs(b)) return "기울기가 ±1";
    if (a * a + b * b === 25) return "계수 (3, 4)";
    if (c === 0) return "원점을 지남";
    // 확인 줄의 처음 직선의 y절편(축 · 원점) · x절편(y = x)이 정수
    if (k < 3 ? c % b : c % a) return "확인 줄의 절편이 정수가 아님";
  }
  const s = solve(...g);
  if (!Number.isInteger(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (Math.abs(s.value) > 40) return "답이 큼";
  for (const [key, x] of s.slips)
    if (x === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (br === 0 ? general(u1, u2, u3) : [u1, u2, u3]).map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const k of [0, 1, 2, 3]) {
      for (const h of span(-4, 4))
        for (const j of span(-4, 4))
          for (const R of span(2, 30)) {
            const g: Args = [0, k, h, j, R];
            if (!bad(...g)) list.push(g);
          }
      for (const a of span(1, 3))
        for (const b of span(-3, 3))
          for (const c of span(-9, 9)) {
            const g: Args = [1, k, a, b, c];
            if (!bad(...g)) list.push(g);
          }
    }
    const lane = (br: number, k: number) =>
      pick(
        list.filter((g) => g[0] === br && g[1] === k),
        `${KEY}:${br}${k}`,
        30,
      );
    // 원은 x축 · y축 · y = x 하나씩 · 직선은 x축 · 원점 · y = x 하나씩
    const lanes = [
      lane(0, 0),
      lane(1, 3),
      lane(0, 3),
      lane(1, 0),
      lane(0, 1),
      lane(1, 2),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const generalText = (h: number, j: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, j, R))}=0`;
/** 계수 × 넣는 글(−x 처럼 부호가 든 글은 괄호로 · 앞의 부호 포함 · 계수 0 이면 빈 글) */
function times(c: number, v: string, first = false) {
  if (c === 0) return "";
  const sign = c < 0 ? "-" : first ? "" : "+";
  const abs = Math.abs(c);
  const body = v.startsWith("-") ? `(${v})` : v;
  return `${sign}${abs === 1 ? "" : abs}${body}`;
}
const constText = (c: number) => (c === 0 ? "" : c > 0 ? `+${c}` : `${c}`);
const sq = (v: string) => (v.startsWith("-") ? `(${v})^{2}` : `${v}^{2}`);
/** 처음 식에 대칭 k 의 넣는 글을 넣은 좌변 */
function subLeft(br: number, k: number, f: readonly number[]) {
  const [X, Y] = PUT_XY[k]!;
  return br === 0
    ? `${sq(X)}+${sq(Y)}${times(f[0]!, X)}${times(f[1]!, Y)}${constText(f[2]!)}`
    : `${times(f[0]!, X, true)}${times(f[1]!, Y)}${constText(f[2]!)}`;
}
/** 분수 n/d 의 글(기약분수, 정수면 정수) */
function fracText(n: number, d: number) {
  const g = gcd2(Math.abs(n), Math.abs(d)) || 1;
  const [a, b] = [(n / g) * Math.sign(d), Math.abs(d) / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}

function slotsOf(...g: Args): string[] {
  const [br, , u1, u2, u3] = g;
  return [br === 0 ? generalText(u1, u2, u3) : lineOf(u1, u2, u3)];
}
const formOf = (br: number, k: number) => br * 4 + k;
const FORMS = [0, 1].flatMap((br) =>
  [0, 1, 2, 3].map((k) =>
    br === 0
      ? `원 $@$를 ${about(k)} 대칭이동한 원의 방정식이 $x^{2}+y^{2}+ax+by+c=0$일 때, 처음 원의 방정식의 $x$, $y$ 대신 무엇을 넣으면 되는지와 그 까닭을 밝혀 상수 $a$, $b$, $c$에 대하여 $2a+b+c$의 값을 구하는 과정을 서술하시오.`
      : `직선 $@$를 ${about(k)} 대칭이동한 직선의 $y$절편을, 처음 직선의 방정식의 $x$, $y$ 대신 무엇을 넣으면 되는지와 그 까닭을 밝혀 구하는 과정을 서술하시오.`,
  ),
);
/** 기준 1 의 흔한 오류 — 하기 쉬운 넣기와 그 이름 */
const SLIP_TEXT: Record<number, string> = {
  0: "$y$ 대신 $-y$를 넣어 $x$축에 대하여 대칭이동한",
  1: "$x$ 대신 $-x$를 넣어 $y$축에 대하여 대칭이동한",
  2: "$x$ 대신 $-x$, $y$ 대신 $-y$를 넣어 원점에 대하여 대칭이동한",
};

export const flipWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "도형의 대칭이동(과정)",
  ability: "reasoning",
  plan: "대칭이동한 도형 위의 점 (x, y) 를 다시 같은 대칭이동을 한 점이 처음 도형 위에 있다는 것으로 처음 식의 x, y 대신 무엇을 넣는지 까닭을 밝히고, 정리하여 묻는 값을 구한다.",
  why: "대칭이동한 도형의 방정식은 «대칭이동한 도형 위의 점이 무엇을 만족하는가»에서 나온다. 결론만 외우면 x축 대칭에 x 의 부호를 바꾸거나 직선 y = x 대칭에 부호까지 바꾼다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "원: 일반형으로 주고 중심은 축 위 · y = ±x 위가 아니다(중심 −4 ~ 4 · r² 2 ~ 30 · 앞 차시가 쓴 원은 뺀다 · 일반형의 상수항은 0 이 아니다) · 대칭은 x축 · y축 · y = x / 직선: ax + by + c = 0(1 ≤ a ≤ 3 · b ≠ 0 · 서로소 · a ≠ |b| · (3, 4) 꼴 없음 · c ≠ 0) · 대칭은 x축 · 원점 · y = x · 답은 0 이 아닌 정수(절댓값 40 이하)",
    when: "대칭이동하지 않은 값 · 축을 바꾼 값 · y = x 대칭을 원점 대칭이나 y = −x 로 한 값 · (직선) x절편이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 원의 방정식의 일반형 · 직선의 y절편",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, k, u1, u2, u3] = a;
      if (br === 0) {
        const [u, w] = [Math.abs(u1), Math.abs(u2)].sort((x, y) => x - y);
        return [
          `h2f19:cw:${pointsKey(k, [[u1, u2]])}|${u3}`,
          `h2f19:circle:${u}|${w}|${u3}`,
        ];
      }
      return [`h2f19:lw:${pointsKey(k, [[u1, u2]])}|${Math.abs(u3)}`];
    },
    count: 6,
    audit(...a) {
      const got = byText(formOf(a[0], a[1]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(넣는 까닭)을 빼면 대칭이동하지 않은 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, k, u1, u2, u3] = g;
    const s = solve(...g);
    const [X, Y] = PUT_XY[k]!;
    const name = br === 0 ? "원" : "직선";
    const back =
      k === 3
        ? `이 점을 다시 직선 $y=x$에 대하여 대칭이동한 점 $(y, x)$`
        : `이 점을 다시 ${about(k)} 대칭이동한 점 $(${X}, ${Y})$`;
    const reason = `대칭이동한 ${name} 위의 점을 $(x, y)$라 할 때, 대칭이동한 점은 같은 대칭이동을 한 번 더 하면 처음 점으로 돌아오므로, ${back}는 처음 ${name} 위의 점이다.`;
    const altScore = (how: string) =>
      `처음 점과 대칭점의 좌표 관계로 넣을 식과 까닭을 밝혀도 만점이다. ${how} 식을 얻고 대입의 까닭을 생략하면 $1$점, 풀이 없이 결과식만 쓰면 이 기준은 $0$점이다. 다음 기준은 따로 채점한다.`;
    const partial = `${PUT[k]} 넣는다고 쓰거나 ${br === 0 ? "중심과 반지름의 길이를 써서" : "두 점을 옮겨"} 식을 바르게 얻었으나 그렇게 넣는 까닭을 밝히지 않았다.`;
    const [a, b, c] = coefsAt(g, k);
    const [wa, wb, wc] = coefsAt(g, SLIP1[k]!);
    const slipName = SLIP_TEXT[SLIP1[k]!]!;
    let c1: (string | undefined | { evidence: string })[];
    let c2: typeof c1;
    let check: string;
    let last: string;
    if (br === 0) {
      const [h, j, R] = [u1, u2, u3];
      const f = general(h, j, R);
      const [H, J] = flip(k, h, j);
      c1 = [
        `${reason} 따라서 처음 원의 방정식의 ${PUT[k]} 넣은 $${subLeft(0, k, f)}=0$이 대칭이동한 원의 방정식이다.`,
        partial,
        altScore(
          `중심 $${pt(h, j)}$를 $${pt(H, J)}$로 대칭이동하고 반지름의 길이가 그대로임을 써서`,
        ),
        `${slipName} 원 $x^{2}+y^{2}${tail(wa, wb, wc)}=0$을 얻었다.`,
        undefined,
        { evidence: "넣는 식과 그 까닭" },
      ];
      c2 = [
        `정리하면 $x^{2}+y^{2}${tail(a, b, c)}=0$이므로 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
        `넣은 식은 바르게 세웠으나 정리하며 계수를 잘못 구하였다. 앞 기준의 식이 틀려도 그 식으로 바르게 정리했으면 다시 깎지 않는다.`,
        `중심 $${pt(H, J)}$와 반지름의 길이 $${rootText(R)}$로 $${standard(H, J, R)}$을 세워 전개해도 된다. 식이 맞고 계수 비교가 바르면 $a$, $b$, $c$를 따로 쓰지 않고 바로 셈해도 만점이다.`,
        k === 3
          ? `일차항의 계수를 맞바꾸면서 부호까지 바꾸어 $a=${-f[1]!}$, $b=${-f[0]!}$로 셈하였다.`
          : `$${sq(X === "x" ? Y : X)}$을 $-${(X === "x" ? Y : X).slice(1)}^{2}$으로 써서 이차항의 부호를 바꾸었다.`,
        undefined,
        { evidence: "대칭이동한 원의 계수" },
      ];
      check = `확인하면 이 원의 중심은 $${pt(H, J)}$로 처음 중심 $${pt(h, j)}$를 대칭이동한 점이고, 반지름의 길이는 그대로 $${rootText(R)}$이다.`;
      last = `따라서 $2a+b+c=2\\times ${par(a)}+${par(b)}+${par(c)}=${s.value}$이다.`;
    } else {
      const [a0, b0, c0] = [u1, u2, u3];
      const xi = fracText(-c, a);
      c1 = [
        `${reason} 따라서 처음 직선의 방정식의 ${PUT[k]} 넣은 $${subLeft(1, k, [a0, b0, c0])}=0$이 대칭이동한 직선의 방정식이다.`,
        partial,
        altScore("처음 직선 위의 두 점을 대칭이동하여"),
        `${slipName} 직선 $${lineOf(wa, wb, wc)}$을 얻었다.`,
        undefined,
        { evidence: "넣는 식과 그 까닭" },
      ];
      const p = -c0 / b0;
      const q = -c0 / a0;
      c2 = [
        `정리하면 대칭이동한 직선은 $${lineOf(a, b, c)}$이고, $x=0$을 넣으면 $y=${s.value}$이다.`,
        `식이나 절편을 구하는 방법은 옳으나 식을 정리하거나 절편을 셈할 때 잘못하였다. 앞 기준의 식이 틀려도 그 식으로 바르게 정리했으면 다시 깎지 않는다.`,
        k === 3
          ? `처음 직선이 $x$축과 만나는 점 $(${q}, 0)$을 직선 $y=x$에 대하여 대칭이동한 점 $(0, ${q})$가 대칭이동한 직선과 $y$축이 만나는 점이므로, 그것으로 구해도 된다.`
          : `처음 직선이 $y$축과 만나는 점 $(0, ${p})$를 ${about(k)} 대칭이동한 점 $(0, ${-p})$가 대칭이동한 직선과 $y$축이 만나는 점이므로, 그것으로 구해도 된다.`,
        `$y$절편 대신 $y=0$을 넣어 $x$절편 $${xi}$를 구하였다.`,
        undefined,
        { evidence: "대칭이동한 직선과 y절편" },
      ];
      check =
        k === 3
          ? `확인하면 대칭이동한 직선의 $y$절편은 처음 직선의 $x$절편 $${q}$와 같다.`
          : `확인하면 처음 직선의 $y$절편은 $${p}$이고, 대칭이동한 직선의 $y$절편은 그 부호를 바꾼 값이다.`;
      last = `따라서 대칭이동한 직선의 $y$절편은 $${s.value}$이다.`;
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, k),
      slots: slotsOf(...g),
      answer: `$${s.value}$`,
      steps: [
        `대칭이동한 ${name} 위의 점이 처음 ${name}의 어느 점에서 왔는지로 식을 세운다.`,
        c1 as never,
        c2 as never,
        check,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    // 기준 1: 넣은 식(대칭이동한 도형의 방정식) · 기준 2: 정리한 계수 또는 y절편
    return form < 4
      ? res(
          num(got.answer),
          [E(got.subbed)],
          [
            eq("a", got.coefs[0]!),
            eq("b", got.coefs[1]!),
            eq("c", got.coefs[2]!),
          ],
        )
      : res(num(got.answer), [E(got.subbed)], [eq("y", got.answer)]);
  },
});

/** 인쇄된 도형과 발문의 대칭으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const br = Math.floor(form / 4);
  const k = form % 4;
  const sw = (a: number, b: number): [number, number] =>
    k === 0 ? [a, -b] : k === 1 ? [-a, b] : k === 2 ? [-a, -b] : [b, a];
  if (br === 0) {
    const C = readEq(slots[0]!.trim());
    const f = general(C.h, C.k, C.r2);
    const coefs = [...sw(f[0], f[1]), f[2]];
    return {
      answer: 2 * coefs[0]! + coefs[1]! + coefs[2]!,
      coefs,
      subbed: subLeft(0, k, f),
    };
  }
  const [a, b, c] = readLine(slots[0]!);
  const [A, B] = sw(a, b);
  need(B !== 0, "y절편이 없습니다.");
  return {
    answer: -c / B,
    coefs: [A, B, c],
    subbed: subLeft(1, k, [a, b, c]),
  };
}
