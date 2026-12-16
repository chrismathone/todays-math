import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "수의 대소관계";

function fraction(numerator: number, denominator: number) {
  if (numerator === 0) return "0";
  return tex`${numerator < 0 ? "-" : ""}\dfrac{${Math.abs(numerator)}}{${denominator}}`;
}

export const M1_RATIONAL_ORDER_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "first-stop-before-opposite-and-step",
    title: "부호 바꾸기와 오른쪽 이동의 끝 위치로 첫 위치 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "원점의 반대편으로 옮기면 수의 부호와 두 점의 순서가 바뀐다. 두 조작의 순서에 따른 도착 위치를 구간의 두 경계와 대조해 첫 이동 직후의 위치를 복원한다.",
    make(rng) {
      const denominator = pick(rng, [4, 6, 8, 9, 10, 12]);
      const start = intBetween(rng, 2, 7);
      const step = 2 * start + intBetween(rng, 1, 7);
      const positive = Boolean(intBetween(rng, 0, 1));
      const near = step - start;
      const far = step + start;
      const low = positive ? 0 : -far;
      const high = positive ? far : 0;
      const answer = positive ? -start : near;
      const firstStops = [start, -start, near, far];
      const wrong = firstStops.filter((stop) => stop !== answer);
      const f = (n: number) => fraction(n, denominator);
      return {
        parameters: { denominator, start, step, low, high },
        stem: tex`수직선에서 눈금 한 칸의 길이는 $\dfrac{1}{${denominator}}$이다. 절댓값이 $${f(start)}$인 눈금에서 출발해, 원점을 사이에 두고 원점까지의 거리가 같은 점으로 옮기는 동작과 오른쪽으로 $${step}$칸 옮기는 동작을 각각 한 번씩 한다. 두 동작을 마친 위치의 수는 $${f(low)}$보다 크고 $${f(high)}$보다 작다. 첫 동작을 마친 위치의 수를 분모가 $${denominator}$인 분수로 나타낼 때, 분자는?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, step],
        solution: tex`절댓값은 원점까지의 거리이므로 출발점은 원점에서 왼쪽이나 오른쪽으로 $${start}$칸 떨어져 있다. 각 위치의 수를 분모가 $${denominator}$인 분수로 나타내면, 분자의 절댓값은 원점까지의 칸 수이고 분자의 부호는 원점의 어느 쪽에 있는지를 나타낸다.

원점 반대쪽으로 먼저 옮기면 첫 위치의 분자는 $-${start}$ 또는 $${start}$이다. 그 뒤 오른쪽으로 $${step}$칸 옮기면, 첫 위치가 원점 왼쪽일 때는 $${start}$칸을 가서 원점을 지나고 나머지 $${step}-${start}=${near}$칸만큼 오른쪽으로 간다. 첫 위치가 원점 오른쪽일 때는 원점에서 오른쪽으로 $${start}+${step}=${far}$칸 떨어진 곳에 도착한다. 따라서 이 순서의 도착 위치의 분자는 $${near}$ 또는 $${far}$이다.

오른쪽으로 먼저 옮기면 첫 위치는 앞에서 구한 두 오른쪽 눈금 중 하나이므로 분자는 $${near}$ 또는 $${far}$이다. 그 뒤 원점 반대쪽으로 옮기면 원점까지의 거리는 그대로이고 부호가 바뀌므로 도착 위치의 분자는 $-${near}$ 또는 $-${far}$이다.

같은 분모로 나타냈으므로 도착 위치의 분자는 $${low}$보다 크고 $${high}$보다 작아야 한다. 끝값과 같은 위치는 제외하므로 네 도착 위치 중 $${positive ? near : -near}$만 그 사이에 있다. ${positive ? tex`이 위치에 도착하려면 원점 왼쪽에서 오른쪽으로 $${step}$칸 옮기는 동작이 나중에 와야 한다. 이 동작 직전에는 원점 왼쪽 $${start}$칸에 있으므로 첫 위치의 분자는 $-${start}$이다.` : tex`이 위치에 도착하려면 원점 오른쪽에서 반대쪽으로 옮기는 동작이 나중에 와야 한다. 이 동작 직전에는 원점 오른쪽 $${near}$칸에 있으므로 첫 위치의 분자는 $${near}$이다.`}`,
      };
    },
    solve(stem) {
      const [denominator, start, unit, steps, answerUnit] = readNumbers(
        stem,
        /길이는 \$\\dfrac\{1\}\{(\d+)\}\$.*절댓값이 \$\\dfrac\{(\d+)\}\{(\d+)\}\$.*오른쪽으로 \$(\d+)\$칸.*분모가 \$(\d+)\$/,
      );
      const bounds = stem.match(
        /위치의 수는 \$([^$]+)\$보다 크고 \$([^$]+)\$보다 작다/,
      );
      if (!bounds || denominator !== unit || denominator !== answerUnit)
        return NaN;
      const scaled = (value: string) => {
        if (value === "0") return 0;
        const match = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(value);
        return match && Number(match[3]) === denominator
          ? Number(match[2]) * (match[1] ? -1 : 1)
          : NaN;
      };
      const low = scaled(bounds[1]);
      const high = scaled(bounds[2]);
      const paths = [start, -start].flatMap((p) => [
        [-p, -p + steps],
        [p + steps, -(p + steps)],
      ]);
      const matches = paths.filter(([, end]) => low < end && end < high);
      return matches.length === 1 ? matches[0]![0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "retain-negative-with-increasing-magnitudes",
    title: "수의 순서와 절댓값의 순서가 일치하도록 빼는 최소 카드 수",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "음수끼리 수의 순서와 절댓값의 순서가 반대임을 이용해 남길 음수의 수를 제한한다. 남긴 음수의 절댓값과 비교해 양수를 가장 많이 보존하는 경우를 찾는다.",
    make(rng) {
      const denominator = pick(rng, [6, 8, 9, 10, 12]);
      const small = intBetween(rng, 1, 3);
      const near = small + intBetween(rng, 3, 6);
      const middle = near + intBetween(rng, 3, 5);
      const far = middle + intBetween(rng, 3, 5);
      const between = [near + 1, middle + 1];
      if (intBetween(rng, 0, 1)) between.push(far - 1);
      const above = [far + intBetween(rng, 1, 3)];
      if (intBetween(rng, 0, 1)) above.push(above[0]! + 1);
      const low = Array.from({ length: small }, (_, i) => i + 1);
      const positives = [...low, near, ...between, ...above];
      const cards = [-middle, ...positives, -far, 0, -near];
      const retained = [...between, ...above];
      const rejected = [...low, near];
      const show = (values: number[]) =>
        values.map((value) => fraction(value, denominator)).join(",\\;");
      const answer = 4 + small;
      return {
        parameters: { denominator, cards },
        stem: tex`수 카드에 $${show(cards)}$가 한 장에 하나씩 적혀 있다. 몇 장을 빼고 남은 카드를 적힌 수가 작은 것부터 차례로 놓는다. 서로 이웃한 두 카드에서는 오른쪽 카드의 절댓값이 왼쪽 카드의 절댓값보다 커야 하며, 음수가 적힌 카드를 적어도 한 장 남겨야 한다. 두 조건을 만족시키려면 카드를 최소 몇 장 빼야 하는가?`,
        answer,
        distractors: [3, answer - 1, answer + between.length, cards.length - 1],
        solution: tex`음수는 수가 작을수록 절댓값이 크다. 음수 카드 두 장을 남기면 적힌 수가 작은 카드가 왼쪽에 오지만 절댓값은 왼쪽 카드가 더 크다. 그러므로 음수는 한 장만 남길 수 있다. 그 오른쪽에 오는 $0$은 절댓값이 음수의 절댓값보다 작으므로 뺀다.

남긴 음수의 오른쪽에 오는 양수의 절댓값은 모두 그 음수의 절댓값보다 커야 한다. 음수의 절댓값은 작은 것부터 $${show([near, middle, far])}$이므로 $${fraction(-near, denominator)}$가 적힌 카드를 남길 때 함께 둘 수 있는 양수가 가장 많다. 이를 남기면 $${show(rejected)}$는 절댓값이 더 작거나 같으므로 빼고, $${show(retained)}$는 절댓값이 더 크므로 모두 남긴다. 이 양수들을 작은 수부터 놓으면 절댓값도 차례로 커진다.

따라서 뺄 카드의 최소 개수는 나머지 음수 $2$장, $0$이 적힌 카드 $1$장, 양수 $${rejected.length}$장을 합한 $2+1+${rejected.length}=${answer}$장이다.`,
      };
    },
    solve(stem) {
      const printed = /^수 카드에 \$([^$]+)\$가/.exec(stem)?.[1];
      if (!printed) return NaN;
      const denominator = /\}\{(\d+)\}/.exec(printed)?.[1];
      if (!denominator) return NaN;
      const cards = printed.split(",\\;").map((card) => {
        if (card === "0") return 0;
        const match = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(card);
        if (!match || match[3] !== denominator) return NaN;
        return Number(match[2]) * (match[1] ? -1 : 1);
      });
      if (!cards.every(Number.isFinite)) return NaN;
      const negative = cards.filter((value) => value < 0);
      return Math.min(
        ...negative.map(
          (value) =>
            cards.length - 1 - cards.filter((other) => other > -value).length,
        ),
      );
    },
  }),
];
