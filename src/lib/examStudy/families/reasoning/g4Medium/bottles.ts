import { fracLatex } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";
import { pieces } from "./fractionLengths";

type Bottles = readonly [
  fullA: number,
  fullB: number,
  denominator: number,
  whole: number,
  remainder: number,
  clue: "더 많다" | "짝수" | "없음",
  gap: number,
  relation: "작다" | "작거나 같다" | "크다" | "크거나 같다",
];

const batches: readonly Bottles[] = [
  [2, 1, 10, 4, 3, "더 많다", 5, "작다"],
  [1, 3, 11, 5, 3, "더 많다", 4, "작거나 같다"],
  [2, 3, 13, 6, 5, "더 많다", 2, "크다"],
  [3, 1, 12, 5, 5, "더 많다", 3, "크거나 같다"],
  [1, 2, 14, 4, 5, "짝수", 5, "작다"],
  [4, 2, 13, 7, 6, "짝수", 3, "작거나 같다"],
  [2, 1, 12, 4, 5, "짝수", 1, "크다"],
  [1, 3, 14, 5, 7, "짝수", 3, "크거나 같다"],
  [3, 2, 8, 6, 2, "없음", 4, "작다"],
  [2, 4, 9, 7, 2, "없음", 3, "작거나 같다"],
  [1, 2, 13, 4, 6, "없음", 1, "크다"],
  [3, 1, 10, 5, 4, "없음", 2, "크거나 같다"],
];

function bottle([
  fullA,
  fullB,
  denominator,
  whole,
  remainder,
  clue,
  gap,
  relation,
]: Bottles): ReasoningCase {
  const d = denominator;
  const total = whole * d + remainder;
  const scoops = d + remainder;
  const min = remainder + 1,
    max = Math.floor(scoops / 2);
  const order =
    clue === "없음"
      ? ""
      : clue === "짝수"
        ? "가 모둠의 덜 찬 병에 부은 횟수는 짝수이다. "
        : "덜 찬 두 병 중 가 모둠의 병에 주스가 더 많다. ";
  const way =
    clue === "없음"
      ? "두 순서 모두 조사"
      : clue === "짝수"
        ? "가 모둠의 횟수가 짝수"
        : "덜 찬 병에 가 모둠이 더 많이 부음";
  const smaller = relation.startsWith("작");
  const inclusive = relation.includes("같다");
  check(whole === fullA + fullB + 1 && max - min >= 2);
  check(clue !== "짝수" || scoops % 2 === 1);
  const matches: [number, number][] = [];
  const trials: string[] = [];
  const misses: number[] = [];
  const sums: string[] = [];
  for (let low = min; low <= max; low++) {
    const high = scoops - low;
    const diff = high - low;
    const tie = low === high && clue === "더 많다";
    const ok =
      !tie && (diff === gap ? inclusive : smaller ? diff < gap : diff > gap);
    const outcome = tie
      ? "가 모둠의 병에 더 많다는 조건에 맞지 않는다"
      : ok
        ? "조건에 맞는다"
        : "차에 관한 조건에 맞지 않는다";
    const compare =
      diff === 0
        ? "두 양이 서로 같아 차는 $0$ L이다"
        : `차는 $${high}-${low}=${diff}$번 부은 양인 $${pieces(diff, d)}$ L이다`;
    trials.push(
      `한 병에 $${low}$번 부으면 다른 병에는 $${scoops}-${low}=${high}$번 붓게 된다. ${compare}. 따라서 ${outcome}.`,
    );
    if (!ok) {
      if (!tie) misses.push(diff);
      continue;
    }
    if (clue === "없음" || (clue === "짝수" && low % 2 === 0))
      matches.push([low, high]);
    if (
      clue === "더 많다" ||
      (clue === "없음" && low !== high) ||
      (clue === "짝수" && high % 2 === 0)
    )
      matches.push([high, low]);
    sums.push(`$${low}+${high}=${scoops}$`);
  }
  check(misses.length > 0 && sums.length === 2);
  matches.sort(([a], [b]) => a - b);
  const answer = matches
    .map(
      ([a, b]) =>
        `$(${fracLatex(fullA * d + a, d)}, ${fracLatex(fullB * d + b, d)})$`,
    )
    .join(", ");
  const arrange =
    clue === "없음"
      ? "어느 모둠의 병에 더 많이 들었는지는 정해지지 않았다. 횟수가 다르면 서로 바꾸어 놓은 두 경우를 모두 세고, 같으면 한 번만 센다."
      : clue === "짝수"
        ? `조건에 맞는 두 짝에는 짝수와 홀수가 하나씩 있다. 가 모둠의 덜 찬 병에 부은 횟수는 짝수이므로 가 모둠은 ${matches.map(([a]) => `$${a}$번`).join(" 또는 ")}이고 나 모둠은 나머지 홀수만큼 부은 것이다.`
        : "덜 찬 두 병 중 가 모둠의 병에 더 많이 들었으므로 큰 횟수는 가 모둠에, 작은 횟수는 나 모둠에 놓는다.";
  return {
    parameters: {
      fullA,
      fullB,
      denominator,
      whole,
      remainder,
      clue,
      gap,
      relation,
    },
    branch: `${way} 차의 기준값 ${inclusive ? "포함" : "제외"}`,
    content: `주스를 $1$ L짜리 병에 담아 가 모둠은 $${fullA}$병, 나 모둠은 $${fullB}$병을 가득 채웠다. 그 뒤 두 모둠은 각각 빈 병 하나에 주스를 $${pieces(1, d)}$ L씩 몇 번 부었지만 이 두 병은 모두 가득 차지 않았다. 두 모둠의 주스는 모두 $${fracLatex(total, d)}$ L이다.\n\n${order}덜 찬 두 병에 든 주스의 양의 차는 $${pieces(gap, d)}$ L보다 ${relation}. 각 모둠의 전체 주스 양으로 가능한 짝을 L 단위로 (가, 나) 순서에 맞게 모두 구하고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `가득 찬 병만 세면 $${fullA}+${fullB}=${fullA + fullB}$병이다. 그런데 전체 양 $${fracLatex(total, d)}$ L의 자연수 부분은 $${whole}$이다. 덜 찬 두 병의 양을 더하면서 $${whole}-${fullA + fullB}=1$ L가 자연수 부분으로 올라간 것이다.`,
      `$1$ L는 $${pieces(d, d)}$ L이다. 덜 찬 두 병에 합하여 $${pieces(d, d)}+${pieces(remainder, d)}=${pieces(scoops, d)}$ L가 들었으므로 $${pieces(1, d)}$ L씩 모두 $${d}+${remainder}=${scoops}$번 부었다.`,
      `한 병에 $${d}$번 부으면 가득 차므로 많아도 $${d - 1}$번이다. 따라서 적게 부은 쪽도 적어도 $${scoops}-${d - 1}=${min}$번이다. 두 병에 각각 $${max + 1}$번 이상 부으면 모두 $${max + 1}+${max + 1}=${2 * (max + 1)}$번 이상이어서 $${scoops}$번을 넘는다.`,
      `${scoops % 2 === 0 ? "두 횟수가 같은 경우도 포함하여 " : ""}작은 쪽을 $${min}$번부터 $${max}$번까지 한 번씩 늘리며 두 양의 차를 확인한다. $${pieces(gap, d)}$ L는 $${gap}$번 부은 양이다. 차가 꼭 이만큼인 경우는 ${inclusive ? "같아도 된다고 했으므로 포함한다" : "더 " + (smaller ? "작아야" : "커야") + " 하므로 뺀다"}.`,
      ...trials,
      arrange,
      `조건에 맞는 두 가지 횟수의 짝은 합이 각각 ${sums.join(", ")}이다. 분수 부분의 합은 $${pieces(scoops, d)}=1${pieces(remainder, d)}$이므로 자연수 부분은 $${fullA + fullB}+1=${whole}$이 되고 전체는 $${fracLatex(total, d)}$ L로 맞는다.`,
      `가 모둠은 $${fullA}$ L에, 나 모둠은 $${fullB}$ L에 덜 찬 병의 양을 보탠다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가득 찬 병의 수 $${fullA + fullB}$와 합의 자연수 부분 $${whole}$을 비교해 올림을 찾고 덜 찬 두 병에 $${scoops}$번 부었음을 보인다.`,
        `덜 찬 두 병의 양을 합쳐 $1$ L를 채우고도 $${pieces(remainder, d)}$ L가 더 남음을 설명한다.`,
        `전체와 가득 찬 병의 양을 모두 $${pieces(1, d)}$ L씩 세어 $${total}$번 중 $${(fullA + fullB) * d}$번을 빼서 구한다.`,
        `올림을 놓쳐 덜 찬 병에 합하여 $${remainder}$번만 부었다고 본다.`,
      ),
      mark(
        `작은 쪽을 $${min}$번부터 $${max}$번까지 조사하여 차와 모둠 조건에 맞는 $${matches.length}$가지를 빠짐없이 찾는다.`,
        `덜 찬 한 병에는 많아도 $${d - 1}$번까지 부을 수 있음을 이용해 가능한 짝 하나를 찾는다.`,
        `가 모둠의 덜 찬 병에 부은 횟수를 정하고 $${scoops}$번에서 그 횟수를 빼어 나 모둠의 횟수를 구한 뒤 각 조건을 확인한다.`,
        `차가 $${pieces(misses[0], d)}$ L인 경우도 합이 같다는 이유로 넣는다.`,
      ),
    ],
  };
}

export const bottlesFamily = medium({
  id: "reasoning-g4-juice-bottles",
  section: "2-1-3 대분수의 덧셈",
  title: "덜 찬 두 병에서 생긴 올림",
  insight:
    "가득 찬 병의 수와 합의 자연수 부분이 다른 이유를 찾고, 올린 한 병을 다시 같은 크기의 조각으로 바꾸어 가능한 두 양을 가려야 한다.",
  cases: batches.map(bottle),
  solve(content, figure) {
    const [a, b, unit, whole, part, d, order, amount, gapD, relation] = read(
      content,
      /^주스를 \$1\$ L짜리 병에 담아 가 모둠은 \$([1-9])\$병, 나 모둠은 \$([1-9])\$병을 가득 채웠다\. 그 뒤 두 모둠은 각각 빈 병 하나에 주스를 \$\\frac\{1\}\{([1-9]\d?)\}\$ L씩 몇 번 부었지만 이 두 병은 모두 가득 차지 않았다\. 두 모둠의 주스는 모두 \$([1-9]\d?)\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$ L이다\.\n\n(?:(덜 찬 두 병 중 가 모둠의 병에 주스가 더 많다|가 모둠의 덜 찬 병에 부은 횟수는 짝수이다)\. )?덜 찬 두 병에 든 주스의 양의 차는 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$ L보다 (작다|작거나 같다|크다|크거나 같다)\. 각 모둠의 전체 주스 양으로 가능한 짝을 L 단위로 \(가, 나\) 순서에 맞게 모두 구하고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    check(unit === d && d === gapD && +d <= 20 && +part < +d && +amount < +d);
    const answers: string[] = [];
    // Fill each of the two open bottles separately. Compare the combined
    // measured volume directly; no assumption about the number of carries.
    for (let i = 1; i < +d; i++)
      for (let j = 1; j < +d; j++) {
        const left = +a * +d + i,
          right = +b * +d + j;
        if (left + right !== +whole * +d + +part) continue;
        if (order && (order.includes("짝수") ? i % 2 !== 0 : i <= j)) continue;
        const diff = Math.abs(i - j);
        const pass =
          relation === "작다"
            ? diff < +amount
            : relation === "크다"
              ? diff > +amount
              : relation === "작거나 같다"
                ? diff <= +amount
                : diff >= +amount;
        if (pass)
          answers.push(`$(${fracLatex(left, +d)}, ${fracLatex(right, +d)})$`);
      }
    check(answers.length);
    return answers.join(", ");
  },
});
