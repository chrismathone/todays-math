import { eulReul, iGa } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Only the ratio in the old photo, the elapsed years and the sum of the
// distinct ages. Some valid photos share both extreme ages, but not the middle.
const givens = [
  [2, 7, 119],
  [2, 8, 144],
  [2, 11, 107],
  [2, 8, 74],
  [3, 12, 100],
  [5, 4, 94],
  [5, 8, 110],
  [3, 10, 76],
  [3, 12, 98],
  [2, 6, 62],
  [3, 7, 73],
  [4, 13, 97],
  [5, 14, 82],
  [3, 4, 88],
  [6, 16, 124],
  [5, 4, 106],
] as const;

function make([ratio, years, sum]: (typeof givens)[number]): ReasoningCase {
  const trials: string[] = [];
  const found: number[][] = [];
  const sources: string[] = [];

  function divide(variable: string, value: number, by: number) {
    if (by === 1) {
      trials.push(`따라서 $${variable}=${value}$이다.`);
      return value;
    }
    if (value % by) {
      trials.push(
        `$${value}=${by}\\times${Math.floor(value / by)}+${value % by}$이므로 $${variable}$의 값이 정수가 될 수 없다. 이 경우는 제외한다.`,
      );
      return null;
    }
    trials.push(
      `양변을 $${by}$로 나누면 $${variable}=${value}\\div${by}=${value / by}$이다.`,
    );
    return value / by;
  }

  function inspect(x: number, middle: number, who: string) {
    const top = ratio * x;
    if (middle <= x || middle >= top) {
      trials.push(
        `당시 둘째의 나이 $${middle}$살이 $${x}$살과 $${top}$살 사이에 있지 않으므로 나이 순서에 맞지 않는다.`,
      );
      return;
    }
    const amounts = [x, middle, top];
    const today = amounts.map((a) => a + years);
    const distinct = [...new Set([...amounts, ...today])].sort((a, b) => a - b);
    const repeated = today.filter((a) => amounts.includes(a));
    trials.push(
      `당시 세 나이는 $${amounts.join(",")}$이고 $${x}<${middle}<${top}$이다. 지금은 각각 ${amounts.map((a) => `$${a}+${years}=${a + years}$`).join(", ")}살이다.`,
    );
    if (repeated.length > 1) {
      trials.push(
        `두 기록에 $${repeated.join(",")}$${iGa(repeated[1])} 모두 들어 있어 서로 다른 수는 $${distinct.join(",")}$, 이렇게 네 개뿐이다. 겹친 두 수 가운데 하나만 뺀 계산으로는 조건을 만족하지 못한다.`,
      );
      return;
    }
    let subtotal = distinct[0];
    const running = distinct.slice(1).map((n) => {
      const old = subtotal;
      subtotal += n;
      return `$${old}+${n}=${subtotal}$`;
    });
    trials.push(
      `두 기록에서 겹치는 나이는 $${repeated[0]}$살뿐이다. 남은 다섯 수 $${distinct.join(",")}$${eulReul(distinct[4])} 작은 수부터 더하면 ${running.join(", ")}이다. 당시 맏이도 $${ratio}\\times${x}=${top}$살로 배수가 맞는다.`,
    );
    found.push(amounts);
    sources.push(who);
  }

  const a = 2 * ratio + 3,
    b = 3 * ratio + 2;
  trials.push(
    `지금 막내와 당시 둘째의 나이가 같으면 당시 둘째는 $(x+${years})$살이다. 지금 둘째는 $(x+${years}+${years})$, 곧 $(x+${2 * years})$살이다.`,
    `지금 막내의 나이를 빼고 나머지를 한 번씩 더하면 $x+(x+${years})+${ratio}x+(x+${2 * years})+(${ratio}x+${years})=${sum}$이다.`,
    `따라서 $(1+1+${ratio}+1+${ratio})x+(${years}+${2 * years}+${years})=${sum}$, $${a}x+${4 * years}=${sum}$이다. 양변에서 $${4 * years}$를 빼면 $${a}x=${sum}-${4 * years}=${sum - 4 * years}$이다.`,
  );
  const first = divide("x", sum - 4 * years, a);
  if (first !== null) {
    trials.push(
      `당시 둘째는 $${first}+${years}=${first + years}$살, 맏이는 $${ratio}\\times${first}=${ratio * first}$살이다.`,
    );
    inspect(first, first + years, "막내와 둘째");
  }
  trials.push(
    `지금 둘째와 당시 맏이의 나이가 같으면 당시 둘째는 맏이보다 $${years}$살 어렸으므로 $(${ratio}x-${years})$살이다.`,
    `지금 둘째의 나이를 빼면 $x+(${ratio}x-${years})+${ratio}x+(x+${years})+(${ratio}x+${years})=${sum}$이다. 정리하면 $(1+${ratio}+${ratio}+1+${ratio})x+(-${years}+${years}+${years})=${sum}$이므로 $${b}x+${years}=${sum}$이다.`,
    `양변에서 $${years}$를 빼면 $${b}x=${sum}-${years}=${sum - years}$이다.`,
  );
  const second = divide("x", sum - years, b);
  if (second !== null) {
    trials.push(
      `당시 맏이는 $${ratio}\\times${second}=${ratio * second}$살, 둘째는 $${ratio * second}-${years}=${ratio * second - years}$살이다.`,
    );
    inspect(second, ratio * second - years, "둘째와 맏이");
  }
  trials.push(
    `지금 막내와 당시 맏이의 나이가 같으면 $x+${years}=${ratio}x$이다. 양변에서 $x$를 빼면 $(${ratio}-1)x=${years}$이다.${ratio === 2 ? "" : ` 따라서 $${ratio - 1}x=${years}$이다.`}`,
  );
  const third = divide("x", years, ratio - 1);
  if (third !== null) {
    const top = ratio * third;
    const known = third + top + top + years + years;
    trials.push(
      `당시 맏이는 $${ratio}\\times${third}=${top}$살이고 지금 맏이는 $${top}+${years}=${top + years}$살이다. 당시 둘째가 $y$살이면 지금은 $(y+${years})$살이다.`,
      `지금 막내의 나이를 빼면 $${third}+y+${top}+(y+${years})+${top + years}=${sum}$이다. 수만 더하면 $${third}+${top}+${years}+${top + years}=${third + top}+${top + 2 * years}=${known}$이므로 $2y+${known}=${sum}$이다. 따라서 $2y=${sum}-${known}=${sum - known}$이다.`,
    );
    const middle = divide("y", sum - known, 2);
    if (middle !== null) inspect(third, middle, "막내와 맏이");
  }
  found.sort(([x, y], [u, v]) => x - u || y - v);
  const answer = tuples(found);
  const [x, y, z] = found[0];
  const overlap = [x, y].map((n) => n + years).find((n) => n === y || n === z)!;
  return {
    parameters: { ratio, years, sum },
    branch: sources.join(" 및 "),
    content: `나이가 서로 다른 세 남매가 $${years}$년 전 같은 날짜에 찍은 사진과 오늘 찍은 사진에 그날의 만 나이를 각각 적었다. 옛 사진에서 맏이의 나이는 막내의 $${ratio}$배이다. 여섯 수 중 같은 수를 한 번씩만 세면 서로 다른 다섯 수의 합은 $${sum}$이다. 옛 사진에 적힌 세 나이를 작은 수부터 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `한 사진 안에는 같은 수가 없고, 지금의 나이는 누구나 당시보다 $${years}$살 많다. 여섯 수가 다섯 종류이므로 지금의 나이 하나가 당시의 나이 하나와 겹치고 다른 네 수는 모두 달라야 한다.`,
      `지금의 나이가 옛 사진에도 있으려면 당시 자신보다 나이가 많은 사람의 나이와 같아야 한다. 따라서 지금 막내의 나이가 당시 둘째나 맏이의 나이와 같거나, 지금 둘째의 나이가 당시 맏이의 나이와 같은 경우뿐이다.`,
      `당시 막내가 $x$살이면 맏이는 $${ratio}x$살이다. $x=0$이면 맏이도 $${ratio}\\times0=0$살이 되어 두 나이가 같다. 따라서 $x$는 자연수이다. 각 경우에 겹친 나이 중 오늘 기록한 쪽을 빼고 합을 구한 뒤, 정말 한 수만 겹치는지 확인한다.`,
      ...trials,
      `세 경우를 빠짐없이 살폈고 각 경우에 세 나이가 하나씩 정해지거나 조건에 어긋났다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${years}$년 뒤의 나이가 당시의 더 많은 나이와 겹치는 세 경우를 빠짐없이 구분했다.`,
        `서로 다른 수가 다섯 개이므로 두 사진에 모두 적힌 나이가 하나임을 밝혔다.`,
        `옛 사진에서 나이 차가 $${years}$살인 두 사람을 찾는 문제로 바꾸고 세 쌍을 각각 검토했다.`,
        `나이 차가 $${years}$살인 두 사람은 반드시 나이가 바로 이웃해야 한다고 보아 막내와 맏이가 짝인 경우를 빠뜨렸다.`,
      ),
      mark(
        `겹친 나이를 한 번 덜 세어 $${a}x=${sum - 4 * years}$, $${b}x=${sum - years}$를 얻고 양 끝 나이가 겹칠 때에는 $(${ratio}-1)x=${years}$부터 풀었다.`,
        `막내의 나이가 둘째의 옛 나이와 겹치는 경우 $${a}x+${4 * years}=${sum}$을 얻었다.`,
        `나이 여섯 개의 합은 당시 나이 합의 두 배에 $3\\times${years}=${3 * years}$을 더한 값이고, 동시에 $${sum}$에 겹친 나이를 더한 값임을 이용했다.`,
        `둘째의 지금 나이가 당시 맏이와 같을 때 $${ratio}x$를 두 번 모두 더한 값을 $${sum}$으로 놓았다.`,
      ),
      mark(
        `정수와 순서 조건을 확인하고 ${answer}에서 겹친 수가 하나뿐이며 서로 다른 나이의 합이 $${sum}$임을 확인했다.`,
        `당시 나이가 $(${x},${y},${z})$이면 두 사진에 $${overlap}$살이 공통임을 확인했다.`,
        `세 쌍의 나이 차 중 하나만 $${years}$살인지 검사한 뒤 여섯 나이의 합에서 겹친 나이 하나를 뺐다. 예를 들어 $(${x},${y},${z})$의 세 차는 $${y - x}$살, $${z - y}$살, $${z - x}$살이다.`,
        `$(${x},${y},${z})$에서 $${overlap}$살을 두 번 더해 합이 $${sum + overlap}$이므로 불가능하다고 판단했다.`,
      ),
    ],
  };
}

export const album = advanced({
  id: "reasoning-m1-equations-album",
  section: "일차방정식의 활용(나이, 과부족, 예금)",
  title: "사진 두 장에 적힌 세 남매의 나이",
  insight:
    "서로 다른 나이의 개수를 두 사진 사이의 나이 차로 바꾼다. 어느 나이가 겹치느냐에 따라 합에 한 번씩 들어갈 나이를 정하고, 다른 겹침이 생기는 후보도 걸러야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [elapsed, multiple, target] = read(
      content,
      figure,
      /^나이가 서로 다른 세 남매가 \$([1-9]\d?)\$년 전 같은 날짜에 찍은 사진과 오늘 찍은 사진에 그날의 만 나이를 각각 적었다\. 옛 사진에서 맏이의 나이는 막내의 \$([2-9])\$배이다\. 여섯 수 중 같은 수를 한 번씩만 세면 서로 다른 다섯 수의 합은 \$([1-9]\d{1,2})\$이다\. 옛 사진에 적힌 세 나이를 작은 수부터 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const ages: number[][] = [];
    // All ages are nonnegative and distinct within each photo. Their
    // three old ages alone cannot add up to more than the printed sum.
    for (let low = 1; low * multiple + low < target; low++) {
      const high = low * multiple;
      for (let mid = low + 1; mid < high && low + mid + high <= target; mid++) {
        const old = [low, mid, high];
        const set = new Set([...old, ...old.map((n) => n + elapsed)]);
        if (set.size === 5 && [...set].reduce((a, b) => a + b, 0) === target)
          ages.push(old);
      }
    }
    if (!ages.length) throw Error("사진에 적을 수 있는 나이가 없습니다.");
    return tuples(ages);
  },
});
