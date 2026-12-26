/**
 * 10-15 세 점을 지나는 원의 방정식(과정) (심화중 · 서술형 · 그림 없음). 설계 §3 · 묶음 X.
 *
 * 판단 하나: 일반형 x²+y²+Ax+By+C=0 에 세 점을 넣어 A, B, C 의 연립일차방정식을 세우고 풀어, 표준형으로 바꾸어 중심 · 반지름을 읽는다.
 * 갈래: 한 점이 원점(C=0 이 바로 나온다) / 아님. 묻는 것: 중심 (a, b) · 반지름 r 에 대하여 a+b+r².
 * 총괄 ⑥: 세 점 열쇠를 10-7 · 10-9 와 함께 쓰고 세 점이 한 직선 위에 있지 않음을 본다. 푸는 과정이 있어야 만점 —
 * 점을 넣어 맞는지만 본 답안은 만점이 아니다(채점 기준 1 의 부분 점수).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ② 반지름의 제곱을 반지름으로 봄 ③ 중심을 (−A, −B) 로(절반을 빠뜨림).
 * 검산은 인쇄된 세 점으로 크라메르 공식을 써서 A, B, C 를 정확히 구한다(`cramer`).
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, poly, pt, scrub, standard } from "./kit";
import { collinear, cramer, lattice, triKey } from "./threePoints";

const KEY = "circle-three-points-written";
type Args = [h: number, k: number, r2: number, i: number, j: number, l: number];
const BRANCH = ["한 점이 원점", "원점을 지나지 않음"] as const;

function points(...[h, k, r2, i, j, l]: Args) {
  const L = lattice(h, k, r2);
  return [L[i], L[j], L[l]] as [number, number][];
}

function solve(...a: Args) {
  const [h, k, r2] = a;
  const ps = points(...a);
  const [A, B, C] = [-2 * h, -2 * k, h * h + k * k - r2];
  const answer = h + k + r2;
  const r = Math.sqrt(r2);
  const slips = [
    // ② r² 을 r 로 보아 «r² = r2²»
    h + k + r2 * r2,
    // ③ 중심을 (−A, −B) 로
    2 * h + 2 * k + r2,
  ];
  return { ps, A, B, C, answer, slips, r };
}

function bad(...a: Args): string | false {
  const [h, k, r2, i, j, l] = a;
  const L = lattice(h, k, r2);
  if (!(i < j && j < l && l < L.length)) return "점의 번호가 차례가 아님";
  const s = solve(...a);
  if (collinear(s.ps)) return "세 점이 한 직선 위";
  if (s.ps.flat().some((v) => Math.abs(v) > 8)) return "좌표가 큼";
  if (!h || !k) return "중심이 축 위";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  const [p, q2, w] = s.ps;
  const opp = (u: [number, number], v: [number, number]) =>
    u[0] + v[0] === 2 * h && u[1] + v[1] === 2 * k;
  if (opp(p!, q2!) || opp(p!, w!) || opp(q2!, w!)) return "지름의 양 끝점이 듦";
  return false;
}

const hasOrigin = (a: Args) =>
  solve(...a).ps.some(([x, y]) => x === 0 && y === 0);
const eqOf = ([x, y]: [number, number]) =>
  `${poly([
    [x, "A"],
    [y, "B"],
    [1, "C"],
  ])}=${ft(-(x * x + y * y))}`;

/**
 * 첫 검토(HC20110a)를 지난 조건으로 닫는다 — 차시의 다른 유형을 고쳐도 이 유형의 문항이 다시 뽑히지 않게. 순서는 옛 판이 뽑은 차례.
 */
const REVIEWED: Args[] = [
  [3, -5, 34, 1, 3, 5],
  [3, -1, 29, 0, 2, 4],
  [-1, 2, 5, 0, 4, 5],
  [-4, 1, 25, 2, 4, 10],
  [5, 1, 26, 0, 4, 5],
  [3, 3, 13, 3, 6, 7],
];

export const threeWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "세 점을 지나는 원의 방정식(과정)",
  ability: "calculation",
  plan: "원의 방정식을 x²+y²+Ax+By+C=0 으로 놓고 세 점을 넣어 A, B, C 의 연립일차방정식을 풀고, 표준형으로 바꾸어 중심과 반지름을 읽는다.",
  why: "세 점을 넣으면 A, B, C 에 대한 일차식 셋이 된다 — 두 식씩 빼어 C 를 지우면 A, B 가 나온다.",
  concepts: [3],
  pre: [],
  bundle: "X",
  prompt: `세 점 $\\mathrm{P}(@, @)$, $\\mathrm{Q}(@, @)$, $\\mathrm{R}(@, @)$를 지나는 원의 방정식을 구하고, 이 원의 중심의 좌표를 $(a, b)$, 반지름의 길이를 $r$라 할 때 $a+b+r^{2}$의 값을 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "중심은 축 위에 있지 않은 -5 ~ 5 의 정수 좌표, 반지름의 제곱은 격자점이 여럿인 5 · 10 · 13 · 17 · 20 · 25 · 26 · 29 · 34, 세 점의 좌표는 -8 ~ 8",
    when: "세 점이 한 직선 위에 있지 않고 지름의 양 끝점이 들지 않으며, 반지름의 제곱을 반지름으로 본 값 · 절반을 빠뜨린 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "연립일차방정식(미지수 셋) · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [h, k, r2] = a;
      return [triKey(solve(...a).ps, h, k), circleKey(h, k, r2)];
    },
    count: 6,
    audit(...a) {
      const [h, k, r2] = a;
      const c = cramer(solve(...a).ps);
      return (
        (c.r2 !== r2 || c.A !== -2 * h || c.B !== -2 * k) &&
        "세 점으로 다시 구한 원이 다르다"
      );
    },
    // 묶음의 바탕(조건으로 원을 정함)에서 절반을 빠뜨린 값
    drop: (...a) => `$${ft(solve(...a).slips[1]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, r2] = a;
    const s = solve(...a);
    const [p, q2, w] = s.ps;
    const gen = poly([
      [s.A, "x"],
      [s.B, "y"],
      [s.C, ""],
    ]);
    const genText = `x^{2}+y^{2}${gen.startsWith("-") ? gen : `+${gen}`}=0`;
    return scrub({
      branch: BRANCH[hasOrigin(a) ? 0 : 1],
      slots: s.ps.flat(),
      answer: `$${ft(s.answer)}$`,
      steps: [
        `원의 방정식을 일반형으로 놓고 세 점을 넣어 계수를 구한 뒤, 표준형으로 바꾸어 중심과 반지름을 읽는다.`,
        [
          `원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$으로 놓고 세 점을 넣으면 $${eqOf(p!)}$, $${eqOf(q2!)}$, $${eqOf(w!)}$이다.`,
          `원의 방정식을 놓았으나 세 점을 넣은 식이 틀렸다. 구한 원에 세 점을 넣어 맞는지만 확인한 답안은 이 기준의 점수를 반만 준다.`,
          `중심을 $(a, b)$로 놓고 세 점까지의 거리가 같다는 식 둘을 세워도 된다. 두 선분의 수직이등분선의 방정식을 세워도 된다.`,
          `세 점 가운데 둘만 넣고 나머지 하나를 쓰지 않았다.`,
          undefined,
          { evidence: "세 점을 넣은 일차식 셋" },
        ],
        [
          `${hasOrigin(a) ? `$C=0$을 나머지 두 식에 넣어 풀면` : `두 식씩 빼어 $C$를 지우고 풀면`} $A=${ft(s.A)}$, $B=${ft(s.B)}$, $C=${ft(s.C)}$이므로 구하는 원의 방정식은 $${genText}$이다.`,
          `연립방정식을 세웠으나 계수 셋 가운데 일부를 잘못 구했다.`,
          `두 선분의 수직이등분선의 교점이나 거리가 같다는 식으로 중심을 먼저 구하고, 반지름을 구해 원의 방정식을 표준형으로 써도 된다. 이때 구한 중심과 반지름은 다음 기준에서도 인정한다. 원의 방정식을 쓰지 않은 답안에는 이 기준의 부분 점수만 준다.`,
          `빼는 차례를 잘못 잡아 상수항의 부호가 바뀌었다.`,
          undefined,
          { evidence: "$A$, $B$, $C$의 값" },
        ],
        [
          `$${genText}$을 완전제곱식으로 나타내면 $${standard(h, k, r2)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이의 제곱은 $r^{2}=${r2}$이다.`,
          `표준형으로 바꾸었으나 중심과 반지름 가운데 하나만 바르게 읽었다.`,
          `$r^{2}=\\dfrac{A^{2}+B^{2}}{4}-C$로 구해도 된다.`,
          `중심을 $(${ft(-s.A)}, ${ft(-s.B)})$로 보아 절반을 빠뜨렸다.`,
          undefined,
          { evidence: "중심의 좌표와 반지름의 길이의 제곱" },
        ],
        `따라서 $a+b+r^{2}=${ft(h)}${k < 0 ? "" : "+"}${ft(k)}+${r2}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots) {
    const v = slots.map((x) => Number(x));
    need(
      v.length === 6 && v.every((x) => Number.isInteger(x)),
      "좌표가 아닙니다.",
    );
    const ps: [number, number][] = [
      [v[0]!, v[1]!],
      [v[2]!, v[3]!],
      [v[4]!, v[5]!],
    ];
    need(!collinear(ps), "세 점이 한 직선 위에 있습니다.");
    const c = cramer(ps);
    return res(
      n(-c.A / 2 - c.B / 2 + c.r2),
      ps.map(([x, y]) => n(-(x * x + y * y))),
      [
        { name: "A", value: n(c.A) },
        { name: "B", value: n(c.B) },
        { name: "C", value: n(c.C) },
      ],
      [{ name: "r^{2}", value: n(c.r2) }],
    );
  },
});
