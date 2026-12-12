import type { ReasoningCase } from "../types";
import {
  angle,
  cyclic,
  fraction,
  line,
  mark,
  point,
  question,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, E] = [..."ABCDE"].map(point);
const [ab, ad, ce, de, bc, ac, ae, cd] = [
  "AB",
  "AD",
  "CE",
  "DE",
  "BC",
  "AC",
  "AE",
  "CD",
].map(segment);
const [edc, abc, dec, acb, adc] = ["EDC", "ABC", "DEC", "ACB", "ADC"].map(
  angle,
);
const prompt = question(
  `사각형 $${roman("ADCB")}$가 $${ab}$를 지름으로 하는 원에 내접한다. $${ad}$를 ${D} 쪽으로 연장한 곳에 점 ${E}가 있고 $${line("CE")}\\perp ${line("AE")}$이다. $${de}=#$, $${ce}=#$이고 $${bc}$와 $${ce}$의 길이의 차는 $#$이다. $${ac}$의 길이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);

const givens = [
  [2, 7, 3],
  [9, 18, 8],
  [3, 9, 4],
  [10, 15, 3],
  [4, 8, 3],
  [36, 48, 3],
  [5, 10, 4],
  [14, 21, 5],
  [4, 12, 5],
  [10, 20, 9],
  [6, 12, 5],
  [18, 27, 7],
  [6, 15, 7],
  [22, 33, 7],
  [8, 16, 7],
  [3, 6, 4],
] as const;

function make([m, n, gap]: (typeof givens)[number]): ReasoningCase {
  const small = n - gap,
    large = n + gap;
  const lo = (n * small) / m,
    hi = (n * large) / m;
  const minimum2 = n * n + m * m;
  const both = lo * lo > minimum2;
  if (small <= 0 || ![lo, hi].every(Number.isInteger) || hi * hi <= minimum2)
    throw new Error("가능한 길이가 없습니다.");
  const kept = both ? [lo, hi] : [hi];
  const answer = kept.map((k) => `$${k}$`).join(", ");
  return {
    parameters: { de: m, ce: n, gap },
    branch: both ? "두 길이 모두 성립" : "점의 순서로 제외",
    content: prompt.print(m, n, gap),
    answer,
    steps: [
      `주어진 길이 $${ce}$와 구하려는 $${ac}$를 각각 한 변으로 하는 삼각형을 비교한다. $${dec}$는 수선을 내려 만든 직각이고, $${acb}$는 지름 $${ab}$를 보는 원주각이므로 직각이다.`,
      `${A}, ${D}, ${E}가 이 순서로 한 직선 위에 있다. $${edc}$는 원에 내접하는 사각형 $${roman("ADCB")}$의 외각이므로 맞은편 내각 $${abc}$와 크기가 같다.`,
      `두 쌍의 각이 각각 같으므로 $\\triangle${roman("DEC")}\\sim\\triangle${roman("BCA")}$이다. ${D}에 ${B}가, ${E}에 ${C}가 대응하므로 $${de}:${bc}=${ce}:${ac}$이다. 따라서 $${m}\\times ${ac}=${n}\\times ${bc}$이다.`,
      `어느 쪽이 더 긴지 주어지지 않았다. $${bc}$는 $${n}-${gap}=${small}$ 또는 $${n}+${gap}=${large}$이다. 두 값은 모두 양수이다.`,
      `앞의 비례식에 차례로 넣으면 $${ac}=${n}\\times ${small}\\div ${m}=${lo}$ 또는 $${ac}=${n}\\times ${large}\\div ${m}=${hi}$이다. 두 길이에서 각각 점의 순서도 맞아야 한다.`,
      `직각삼각형 $${roman("AEC")}$에서 $${ae}^2=${ac}^2-${n}^2=${ac}^2-${n * n}$이다. ${D}가 ${A}와 ${E} 사이에 있으려면 $${ae}>${m}$이어야 한다. 곧 $${ac}^2>${n * n}+${m * m}=${minimum2}$이어야 한다.`,
      `$${lo}^2=${lo * lo}${lo * lo === minimum2 ? "" : `${both ? ">" : "<"}${minimum2}`}$이므로 ${both ? "작은 값도 범위에 든다." : lo * lo === minimum2 ? `${A}가 ${D}와 겹쳐 작은 값은 제외된다.` : lo <= n ? `$${ac}\\le ${ce}$가 되어 직각삼각형조차 생기지 않는다.` : `$${ae}<${de}$가 되어 ${D}가 ${A}와 ${E} 사이에 올 수 없다.`} $${hi}^2=${hi * hi}>${minimum2}$이므로 큰 값은 범위에 든다.`,
      `거꾸로 $${de}=${m}$인 선분을 놓고 ${E}에서 길이 $${n}$인 수선 $${ce}$를 세운다. ${kept.map((k) => `$${ac}=${k}$이면 $${ae}^2=${k * k}-${n * n}=${k * k - n * n}>${m * m}$이다.`).join(" ")} 따라서 ${E}에서 ${D}를 향하는 반직선에 $${ae}$의 길이가 이 양의 제곱근인 점 ${A}를 잡으면 ${D}를 지난다.`,
      `세 점 ${A}, ${D}, ${C}를 지나는 원을 그리고 ${A}를 지나는 지름의 다른 끝을 ${B}라 한다. $${edc}$가 예각이라 $${adc}$는 둔각이다. 따라서 ${D}를 지나지 않는 두 끝점 ${A}, ${C} 사이의 호가 반원보다 길어 그 위에 ${B}가 놓인다. 원 위의 순서가 맞으므로 앞의 닮음이 성립한다.`,
      `${kept
        .map((k) => {
          const value = (k * m) / n;
          return `$${bc}=${m}\\times ${k}\\div ${n}=${value}$이면 길이의 차가 $${Math.max(value, n)}-${Math.min(value, n)}=${gap}$이다.`;
        })
        .join(" ")} 따라서 구하는 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `외각 $${edc}$와 $${abc}$가 같고 나머지 두 각이 직각임을 보인다.`,
        `지름을 보는 $${acb}$가 직각임을 밝힌다.`,
        `$${adc}$와 합이 평각인 두 각을 비교한다.`,
        `$${edc}$가 맞은편 내각과 보각이라고 한다.`,
      ),
      mark(
        `닮음으로 $${m}\\times ${ac}=${n}\\times ${bc}$를 얻고 $${lo}$, $${hi}$를 구한다.`,
        `$${bc}$의 후보 $${small}$, $${large}$를 찾는다.`,
        `$${angle("DCE")}=${angle("BAC")}$로 대응을 정해 두 빗변의 비를 이용한다.`,
        `$${de}$에 대응하는 변을 $${ac}$로 잘못 짝짓는다.`,
      ),
      mark(
        `$${ae}>${m}$에서 제곱의 경계 $${minimum2}$를 구해 두 후보를 판정한다.`,
        `${D}가 ${A}와 ${E} 사이에 있어야 함을 밝힌다.`,
        `$${cd}^2=${minimum2}$를 구해 공통 높이인 두 직각삼각형의 빗변을 비교한다.`,
        `$${ae}=${m}$이면 ${A}와 ${D}가 겹치는데도 허용한다.`,
      ),
      mark(
        `남은 값에서 지름의 다른 끝을 정하고 차가 $${gap}$임을 확인한다.`,
        `$${ac}=${hi}$일 때 $${ae}^2=${hi * hi - n * n}$를 얻는다.`,
        `${D}에서 세운 수선과 ${C}에서 $${ac}$에 세운 수선의 교점을 ${B}로 잡는다.`,
        `지름의 두 끝이 될 수 있는지 확인하지 않고 $${bc}=${large}$만 대입한다.`,
      ),
    ],
  };
}

export const diameterExtension = cyclic({
  id: "reasoning-m3-diameter-extension",
  title: "지름의 한 끝에서 뻗은 변과 두 길이의 차",
  difficulty: "심화중",
  geometryPoints: "ABCDE",
  insight:
    "서로 다른 이유로 생긴 직각을 외각과 연결하고, 길이의 차로 얻은 각 후보가 처음의 점 순서를 보존하는지 판정해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [m, n, gap] = prompt.read(content, figure);
    // Drop CH to BD. Since BC is perpendicular to AC and CH to CE,
    // triangles BCH and ACE are similar, with CH = DE. Search the
    // integer chord lengths permitted by the unsigned gap and check
    // AE² > DE² after clearing denominators without taking a square root.
    const values: string[] = [];
    for (let chord = 1; chord <= n + gap; chord++) {
      if (Math.abs(chord - n) !== gap) continue;
      const aeSquaredTimesM2 = n * n * (chord * chord - m * m);
      if (aeSquaredTimesM2 <= m ** 4) continue;
      values.push(`$${fraction(n * chord, m)}$`);
    }
    if (!values.length) throw new Error("연장선에 점을 놓을 수 없습니다.");
    return values.join(", ");
  },
});
