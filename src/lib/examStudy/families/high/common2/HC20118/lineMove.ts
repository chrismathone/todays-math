/**
 * 18-3 직선의 평행이동 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «도형» · 총괄 HC20118 지시 3.
 *
 * 판단: 직선 ax + by + c = 0 을 x축의 방향으로 m, y축의 방향으로 n 만큼 옮긴 직선은 x 대신 x − m, y 대신 y − n 을 넣은
 * a(x − m) + b(y − n) + c = 0 이다. x, y 의 계수가 그대로이므로 기울기는 바뀌지 않고 상수항만 c − am − bn 으로 바뀐다.
 * 갈래: 절편(옮긴 직선의 y절편 · x절편) / 지나는 점(상수 k 가 든 직선을 옮긴 직선이 주어진 점을 지날 때 k). 기울기만 묻는 문항은 두지 않는다.
 * 핵심 실수(`test`): 옮기지 않음 · 거꾸로 옮김(x + m, y + n 을 넣음) · x 쪽만 · y 쪽만 옮김(지시 3 — 한 성분만 옮겨도 맞는 문항을 뺀다) ·
 * m, n 을 맞바꿈 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 옮김과 직선의 계수를 함께 부호 · 맞바꿈으로 지운 꼴 — `h2f18:ln:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
  lineOf,
  minusText,
  moveKey,
  moveText,
  par,
  pick,
  poly,
  pt,
  readLine,
  scrub,
  span,
} from "./kit";

const KEY = "translate-line";
/** 갈래(0 절편 · 1 지나는 점) · 묻는 것(절편: 0 y절편 · 1 x절편, 지나는 점: 0) · 옮김 (m, n) · 직선 a, b, c(지나는 점 갈래는 c 자리가 k) · 점 (p, q) */
type Args = [
  br: number,
  ask: number,
  m: number,
  n: number,
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
];
const BRANCH = ["절편", "지나는 점"] as const;

/** 옮김 (dm, dn) 으로 셈한 값(정수가 아니면 NaN) */
function valueAt(g: Args, dm: number, dn: number): number {
  const [br, ask, , , a, b, c, p, q] = g;
  if (br === 0) {
    const c2 = c - a * dm - b * dn;
    const co = ask === 0 ? b : a;
    const v = -c2 / co;
    return Number.isInteger(v) ? v : NaN;
  }
  return -a * (p - dm) - b * (q - dn);
}

function solve(...g: Args) {
  const [, , m, n] = g;
  const value = valueAt(g, m, n);
  const slips: [string, number][] = [
    ["still", valueAt(g, 0, 0)],
    ["reverse", valueAt(g, -m, -n)],
    ["xOnly", valueAt(g, m, 0)],
    ["yOnly", valueAt(g, 0, n)],
    ["swap", valueAt(g, n, m)],
  ];
  return { value, slips };
}

function bad(...g: Args): string | false {
  const [br, ask, m, n, a, b, c, p, q] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (br === 0 ? ask !== 0 && ask !== 1 : ask !== 0) return "묻는 것";
  if (m === 0 || n === 0) return "한 성분이 0";
  if (a <= 0 || b === 0 || gcd2(a, Math.abs(b)) !== 1) return "직선의 꼴";
  if (br === 0) {
    if (c === 0) return "처음 직선이 원점을 지남";
    if (c - a * m - b * n === 0) return "옮긴 직선이 원점을 지남";
  } else {
    if (c !== 0) return "지나는 점 갈래는 상수항이 k";
    if (p === 0 || q === 0) return "점이 축 위";
    if (p === m || q === n) return "0 을 곱하는 항";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (Math.abs(s.value) > 30) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (br === 0 ? [m, n, a, b, c] : [m, n, a, b, p, q]).map(
    Math.abs,
  );
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
/** 거름을 지난 후보 전부(갈래 · 물음마다 고루 섞은 차례) */
export const candidates = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const m of span(-4, 4))
      for (const n of span(-4, 4)) {
        if (!m || !n) continue;
        for (const a of span(1, 4))
          for (const b of span(-4, 4)) {
            if (!b) continue;
            for (const c of span(-9, 9))
              for (const ask of [0, 1]) {
                const g: Args = [0, ask, m, n, a, b, c, 0, 0];
                if (!bad(...g)) list.push(g);
              }
            for (const p of span(-5, 5))
              for (const q of span(-5, 5)) {
                const g: Args = [1, 0, m, n, a, b, 0, p, q];
                if (!bad(...g)) list.push(g);
              }
          }
      }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    const lanes = [
      lane((g) => g[0] === 0 && g[1] === 0, "y"),
      lane((g) => g[0] === 1, "k"),
      lane((g) => g[0] === 0 && g[1] === 1, "x"),
      lane((g) => g[0] === 1, "k2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/**
 * 고르는 모음. 첫 검토(총괄 msg_f5cfd75bc5d0 3): 19 번이 18 번과 (도형, 이동량)의 부호만 뒤집은 짝이라 직선을 2x − 5y + k = 0 으로 바꾸고,
 * 같은 문항 열쇠에 «이동량과 계수의 부호를 함께 뒤집은 짝»을 넣었다. 열쇠가 바뀌면 고르는 차례가 흔들리므로 검토를 지난 일곱 문항과
 * 바꾼 한 문항으로 모음을 묶는다. 새로 고를 때는 `candidates`.
 */
let picked: Args[] | undefined;
export const all = () => (picked ??= PINNED.filter((g) => !bad(...g)));
const PINNED: Args[] = [
  [0, 0, 4, 3, 3, -2, 8, 0, 0],
  [1, 0, -1, 1, 2, 3, 0, 4, -4],
  [0, 1, 4, 3, 1, -4, 2, 0, 0],
  [1, 0, -4, -3, 2, -5, 0, 2, 3],
  [0, 0, 3, -2, 1, -4, -9, 0, 0],
  [1, 0, -4, 1, 1, -1, 0, 4, 2],
  [0, 1, -1, 3, 4, 3, -3, 0, 0],
  [1, 0, -4, 2, 4, -1, 0, 3, 4],
];

/** 직선 ax + by + k = 0 의 글 */
const kLine = (a: number, b: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
  ])}+k=0`;
function slotsOf(...g: Args): string[] {
  const [br, , m, n, a, b, c, p, q] = g;
  return br === 0
    ? [lineOf(a, b, c), String(m), String(n)]
    : [kLine(a, b), String(m), String(n), pt(p, q)];
}
const formOf = (br: number, ask: number) => (br === 0 ? ask : 2);

/** 계수 × (괄호 안)의 글 — 앞에 붙는 부호까지(첫 항이면 + 를 쓰지 않는다) */
function coefTimes(c: number, inner: string, first: boolean) {
  const body = Math.abs(c) === 1 ? `(${inner})` : `${Math.abs(c)}(${inner})`;
  if (c < 0) return `-${body}`;
  return first ? body : `+${body}`;
}
/** 뒤에 붙는 수(0 이면 비움) */
const signed = (v: number) => (v === 0 ? "" : v > 0 ? `+${v}` : `${v}`);

const HEAD =
  "$x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 직선";

export const lineMove = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "직선의 평행이동",
  ability: "calculation",
  plan: "직선의 방정식에서 x 대신 x − m, y 대신 y − n 을 넣어 옮긴 직선의 방정식을 쓰고 정리한 뒤, 절편이나 지나는 점의 조건으로 값을 구한다.",
  why: "옮긴 직선 위의 점을 거꾸로 옮기면 처음 직선 위의 점이다 — 그래서 x 대신 x − m, y 대신 y − n 을 넣는다. x, y 의 계수는 그대로라 기울기는 바뀌지 않는다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: [
    `직선 $@$를 ${HEAD}의 $y$절편을 구하시오.`,
    `직선 $@$를 ${HEAD}의 $x$절편을 구하시오.`,
    `직선 $@$를 ${HEAD}이 점 $@$를 지날 때, 상수 $k$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "옮김 (m, n) 은 −4 ~ 4 이고 0 이 아니다 · 직선 ax + by + c = 0(1 ≤ a ≤ 4 · b ≠ 0 · 서로소 · 절편 갈래는 c ≠ 0 이고 |c| ≤ 9) · 지나는 점은 −5 ~ 5 이고 축 위가 아니다 · 답은 0 이 아닌 정수(절댓값 30 이하)",
    when: "옮기지 않은 값 · 거꾸로 옮긴 값 · x 쪽만 · y 쪽만 옮긴 값 · m, n 을 맞바꾼 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 직선의 절편",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      // 직선의 계수 전체의 부호는 같은 직선 — 이동량과 함께 뒤집은 짝까지 지운다(첫 검토 3)
      const [br, , m, n, aa, b] = a;
      const keys = [moveKey(m, n, [aa, b]), moveKey(m, n, [-aa, -b])].sort();
      return [`h2f18:ln:${br}|${keys[0]}`];
    },
    count: 8,
    audit(...a) {
      const got = byText(formOf(a[0], a[1]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮김)을 빼면 처음 직선으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, m, n, a, b, c, p, q] = g;
    const s = solve(...g);
    const L = br === 0 ? lineOf(a, b, c) : kLine(a, b);
    const subst =
      coefTimes(a, minusText("x", m), true) +
      coefTimes(b, minusText("y", n), false) +
      (br === 0 ? signed(c) : "+k");
    const steps: string[] = [
      `직선 $${L}$를 ${moveText(m, n)} 평행이동할 때, 옮긴 직선 위의 점 $(x, y)$를 옮기기 전으로 되돌린 점 $(${minusText("x", m)}, ${minusText("y", n)})$이 처음 직선 위에 있으므로, 옮긴 직선의 방정식은 $x$ 대신 $${minusText("x", m)}$, $y$ 대신 $${minusText("y", n)}$를 넣은 $${subst}=0$이다.`,
    ];
    if (br === 0) {
      const c2 = c - a * m - b * n;
      const moved = lineOf(a, b, c2);
      steps.push(
        `정리하면 $${moved}$이다. $x$, $y$의 계수가 그대로이므로 기울기는 바뀌지 않고 상수항만 바뀐다.`,
        ask === 0
          ? `$x=0$을 넣으면 $${b === 1 ? "y" : b === -1 ? "-y" : `${b}y`}${signed(c2)}=0$이므로 $y$절편은 $${s.value}$이다.`
          : `$y=0$을 넣으면 $${a === 1 ? "x" : `${a}x`}${signed(c2)}=0$이므로 $x$절편은 $${s.value}$이다.`,
      );
    } else {
      const [u, v] = [a * (p - m), b * (q - n)];
      steps.push(
        `$x$, $y$의 계수가 그대로이므로 기울기는 바뀌지 않는다. 이 직선이 점 $${pt(p, q)}$를 지나므로 $x=${p}$, $y=${q}$를 넣으면 $${a === 1 ? "" : `${a}\\times `}${par(p - m)}${b === 1 ? "+" : b === -1 ? "-" : b > 0 ? `+${b}\\times ` : `-${-b}\\times `}${par(q - n)}+k=0$이다.`,
        `$${poly([[u + v, ""]])}+k=0$이므로 $k=${s.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, ask),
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
    return form < 2
      ? res(num(got.answer), [E(got.moved)])
      : res(num(got.answer), [eq("k", got.answer)]);
  },
});

/** 인쇄된 직선 · 옮김 · 점으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const [m, n] = [Number(slots[1]), Number(slots[2])];
  need(Number.isInteger(m) && Number.isInteger(n), "옮김을 읽을 수 없습니다.");
  if (form < 2) {
    const [a, b, c] = readLine(slots[0]!);
    const c2 = c - a * m - b * n;
    const answer = form === 0 ? -c2 / b : -c2 / a;
    return {
      answer,
      moved: poly([
        [a, "x"],
        [b, "y"],
        [c2, ""],
      ]),
    };
  }
  // «ax+by+k=0» 꼴만 읽는다(우변 · 상수항이 바뀌면 그대로 셈에 든다)
  const [lhs, rhs, ...rest] = slots[0]!.trim().split("=");
  need(!rest.length && lhs!.endsWith("+k"), "직선을 읽을 수 없습니다.");
  const [a, b, c0] = readLine(`${lhs!.slice(0, -2)}=${rhs}`);
  // 우변이나 상수항이 있으면 그만큼 k 에서 덜어 낸다
  const shift = c0;
  const mm = /^\((-?\d+), (-?\d+)\)$/.exec(slots[3]!.trim());
  need(!!mm, "점을 읽을 수 없습니다.");
  const [p, q] = [Number(mm![1]), Number(mm![2])];
  return { answer: -a * (p - m) - b * (q - n) - shift, moved: "" };
}
