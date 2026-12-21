import { only, requireCondition } from "../foundations/shared";
import {
  add,
  chapterFamily,
  eq,
  equations,
  list,
  m,
  mul,
  quotient,
  range,
  step,
  sub,
  tex,
  times,
  worked,
} from "./shared";

const family = chapterFamily.bind(null, 4);

export const invariantCalculations = [
  family({
    key: "shift-difference",
    title: "뺄셈에서 지켜야 하는 일정한 차",
    difficulty: "심화하",
    insight:
      "빼는 수와 빼어지는 수를 같은 방향으로 같은 만큼 옮겨 두 수의 차를 보존한다.",
    prerequisites: ["e3-1-1-3-c1", "e4-1-1-6-c1"],
    prompt: tex`뺄셈식 세 줄의 답을 모두 같게 하려 한다. 첫 줄은 $@-@$이고 둘째 줄은 $@-\square$이다. 마지막 줄의 빼는 수는 $@$이다. 둘째와 마지막 줄의 뺄셈식을 쓰고, 한쪽 수가 변할 때 다른 수가 어떻게 바뀌어야 하는지 설명하시오.`,
    editions: [
      [63, 27, 68, 34],
      [72, 35, 65, 43],
      [58, 23, 66, 18],
      [81, 46, 93, 37],
    ],
    derive([a, b, c, d]) {
      const gap = a - b;
      const second = c - gap;
      const third = d + gap;
      requireCondition(gap > 0 && second > 0 && a !== c && b !== d);
      return worked(
        equations([`${c}-${second}=${gap}`, `${third}-${d}=${gap}`]),
        step(
          `첫 줄의 차는 ${sub(a, b)}이다. 두 수를 함께 같은 만큼 늘리거나 줄이면 수직선에서 같은 방향으로 옮겨 두 수 사이 간격이 그대로 남는다.`,
          "첫 뺄셈의 차를 맞게 구했다.",
          "뺄셈에서 빼고 남는 수를 일정하게 유지한다는 말로 설명할 수 있다.",
          "덧셈의 합처럼 한 수를 늘리면 다른 수를 줄여야 한다고 본다.",
          m(gap),
        ),
        step(
          `둘째 줄의 빼어지는 수 ${m(c)}는 처음보다 ${m(Math.abs(c - a))}만큼 ${c > a ? "컸다" : "작았다"}. 빼는 수도 같은 방향으로 바꾸면 ${c > a ? add(b, c - a) : sub(b, a - c)}이므로 뺄셈식은 ${sub(c, second)}이다.`,
          "빼는 수를 처음과 같은 방향으로 바꾸어야 한다고 썼다.",
          "둘째 줄에서 빼어지는 수와 차를 알고 있으므로 두 수를 빼서 미지의 빼는 수를 찾아도 된다.",
          "둘째 줄 두 수를 반대 방향으로 바꾼다.",
          sub(c, second),
        ),
        step(
          `마지막 줄의 빼는 수가 ${m(d)}이므로 차 ${m(gap)}를 더해 빼어지는 수 ${add(d, gap)}를 구한다. 확인하면 ${sub(third, d)}로 두 줄 모두 처음 차와 같다.`,
          "마지막 줄의 빼어지는 수를 맞게 구했으나 식으로 확인하지 않았다.",
          "처음 줄의 빼는 수가 바뀐 양만큼 처음 빼어지는 수도 옮기면 된다.",
          "마지막 줄의 빼는 수에서 차를 더 빼서 첫 수를 정한다.",
          sub(third, d),
        ),
      );
    },
  }),
  family({
    key: "double-halve-product",
    title: "곱을 유지하며 더는 바꾸지 못하는 식",
    difficulty: "심화하",
    insight:
      "한쪽을 두 배, 다른 쪽을 반으로 줄이는 바꿈이 곱을 보존하는 이유와 바꿈이 끊기는 때를 구별한다.",
    prerequisites: ["e3-1-3-2-c1", "e3-2-2-3-c2"],
    prompt: tex`첫 식 $@\times@$에서 왼쪽 수를 두 배로 하고 오른쪽 수를 반으로 줄이는 일을 되풀이한다. 오른쪽 수를 자연수로 반으로 줄일 수 없게 되면 멈춘다. 마지막 식을 쓰고, 곱이 처음과 같은 까닭과 더는 바꿀 수 없는 까닭을 설명하시오.`,
    editions: [
      [3, 20],
      [5, 24],
      [7, 18],
      [4, 48],
    ],
    derive([first, second]) {
      const total = first * second;
      const rows: [number, number][] = [[first, second]];
      let a = first,
        b = second;
      while (b % 2 === 0) {
        a *= 2;
        b /= 2;
        rows.push([a, b]);
      }
      requireCondition(first > 0 && second > 0 && rows.length > 1);
      return worked(
        times(a, b),
        step(
          `${m(first)}개씩 ${m(second)}묶음에서 이웃한 두 묶음을 한 묶음으로 합친다고 생각할 수 있다. 한 묶음은 두 배가 되고 묶음 수는 반으로 줄지만 전체는 ${times(first, second)}개 그대로이다.`,
          "묶음의 크기와 묶음 수 중 하나가 어떻게 바뀌는지 설명했다.",
          "짝을 지어 다시 묶는 그림으로 같은 전체임을 보일 수 있다.",
          "한 수만 두 배로 하여도 곱이 일정하다고 본다.",
          m(total),
          "반",
        ),
        step(
          `두 수를 차례로 바꿔 만든 식은 ${rows
            .slice(1)
            .map(([x, y]) => times(x, y))
            .join(
              ", ",
            )}이다. 각 바꿈에서 두 묶음을 하나로 만들었으므로 모든 곱이 처음과 같다.`,
          "곱을 보존하는 바꿈을 한 번 이상 맞게 썼다.",
          "오른쪽 수를 먼저 계속 반씩 줄인 뒤 같은 횟수만큼 왼쪽 수를 두 배로 할 수 있다.",
          "두 수를 같은 방향으로 바꾼다.",
          times(a, b),
        ),
        step(
          `오른쪽 수 ${m(b)}는 두 개씩 나누면 하나가 남는다. 두 묶음에 남김없이 똑같이 나눌 수 없으므로 마지막 식은 ${times(a, b)}이다.`,
          "마지막 오른쪽 수 또는 멈추는 이유를 맞게 밝혔다.",
          "오른쪽이 홀수가 되는 처음 식을 찾으면 된다.",
          "오른쪽 수가 반드시 하나가 될 때까지 계속할 수 있다고 본다.",
          m(b),
          times(a, b),
        ),
      );
    },
  }),
  family({
    key: "pair-outside-in",
    title: "양 끝의 합을 이용해 계산하는 한 줄",
    difficulty: "심화중",
    insight:
      "같은 차로 늘어나는 수를 양 끝부터 짝지어 일정한 합을 만들고, 가운데 남는 수까지 처리한다.",
    prerequisites: ["e4-1-1-6-c1", "e3-1-1-2-c2"],
    prompt:
      "번호판의 첫 수는 $@$, 마지막 수는 $@$이다. 이웃한 수의 차는 언제나 $@$이고 왼쪽부터 커진다. 처음과 끝부터 안쪽으로 두 수씩 짝지어 보면서 번호판의 수를 모두 더한 값을 구하시오. 한 짝의 합이 일정한 이유와 짝을 짓지 못한 수가 있다면 어떻게 처리했는지 쓰시오.",
    editions: [
      [11, 35, 4],
      [14, 42, 4],
      [12, 40, 7],
      [17, 59, 6],
    ],
    derive([first, last, gap]) {
      const length = (last - first) / gap + 1;
      const pairs = Math.floor(length / 2);
      const pair = first + last;
      const middle = first + pairs * gap;
      const middleExists = length % 2 === 1;
      const result = pair * pairs + (middleExists ? middle : 0);
      requireCondition(gap > 0 && Number.isInteger(length) && length >= 5);
      return worked(
        `${m(result)}`,
        step(
          `처음과 끝의 합은 ${add(first, last)}이다. 다음 짝으로 갈 때 왼쪽 수에 ${m(gap)}을 더하고 오른쪽 수에서 ${m(gap)}을 빼므로 모든 짝의 합이 ${m(pair)}로 같다.`,
          "첫 합을 구했거나 더한 만큼 뺀다고 설명했다.",
          "양 끝에서 만든 두 짝 이상의 합을 실제 식으로 비교할 수 있다.",
          "왼쪽에서부터 이웃한 두 수의 합도 모두 일정하다고 본다.",
          m(pair),
        ),
        step(
          `처음에서 끝까지 차가 ${sub(last, first)}이므로 ${quotient(last - first, gap)}번 건너간다. 수의 개수는 출발 칸까지 넣어 ${add(length - 1, 1)}개이다. 따라서 ${m(pairs)}짝을 만들고 ${middleExists ? `가운데 ${eq(`${first}+${mul(pairs, gap)}`, middle)} 하나가 남는다.` : "모두 짝을 짓는다."}`,
          "수의 개수 또는 짝의 개수를 맞게 구했다.",
          "번호를 모두 나열한 뒤 양 끝에서 짝을 표시해도 된다.",
          "이동한 횟수를 전체 수의 개수로 센다.",
          m(length),
          m(pairs),
        ),
        step(
          `짝을 이룬 수들의 합은 ${times(pair, pairs)}이다. ${middleExists ? `짝 없는 가운데 수를 한 번 더해서 ${add(pair * pairs, middle)}이다.` : `따로 남는 수가 없으므로 전체 합도 ${m(result)}이다.`}`,
          "일정한 짝의 합에 짝 수를 곱했다.",
          "앞에서부터 합과 뒤에서부터 합을 더해 두 배의 합을 만든 뒤 반으로 나누는 방법도 가능하다.",
          "가운데 수를 두 번 더하거나 누락한다.",
          m(result),
        ),
      );
    },
  }),
  family({
    key: "quotient-from-growth",
    title: "몫이 같은 나눗셈표의 빠진 값",
    difficulty: "심화중",
    insight:
      "나누어떨어지는 식에서 나누는 수의 증가량과 나누어지는 수의 증가량을 비교하여 일정한 몫을 복원한다.",
    prerequisites: ["e3-1-3-2-c1", "e3-2-2-3-c2"],
    prompt:
      "세 줄의 나눗셈식은 모두 나누어떨어지고 몫이 같다. 첫째와 둘째 줄의 나누는 수는 차례로 $@$, $@$이다. 둘째 줄의 나누어지는 수가 첫째 줄보다 $@$만큼 크다. 셋째 줄의 나누는 수가 $@$이면, 일정한 몫과 셋째 줄의 식을 구하고 이유를 쓰시오.",
    editions: [
      [4, 7, 18, 9],
      [5, 9, 28, 12],
      [6, 8, 18, 11],
      [7, 11, 32, 14],
    ],
    derive([a, b, more, c]) {
      const gap = b - a;
      const ratio = more / gap;
      requireCondition(
        gap > 0 && Number.isInteger(ratio) && ratio > 1 && c > b,
      );
      return worked(
        `몫 ${m(ratio)}, ${quotient(c * ratio, c)}`,
        step(
          `같은 수씩 묶어 나누어떨어진다면 몫이 일정한 것은 한 묶음에 들어가는 양이 일정하다는 뜻으로 볼 수 있다. 나누는 수를 묶음 개수로 읽으면 첫째 줄보다 둘째 줄에서 ${sub(b, a)}묶음이 더 있다.`,
          "나누는 수 사이의 차를 맞게 계산했다.",
          "한 몫이 같은 물건 나눠 갖기로 해석할 수 있다.",
          "나누는 수가 커지는 만큼 몫도 커진다고 본다.",
          m(gap),
        ),
        step(
          `더 많아진 ${m(gap)}묶음의 전체가 ${m(more)}이므로 한 몫은 ${quotient(more, gap)}이다. 첫째 줄은 ${times(a, ratio)}, 둘째 줄은 ${times(b, ratio)}이어서 나누어지는 수의 차는 ${sub(b * ratio, a * ratio)}로 기록과 맞는다.`,
          "더 늘어난 묶음 수로 전체 증가량을 나누는 관계를 썼다.",
          "같은 몫 후보를 양쪽 나누는 수에 곱하고 주어진 차와 맞는지 비교할 수 있다.",
          "증가량을 둘째 줄의 나누는 수 자체로 나눈다.",
          m(ratio),
          m(more),
        ),
        step(
          `셋째 줄은 크기가 ${m(ratio)}인 묶음 ${m(c)}개에 해당한다. 전체가 ${times(c, ratio)}이므로 셋째 줄의 식은 ${quotient(c * ratio, c)}이다.`,
          "셋째 줄의 나누어지는 수를 올바르게 구했다.",
          "셋째 줄에서도 같은 몫이 나오는지 곱셈식으로 검산해도 된다.",
          "직전 나누어지는 수에 나누는 수의 차만 더한다.",
          m(c * ratio),
          quotient(c * ratio, c),
        ),
      );
    },
  }),
  family({
    key: "sum-window",
    title: "합이 같은 카드 중 두 선반에 맞는 식",
    difficulty: "심화상",
    insight:
      "일정한 합을 지키며 바뀌는 덧셈식에서 두 자리의 별도 허용 범위를 적용하고 남는 식을 빠짐없이 센다.",
    prerequisites: ["e4-1-1-6-c1", "e4-1-1-7-c2"],
    prompt: tex`덧셈 카드의 처음 식은 $@+@$이다. 다음 카드에는 첫 수에 $@$을 더하고 둘째 수에서는 그만큼 빼며, 두 수가 모두 자연수일 때만 적는다. 첫 수가 $@$ 이상 $@$ 이하인 카드 중에서 둘째 수가 $@$ 이상 $@$ 이하인 것을 고른다. 고른 식을 모두 쓰고 빠짐없는 이유를 설명하시오.`,
    editions: [
      [11, 63, 4, 20, 45, 35, 47],
      [14, 58, 5, 20, 48, 32, 47],
      [10, 64, 6, 15, 44, 38, 52],
      [16, 75, 5, 22, 57, 38, 55],
    ],
    derive([a, b, d, lowA, highA, lowB, highB]) {
      requireCondition(
        d > 0 && lowA > a && highA <= a + b - 1 && lowB > 0 && highB >= lowB,
      );
      const sum = a + b;
      const firsts = range(lowA, highA).filter((n) => (n - a) % d === 0);
      const pairs = firsts.map((left) => ({ left, right: sum - left }));
      const kept = pairs.filter(
        (row) => row.right >= lowB && row.right <= highB,
      );
      requireCondition(
        kept.length >= 2 &&
          pairs.some((row) => row.right < lowB) &&
          pairs.some((row) => row.right > highB),
      );
      const form = ({ left, right }: { left: number; right: number }) =>
        `${left}+${right}`;
      return worked(
        equations(kept.map(form)),
        step(
          `카드를 바꿀 때 한 수에 더한 만큼 다른 수에서 빼므로 합은 모두 ${add(a, b)}이다. 첫 수는 ${m(a)}부터 ${m(d)}씩 커진다. 첫 수 범위 안에서 이 차에 맞는 수는 ${list(firsts)}이다.`,
          "합이 일정함을 설명했거나 첫 수 후보를 일부 찾았다.",
          "첫 수를 차례로 늘려 처음 범위에 닿는 곳과 마지막 벗어나는 곳을 확인할 수 있다.",
          "첫 수 범위에 있는 자연수를 간격과 무관하게 모두 넣는다.",
          m(sum),
          ...firsts.map(m),
        ),
        step(
          `첫 수를 정하면 합 ${m(sum)}에서 빼서 둘째 수를 하나로 정할 수 있다. 첫 수 후보를 나열한 순서대로 둘째 수를 쓰면 ${list(pairs.map((row) => row.right))}이다.`,
          "첫 수 후보와 둘째 수를 바르게 짝지은 경우가 일부 있다.",
          "처음부터 두 수를 동시에 움직여서 둘째 수를 찾아도 된다.",
          "합을 그대로 두지 않고 첫 수와 같은 양만큼 둘째 수를 더한다.",
          ...pairs.map((row) => m(row.right)),
        ),
        step(
          `둘째 수가 ${m(lowB)}보다 작은 경우와 ${m(highB)}보다 큰 경우를 빼면 ${equations(kept.map(form))}이 남는다. 첫 수의 범위에서 가능한 간격을 모두 확인했고 첫 수마다 둘째 수가 하나로 정해지므로 이 목록이 전부이다.`,
          "두 범위를 모두 만족하는 식을 일부 찾았다.",
          "둘째 수의 조건을 먼저 적용한 뒤 첫 수의 범위와 간격을 검사해도 된다.",
          "한쪽 수의 범위만 맞는 카드를 고른다.",
          ...kept.map((row) => m(form(row))),
        ),
      );
    },
  }),
  family({
    key: "labels-for-fixed-product",
    title: "곱을 보존하며 이름표 수를 가장 작게 만들기",
    difficulty: "심화상",
    insight:
      "전체 칸 수가 같은 표의 행·열 짝을 모두 찾아 범위와 모양을 확인한 뒤 행 이름과 열 이름의 합을 최소화한다.",
    prerequisites: ["e3-1-3-2-c1", "e3-2-2-3-c2"],
    prompt:
      "행마다 칸이 똑같이 있는 표에 칸을 모두 $@$개 만든다. 행 수는 $@$ 이상 $@$ 이하이어야 하고, 열 수는 행 수 이상이어야 한다. 행마다 왼쪽에 이름표 하나, 열마다 위쪽에 이름표 하나를 붙인다. 이름표가 가장 적게 드는 표의 행 수와 열 수, 이름표 수를 구하고 까닭을 쓰시오.",
    editions: [
      [60, 3, 12],
      [72, 4, 12],
      [84, 3, 14],
      [96, 4, 12],
    ],
    derive([total, low, high]) {
      requireCondition(total > 0 && low > 1 && high >= low);
      const divisors = range(low, high).filter((n) => total % n === 0);
      const layouts = divisors
        .filter((rows) => total / rows >= rows)
        .map((rows) => ({
          rows,
          columns: total / rows,
          labels: rows + total / rows,
        }));
      const smallest = Math.min(...layouts.map((row) => row.labels));
      const best = only(layouts.filter((row) => row.labels === smallest));
      requireCondition(layouts.length > 1 && divisors.length > layouts.length);
      return worked(
        `${m(best.rows)}행, ${m(best.columns)}열, 이름표 ${m(best.labels)}개`,
        step(
          `행 수와 열 수를 곱하면 언제나 ${m(total)}이다. 열의 수는 자연수여야 하므로, 허용된 행 수에서 ${m(total)}을 나누어떨어지게 하는 수만 찾아야 한다. ${m(low)}부터 ${m(high)}까지 살피면 ${list(divisors)}이다.`,
          "곱이 일정함을 밝히거나 나누어떨어지는 행 수를 일부 찾았다.",
          "행 수에 자연수를 곱해 전체 칸 수가 되는 열 수를 찾을 수 있다.",
          "나눗셈에서 남는 칸이 있어도 허용한다.",
          m(total),
          ...divisors.map(m),
        ),
        step(
          `행 수 후보에 대응하는 열 수는 순서대로 ${list(divisors.map((rows) => total / rows))}이다. 열 수가 행 수보다 작은 것은 빼면 행 수와 열 수를 괄호 안에 차례로 쓰면 ${layouts.map(({ rows, columns }) => m(`(${rows},${columns})`)).join(", ")}이다.`,
          "행 수와 열 수의 짝을 바르게 구했으나 열의 조건을 모두 적용하지 않았다.",
          "행 수와 열 수가 뒤바뀐 짝을 묶어 허용 방향인지 검사해도 된다.",
          "열 수가 행 수 이상이어야 한다는 조건을 빠뜨린다.",
          ...layouts.map(({ rows, columns }) => m(`(${rows},${columns})`)),
        ),
        step(
          `이름표는 칸마다 붙이는 것이 아니므로 행 수와 열 수를 더한다. 가능한 표에서 필요한 수는 차례로 ${list(layouts.map((row) => row.labels))}개이다. 이 중 ${m(best.labels)}개가 가장 작고 이 값을 만드는 표는 ${m(best.rows)}행 ${m(best.columns)}열뿐이다.`,
          "두 가지 이상 표의 이름표 개수를 바르게 비교했다.",
          "행 수와 열 수의 각 짝을 더한 결과를 표에서 직접 비교해도 된다.",
          "행 수와 열 수를 곱한 전체 칸 수로 이름표를 센다.",
          m(best.labels),
          m(best.rows),
          m(best.columns),
        ),
      );
    },
  }),
];
