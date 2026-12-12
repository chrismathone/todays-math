import type { ReasoningCase, ReasoningFamily } from "../types";
import { lcm, readPrompt } from "../upper/shared";
import { cm, cubic, square, reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";

type Floor = number | [number, number];
const reports = {
  가: "가가 더 높고 두 높이의 차는",
  나: "나가 더 높고 두 높이의 차는",
  미정: "어느 쪽이 더 높은지는 알 수 없고 두 높이의 차는",
};
type Trial = [
  first: Floor,
  second: Floor,
  start: number,
  higher: keyof typeof reports,
  end: number,
];
const trials: Trial[] = [
  [120, 180, 15, "가", 5],
  [[12, 20], 180, 21, "가", 7],
  [150, [10, 25], 16, "가", 8],
  [[14, 15], [10, 14], 20, "가", 5],
  [160, 240, 10, "나", 5],
  [[15, 20], 180, 24, "나", 8],
  [180, [8, 15], 20, "나", 5],
  [[10, 21], [14, 20], 14, "나", 7],
  [240, 120, 9, "미정", 3],
  [[10, 16], 200, 18, "미정", 9],
  [120, [14, 15], 22, "미정", 11],
  [[12, 20], [16, 20], 14, "미정", 7],
];

function planterCase([
  first,
  second,
  start,
  higher,
  end,
]: Trial): ReasoningCase {
  function getFloor(f: Floor) {
    if (typeof f === "number")
      return { area: f, clue: `넓이가 ${square(f)}`, work: square(f) };
    const [x, y] = f;
    return {
      area: x * y,
      clue: `가로와 세로가 각각 ${cm(x)}, ${cm(y)}`,
      work: square(`${x}\\times${y}=${x * y}`),
    };
  }
  const left = getFloor(first),
    right = getFloor(second);
  const a = left.area,
    b = right.area;
  const block = lcm(a, b);
  const drop = block / a,
    rise = block / b,
    step = drop + rise;
  const rows = (higher === "미정" ? ["가", "나"] : [higher]).map((name) => {
    const passed = name === "나";
    const move = passed ? start + end : start - end;
    const times = move / step,
      volume = block * times;
    const down = drop * times,
      up = rise * times;
    const newA = start + end - down,
      newB = end + up;
    const text = passed
      ? `나가 더 높아지려면 처음 차를 없앤 뒤에 다시 ${cm(end)}만큼 더 벌어져야 한다. 두 높이가 변한 길이의 합은 ${cm(`${start}+${end}=${move}`)}이다.`
      : `가가 여전히 더 높으면 처음 차에서 ${cm(end)}가 남는다. 두 높이가 변한 길이의 합은 ${cm(`${start}-${end}=${move}`)}이다.`;
    return {
      name,
      move,
      down,
      up,
      times,
      volume,
      result: `${name}가 더 높을 때 ${cubic(volume)}`,
      work: [
        text,
        `따라서 기준으로 삼은 흙 ${cubic(block)}의 $${move}\\div${step}=${times}$배를 옮겨야 한다. 옮긴 부피는 ${cubic(`${block}\\times${times}=${volume}`)}이고, 가는 ${cm(`${drop}\\times${times}=${down}`)} 낮아지고 나는 ${cm(`${rise}\\times${times}=${up}`)} 높아진다.`,
        `실제로 가에서 덜어 낸 양은 ${cubic(`${a}\\times${down}=${volume}`)}, 나에 더한 양은 ${cubic(`${b}\\times${up}=${volume}`)}로 같다. 처음 높이를 예로 들어 가 ${cm(start + end)}, 나 ${cm(end)}로 잡으면 그 차는 ${cm(`${start + end}-${end}=${start}`)}이다.`,
        `옮긴 뒤 높이는 가 ${cm(`${start + end}-${down}=${newA}`)}, 나 ${cm(`${end}+${up}=${newB}`)}이다. ${name}가 ${cm(`${Math.max(newA, newB)}-${Math.min(newA, newB)}=${end}`)} 더 높으므로 실제로 가능하다.`,
      ],
    };
  });
  const answer = rows.map((r) => r.result).join(", ");
  const example = rows[0];
  return printed({
    parameters: { first, second, start, higher, end },
    branch: {
      가: "간격이 좁아짐",
      나: "높은 쪽이 바뀜",
      미정: "두 방향 모두 가능",
    }[higher],
    content: `안쪽이 직육면체 모양인 깊은 화분 가와 나에 흙을 평평하게 담았다. 안쪽 바닥은 가의 경우 ${left.clue}이고, 나의 경우 ${right.clue}이다. 바닥부터 잰 흙의 높이는 처음에 가가 나보다 ${cm(start)} 더 높았다. 가에서 나로 흙을 옮긴 뒤 다시 평평하게 골랐다. 이때 ${reports[higher]} ${cm(end)}이다.\n\n흙은 넘치지 않고 부피도 변하지 않는다. 옮긴 뒤 더 높은 쪽과 옮긴 흙의 부피를 짝지어 가능한 경우를 모두 구하고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `가에서 흙을 덜어 내면 가의 높이는 낮아지고 나의 높이는 높아진다. 옮긴 부피는 양쪽에서 같아도 밑넓이가 다르므로 낮아진 길이와 높아진 길이는 다르다.`,
      `가와 나의 밑넓이는 각각 ${left.work}, ${right.work}이다. 높이 ${cm(1)}인 한 층의 부피는 각각 ${cubic(`${a}\\times1=${a}`)}, ${cubic(`${b}\\times1=${b}`)}이다.`,
      `두 부피의 공배수인 ${cubic(block)}를 옮기는 경우를 기준으로 삼는다. 가는 ${cm(`${block}\\div${a}=${drop}`)} 낮아지고 나는 ${cm(`${block}\\div${b}=${rise}`)} 높아지므로 두 높이가 변한 길이의 합은 ${cm(`${drop}+${rise}=${step}`)}이다.`,
      `밑넓이는 그대로이므로 옮기는 양을 몇 배 하면 두 높이가 변한 길이도 각각 그만큼씩 늘어난다. 변한 길이의 합을 알면 ${cm(step)}의 몇 배인지 알아내어 옮긴 부피를 구할 수 있다. 처음 높이를 둘 다 같은 길이만큼 높여도 높이의 차와 옮기는 양은 그대로이다.`,
      ...rows.flatMap((r) => r.work),
      `옮긴 양이 더 많으면 가는 더 낮아지고 나는 더 높아지므로 변한 길이의 합도 반드시 커진다. 따라서 같은 쪽이 ${cm(end)} 더 높아지는 양은 한 가지뿐이다. ${higher === "미정" ? "높이가 같을 수 없고 더 높은 쪽은 가 또는 나뿐이다." : `기록에서 ${higher}가 더 높다고 했으므로 반대인 경우는 제외한다.`} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `같은 흙 ${cubic(block)}를 옮길 때 밑넓이 ${square(a)}, ${square(b)}를 이용해 가는 ${cm(drop)} 낮아지고 나는 ${cm(rise)} 높아짐을 구한다.`,
        partial: `가에서 높이 ${cm(1)}만큼 덜면 ${cubic(a)}임을 찾는다.`,
        alternative: `낮아지는 길이와 높아지는 길이를 $${b}:${a}$의 비로 놓고 두 밑넓이에 곱했을 때 부피가 같아짐을 보인다.`,
        error: `밑넓이가 다른 두 화분에서 변한 높이를 각각 ${cm(drop)}로 같게 놓는다.`,
      },
      {
        full: `처음 차인 ${cm(start)}와 나중 차인 ${cm(end)}에서 변한 두 길이의 합을 ${rows.map((r) => cm(r.move)).join(", ")}로 구하고 더 높은 쪽을 구별한다.`,
        partial: `가의 높이가 내려간 만큼과 나의 높이가 올라간 만큼을 합쳐야 함을 알아낸다.`,
        alternative: `처음 높이를 가 ${cm(start + end)}, 나 ${cm(end)}로 정해 같은 높이가 되는 때를 기준으로 ${cm(end)} 차이가 나는 위치를 찾는다.`,
        error:
          higher === "미정"
            ? `처음 차에서 ${cm(end)}를 빼기만 하여 나가 더 높아지는 경우를 빠뜨린다.`
            : `옮긴 뒤 ${higher}가 더 높다는 조건을 거꾸로 적용하여 변한 길이의 합을 ${cm(higher === "가" ? start + end : start - end)}로 본다.`,
      },
      {
        full: `변한 두 길이의 합이 ${cm(step)}의 몇 배인지 구해 ${answer}임을 밝히고 양쪽 부피와 두 높이를 검산한다.`,
        partial: `${example.name}가 더 높을 때 가의 높이가 ${cm(example.down)} 낮아짐을 구하지만 나에 더한 부피를 확인하지 않는다.`,
        alternative: `변한 두 길이를 합이 ${cm(example.move)}가 되도록 나누어 ${cm(example.down)}, ${cm(example.up)}일 때 양쪽 부피가 같고 다른 짝에서는 달라짐을 보이는 방법을 각 경우에 적용한다.`,
        error: `${cm(example.move)} 전부가 가에서 낮아진 길이라고 보아 ${cubic(a * example.move)}를 옮겼다고 한다.`,
      },
    ],
  });
}

export const planters: ReasoningFamily = {
  id: "reasoning-g6-bridge-planters",
  grade: "초6",
  difficulty: "심화중",
  section: "1-6-2 직육면체의 부피 비교와 직육면체의 부피 구하는 방법",
  title: "두 화분의 흙 높이로 옮긴 부피 찾기",
  insight:
    "두 화분에서 같은 부피가 차지하는 높이를 짝지은 뒤 높은 쪽이 뒤바뀌었는지에 따라 두 높이의 변화를 거꾸로 구해야 한다.",
  cases: trials.map(planterCase),
  solve(content, figure) {
    const [left, w, d, right, x, y, before, label, after] = readPrompt(
      content,
      /^안쪽이 직육면체 모양인 깊은 화분 가와 나에 흙을 평평하게 담았다\. 안쪽 바닥은 가의 경우 (?:넓이가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^2\$|가로와 세로가 각각 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$)이고, 나의 경우 (?:넓이가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^2\$|가로와 세로가 각각 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$)이다\. 바닥부터 잰 흙의 높이는 처음에 가가 나보다 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ 더 높았다\. 가에서 나로 흙을 옮긴 뒤 다시 평평하게 골랐다\. 이때 (가가 더 높고 두 높이의 차는|나가 더 높고 두 높이의 차는|어느 쪽이 더 높은지는 알 수 없고 두 높이의 차는) \$([1-9]\d?)\\,\\mathrm\{cm\}\$이다\.\n\n흙은 넘치지 않고 부피도 변하지 않는다\. 옮긴 뒤 더 높은 쪽과 옮긴 흙의 부피를 짝지어 가능한 경우를 모두 구하고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    const a = left ? +left : +w * +d,
      b = right ? +right : +x * +y;
    // Conserve both volumes together. Pick a common initial level high
    // enough and reconstruct the two final levels with the recorded gap.
    const initialA = +before + +after,
      initialB = +after;
    const total = a * initialA + b * initialB;
    const hits: string[] = [];
    for (const name of ["가", "나"]) {
      if (!label.startsWith("어느") && !label.startsWith(name)) continue;
      const low = total - (name === "가" ? a : b) * +after;
      const newB = low + (name === "나" ? (a + b) * +after : 0);
      const transferred = b * (newB - initialB * (a + b));
      if (transferred > 0)
        hits.push(`${name}가 더 높을 때 ${cubic(reduced(transferred, a + b))}`);
    }
    if (!hits.length)
      throw Error("흙을 옮긴 방향과 높이 기록이 맞지 않습니다.");
    return hits.join(", ");
  },
};
