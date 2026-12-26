/** 20-8 중점이 축 위에 놓이는 까닭과 수직인 까닭을 분리하여 채점한다. */
import { E, eq, n, need, res } from "../../check";
import { spec, type Marked } from "../../spec";
import { slopeText } from "../HC20116/kit";
import {
  footKey,
  pt,
  poly,
  lineOf,
  readLine,
  readPoint,
  readImage,
  plusText,
  scrub,
} from "./kit";

type Args = [
  form: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  weighted?: boolean,
];
const ITEMS: Args[] = [
  [0, -6, -5, 1, 7, -9],
  [3, -7, -6, 3, 5, 17],
  [1, -7, -6, 3, 7, 5],
  [2, -1, 4, 4, -5, -17],
  [1, -4, -5, 1, 6, -3, true],
  [3, 3, -6, 2, 7, -17],
];
const BRANCH = ["대칭점", "축과 대칭점의 두 상수"] as const;
const lhs = (a: number, b: number, c = 0) =>
  poly([
    [a, "a"],
    [b, "b"],
    [c, ""],
  ]);
const one = (a: number, b: number) =>
  poly([
    [a, "a"],
    [b, ""],
  ]);

function solve(
  f: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  weighted = false,
) {
  const norm = d * d + e * e;
  const jump = (-2 * (d * x + e * y + c)) / norm;
  const u = x + d * jump,
    v = y + e * jump;
  const alongY = f % 2 === 1;
  const [w, t, l, s, r] = alongY ? [v, u, y, x, e] : [u, v, x, y, d];
  const answer = f < 2 ? (weighted ? u + 2 * v : u - v) : w + c;
  const want = (a: number, b: number) =>
    f >= 2 ? (alongY ? b : a) : weighted ? a + 2 * b : a - b;
  const signed = d * x + e * y;
  const slips = [
    want(x, y),
    want(y, x),
    want(-x, -y),
    want(-y, -x),
    want(-x, y),
    want(x, -y),
    want(v, u),
    want((x + u) / 2, (y + v) / 2),
    want(-u, -v),
  ];
  function pair(A: number, B: number, C: number) {
    const scale = (2 * (A * x + B * y + C)) / (A * A + B * B);
    return want(x - scale * A, y - scale * B);
  }
  if (f < 2)
    slips.push(
      want(x, v),
      want(u, y),
      want(v, u),
      want(x, (y + v) / 2),
      want((x + u) / 2, y),
      pair(d, e, 0),
      pair(d, e, -c),
      pair(d, -e, c),
      pair(e, d, c),
      pair(e, -d, c),
      want(x + 2 * d * jump, y + 2 * e * jump),
      -answer,
      want(u - x, v - y),
    );
  else {
    for (let i = 0; i < slips.length; i++) slips[i] = slips[i]! + c;
    slips.push(
      w + 2 * c,
      w - c,
      w + c / 2,
      w - signed,
      w - d * u - e * v,
      w,
      c,
    );
    for (const [A, B] of [
      [d, -e],
      [e, d],
      [e, -d],
    ] as const) {
      const [a, b] = alongY ? [B, A] : [A, B];
      const wrongW = l + (a * (t - s)) / b;
      const wrongK = -(a * (wrongW + l) + b * (t + s)) / 2;
      slips.push(wrongW + wrongK, wrongW + c, w + wrongK);
    }
  }
  // 중점이 축 위에 있고 두 점의 좌표 차는 수직 조건을 만족한다.
  const r1 =
    f < 2
      ? lhs(d, e, signed + 2 * c)
      : one(r, r * l + (alongY ? d : e) * (s + t)) + "+2k";
  const along = alongY ? e : d;
  const vertical = alongY ? d : e;
  const r2 =
    f < 2
      ? lhs(Math.abs(e), -Math.sign(e) * d, Math.sign(e) * (d * y - e * x))
      : one(
          Math.abs(vertical),
          Math.sign(vertical) * (-vertical * l - along * (t - s)),
        );
  return { u, v, t, w, l, s, r1, r2, answer, slips };
}
function bad(...g: Args) {
  const [f, x, y, d, e, c] = g;
  const { u, v, t, answer, slips } = solve(...g);
  if (!d || !e || !c || Math.abs(d) === Math.abs(e))
    return "직선의 기울기와 절편";
  if (
    ![u, v].every(Number.isInteger) ||
    u === x ||
    v === y ||
    u === -x ||
    v === -y
  )
    return "대칭점 또는 중점";
  const shown = [x, y, d, e, ...(f < 2 ? [c] : [t])];
  if (!answer || shown.map(Math.abs).includes(Math.abs(answer)))
    return "발문에 든 수";
  if (slips.some((t) => Math.abs(t - answer) < 1e-8))
    return "잘못된 풀이로 얻은 답";
  return false;
}
const subject = (d: number, e: number) => lineOf(d, e, 0).replace("=0", "+k=0");
function slots(...g: Args) {
  const [f, x, y, d, e, c] = g;
  if (f < 2) return [pt(x, y), lineOf(d, e, c)];
  const { t } = solve(...g);
  return [pt(x, y), subject(d, e), f === 2 ? `(a, ${t})` : `(${t}, a)`];
}
const clause = "점 $\\mathrm{A}@$를 직선 $@$에 대하여 대칭이동한 점을 ";
const reason =
  "두 점을 잇는 선분의 중점이 주어진 직선 위에 있고 그 선분이 주어진 직선에 수직인 까닭을 밝히고, ";
const seg = "선분 $\\overline{\\mathrm{AB}}$";
export const axisWritten = spec<Args>({
  key: "axis-written",
  format: "서술형",
  difficulty: "기본",
  title: "대칭점과 대칭축의 두 조건 설명",
  ability: "reasoning",
  plan: "대칭축과 선분의 관계에서 중점 조건과 수직 조건을 얻고 두 조건을 연립한다.",
  why: "대칭축이 선분의 수직이등분선이라는 성질에서 두 식이 나오는 까닭을 각각 밝혀야 한다.",
  concepts: [2],
  pre: [],
  bundle: "수선",
  prompt: ["$a-b$", "$a+2b$"]
    .map(
      (Z) =>
        clause +
        `$\\mathrm{B}(a, b)$라 하자. ${reason}${Z}의 값을 구하는 과정을 서술하시오.`,
    )
    .concat([
      clause +
        "$\\mathrm{B}@$라 하자. " +
        reason +
        "두 상수 $a$, $k$에 대하여 $a+k$의 값을 구하는 과정을 서술하시오.",
    ]),
  args: [],
  more: {
    domain:
      "대칭축의 두 일차항 계수는 절댓값 7 이하의 서로소인 정수이다. 처음 점과 대칭점은 좌표의 절댓값이 10 이하인 정수점이다.",
    when: "수선의 발에서 멈추거나 좌표만 맞바꾸거나 기울기의 부호를 잘못 읽거나 수직 대신 평행으로 읽으면 답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "중점과 수직 조건의 이유 · 연립과 검산",
    each: () => ITEMS,
    count: 6,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_, x, y, d, e) => [footKey(d, e)],
    drop: (...g) => `$${solve(...g).slips[7]}$`,
    audit(...g) {
      const t = byText(slots(...g), g[0] < 2 ? Number(!!g[6]) : 2),
        s = solve(...g);
      if (t.answer !== s.answer || t.u !== s.u || t.v !== s.v)
        return "직접 대칭이동한 값과 다르다";
      const [f, x, y, d, e, c] = g;
      const mx = (x + t.u) / 2,
        my = (y + t.v) / 2;
      if (d * mx + e * my + c !== 0 || e * (t.u - x) !== d * (t.v - y))
        return "두 조건";
      if (
        (f < 2
          ? g[6]
            ? mx + 2 * my
            : mx - my
          : t.w - 2 * (d * mx + e * my)) === s.answer
      )
        return "수선의 발이나 상수항에 관한 오류";
      return false;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("풀이 조건을 확인한다.");
    const [f, x, y, d, e, c, weighted] = g;
    const { u, v, w, t, r1, r2, answer } = solve(...g);
    const [h, j] = [(x + u) / 2, (y + v) / 2];

    const coord = (varOrNum: string, base: number) =>
      varOrNum === "a" || varOrNum === "b"
        ? `\\dfrac{${plusText(varOrNum, base)}}{2}`
        : String((Number(varOrNum) + base) / 2);
    const U = f === 3 ? String(t) : "a",
      V = f === 2 ? String(t) : f === 3 ? "a" : "b";
    const mx = coord(U, x),
      my = coord(V, y);
    const axis = f < 2 ? lineOf(d, e, c) : subject(d, e);
    const val =
      f < 2
        ? d * x + e * y + 2 * c
        : f === 2
          ? d * x + e * (t + y)
          : e * y + d * (x + t);
    const wrong1 =
      f < 2 ? lhs(d, e, val - c) : one(f === 2 ? d : e, val) + "+k";

    const err2 =
      f < 2
        ? lhs(d, e, -d * x - e * y)
        : one(
            f === 2 ? d : e,
            f === 2 ? e * (t - y) - d * x : d * (t - x) - e * y,
          );
    const p1: Marked = [
      `주어진 직선은 두 대칭점을 잇는 선분의 수직이등분선이므로 ${seg}의 중점을 지난다. 중점 $\\left(${mx}, ${my}\\right)$의 좌표를 $${axis}$에 넣고 양변에 $2$를 곱하면 $${r1}=0$이다.`,
      "축이 중점을 지나는 까닭과 중점 조건 중 하나만 옳게 보였다.",
      `축 위의 서로 다른 두 점에서 두 끝점까지의 거리가 각각 같음을 보이거나, 수선의 발 $${pt(h, j)}$이 중점임을 보여도 된다. 까닭과 필요한 관계를 모두 보이면 만점이다.`,
      `중점의 좌표에서 분모를 빠뜨려 $${wrong1}=0$을 얻었다.`,
      undefined,
      { evidence: "축이 중점을 지나는 까닭과 필요한 관계" },
    ];
    const p2: Marked = [
      `대칭축은 ${seg}의 수직이등분선이므로 직선 $\\mathrm{AB}$와 수직이다. 기울기가 $${slopeText(-d, e)}$인 대칭축에 수직인 이 직선의 기울기는 $${slopeText(e, d)}$이다. 따라서 $${r2}=0$이다.`,
      "수직인 까닭과 수직 관계 중 하나만 바르게 보였다.",
      `수선이 두 점을 지남을 보이거나 두 등거리 조건으로 수직이등분선임을 밝혀도 된다. 앞의 실수는 다시 깎지 않는다.`,
      `수직을 평행으로 읽어 처음 점을 지나고 대칭축에 평행한 직선의 식 $${err2}=0$을 썼다.`,
      undefined,
      { evidence: "수직인 까닭과 필요한 관계" },
    ];
    const error =
      f < 2
        ? `점 $${pt(h, j)}$를 대칭점으로 보아 답을 $${weighted ? h + 2 * j : h - j}$로 썼다.`
        : `두 좌표의 합을 중점으로 써서 $k=${2 * c}$로 보아 $a+k=${w + 2 * c}$를 얻었다.`;
    const step =
      f < 2
        ? `두 식을 연립하면 $a=${u}$, $b=${v}$이다. 따라서 점 $\\mathrm{B}$의 좌표는 $${pt(u, v)}$이다.`
        : `둘째 식에서 $a=${w}$이다. 이를 첫째 식에 넣으면 $2k=${2 * c}$이므로 $k=${c}$이다.`;
    const p3: Marked = [
      step,
      "방법은 옳으나 필요한 셈에 오류가 있거나 미완성이다. 앞의 오류는 다시 깎지 않는다.",
      `수선의 발이나 거리의 제곱을 써도 된다. 필요한 값을 모두 구하면 만점이다.`,
      error,
      undefined,
      { evidence: "요구한 값을 결정하는 계산" },
    ];
    const end =
      f < 2
        ? `따라서 $${weighted ? "a+2b" : "a-b"}=${answer}$이다.`
        : `따라서 $a+k=${plusText(w, c)}=${answer}$이다.`;
    return scrub({
      branch: BRANCH[f < 2 ? 0 : 1],
      form: f < 2 ? Number(!!g[6]) : 2,
      slots: slots(...g),
      answer: `$${answer}$`,
      steps: [
        "대칭축은 서로 대칭인 두 점을 잇는 선분의 수직이등분선이다.",
        p1,
        p2,
        p3,
        end,
      ],
    });
  },
  check(s, f) {
    const u = byText(s.map(String), f);
    return res(
      n(u.answer),
      [E(u.r1)],
      [E(u.r2)],
      f < 2 ? [eq("a", u.u), eq("b", u.v)] : [eq("a", u.w), eq("k", u.c)],
    );
  },
});
function byText(s: string[], f: number) {
  const [x, y] = readPoint(s[0]!);
  if (f === 2 && s[2]!.trim().endsWith(", a)")) f = 3;
  const [d, e, C] = readLine(f < 2 ? s[1]! : s[1]!.replace("+k=0", "=0"));
  let u: number,
    v: number,
    c = C;
  if (f < 2) [u, v] = readImage([x, y], [d, e, C]);
  else {
    const m = /^\((a|-?\d+), (a|-?\d+)\)$/.exec(s[2]!.trim());
    need(!!m && (m![1] === "a") === (f === 2), "좌표를 다시 읽는다.");
    if (f === 2) {
      v = Number(m![2]);
      u = x + (d * (v - y)) / e;
    } else {
      u = Number(m![1]);
      v = y + (e * (u - x)) / d;
    }
    c = -(d * (x + u) + e * (y + v)) / 2;
    need(
      Number.isFinite(c) && Number.isInteger(c) && u !== x,
      "축을 정할 수 없습니다.",
    );
  }
  const w = f % 2 ? v : u;
  const r1 =
    f < 2
      ? poly([
          [d, "a"],
          [e, "b"],
          [d * x + e * y + 2 * c, ""],
        ])
      : poly([
          [f === 2 ? d : e, "a"],
          [-(f === 2 ? d * u : e * v) - 2 * c, ""],
        ]);
  const r2 =
    f < 2
      ? poly([
          [Math.abs(e), "a"],
          [-Math.sign(e) * d, "b"],
          [Math.sign(e) * (d * y - e * x), ""],
        ])
      : poly([
          [f === 2 ? Math.abs(e) : d, "a"],
          [f === 2 ? -Math.abs(e) * u : -d * v, ""],
        ]);
  return {
    answer: f < 2 ? (f === 0 ? u - v : u + 2 * v) : w + c,
    u,
    v,
    w,
    c,
    r1: f < 2 ? r1 : r1 + "+2k",
    r2,
  };
}
