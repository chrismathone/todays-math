import { gcd } from "@/lib/elementary/math";
import { ratioWork } from "./ratioWork";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, requireResults } from "../upper/shared";

type Stock = [piecesA: number, diceA: number, piecesB: number, diceB: number];
const stocks: Stock[] = [
  [11, 4, 16, 14],
  [6, 17, 9, 8],
  [14, 4, 21, 16],
  [16, 6, 19, 4],
  [15, 10, 5, 14],
  [20, 10, 25, 8],
  [16, 12, 11, 24],
  [5, 11, 20, 24],
  [15, 8, 10, 32],
  [11, 20, 17, 15],
  [6, 14, 9, 26],
  [8, 21, 32, 14],
];

function playBoxes([a, b, c, d]: Stock): ReasoningCase {
  const totalPieces = a + c,
    totalDice = b + d;
  const by = gcd(totalPieces, totalDice);
  const p = totalPieces / by,
    q = totalDice / by;
  const target = q === 1 ? String(p) : `\\frac{${p}}{${q}}`;
  const options = [true, false].map((movingPiece) => {
    const name = movingPiece ? "말" : "주사위",
      fixed = movingPiece ? "주사위" : "말";
    const [m, n, r, s] = movingPiece ? [a, c, b, d] : [b, d, a, c];
    const size = movingPiece ? q : p,
      other = movingPiece ? p : q;
    const premise = `${name}만 옮기면 ${fixed} 수는 가에서 $${r}$개, 나에서 $${s}$개로 그대로이다. 한 묶음에 ${fixed}${movingPiece ? "가" : "이"} $${size}$개씩 있어야 한다.`;
    if (r % size) {
      const floor = Math.floor(r / size),
        rest = r % size;
      return {
        name,
        steps: [
          premise,
          `가의 ${fixed} 수는 $${r}=${size}\\times${floor}+${rest}$이고 $0<${rest}<${size}$이다. $${size}$개씩 묶으면 $${rest}$개가 남으므로 ${name}만 옮겨서는 비례식을 만들 수 없다.`,
        ],
        error: `${fixed} $${r}$개 중 남는 $${rest}$개를 빼고 ${name}만 옮겨도 된다고 본다.`,
      };
    }
    const bundlesA = r / size,
      bundlesB = s / size;
    const left = bundlesA * other,
      right = bundlesB * other;
    const moved = Math.abs(m - left);
    const from = m > left ? "가" : "나",
      to = m > left ? "나" : "가";
    const [before1, before2, after1, after2] =
      m > left ? [m, n, left, right] : [n, m, right, left];
    const [x, y, z, w] = movingPiece
      ? [left, b, right, d]
      : [a, left, c, right];
    const label = `${from}에서 ${to}로 ${name} $${moved}$개, $${x}:${y}=${z}:${w}$`;
    return {
      name,
      label,
      moved,
      steps: [
        premise,
        `묶음 수는 가에서 $${r}\\div${size}=${bundlesA}$, 나에서 $${s}\\div${size}=${bundlesB}$이다. 따라서 ${name} 수는 각각 $${other}\\times${bundlesA}=${left}$개, $${other}\\times${bundlesB}=${right}$개로 정해진다.`,
        `${from}에서 $${before1}-${after1}=${moved}$개를 꺼내 ${to}에 넣으면 $${before2}+${moved}=${after2}$개가 된다. 네 수가 모두 자연수이고 ${ratioWork(x, y)}, ${ratioWork(z, w)}로 두 비율이 같으므로 $${x}:${y}=${z}:${w}$가 성립한다.`,
      ],
      error: `${from}에서 옮긴 ${name} $${moved}$개를 ${to}의 $${before2}$개에 더하지 않아 ${to}의 비가 바뀌지 않는다고 본다.`,
    };
  });
  const good = options.filter((o) => o.label);
  const sample = good[0];
  const answer = good.map((o) => o.label).join(" 또는 ");
  const branch =
    good.length === 2
      ? "어느 종류를 택해도 가능한 경우"
      : good[0].name === "말"
        ? "말만 옮길 수 있는 경우"
        : "주사위만 옮길 수 있는 경우";
  return printed({
    parameters: { piecesA: a, diceA: b, piecesB: c, diceB: d },
    branch,
    content: `놀이 상자 가에는 말 $${a}$개와 주사위 $${b}$개, 나에는 말 $${c}$개와 주사위 $${d}$개가 있다. 한 종류만 골라 그중 몇 개를 한 상자에서 다른 상자로 옮긴다.\n\n옮긴 뒤 각 상자의 말 수와 주사위 수의 비를 가, 나 순으로 등호로 이어 비례식을 만들려고 한다. 옮기는 방향과 종류, 개수, 완성된 비례식을 짝지어 모두 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      `두 비를 등호로 이어 비례식이 되려면 말 수를 주사위 수로 나눈 값이 같아야 한다. 두 비의 비율이 같으면 가장 간단한 자연수의 비도 같으므로 어느 상자에서나 말과 주사위를 같은 구성의 묶음으로 나눌 수 있다.`,
      `두 상자의 묶음을 한데 모아도 한 묶음에 든 말 수와 주사위 수는 변하지 않는다. 옮겨도 전체 말 수는 $${a}+${c}=${totalPieces}$개, 전체 주사위 수는 $${b}+${d}=${totalDice}$개이므로 각각의 상자가 나타내야 하는 비율은 전체의 비율과 같다.`,
      `두 수의 최대공약수는 $${by}$이다. $${totalPieces}\\div${by}=${p}$, $${totalDice}\\div${by}=${q}$이고 $${p}$와 $${q}$의 공약수는 $1$뿐이다. 따라서 한 묶음은 말 $${p}$개와 주사위 $${q}$개이고 비율은 $${p}\\div${q}=${target}$이다.`,
      ...options.flatMap((o) => o.steps),
      `한 종류만 옮기므로 이 밖의 방법은 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 비율이 같으면 전체의 비율과도 같아야 함을 말 $${totalPieces}$개와 주사위 $${totalDice}$개를 같은 묶음으로 나누어 설명한다.`,
        partial: `두 종류의 전체 수 $${totalPieces}$개와 $${totalDice}$개가 변하지 않음을 알아낸다.`,
        alternative: `주사위 한 개에 해당하는 말 수가 두 상자에서 같으면 합쳐도 주사위 한 개당 말 수가 $${target}$임을 설명한다.`,
        error: `가의 처음 비 $${a}:${b}$의 비율이 옮긴 뒤에도 같다고 본다.`,
      },
      {
        full: `주사위 수가 그대로일 때는 $${q}$개씩, 말 수가 그대로일 때는 $${p}$개씩 묶을 수 있는지 따져 두 방법의 가능 여부를 밝힌다.`,
        partial: `${sample.name}만 옮기는 경우를 검토하고 다른 종류를 옮기는 경우를 확인하지 않는다.`,
        alternative: `옮길 종류별로 가에 남을 수 있는 개수를 하나씩 정하고 두 비율을 직접 구하여 같은 경우만 고른다.`,
        error: options[1].error,
      },
      {
        full: `${sample.label}의 경우처럼 가능한 모든 이동에서 양쪽 개수와 나누어 구한 비율 $${target}$을 확인한다.`,
        partial: `옮길 ${sample.name} 수 $${sample.moved}$개를 구하지만 방향이나 비례식을 확인하지 못한다.`,
        alternative: `완성한 비례식에서 이동을 거꾸로 하여 가의 말 $${a}$개와 주사위 $${b}$개, 나의 말 $${c}$개와 주사위 $${d}$개로 돌아가는지 확인한다.`,
        error: options[0].error,
      },
    ],
  });
}

export const playBoxesFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-play-boxes",
  grade: "초6",
  section: "2-4-3 비례식 알아보기",
  difficulty: "심화중",
  title: "두 놀이 상자의 말과 주사위",
  insight:
    "두 상자에서 구한 비율이 같으려면 합쳐서 구한 비율과도 같아야 한다. 그대로인 종류에 따라 묶을 수 있는지를 따져 실제로 성립하는 비례식을 모두 찾아야 한다.",
  cases: stocks.map(playBoxes),
  solve(content, figure) {
    const [a, b, c, d] = readPrompt(
      content,
      /^놀이 상자 가에는 말 \$([1-9]\d?)\$개와 주사위 \$([1-9]\d?)\$개, 나에는 말 \$([1-9]\d?)\$개와 주사위 \$([1-9]\d?)\$개가 있다\. 한 종류만 골라 그중 몇 개를 한 상자에서 다른 상자로 옮긴다\.\n\n옮긴 뒤 각 상자의 말 수와 주사위 수의 비를 가, 나 순으로 등호로 이어 비례식을 만들려고 한다\. 옮기는 방향과 종류, 개수, 완성된 비례식을 짝지어 모두 쓰고 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const outputs: string[] = [];
    for (const item of ["말", "주사위"]) {
      const front = item === "말";
      for (let delta = 1 - (front ? c : d); delta < (front ? a : b); delta++) {
        if (!delta) continue;
        const [x, y, z, w] = front
          ? [a - delta, b, c + delta, d]
          : [a, b - delta, c, d + delta];
        if (x * w === y * z)
          outputs.push(
            `${delta > 0 ? "가에서 나로" : "나에서 가로"} ${item} $${Math.abs(delta)}$개, $${x}:${y}=${z}:${w}$`,
          );
      }
    }
    return requireResults(outputs).join(" 또는 ");
  },
};
