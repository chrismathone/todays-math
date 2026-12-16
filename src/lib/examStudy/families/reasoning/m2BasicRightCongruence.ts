import { stableStringify } from "../../identity";
import { angle, roman, segment } from "./challenge/notation";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "직각삼각형의 합동";
const tex = String.raw;
const tri = (name: string) => tex`\triangle ${roman(name)}`;
const line = (name: string) => tex`\overleftrightarrow{${roman(name)}}`;
const [A, B, C, D, H, K, O, P, Q] = Array.from("ABCDHKOPQ", roman);
const [ab, ac, ad, bc, bd, oa, ap, ob, bq, op, oq, ph, qk] = [
  "AB",
  "AC",
  "AD",
  "BC",
  "BD",
  "OA",
  "AP",
  "OB",
  "BQ",
  "OP",
  "OQ",
  "PH",
  "QK",
].map(segment);
const [acb, bda, cab, dba, cba, dab, poh, qok, pho, qko] = [
  "ACB",
  "BDA",
  "CAB",
  "DBA",
  "CBA",
  "DAB",
  "POH",
  "QOK",
  "PHO",
  "QKO",
].map(angle);
const rhs = tex`${tri("ACB")}\equiv${tri("BDA")}`;
const rha = tex`${tri("OHP")}\equiv${tri("OKQ")}`;
const parallel = tex`${ac}\parallel${bd},\quad ${bc}\parallel${ad}`;

function panelFigure(acLength: number, bcLength: number) {
  // A power-of-two factor keeps the layout bounded without rounding the
  // coordinates of either right angle.
  const span = acLength ** 2 + bcLength ** 2;
  let scale = 1;
  while (span * scale > 360) scale /= 2;
  while (span * scale < 160) scale *= 2;
  const left = acLength ** 2 * scale;
  const right = bcLength ** 2 * scale;
  const height = acLength * bcLength * scale;
  const unit = (left + right) / 10;
  return {
    version: 2,
    style: { padding: unit / 2, font_size: unit * 0.8 },
    points: {
      A: [0, 0],
      B: [left + right, 0],
      C: [left, -height],
      D: [right, height],
    },
    labels: {
      A: { text: "A", dx: -unit / 2, dy: 0 },
      B: { text: "B", dx: unit / 2, dy: 0 },
      C: { text: "C", dx: 0, dy: -unit / 2 },
      D: { text: "D", dx: 0, dy: unit / 2 },
    },
    segments: {
      AB: { points: ["A", "B"], dash: "5 4" },
      AC: ["A", "C"],
      BC: ["B", "C"],
      BD: ["B", "D"],
      AD: ["A", "D"],
    },
    angles: {
      rightC: {
        vertex: "C",
        points: ["A", "B"],
        right: true,
        radius: Math.max(2, height / 8),
      },
      rightD: {
        vertex: "D",
        points: ["B", "A"],
        right: true,
        radius: Math.max(2, height / 8),
      },
    },
  };
}

function panelPrompt(acLength: number, bcLength: number) {
  return tex`두 삼각형 $${tri("ACB")}$와 $${tri("BDA")}$의 공통변은 $${ab}$이다. 점 $${C}$와 $${D}$는 직선 $${line("AB")}$의 서로 반대쪽에 있고, $${acb}=${bda}=90^{\circ}$이다. $${ac}=${bd}=${acLength}$, $${bc}=${bcLength}$이다. 두 직각삼각형의 합동 조건을 이용하여 두 삼각형에서 서로 평행한 두 쌍의 변을 찾고, $${ad}$의 길이를 구하시오. 각 변이 평행한 이유도 설명하시오.`;
}

function panelAnswer(length: number) {
  return tex`$${parallel}$이고 $${ad}=${length}$이다.`;
}

function readPanel(content: string) {
  const [, acValue, bcValue] =
    /=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+)\$/.exec(content) ?? [];
  const acLength = Number(acValue);
  const bcLength = Number(bcValue);
  requireCondition(
    acLength > 0 && bcLength > 0 && content === panelPrompt(acLength, bcLength),
  );
  return { acLength, bcLength };
}

const proveParallelPairs: ReasoningFamily = {
  id: "reasoning-m2-basic-right-congruence-shared-hypotenuse-parallel",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  title: "공통 빗변의 양쪽에서 평행한 변을 증명하기",
  insight:
    "서로 반대쪽의 직각삼각형에서 공통 빗변과 한 변으로 합동을 보이고, 같은 대응각이 엇각임을 확인한다.",
  cases: (
    [
      [3, 4],
      [5, 12],
      [8, 15],
      [7, 24],
    ] as const
  ).flatMap(([short, long]) =>
    range(1, 4).flatMap((scale) =>
      (
        [
          [short, long],
          [long, short],
        ] as const
      ).map(([first, second]) => {
        const acLength = first * scale;
        const bcLength = second * scale;
        const answer = panelAnswer(bcLength);
        return {
          parameters: { acLength, bcLength },
          branch:
            acLength < bcLength
              ? "주어진 합동 변이 짧은 직각변"
              : "주어진 합동 변이 긴 직각변",
          content: panelPrompt(acLength, bcLength),
          figureSpec: panelFigure(acLength, bcLength),
          ...response(
            answer,
            tex`점 $${C}$와 $${D}$는 직선 $${line("AB")}$ 위에 있지 않으므로 두 삼각형은 각각 세 꼭짓점이 한 직선 위에 놓이지 않는다.`,
            mark(
              tex`두 직각은 $${acb}$와 $${bda}$이므로 그 맞은편의 $${ab}$가 두 삼각형의 공통 빗변이다. 빗변의 길이가 같고 다른 한 변의 길이도 $${ac}=${bd}$로 같으므로 $\text{RHS}$ 합동에 따라 $${rhs}$이다.`,
              "공통 빗변을 찾았거나, 길이가 같은 두 직각변을 찾아 한 쌍의 대응을 바르게 썼다.",
              "빗변과 같은 직각변을 확인하고 대응 순서가 맞는 합동 관계를 쓰면 된다.",
              "직각과 공통 빗변이 있다는 사실만으로 합동이라고 했다.",
            ),
            mark(
              tex`합동인 두 삼각형의 대응각이 같으므로 $${cab}=${dba}$이고 $${cba}=${dab}$이다. 점 $${C}$와 $${D}$가 직선 $${line("AB")}$의 서로 반대쪽에 있으므로 두 쌍은 각각 직선 $${line("AB")}$가 두 변을 가로질러 만든 엇각이다. 엇각의 크기가 같으면 두 직선이 평행하므로 $${parallel}$이다.`,
              "합동에서 대응각 한 쌍의 크기가 같음을 찾았거나, 평행한 한 쌍을 엇각으로 설명했다.",
              "직선이 평행하다는 성질은 그 직선에 놓인 두 선분의 평행으로 써도 된다.",
              "대응각이 같다는 사실만 쓰고 엇각의 위치를 확인하지 않았다.",
            ),
            tex`대응변 $${bc}$와 $${ad}$의 길이는 같으므로 $${ad}=${bc}=${bcLength}$이다.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const { acLength, bcLength } = readPanel(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(panelFigure(acLength, bcLength)),
    );
    return panelAnswer(bcLength);
  },
  methodEvidence(content) {
    readPanel(content);
    return [
      ["공통 빗변", tex`${ac}=${bd}`, rhs],
      [tex`${cab}=${dba}`, tex`${cba}=${dab}`, "엇각", parallel],
    ];
  },
};

interface RailLengths {
  firstInner: number;
  firstOuter: number;
  secondInner: number;
  secondOuter: number;
  firstHeight: number;
}

function railFigure({ firstInner, firstOuter, secondInner }: RailLengths) {
  const full = firstInner + firstOuter;
  return {
    version: 2,
    style: { padding: 16, font_size: 19 },
    points: {
      O: [0, 0],
      H: [4 * full, 0],
      K: [-4 * full, 0],
      P: [4 * full, -3 * full],
      Q: [-4 * full, 3 * full],
      A: [4 * firstInner, -3 * firstInner],
      B: [-4 * secondInner, 3 * secondInner],
    },
    labels: {
      O: { text: "O", dx: 14, dy: 16 },
      H: { text: "H", dx: 13, dy: 9 },
      K: { text: "K", dx: -13, dy: -9 },
      P: { text: "P", dx: 0, dy: -13 },
      Q: { text: "Q", dx: 0, dy: 13 },
      A: { text: "A", dx: -11, dy: -11 },
      B: { text: "B", dx: 11, dy: 11 },
    },
    segments: {
      PQ: ["P", "Q"],
      HK: ["H", "K"],
      PH: ["P", "H"],
      QK: ["Q", "K"],
    },
    angles: {
      rightH: {
        vertex: "H",
        points: ["P", "O"],
        right: true,
        radius: full / 2,
      },
      rightK: {
        vertex: "K",
        points: ["Q", "O"],
        right: true,
        radius: full / 2,
      },
    },
  };
}

function railPrompt({
  firstInner,
  firstOuter,
  secondInner,
  secondOuter,
  firstHeight,
}: RailLengths) {
  return tex`두 직선 $${line("PQ")}$와 $${line("HK")}$가 점 $${O}$에서 만난다. 첫째 직선 위의 점은 $${P},\,\! ${A},\,\! ${O},\,\! ${B},\,\! ${Q}$의 순서로, 둘째 직선 위의 점은 $${K},\,\! ${O},\,\! ${H}$의 순서로 놓여 있다. $${H}$와 $${K}$는 각각 $${P}$와 $${Q}$에서 직선 $${line("HK")}$에 내린 수선의 발이다. $${oa}=${firstInner}$, $${ap}=${firstOuter}$, $${ob}=${secondInner}$, $${bq}=${secondOuter}$이고 $${ph}=${firstHeight}$이다. 두 직각삼각형의 합동 조건을 이용하여 점 $${P}$와 $${Q}$에서 직선 $${line("HK")}$까지의 거리의 합을 구하시오.`;
}

function railAnswer(height: number) {
  return tex`두 거리의 합은 $${ph}+${qk}=${height}+${height}=${2 * height}$이다.`;
}

function readRails(content: string): RailLengths {
  const [, a, p, b, q, height] =
    /\{OA\}\}=(\d+)\$.+\{AP\}\}=(\d+)\$.+\{OB\}\}=(\d+)\$.+\{BQ\}\}=(\d+)\$.+\{PH\}\}=(\d+)\$/.exec(
      content,
    ) ?? [];
  const lengths = {
    firstInner: Number(a),
    firstOuter: Number(p),
    secondInner: Number(b),
    secondOuter: Number(q),
    firstHeight: Number(height),
  };
  const full = lengths.firstInner + lengths.firstOuter;
  requireCondition(
    Object.values(lengths).every((length) => length > 0) &&
      full === lengths.secondInner + lengths.secondOuter &&
      lengths.firstHeight * 5 === full * 3 &&
      content === railPrompt(lengths),
  );
  return lengths;
}

const sumPerpendicularDistances: ReasoningFamily = {
  id: "reasoning-m2-basic-right-congruence-vertical-angles-distance-sum",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABHKOPQ",
  title: "나뉜 길이와 맞꼭지각으로 두 수선 길이 구하기",
  insight:
    "서로 다르게 나뉜 두 빗변의 전체 길이를 구하고 교차점의 맞꼭지각으로 직각삼각형의 합동을 적용한다.",
  cases: range(5, 12).flatMap((scale) =>
    range(0, 3).map((offset) => {
      const lengths = {
        firstInner: 2 * scale - offset,
        firstOuter: 3 * scale + offset,
        secondInner: 3 * scale - offset,
        secondOuter: 2 * scale + offset,
        firstHeight: 3 * scale,
      };
      const full = 5 * scale;
      const answer = railAnswer(lengths.firstHeight);
      return {
        parameters: lengths,
        branch: "빗변의 합성과 맞꼭지각",
        content: railPrompt(lengths),
        figureSpec: railFigure(lengths),
        ...response(
          answer,
          tex`$${H}$와 $${K}$가 수선의 발이므로 $${pho}=${qko}=90^{\circ}$이다. $${P}$와 $${Q}$는 직선 $${line("HK")}$ 밖에 있으므로 두 직각삼각형이 만들어지고, 각 직각의 맞은편인 $${op}$와 $${oq}$가 빗변이다.`,
          mark(
            tex`점의 순서를 따라 길이를 더하면 $${op}=${oa}+${ap}=${lengths.firstInner}+${lengths.firstOuter}=${full}$, $${oq}=${ob}+${bq}=${lengths.secondInner}+${lengths.secondOuter}=${full}$이다. 따라서 두 빗변의 길이가 같다.`,
            "두 빗변을 바르게 찾았거나, 한쪽 빗변을 두 부분의 길이의 합으로 바르게 계산했다.",
            "두 빗변의 합을 각각 계산하고 두 값이 같음을 쓰면 된다.",
            "빗변의 일부 길이만을 비교하고 그 결과를 전체의 길이로 보았다.",
          ),
          mark(
            tex`두 직선이 점 $${O}$에서 만나고 $${poh}$와 $${qok}$는 맞꼭지각이므로 $${poh}=${qok}$이다. 빗변이 같고 한 예각의 크기가 같으므로 $\text{RHA}$ 합동에 따라 $${rha}$이다. 이때 $${P}$와 $${Q}$가 서로 대응하고, 수선의 발 $${H}$와 $${K}$가 서로 대응한다.`,
            tex`점 $${O}$의 두 맞꼭지각을 바르게 찾아 그 크기가 같음을 썼다.`,
            tex`같은 빗변과 맞꼭지각으로 $\text{RHA}$ 합동을 설명하고 꼭짓점의 순서를 맞게 쓰면 된다.`,
            "두 직각의 크기가 같다는 사실을 합동에서 필요한 예각의 조건으로 사용했다.",
          ),
          tex`점과 직선 사이의 거리는 그 점에서 직선에 내린 수선의 길이이다. 합동인 삼각형의 대응변의 길이는 같으므로 $${qk}=${ph}=${lengths.firstHeight}$이다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const lengths = readRails(content);
    requireCondition(
      stableStringify(figure) === stableStringify(railFigure(lengths)),
    );
    return railAnswer(lengths.firstHeight);
  },
  methodEvidence(content) {
    readRails(content);
    return [
      [tex`${op}=${oa}+${ap}`, tex`${oq}=${ob}+${bq}`, "두 빗변의 길이가 같다"],
      ["맞꼭지각", tex`${poh}=${qok}`, rha],
    ];
  },
};

export const m2BasicRightCongruence = [
  proveParallelPairs,
  sumPerpendicularDistances,
];
