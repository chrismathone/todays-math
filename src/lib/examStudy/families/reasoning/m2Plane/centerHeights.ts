import type { ReasoningCase } from "../types";
import {
  circumcenter,
  gcd,
  line,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  recover,
  segment,
  triangle,
  type Balance,
} from "./common";

const [A, B, C, M, O] = [..."ABCMO"].map(point);
const [ab, ac, bc, am, om, oa, ob, oc] = [
  "AB",
  "AC",
  "BC",
  "AM",
  "OM",
  "OA",
  "OB",
  "OC",
].map(segment);
const [abc, abm, obc, obm] = ["ABC", "ABM", "OBC", "OBM"].map(triangle);
const measurements = {
  반지름: ob,
  합: `${ob}+${om}`,
  차: `${oc}-${om}`,
  높이합: `${oa}+${am}`,
};
const prompt = questions(
  ["반지름", "합", "차", "높이합"],
  ["전체", "윗부분", "아랫부분"],
  ["길이"],
  (measure, area) =>
    `$${ab}=${ac}$인 $${abc}$의 외심은 ${O}이고 변 $${bc}$의 중점은 ${M}이다. $${measurements[measure]}=#$이고 $${area === "윗부분" ? abm : abc}$${area === "윗부분" ? "과" : "와"} $${area === "아랫부분" ? obm : obc}$의 넓이의 비는 차례로 $#:#$이다. 가능한 $(${am},${om})$를 모두 구하고 각각 ${O}가 삼각형의 어디에 있는지 설명하시오.`,
);

// AM / OM and a scale for the observed length. k=2 makes one
// construction tangent, while k=1 would collapse the radius to zero.
const observations = [
  [2, 6],
  [4, 2],
  [1, 7],
  [3, 3],
  [1, 4],
  [6, 1],
  [5, 2],
  [2, 9],
  [4, 3],
  [1, 5],
  [3, 2],
  [2, 8],
] as const;
function make(
  [k, scale]: (typeof observations)[number],
  i: number,
): ReasoningCase {
  const { a: kind, b: area, print } = prompt.at(i);
  const numerator = k * (area === "아랫부분" ? 2 : 1),
    denominator = area === "윗부분" ? 2 : 1;
  const divisor = gcd(numerator, denominator),
    p = numerator / divisor,
    q = denominator / divisor;
  const addition = { 반지름: 0, 합: 1, 차: -1, 높이합: k }[kind];
  const lower = k - 1 + addition,
    upper = k + 1 + addition;
  const m = scale * upper * (k > 2 ? lower : 1);
  const data = {
    전체: `두 삼각형은 밑변 $${bc}$가 같다. 두 넓이의 비는 높이의 비와 같으므로 $${am}:${om}=${p}:${q}$이다.`,
    윗부분: `$${segment("BM")}$은 $${bc}$의 절반이므로 높이가 같은 $${abm}$의 넓이는 $${abc}$의 절반이다. 따라서 $${abc}$와 $${obc}$의 넓이의 비는 $(2\\times ${p}):${q}=${2 * p}:${q}$이다. 밑변이 같으므로 높이의 비도 이와 같다.`,
    아랫부분: `$${obm}$과 $${obc}$는 높이가 같고 밑변의 길이의 비가 $1:2$이다. 따라서 $${abc}$와 $${obc}$의 넓이의 비는 $${p}:(2\\times ${q})=${p}:${2 * q}$이다. 밑변이 같으므로 높이의 비도 이와 같다.`,
  };
  const steps: string[] = [],
    answers: string[] = [];
  function build(inside: boolean) {
    const r = inside ? k - 1 : k + 1;
    const position = inside ? "내부" : "외부";
    const order = inside
      ? `${O}가 ${A}와 ${M} 사이에 있으면`
      : `${M}이 ${A}와 ${O} 사이에 있으면`;
    const notation = (c: number) => (c === 0 ? "0" : c === 1 ? "x" : `${c}x`);
    steps.push(
      `${order} $${oa}=${am}${inside ? "-" : "+"}${om}=${notation(k)}${inside ? "-" : "+"}x=${notation(r)}$이다. ${r === 0 ? `반지름이 $0$일 수 없으므로 제외한다.` : r === 1 ? `그러면 $${oa}=${om}$이다. 밑변과 원이 ${M}에서만 만나므로 서로 다른 두 점 ${B}, ${C}가 생기지 않는다.` : `$${r}>1$이므로 $${oa}>${om}$에 맞는다.`}`,
    );
    if (r <= 1) return;
    const coefficient = r + addition,
      d = m / coefficient,
      h = k * d,
      radius = r * d;
    const expression =
      addition === 0
        ? `${notation(r)}=${m}`
        : `${notation(r)}${addition < 0 ? "-" : "+"}${notation(Math.abs(addition))}=${m}$에서 $${notation(coefficient)}=${m}`;
    const extra =
      kind === "반지름"
        ? ""
        : kind === "차"
          ? `-${d}`
          : `+${kind === "합" ? d : h}`;
    steps.push(
      `주어진 길이에 대입하면 $${expression}$이므로 $x=${m}\\div ${coefficient}=${d}$이다. $${am}=${k}\\times ${d}=${h}$, $${oa}=${r}\\times ${d}=${radius}$이다. 실제로 $${measurements[kind]}=${radius}${extra}=${m}$이고 $${radius}>${d}>0$이다.`,
    );
    const upperArea = (area === "윗부분" ? 1 : 2) * h,
      lowerArea = (area === "아랫부분" ? 1 : 2) * d;
    steps.push(
      `$${segment("BM")}$을 한 몫으로 보면 두 밑변은 각각 $${area === "윗부분" ? 1 : 2}$몫, $${area === "아랫부분" ? 1 : 2}$몫이다. 따라서 넓이의 비는 $(${area === "윗부분" ? 1 : 2}\\times ${h}):(${area === "아랫부분" ? 1 : 2}\\times ${d})=${upperArea}:${lowerArea}=${p}:${q}$이다. 이때 ${O}는 삼각형 ${position}에 있다.`,
    );
    answers.push(`${position} $(${h},${d})$`);
  }
  build(true);
  build(false);
  const answer = answers.join(", ");
  const outside = m / upper;
  return {
    parameters: { length: [kind, m], areas: [area, p, q] },
    branch:
      k > 2
        ? "외심이 양쪽 모두 가능"
        : k === 2
          ? "밑변이 한 점에서만 만나는 경우 제외"
          : "반지름이 사라지는 경우 제외",
    content: print(m, p, q),
    answer,
    steps: [
      `넓이의 비를 높이의 비로 바꾼다. 이등변삼각형의 꼭지각의 이등분선은 밑변을 수직이등분하므로 $${am}\\perp ${bc}$이다. 외심은 $${bc}$의 수직이등분선 위에 있으므로 ${A}, ${M}, ${O}는 한 직선 위에 있다.`,
      `${data[area]} $${am}:${om}=${k}:1$이므로 $${om}=x$로 놓으면 $x>0$, $${am}=${k === 1 ? "" : k}x$이다.`,
      `$${oa}=${ob}=${oc}$이다. 직각삼각형 $${obm}$에서 빗변이 다른 변보다 길므로 $${oa}=${ob}>${om}$이다. ${O}가 ${M}에서 보아 ${A} 너머라면 $${om}=${oa}+${am}>${oa}$이므로 불가능하다. ${O}가 ${M}이면 주어진 넓이의 비가 성립하지 않는다.`,
      ...steps,
      `거꾸로 각 후보에 맞게 한 직선에 ${A}, ${M}, ${O}를 놓고 중심이 ${O}, 반지름이 $${oa}$인 원을 그린다. ${M}은 원 안의 점이므로 ${M}에서 직선 $${line("AO")}$에 세운 수선이 원과 두 점에서 만난다. 두 교점 ${B}, ${C}는 대칭이어서 ${M}이 중점이고 $${ab}=${ac}$이다. 세 점이 이 원 위에 있어 ${O}가 외심이다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `수직이등분선에서 두 높이를 찾고 넓이의 비 $${p}:${q}$에서 $${am}:${om}=${k}:1$을 얻었다.`,
        `밑변 $${bc}$에 내린 두 수선의 발이 모두 ${M}임을 설명하고 넓이의 비 $${p}:${q}$에서 밑변의 길이를 비교했다.`,
        `$${segment("BM")}$을 공통 밑변으로 삼아 양쪽 넓이를 각각 한쪽 절반으로 바꾸고 높이의 비 $${k}:1$을 구했다.`,
        `$${am}$ 대신 $${oa}$를 높이로 사용하여 반지름에 넓이의 비 $${p}:${q}$를 적용했다.`,
      ),
      mark(
        `중심에서 밑변까지의 거리가 반지름보다 작아야 함을 보이고 $${measurements[kind]}=${m}$을 각 순서에 적용했다.`,
        `${M}이 두 점 사이일 때 $${oa}=${k + 1}x$임을 밝혔다.`,
        `반지름을 먼저 미지수로 놓고 $${am}$이 반지름과 $${om}$의 합 또는 차임을 이용해 외부에서 $${om}=${outside}$을 얻었다.`,
        `조건 $${measurements[kind]}=${m}$에서 내부와 외부를 구분하지 않고 항상 $${oa}=${k + 1}x$로 처리했다.`,
      ),
      mark(
        `${answer}에 해당하는 원을 그리고 두 교점을 잡아 길이, 넓이, 위치를 모두 검산했다.`,
        `외심이 바깥일 때 $${om}=${outside}$이 반지름보다 작음을 확인했다.`,
        `$${ob}=${oa}$가 되게 ${B}를 잡고 대칭으로 ${C}를 얻어 검산했다. 결과는 ${answer}이다.`,
        `${k > 2 ? `$${om}=${outside}$인 외부 배치가 이등변삼각형을 만들지 못한다고 잘못 판단했다.` : `$${am}=${k === 1 ? "" : k}x$일 때 내부 배치에서 밑변의 두 끝점이 생기는지 확인하지 않았다.`}`,
      ),
    ],
  };
}
export const centerHeights = plane({
  id: "reasoning-m2-plane-center-heights",
  section: circumcenter,
  difficulty: "심화중",
  geometryPoints: "ABCMO",
  title: "밑변의 중점에서 잰 두 길이",
  insight:
    "두 넓이가 가리키는 밑변을 맞춘 뒤 외심의 위치에 따라 높이를 반지름의 합과 차로 나눈다. 밑변과 원이 서로 다른 두 점에서 만나야 한다.",
  cases: observations.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [m, p, q],
    } = prompt.read(content, figure);
    const rows: string[] = [];
    // Solve for radius u and perpendicular distance v directly. On each
    // side of the chord, AM = u + s v; cancel only the common half-base.
    for (const s of [1, -1]) {
      const first = b === "윗부분" ? 1 : 2,
        second = b === "아랫부분" ? 1 : 2;
      const length: Record<typeof a, Balance> = {
        반지름: [1, 0, m],
        합: [1, 1, m],
        차: [1, -1, m],
        높이합: [2, s, m],
      };
      const hit = recover(length[a], [
        first * q,
        s * first * q - second * p,
        0,
      ]);
      if (!hit || hit.u <= hit.v) continue;
      const { u, v, unit } = hit;
      rows.push(
        `${s > 0 ? "내부" : "외부"} $(${ratio(u + s * v, unit)},${ratio(v, unit)})$`,
      );
    }
    possible(rows.length > 0);
    return rows.join(", ");
  },
});
