import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_RATIONAL_CONSTRUCTIONS = [
  construction({
    key: "distinct-negative-nonintegers-from-signed-cards",
    title: "양수와 음수 카드로 만든 서로 다른 음의 비정수",
    grade: "중1",
    section: "정수와 유리수",
    difficulty: "심화중",
    basis:
      "서로 다른 부호의 카드 위치를 바꾸어 생기는 분수를 비교하고 정수와 중복값을 제외한다.",
    stem: "수 카드 네 장에 $-6,-4,2,3$이 하나씩 적혀 있다. 서로 다른 두 장을 골라 한 수를 분자로, 나머지 수를 분모로 한다. 만들 수 있는 음의 유리수 중 정수가 아닌 것은 서로 다른 값으로 몇 개인가?",
    answer: 4,
    distractors: [2, 3, 5, 8],
    solution:
      "분자가 음수이면 $-6/2,-6/3,-4/2,-4/3$이고 이 중 $-4/3$만 정수가 아니다. 분모가 음수이면 $2/(-6),2/(-4),3/(-6),3/(-4)$이고, 이는 $-1/3,-1/2,-1/2,-3/4$이다. 중복을 빼면 모두 $4$개이다.",
    solve(stem) {
      const cards = readNumbers(stem, /\$(-\d+),(-\d+),(\d+),(\d+)\$이 하나씩/);
      const results = new Set<number>();
      for (const top of cards)
        for (const bottom of cards) {
          if (top * bottom < 0 && top % bottom !== 0) results.add(top / bottom);
        }
      return results.size;
    },
  }),
  construction({
    key: "rewrite-a-negative-fraction-until-a-shift-makes-it-an-integer",
    title: "분자와 분모를 바꾸면 양의 정수가 되는 음의 분수",
    grade: "중1",
    section: "정수와 유리수",
    difficulty: "심화중",
    basis:
      "같은 음의 유리수를 나타내는 모든 분수의 꼴을 정하고, 수를 바꾼 뒤 분모와 몫에 주어진 조건을 적용한다.",
    stem: "정수 $a$와 자연수 $b$에 대해 $\\dfrac ab=-\\dfrac38$이다. 분자에 $22$를 더하고 분모에서 $8$을 뺀 뒤 분모가 자연수이고 분수가 양의 정수가 되었다. 처음 분모 $b$는?",
    answer: 16,
    distractors: [8, 24, 32, 40],
    solution:
      "$a=-3k,b=8k$로 두면 새 분수는 $(22-3k)/(8k-8)$이다. 분모가 자연수이므로 $k\\ge2$이다. $k=2$이면 새 분수는 $16/8=2$이다. $k\\ge3$이면 분자는 $13$ 이하이고 분모는 $16$ 이상이라 양의 정수가 될 수 없다. 처음 분모는 $8\\times2=16$이다.",
    solve(stem) {
      const [p, q, added, removed] = readNumbers(
        stem,
        /-\\dfrac(\d)(\d)\$.*분자에 \$(\d+)\$를.*분모에서 \$(\d+)\$/,
      );
      const answers = [];
      for (let bottom = removed + 1; p * bottom < q * added; bottom++) {
        if ((p * bottom) % q !== 0) continue;
        const top = added - (p * bottom) / q;
        if (top % (bottom - removed) === 0) answers.push(bottom);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "common-translation-to-a-specific-integer-sign-census",
    title: "같은 수를 더해 음의 정수 세 개 만들기",
    grade: "중1",
    section: "정수와 유리수",
    difficulty: "심화중",
    basis:
      "다섯 유리수의 간격이 일정하므로 정수가 되는 공통 옮김을 두 가지로 좁히고 음수·영·양수 개수를 센다.",
    stem: "다섯 수 $-\\dfrac73,-\\dfrac43,-\\dfrac13,\\dfrac23,\\dfrac53$에 각각 같은 수 $t$를 더한다. $-1\\le t\\le 1$이고, 더한 결과 중 세 개는 음의 정수, 하나는 $0$, 하나는 양의 정수이다. $3t$는?",
    answer: -2,
    distractors: [-3, -1, 1, 2],
    solution:
      "다섯 수는 차례로 $1$씩 커진다. $-1\\le t\\le 1$에서 모두 정수가 되려면 $t=-2/3$ 또는 $t=1/3$이다. 앞의 경우는 $-3,-2,-1,0,1$, 뒤의 경우는 $-2,-1,0,1,2$가 된다. 음의 정수가 세 개인 것은 앞의 경우이므로 $3t=-2$이다.",
    solve(stem) {
      const re = /(-?)\\dfrac(\d)(\d)/g;
      const numerators = [...stem.matchAll(re)].map(
        ([, sign, top, bottom]) => (Number(sign + top) * 3) / Number(bottom),
      );
      if (numerators.length !== 5) return NaN;
      const [low, high, scale] = readNumbers(
        stem,
        /(-\d+)\\le t\\le (\d+)\$.*\$(\d+)t\$는/,
      );
      const answers = numerators
        .map((n) => -n)
        .filter((shift) => {
          const translated = numerators.map((n) => n + shift);
          return (
            low * 3 <= shift &&
            shift <= high * 3 &&
            translated.every((n) => n % 3 === 0) &&
            translated.filter((n) => n < 0).length === 3 &&
            translated.filter((n) => n > 0).length === 1
          );
        });
      return answers.length === 1 ? (answers[0] * scale) / 3 : NaN;
    },
  }),
  construction({
    key: "opposed-nearer-point-conditions-with-two-midpoints",
    title: "서로 다른 두 중점 경계에서 두 거리 조건 맞추기",
    grade: "중1",
    section: "수의 대소관계",
    difficulty: "심화상",
    basis:
      "두 점에서 더 가까운 쪽을 각 중점으로 구별하고, 같아지는 거리의 포함 여부를 따로 적용한다.",
    stem: "정수 $n$에 대해 수직선 위의 점 $x=\\dfrac n6$을 생각한다. $x$는 $-\\dfrac52$에 $\\dfrac12$보다 더 가깝고, $1$까지의 거리는 $-5$까지의 거리보다 크지 않다. 가능한 $n$을 모두 더하면?",
    answer: -57,
    distractors: [-63, -51, -45, -39],
    solution:
      "$-5/2$와 $1/2$ 사이의 중점은 $-1$이다. $-5/2$에 더 가까우므로 $x<-1$이다. $-5$와 $1$ 사이의 중점은 $-2$이고, $1$까지의 거리가 더 크지 않으므로 $x\\ge-2$이다. 따라서 $-12\\le n<-6$인 정수 $-12$부터 $-7$까지의 합은 $-57$이다.",
    solve(stem) {
      const [scale, a, ad, b, bd, c, d] = readNumbers(
        stem,
        /\\dfrac n(\d).*\$-\\dfrac(\d)(\d)\$에 \$\\dfrac(\d)(\d)\$보다.*\$(\d+)\$까지의 거리는 \$(-\d+)\$까지/,
      );
      let sum = 0;
      for (let n = scale * Math.min(d, -a); n <= scale * Math.max(b, c); n++) {
        if (
          Math.abs(ad * n + a * scale) * bd <
            Math.abs(bd * n - b * scale) * ad &&
          Math.abs(n - c * scale) <= Math.abs(n - d * scale)
        )
          sum += n;
      }
      return sum;
    },
  }),
  construction({
    key: "original-ranks-moving-two-places-after-reciprocation",
    title: "역수로 바꾸기 전후에 두 칸 이동한 수의 원래 순위",
    grade: "중1",
    section: "수의 대소관계",
    difficulty: "심화상",
    basis:
      "음수와 양수의 구간을 나누어 역수를 취하면 각 구간 안에서 순서가 뒤집힘을 적용한다.",
    stem: "서로 다른 유리수 여덟 개를 작은 것부터 순서대로 늘어놓았다. 음수가 $3$개이고 양수가 $5$개이다. 각각을 역수로 바꾼 뒤 다시 작은 것부터 늘어놓았더니 몇 수는 처음과 자리 번호의 차가 정확히 $2$였다. 그런 수의 처음 자리 번호를 모두 더하면? (첫 자리는 $1$번이다.)",
    answer: 16,
    distractors: [4, 12, 14, 18],
    solution:
      "역수는 부호가 유지되고 음수끼리, 양수끼리는 크기 순서가 반대로 된다. 음수의 자리 $1,2,3$은 각각 $3,2,1$이 되므로 $1,3$번이 해당한다. 양수의 자리 $4,5,6,7,8$은 $8,7,6,5,4$가 되므로 $5,7$번이 해당한다. 합은 $1+3+5+7=16$이다.",
    solve(stem) {
      const [neg, pos, move] = readNumbers(
        stem,
        /음수가 \$(\d+)\$개이고 양수가 \$(\d+)\$개.*정확히 \$(\d+)\$였다/,
      );
      const values = Array.from({ length: neg + pos }, (_, i) =>
        i < neg ? i - neg : i - neg + 1,
      );
      const rearranged = values
        .map((n, i) => ({ i, reciprocal: 1 / n }))
        .sort((a, b) => a.reciprocal - b.reciprocal);
      return rearranged.reduce(
        (sum, { i }, j) => (Math.abs(i - j) === move ? sum + i + 1 : sum),
        0,
      );
    },
  }),
  construction({
    key: "rank-order-extensions-with-an-adjacent-pair",
    title: "대소 기록과 붙어 있는 두 자리로 가능한 정렬 세기",
    grade: "중1",
    section: "수의 대소관계",
    difficulty: "심화상",
    basis:
      "주어진 부등식을 이어 쓴 뒤, 서로 붙은 두 수를 묶어서 남은 순서의 자유도를 판단한다.",
    stem: "서로 다른 여섯 유리수 $a,b,c,d,e,f$를 작은 수부터 순서대로 적는다. $a<b<f<c$, $d<e$, $b<e$이고, $a,d$의 자리 사이에는 다른 수가 없다. 가장 큰 수가 $c$일 때, 가능한 배열은 몇 개인가?",
    answer: 4,
    distractors: [2, 3, 6, 8],
    solution:
      "$a$가 $b,f,c,e$보다 작으므로 $a,d$는 가장 앞의 두 자리이다. 두 수의 순서는 두 가지이다. 그 뒤에는 $b$가 먼저 나오고, $c$가 마지막이므로 $f,e$의 순서만 두 가지가 가능하다. 따라서 $2\\times2=4$가지이다.",
    solve(stem) {
      if (
        !stem.includes("$a<b<f<c$, $d<e$, $b<e$") ||
        !stem.includes("$a,d$의 자리 사이") ||
        !stem.includes("가장 큰 수가 $c$")
      )
        return NaN;
      const letters = ["a", "b", "c", "d", "e", "f"];
      const orders = (remaining: string[]): string[][] =>
        remaining.length === 0
          ? [[]]
          : remaining.flatMap((letter) =>
              orders(remaining.filter((other) => other !== letter)).map(
                (tail) => [letter, ...tail],
              ),
            );
      return orders(letters).filter((order) => {
        const [a, b, c, d, e, f] = letters.map((letter) =>
          order.indexOf(letter),
        );
        return (
          a < b &&
          b < f &&
          f < c &&
          d < e &&
          b < e &&
          Math.abs(a - d) === 1 &&
          c === letters.length - 1
        );
      }).length;
    },
  }),
];
