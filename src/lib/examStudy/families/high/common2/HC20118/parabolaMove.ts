/**
 * 18-5 포물선의 평행이동 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «도형» · 총괄 HC20118 지시 5.
 *
 * 판단: 포물선 y = a(x − p)² + q 를 x축의 방향으로 m, y축의 방향으로 n 만큼 옮기면 꼭짓점이 (p + m, q + n) 으로 옮겨지고 x² 의 계수 a 는
 * 그대로다. 식에 x 대신 x − m, y 대신 y − n 을 넣어도 같은 식이 된다 — 해설은 두 길을 모두 적는다(지시 5).
 * 갈래: 꼭짓점 꼴로 줌 / 전개한 꼴로 줌(완전제곱식으로 고쳐 꼭짓점을 읽는다).
 * 묻는 것: 옮긴 포물선 y = Ax² + Bx + C 의 A + B + C · 옮긴 꼭짓점 (α, β) 의 αβ · 옮긴 포물선이 지나는 점 (s, k) 의 k. 축이나 최솟값만
 * 묻는 문항은 두지 않는다.
 * 핵심 실수(`test`): 옮기지 않음 · 거꾸로 옮김 · x 쪽만 · y 쪽만 · m, n 을 맞바꿈 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 옮김과 꼭짓점을 함께 부호 · 맞바꿈으로 지운 꼴과 a — `h2f18:pb:…`.
 */
import {
  E,
  coef,
  eq,
  int,
  n as num,
  need,
  poly as cpoly,
  res,
} from "../../check";
import { spec } from "../../spec";
import {
  minusText,
  moveKey,
  moveText,
  par,
  pick,
  plusText,
  poly,
  pt,
  scrub,
  span,
} from "./kit";

const KEY = "translate-parabola";
/** 갈래(0 꼭짓점 꼴 · 1 전개한 꼴) · 묻는 것(0 A + B + C · 1 αβ · 2 k) · 옮김 (m, n) · a · 꼭짓점 (p, q) · 지나는 점의 x좌표 s */
type Args = [
  br: number,
  ask: number,
  m: number,
  n: number,
  a: number,
  p: number,
  q: number,
  s: number,
];
const BRANCH = ["꼭짓점 꼴", "전개한 꼴"] as const;

/** 꼭짓점 (P, Q) 인 y = a(x − P)² + Q 의 A, B, C */
const expand = (a: number, P: number, Q: number) =>
  [a, -2 * a * P, a * P * P + Q] as const;

function valueAt(g: Args, dm: number, dn: number) {
  const [, ask, , , a, p, q, s] = g;
  const [P, Q] = [p + dm, q + dn];
  if (ask === 0) {
    const [A, B, C] = expand(a, P, Q);
    return A + B + C;
  }
  if (ask === 1) return P * Q;
  return a * (s - P) ** 2 + Q;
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
  return { value, slips, P: g[5] + m, Q: g[6] + n };
}

function bad(...g: Args): string | false {
  const [br, ask, m, n, a, p, q, s] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (ask < 0 || ask > 2) return "묻는 것";
  // 꼭짓점 꼴로 주고 꼭짓점을 물으면 읽은 꼭짓점을 한 번 옮기고 끝난다 — 응용이 아니다(첫 검토 58)
  if (br === 0 && ask === 1) return "꼭짓점 꼴에서 꼭짓점을 물음";
  if (m === 0 || n === 0) return "한 성분이 0";
  if (a === 0) return "이차함수가 아님";
  if (p === 0 || q === 0) return "꼭짓점이 축 위(0 을 더하는 식)";
  const [P, Q] = [p + m, q + n];
  if (P === 0 || Q === 0) return "옮긴 꼭짓점이 축 위";
  if (br === 1 && expand(a, p, q)[2] === 0) return "전개한 꼴의 상수항이 0";
  if (ask === 0 && expand(a, P, Q)[2] === 0) return "옮긴 식의 상수항이 0";
  if (ask === 2) {
    if (s === 0 || s === 1 || s === P || s === p) return "지나는 점의 x좌표";
  } else if (s !== 0) return "지나는 점이 없는 물음";
  const v = solve(...g);
  if (v.value === 0) return "답이 0";
  if (Math.abs(v.value) > 60) return "답이 큼";
  for (const [key, w] of v.slips)
    if (w === v.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = [m, n, a, p, q, s, ...expand(a, p, q)].map(Math.abs);
  if (printed.includes(Math.abs(v.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
/** 거름을 지난 후보 전부(갈래 · 물음마다 고루 섞은 차례) */
export const candidates = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const br of [0, 1])
      for (const ask of [0, 1, 2])
        for (const m of span(-3, 3))
          for (const n of span(-3, 3))
            for (const a of [-2, -1, 1, 2, 3])
              for (const p of span(-3, 3))
                for (const q of span(-4, 4))
                  for (const s of ask === 2 ? span(-3, 3) : [0]) {
                    const g: Args = [br, ask, m, n, a, p, q, s];
                    if (!bad(...g)) list.push(g);
                  }
    const lane = (br: number, ask: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === br && g[1] === ask),
        `${KEY}:${tag}`,
        30,
      );
    const lanes = [
      lane(0, 0, "v0"),
      lane(1, 2, "e2"),
      lane(1, 1, "e1b"),
      lane(1, 0, "e0"),
      lane(0, 2, "v2"),
      lane(1, 1, "e1"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/**
 * 고르는 모음. 첫 검토(총괄 msg_f5cfd75bc5d0 4): 꼭짓점 꼴로 주고 꼭짓점을 묻던 문항(검토 번호 58)을 전개한 꼴 $y=x^{2}+6x+8$ 로 준다
 * (정답 −4 그대로). 그러면 전개한 꼴이 넷이라 갈래 상한(절반)에 걸리므로, αβ 를 묻던 다른 문항(정답 10 — αβ 가 둘이 된다)을 빼고
 * 꼭짓점 꼴 A + B + C 한 문항(정답 19)을 더했다.
 * 거름이 바뀌면 고르는 차례가 흔들리므로 검토를 지난 네 문항 · 바꾼 한 문항 · 더한 한 문항으로 모음을 묶는다.
 * 새로 고를 때는 `candidates`.
 */
let picked: Args[] | undefined;
export const all = () => (picked ??= PINNED.filter((g) => !bad(...g)));
const PINNED: Args[] = [
  [0, 0, 3, 2, 3, -1, 3, 0],
  [1, 2, 1, 3, 1, 2, 4, -1],
  [1, 1, -1, 2, 1, -3, -1, 0],
  [1, 0, 2, 3, 2, 2, 4, 0],
  [0, 2, 1, 2, 1, -3, 3, 2],
  [0, 0, -3, 3, 3, 2, 4, 0],
];

/** a(x − P)² + Q 의 글 */
function vertexRhs(a: number, P: number, Q: number) {
  const lead = a === 1 ? "" : a === -1 ? "-" : `${a}`;
  return `${lead}(${minusText("x", P)})^{2}${Q > 0 ? `+${Q}` : Q}`;
}
/** x 대신 x − m 을 넣은 a{(x − m) − p}² + q 의 글 */
function substRhs(a: number, p: number, q: number, m: number) {
  const lead = a === 1 ? "" : a === -1 ? "-" : `${a}`;
  return `${lead}\\{(${minusText("x", m)})${p > 0 ? `-${p}` : `+${-p}`}\\}^{2}${q > 0 ? `+${q}` : q}`;
}
const expandedRhs = (a: number, P: number, Q: number) => {
  const [A, B, C] = expand(a, P, Q);
  return poly([
    [A, "x^{2}"],
    [B, "x"],
    [C, ""],
  ]);
};
function slotsOf(...g: Args): string[] {
  const [br, ask, m, n, a, p, q, s] = g;
  const f = `y=${br === 0 ? vertexRhs(a, p, q) : expandedRhs(a, p, q)}`;
  const out = [f, String(m), String(n)];
  if (ask === 2) out.push(`(${s}, k)`);
  return out;
}
const formOf = (ask: number) => ask;

const HEAD =
  "포물선 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 포물선";

export const parabolaMove = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "포물선의 평행이동",
  ability: "calculation",
  plan: "꼭짓점을 읽어 (m, n) 만큼 옮기고 x² 의 계수는 그대로 두어 옮긴 포물선의 식을 쓴다. 식에 x 대신 x − m, y 대신 y − n 을 넣어도 같은 식이 된다.",
  why: "평행이동은 도형의 모양을 바꾸지 않는다 — 포물선의 폭과 방향을 정하는 x² 의 계수는 그대로이고 꼭짓점만 옮겨진다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: [
    `${HEAD}의 방정식이 $y=Ax^{2}+Bx+C$일 때, 상수 $A$, $B$, $C$에 대하여 $A+B+C$의 값을 구하시오.`,
    `${HEAD}의 꼭짓점의 좌표가 $(\\alpha, \\beta)$일 때, $\\alpha\\beta$의 값을 구하시오.`,
    `${HEAD}이 점 $@$를 지날 때, 상수 $k$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "옮김 (m, n) 은 −3 ~ 3 이고 0 이 아니다 · x² 의 계수 −2, −1, 1, 2, 3 · 꼭짓점 (p, q) 와 옮긴 꼭짓점은 축 위가 아니다 · 지나는 점의 x좌표는 0 · 1 · p · p + m 이 아니다 · 답은 0 이 아니고 절댓값 60 이하",
    when: "옮기지 않은 값 · 거꾸로 옮긴 값 · x 쪽만 · y 쪽만 옮긴 값 · m, n 을 맞바꾼 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 이차함수의 꼭짓점",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , m, n, aa, p, q] = a;
      return [`h2f18:pb:${moveKey(m, n, [p, q])}|${aa}`];
    },
    count: 6,
    audit(...a) {
      const got = byText(formOf(a[1]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮김)을 빼면 처음 포물선으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, m, n, a, p, q, s] = g;
    const v = solve(...g);
    const { P, Q } = v;
    const steps: string[] = [];
    if (br === 0)
      steps.push(
        `포물선 $y=${vertexRhs(a, p, q)}$의 꼭짓점은 $${pt(p, q)}$이다.`,
      );
    else
      steps.push(
        `$y=${expandedRhs(a, p, q)}$를 완전제곱식으로 고치면 $y=${vertexRhs(a, p, q)}$이므로 꼭짓점은 $${pt(p, q)}$이다.`,
      );
    steps.push(
      `${moveText(m, n)} 평행이동하면 꼭짓점은 $(${plusText(p, m)}, ${plusText(q, n)})$, 곧 $${pt(P, Q)}$로 옮겨지고 $x^{2}$의 계수는 그대로 $${a}$이므로 옮긴 포물선은 $y=${vertexRhs(a, P, Q)}$이다.`,
      `처음 식에 $x$ 대신 $${minusText("x", m)}$, $y$ 대신 $${minusText("y", n)}$를 넣은 $${minusText("y", n)}=${substRhs(a, p, q, m)}$를 정리해도 같은 식이 된다.`,
    );
    if (ask === 0) {
      const [A, B, C] = expand(a, P, Q);
      steps.push(
        `전개하면 $y=${expandedRhs(a, P, Q)}$이므로 $A=${A}$, $B=${B}$, $C=${C}$이고 $A+B+C=${v.value}$이다.`,
      );
    } else if (ask === 1)
      steps.push(
        `$\\alpha=${P}$, $\\beta=${Q}$이므로 $\\alpha\\beta=${P}\\times ${par(Q)}=${v.value}$이다.`,
      );
    else
      steps.push(
        `$x=${s}$를 넣으면 $k=${a === 1 ? "" : a === -1 ? "-" : `${a}\\times `}${par(s - P)}^{2}${Q > 0 ? `+${Q}` : Q}=${v.value}$이다.`,
      );
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(ask),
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
    return res(num(got.answer), [eq("y", got.moved)]);
  },
});

/** 인쇄된 포물선 · 옮김 · 점으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const [l, r, ...rest] = slots[0]!.trim().split("=");
  need(l === "y" && !!r && !rest.length, "포물선을 읽을 수 없습니다.");
  const S = E(r!);
  const a = int(coef(S, "x", 2));
  const b = int(coef(S, "x", 1));
  const c = int(coef(S, "x", 0));
  need(a !== 0, "이차함수가 아닙니다.");
  const [m, n] = [Number(slots[1]), Number(slots[2])];
  need(Number.isInteger(m) && Number.isInteger(n), "옮김을 읽을 수 없습니다.");
  // 꼭짓점 (p, q) 를 읽어 옮긴다
  const p = -b / (2 * a);
  const q = c - a * p * p;
  const [P, Q] = [p + m, q + n];
  const [A, B, C] = expand(a, P, Q);
  let answer: number;
  if (form === 0) answer = A + B + C;
  else if (form === 1) answer = P * Q;
  else {
    const mm = /^\((-?\d+), k\)$/.exec(slots[3]!.trim());
    need(!!mm, "점을 읽을 수 없습니다.");
    answer = a * (Number(mm![1]) - P) ** 2 + Q;
  }
  return { answer, moved: cpoly([A, B, C]) };
}
