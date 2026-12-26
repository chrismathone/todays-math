/** 11-4 분모를 없애서 나온 근이 원래 두 식의 공통된 입력이어야 한다. */
import { need, res, eq } from "../../check";
import { spec } from "../../spec";
import { graph, shape, minusText, poly, readGeneral, linear } from "./kit";
type Args = [p: number, q: number, k: number, h: number, j: number, w: number];
const CASES: Args[] = [
  [2, -3, -14, 2, -4, -21],
  [2, 4, 24, 3, 3, 18],
  [-2, 2, -12, -2, 3, -10],
  [-3, 2, 7, 1, -2, 15],
];
const BRANCH = ["두 가로좌표의 합이 0", "두 가로좌표의 합이 0이 아님"] as const;
const COMMON = ["분자가 양수인 교점", "분자가 음수인 교점"] as const;
type Point = [number, number];
const list = (pts: Point[]) => pts.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
function solve(
  p: number,
  q: number,
  k: number,
  h: number,
  j: number,
  w: number,
) {
  const a = q - j,
    b = k - w - a * (p + h),
    c = p * h * a - k * h + w * p;
  const root = Math.sqrt(b * b - 4 * a * c);
  const xs = [(-b - root) / (2 * a), (-b + root) / (2 * a)].sort(
    (x, y) => x - y,
  );
  const points = xs
    .filter((x) => x !== p && x !== h)
    .map((x): Point => [x, q + k / (x - p)]);
  const answer = list(points);
  const mistakes = [
    list(points.map(([x]): Point => [x, q + k / (x + p)])),
    list(points.map(([x]): Point => [x, k / (x - p)])),
    list(points.map(([x]): Point => [x, q - k / (x - p)])),
    list(points.map(([x, y]): Point => [y, x])),
  ];
  const dropped =
    p === h ? list([...points, [p, q]]) : list(points.slice(0, 1));
  return { a, b, c, points, xs, answer, mistakes, dropped };
}
function bad(...g: Args) {
  const [p, q, k, h, j, w] = g;
  const { points, xs, answer, mistakes, dropped } = solve(...g);
  if (
    !p ||
    !h ||
    !k ||
    !w ||
    !q ||
    !j ||
    q === j ||
    xs[0] === xs[1] ||
    !xs.every(Number.isInteger)
  )
    return "근 조건";
  if (
    points.length !== (p === h ? 1 : 2) ||
    points.flat().some((t) => !t || !Number.isInteger(t) || Math.abs(t) > 15)
  )
    return "원래 식 대입";
  if (
    mistakes.includes(answer) ||
    dropped === answer ||
    points.some(([x, y]) => x === y || x === -y)
  )
    return "누락 또는 좌표 오류";
  // 분자끼리만 같다고 놓는 실수는 분모가 다를 때에만 확인한다.
  if (p !== h && points.some(([x]) => (q - j) * x === w - h * j - k + p * q))
    return "두 분자를 같게 놓아도 한 점을 구함";
  return false;
}
const cross = (common: boolean) =>
  spec<Args>({
    key: common ? "shared-denominator" : "shared-points",
    format: "단답형",
    difficulty: common ? "기본" : "응용",
    title: common
      ? "공통 분모가 $0$이 되는 값을 빼고 두 분자가 같은 곳의 좌표 구하기"
      : "두 유리함수의 그래프의 교점과 제외할 근",
    ability: "reasoning",
    plan: common
      ? "공통 분모의 근을 제외하고 두 분자가 같아지는 일차방정식을 푼다."
      : "두 그래프의 같은 가로 좌표에서 두 함숫값을 비교하고 처음 분모가 0이 되는 근을 제외한다.",
    why: common
      ? "공통 분모가 $0$이 되는 값을 제외하고 두 분자가 같은 곳의 좌표를 구한다."
      : "식을 곱하여 얻은 두 근을 처음 분모와 비교하고 남은 근에서 공통인 세로 좌표를 구한다.",
    concepts: [2],
    pre: [],
    bundle: "교점",
    prompt: "두 유리함수 $y=@$, $y=@$의 그래프의 교점의 좌표를 모두 구하시오.",
    args: [],
    more: {
      domain:
        "두 분모는 최고차항의 계수가 1인 일차식이고 분자의 계수와 상수항은 절댓값 24 이하의 정수이다.",
      when: common
        ? "두 분자의 값이 같은 곳에서 공통 분모가 0이 아니다."
        : "분모를 곱하여 서로 다른 두 정수 근이 나오고 그중 공통 정의역에 속하는 값만 대입한다. 좌표 순서를 바꾸거나 남는 분자의 부호를 틀리면 답이 다르다.",
      branch: (common ? COMMON : BRANCH).join(" / "),
      load: common
        ? "공통 분모의 근 · 일차방정식과 대입"
        : "분모의 근 · 이차식과 원래 조건",
      count: 2,
      each: () => CASES.filter(([p, , , h]) => (p === h) === common),
      test: bad,
      twin: (...g) => g.join("|"),
      same: (p, q, k, h, j, w) => [
        shape(k),
        shape(w),
        `h2f11:pair:${Math.abs(p - h)}:${Math.abs(q - j)}:${Math.abs(k / w)}`,
      ],
      drop: (...g) => solve(...g).dropped,
    },
    make(...g) {
      if (bad(...g)) throw Error("교점 조건");
      const [p, q, k, h, j, w] = g;
      const { a, b, c, points, xs, answer } = solve(...g);
      const m = Math.sign(a),
        [u, v] = xs;
      const quadratic = poly([
        [a * m, "x^{2}"],
        [b * m, "x"],
        [c * m, ""],
      ]);
      const left = linear(q, k - p * q),
        right = linear(j, w - h * j);
      const guard = `$x\\ne ${p}$, $x\\ne ${h}$이다.`;
      const use = points
        .map(([x, y]) => `$x=${x}$일 때 $y=${y}$이다.`)
        .join(" ");
      return {
        branch: common
          ? COMMON[q * points[0]![0] + k - p * q > 0 ? 0 : 1]
          : BRANCH[u! + v! === 0 ? 0 : 1],
        slots: [graph(p, q, k), graph(h, j, w)],
        answer,
        steps: common
          ? [
              `공통 분모가 $0$이 되는 $x=${p}$를 제외한다.`,
              `두 분모가 같으므로 $${left}=${right}$에서 $x=${points[0]![0]}$이다.`,
              `이때 $${minusText("x", p)}=${points[0]![0] - p}\\ne 0$이므로 ${use}`,
              `따라서 구하는 좌표는 ${answer}이다.`,
            ]
          : [
              `${guard} 두 함숫값이 같을 때 분모를 곱하면 $(${left})(${minusText("x", h)})=(${right})(${minusText("x", p)})$이다.`,
              `이를 정리하면 $${quadratic}=0$이다. $(${minusText("x", u!)})(${minusText("x", v!)})=0$에서 $x=${u}$ 또는 $x=${v}$이다.`,
              `두 값 모두 두 함수의 정의역에 속한다. ${use}`,
              `따라서 구하는 좌표는 ${answer}이다.`,
            ],
      };
    },
    check(s) {
      const U = readGeneral(s[0]!),
        V = readGeneral(s[1]!);
      const same: Point[] = [];
      // 소거식을 쓰지 않고 인쇄된 두 함수에서 정수 좌표를 직접 찾는다.
      for (let x = -30; x <= 30; x++) {
        if (!(U.c * x + U.d) || !(V.c * x + V.d)) continue;
        for (let y = -30; y <= 30; y++) {
          if (
            (U.c * x + U.d) * y === U.a * x + U.b &&
            (V.c * x + V.d) * y === V.a * x + V.b
          )
            same.push([x, y]);
        }
      }
      need(same.length === (U.d === V.d ? 1 : 2), "좌표 개수");
      return res(
        list(same),
        same.flatMap(([x, y]) => [eq("x", x), eq("y", y)]),
      );
    },
  });
export const sharedPoints = cross(false);
export const sharedDenominator = cross(true);
