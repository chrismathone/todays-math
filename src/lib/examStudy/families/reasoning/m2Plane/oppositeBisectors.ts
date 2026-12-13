import type { ReasoningCase } from "../types";
import {
  angle,
  line,
  mark,
  plane,
  point,
  possible,
  properties,
  questions,
  ratio,
  ray,
  recover,
  roman,
  segment,
  triangle,
  tuples,
  type Balance,
} from "./common";

const [C, D, E, F, M] = [..."CDEFM"].map(point);
const [ab, ad, bc, cd, cf, ce, de, ef, em] = [
  "AB",
  "AD",
  "BC",
  "CD",
  "CF",
  "CE",
  "DE",
  "EF",
  "EM",
].map(segment);
const poly = roman("ABCD");
const sizes = {
  가로: `$${ab}=#$이다`,
  이웃: `$${ad}=#$이다`,
  둘레: "평행사변형의 둘레는 $#$이다",
  남은길이: `$${ce}=#$이다`,
};
const cuts = {
  간격: `$${ef}=#$이다`,
  중점: `선분 $${cd}$의 중점을 ${M}이라 할 때 $${em}=#$이다`,
  겹침: `두 선분 $${de}$, $${cf}$가 겹치는 부분의 길이는 $#$이다`,
};
const prompt = questions(
  ["가로", "이웃", "둘레", "남은길이"],
  ["간격", "중점", "겹침"],
  ["두변"],
  (kind, cut) =>
    `평행사변형 $${poly}$에서 $${angle("DAB")}$와 $${angle("ABC")}$의 이등분선이 직선 $${line("CD")}$와 만나는 점을 각각 ${E}, ${F}라 한다. ${sizes[kind]}. ${cuts[cut]}. 가능한 $(${ab},${ad})$를 모두 구하고, 각 경우에 두 교점의 위치가 조건에 맞는 이유를 설명하시오.`,
);
const records = [
  [18, 6],
  [10, 7],
  [19, 5],
  [8, 8],
  [10, 11],
  [13, 6],
  [54, 9],
  [48, 9],
  [64, 7],
  [6, 14],
  [13, 5],
  [4, 9],
] as const;

function make([n, m]: (typeof records)[number], i: number): ReasoningCase {
  const { a: kind, b: cut, print } = prompt.at(i);
  const overlap = cut === "겹침",
    d = cut === "중점" ? 2 * m : m;
  const steps: string[] = [];
  const hits: [number, number][] = [];
  function test(a: number, b: number, outer = false) {
    if (a <= 0 || b <= 0) {
      const bad = b <= 0 ? b : a;
      steps.push(`$${bad}\\le 0$이므로 변의 길이가 될 수 없다.`);
      return;
    }
    if (overlap && (outer ? b <= a : b > a)) {
      steps.push(
        `$${b}${b > a ? ">" : b === a ? "=" : "<"}${a}$이므로 가정한 위치와 맞지 않는다.`,
      );
      return;
    }
    const position =
      a === b
        ? `$${a}=${b}$이므로 ${E}는 ${C}와, ${F}는 ${D}와 겹친다`
        : a < b
          ? `$${a}<${b}$이므로 ${E}는 ${C} 너머, ${F}는 ${D} 너머에 있다`
          : a > 2 * b
            ? `$2\\times ${b}=${2 * b}<${a}$이므로 ${D}, ${E}, ${F}, ${C} 순서이다`
            : `$${b}<${a}<${2 * b}$이므로 ${D}, ${F}, ${E}, ${C} 순서이다`;
    const distance =
      a > 2 * b
        ? `${a}-2\\times ${b}=${a}-${2 * b}`
        : `2\\times ${b}-${a}=${2 * b}-${a}`;
    const check =
      kind === "가로"
        ? `$${ab}=${a}$`
        : kind === "이웃"
          ? `$${ad}=${b}$`
          : kind === "둘레"
            ? `둘레는 $2(${a}+${b})=2\\times ${a + b}=${n}$`
            : `$${ce}=${Math.max(a, b)}-${Math.min(a, b)}=${n}$`;
    const length = overlap
      ? outer
        ? `두 선분이 모두 $${cd}$를 포함하므로 겹친 길이는 $${a}$`
        : `겹친 길이는 $${distance}=${m}$`
      : `$${ef}=${distance}=${d}$${cut === "중점" ? `이므로 $${em}=${d}\\div 2=${m}$` : ""}`;
    steps.push(
      `$(a,b)=(${a},${b})$일 때 ${position}. 실제로 ${check}이고 ${length}이다.`,
    );
    hits.push([a, b]);
  }
  // The two possible orders along the base give a=2b+d or a=2b-d.
  function linear(add: boolean) {
    const sign = add ? "+" : "-",
      reverse = add ? "-" : "+",
      t = add ? d : -d;
    steps.push(
      overlap
        ? `$b\\le a$이면 양 끝에서 길이 $b$씩 잰 선분이 겹쳐야 한다. 합에서 전체 길이를 빼면 겹친 길이이므로 $2b-a=${d}$, 곧 $a=2b-${d}$이다.`
        : add
          ? `${D}에서 ${C}로 갈 때 ${E}가 ${F}보다 먼저 오면 두 길이 사이에 간격이 남아 $a=2b+${d}$이다.`
          : `반대로 ${F}가 ${E}보다 먼저 오면 $2b-a=${d}$이므로 $a=2b-${d}$이다. 두 점이 선분 밖에 있어도 양 끝을 지나친 길이를 더하면 이 식이 그대로 성립한다.`,
    );
    if (kind === "가로") {
      const b = (n - t) / 2;
      steps.push(
        `$${n}=2b${sign}${d}$이므로 $2b=${n}${reverse}${d}=${2 * b}$이고 $b=${2 * b}\\div 2=${b}$이다.`,
      );
      test(n, b);
    } else if (kind === "이웃") {
      steps.push(
        `$b=${n}$이므로 $a=2\\times ${n}${sign}${d}=${2 * n}${sign}${d}=${2 * n + t}$이다.`,
      );
      test(2 * n + t, n);
    } else if (kind === "둘레") {
      const half = n / 2,
        b = (half - t) / 3;
      steps.push(
        `$a+b=${half}$에 대입하면 $3b${sign}${d}=${half}$이다. $3b=${half}${reverse}${d}=${3 * b}$이므로 $b=${3 * b}\\div 3=${b}$, $a=${half}-${b}=${half - b}$이다.`,
      );
      test(half - b, b);
    } else {
      for (const direction of overlap ? [1] : [1, -1]) {
        const c = direction * n,
          b = c - t;
        const how =
          direction > 0
            ? `${E}가 ${D}와 ${C} 사이에 있으면`
            : `${E}가 ${C} 너머에 있으면`;
        steps.push(
          `${how} $a=b${direction > 0 ? "+" : "-"}${n}$이다. 두 식의 우변이 같으므로 $2b${sign}${d}=b${direction > 0 ? "+" : "-"}${n}$이다. 양변에서 $b$를 빼면 $b=${c}${reverse}${d}=${b}$이다.${b > 0 ? ` 따라서 $a=${b}${direction > 0 ? "+" : "-"}${n}=${b + c}$이다.` : ""}`,
        );
        test(b + c, b);
      }
    }
  }
  if (!overlap) linear(true);
  linear(false);
  if (overlap) {
    steps.push(
      `$b>a$이면 두 선분 모두 밑변 전체를 덮으므로 겹친 길이는 $a=${d}$이다.`,
    );
    if (kind === "가로")
      steps.push(`$${d}\\ne ${n}$이므로 주어진 밑변과 맞지 않는다.`);
    else if (kind === "둘레") {
      steps.push(`$b=${n / 2}-${d}=${n / 2 - d}>${d}$이다.`);
      test(d, n / 2 - d, true);
    } else {
      if (kind === "남은길이")
        steps.push(`${E}가 ${C} 너머에 있으므로 $b=${d}+${n}=${d + n}$이다.`);
      test(d, kind === "이웃" ? n : d + n, true);
    }
  }
  const answer = tuples(hits.sort(([a, b], [c, d]) => a - c || b - d));
  const [u, v] = hits[0];

  return {
    parameters: { side: [kind, n], cut: [cut, m] },
    branch:
      cut === "겹침"
        ? "두 선분이 밑변 전체를 덮는 경우 분리"
        : cut === "간격"
          ? "교점의 두 순서로 나눔"
          : "중점의 양쪽을 대칭으로 복원",
    content: print(n, m),
    answer,
    steps: [
      `$${ab}=${cd}=a$, $${ad}=${bc}=b$로 놓는다. 두 대변이 평행하고 두 이등분선은 안쪽으로 뻗으므로 ${E}는 반직선 $${ray("DC")}$ 위에, ${F}는 반직선 $${ray("CD")}$ 위에 있다.`,
      `이등분선이므로 $${angle("DAE")}=${angle("EAB")}$이고 엇각이므로 $${angle("EAB")}=${angle("AED")}$이다. 따라서 $${triangle("ADE")}$에서 $${de}=${ad}=b$이다.`,
      `마찬가지로 $${angle("CBF")}=${angle("ABF")}=${angle("BFC")}$이므로 $${triangle("BCF")}$에서 $${cf}=${bc}=b$이다. 양 끝에서 서로를 향해 $b$씩 잰 점이 ${E}, ${F}이다.`,
      ...(cut === "중점"
        ? [
            `밑변의 중점 ${M}에 대하여 점대칭으로 옮기면 ${D}가 ${C}로 가고 길이와 반대 방향이 정해지므로 ${E}가 ${F}로 간다. 따라서 $${ef}=2${em}=2\\times ${m}=${d}$이다.`,
          ]
        : []),
      ...(kind === "둘레"
        ? [
            `평행사변형의 둘레가 $2(a+b)=${n}$이므로 $a+b=${n}\\div 2=${n / 2}$이다.`,
          ]
        : []),
      ...steps,
      `각 짝으로 가로와 세로가 $a$, $b$인 직사각형을 그린다. 양 끝에서 $b$씩 재면 이등변삼각형의 밑각과 평행선의 엇각이 각각 같아 두 직선이 각을 이등분한다. 위의 위치 외에는 다른 순서가 없으므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `이등분된 각과 엇각을 이용해 두 교점이 각각 맞은편 끝점을 향해 같은 길이 $b$만큼 떨어져 있음을 밝혔다.`,
        `$${de}=${ad}$인 이유를 밝혔다.`,
        `${D}에서 $${ad}$만큼 잰 점을 먼저 놓고 밑각을 비교해 이등분선의 교점임을 역으로 증명했다. 첫 후보에서는 $${de}=${v}$이다.`,
        `$${de}=${v}$와 $${ce}$를 혼동해 밑변의 반대편에서 길이를 쟀다.`,
      ),
      mark(
        `기록 $${m}$을 ${overlap ? "일부와 전체가 겹치는 경우로" : "교점 순서에 따른 두 식으로"} 나누어 ${answer}을 얻었다.`,
        `$a=${u}$, $b=${v}$에 이르는 한 경우의 방정식을 세웠다.`,
        `밑변 양 끝에서 길이 $b$인 띠를 놓고 남거나 겹치는 길이를 비교했다. 결과는 ${answer}이다.`,
        `밑변 길이 $${u}$보다 긴 선분이 생기는 경우를 확인하지 않고 두 교점이 모두 밑변 안에 있다고 가정했다.`,
      ),
      mark(
        `각 후보에서 두 점의 위치와 주어진 길이를 검산하고 직사각형으로 ${answer}의 각 짝을 만들었다.`,
        `두 길이 $${u}$, $${v}$가 모두 양수임을 확인하고 교점의 위치를 밝혔다.`,
        `두 변을 예각으로 이어 평행사변형을 만들고 이등변삼각형으로 기록 $${n}$을 확인했다.`,
        `$a=${u}$라는 계산만으로 $b=${v}$에 해당하는 교점의 순서까지 맞는다고 결론 내렸다.`,
      ),
    ],
  };
}

export const oppositeBisectors = plane({
  id: "reasoning-m2-plane-opposite-bisectors",
  section: properties,
  difficulty: "심화상",
  geometryPoints: "ABCDEFM",
  title: "이웃한 두 각의 이등분선과 맞은편 직선",
  insight:
    "각의 이등분선이 맞은편 변의 끝을 지나도 이등변삼각형이 생긴다. 두 교점의 앞뒤가 달라지거나 겹친 부분이 밑변 전체가 되는 경우를 모두 조사해야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [n, m],
    } = prompt.read(content, figure);
    // Independent lengths in a parallelogram. The intersection of the
    // two finite segments is clipped at BOTH ends of the common base.
    const extra: Record<typeof a, Balance[]> = {
      가로: [[1, 0, n]],
      이웃: [[0, 1, n]],
      둘레: [[2, 2, n]],
      남은길이: [
        [1, -1, n],
        [-1, 1, n],
      ],
    };
    const gap = b === "중점" ? 2 * m : m;
    const paths: Balance[] =
      b === "겹침"
        ? [
            [-1, 2, m],
            [1, 0, m],
          ]
        : [
            [1, -2, gap],
            [-1, 2, gap],
          ];
    const labels = new Map<string, [number, number]>();
    for (const shape of extra[a])
      for (const path of paths) {
        const hit = recover(shape, path);
        if (!hit) continue;
        const { u, v, unit } = hit;
        const meeting = Math.max(0, Math.min(u, v) - Math.max(0, u - v));
        const separation = Math.abs(v - (u - v));
        if ((b === "겹침" ? meeting : separation) !== gap * unit) continue;
        labels.set(`$(${ratio(u, unit)},${ratio(v, unit)})$`, [
          u / unit,
          v / unit,
        ]);
      }
    possible(labels.size > 0);
    return [...labels]
      .sort(([, a], [, b]) => a[0] - b[0] || a[1] - b[1])
      .map(([label]) => label)
      .join(", ");
  },
});
