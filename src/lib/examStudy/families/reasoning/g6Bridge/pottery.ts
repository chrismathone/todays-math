import { unitNum } from "@/lib/elementary/format";
import { simplify } from "@/lib/elementary/math";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { lcm, readPrompt } from "../upper/shared";
import { reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";

type Amount = [number, number];
type Batch = [
  sizes: "각각" | "작은 잔과 한 쌍" | "한 쌍과 큰 잔",
  total: number,
  first: Amount,
  second: Amount,
  shortage: boolean,
  offset: Amount,
  packBig: boolean,
  pack: number,
];
const batches: Batch[] = [
  ["각각", 14, [1, 8], [5, 16], false, [7, 8], true, 3],
  ["각각", 17, [2, 9], [1, 3], true, [5, 6], true, 4],
  ["각각", 11, [2, 15], [1, 3], false, [13, 15], false, 2],
  ["각각", 15, [4, 15], [2, 5], true, [3, 5], false, 4],
  ["작은 잔과 한 쌍", 10, [5, 21], [4, 7], false, [5, 7], true, 3],
  ["작은 잔과 한 쌍", 13, [3, 14], [4, 7], true, [5, 14], true, 3],
  ["작은 잔과 한 쌍", 15, [5, 24], [5, 8], false, [11, 12], false, 3],
  ["작은 잔과 한 쌍", 14, [2, 7], [16, 21], true, [6, 7], false, 4],
  ["한 쌍과 큰 잔", 13, [13, 18], [4, 9], false, [8, 9], true, 2],
  ["한 쌍과 큰 잔", 16, [7, 10], [2, 5], true, [1, 4], true, 3],
  ["한 쌍과 큰 잔", 12, [4, 11], [5, 22], false, [3, 4], false, 3],
  ["한 쌍과 큰 잔", 17, [9, 20], [3, 10], true, [7, 10], false, 3],
];
const kg = (tex: string) => unitNum(tex, "kg");
const frac = (n: number, d: number) => `\\frac{${n}}{${d}}`;
const pair = "작은 잔과 큰 잔 한 개씩을 합한 무게";
function potteryCase([
  sizes,
  total,
  first,
  second,
  shortage,
  offset,
  packBig,
  pack,
]: Batch): ReasoningCase {
  const bothFirst = sizes === "한 쌍과 큰 잔",
    bothSecond = sizes === "작은 잔과 한 쌍";
  const common = lcm(first[1], second[1]);
  const one = first[0] * (common / first[1]),
    two = second[0] * (common / second[1]);
  const small = bothFirst ? one - two : one,
    large = bothSecond ? two - one : two;
  const [u, v] = simplify(large - small, common);
  const extra = reduced(u, v);
  const den = lcm(v, offset[1]);
  const gift = offset[0] * (den / offset[1]),
    cost = u * (den / v);
  const quotient = Math.floor(gift / cost);
  const limit = shortage ? total - quotient - 1 : quotient;
  const bound = packBig ? limit : total - limit;
  const bundles = packBig ? Math.floor(bound / pack) : Math.ceil(bound / pack);
  const big = packBig ? bundles * pack : total - bundles * pack;
  const little = total - big;
  const stockDen = lcm(common, den),
    s = small * (stockDen / common),
    l = large * (stockDen / common);
  const change = gift * (stockDen / den);
  const initial = (shortage ? l : s) * total;
  const stock = initial + (shortage ? -change : change);
  const used = big * l + little * s;
  const left = stock - used;
  const kind = packBig ? "큰 잔" : "작은 잔";
  const answer = `큰 잔 $${big}$개, 작은 잔 $${little}$개, 남는 점토 ${kg(reduced(left, stockDen))}`;
  const mass = (n: number) => reduced(n, stockDen);
  const line = (n: number) => reduced(n, common);
  const raw = frac(...offset);
  const recipe = `${bothFirst ? pair : "작은 잔 한 개의 무게"}는 ${kg(frac(...first))}이고, ${bothSecond ? pair : "큰 잔 한 개의 무게"}는 ${kg(frac(...second))}이다.`;
  const next = packBig ? bundles + 1 : bundles - 1;
  const commonMass = ([n, d]: Amount, parts: number) =>
    d === common ? `$${frac(n, d)}$` : `$${frac(n, d)}=${frac(parts, common)}$`;
  return printed({
    parameters: {
      sizes,
      total,
      first,
      second,
      shortage,
      offset,
      packBig,
      pack,
    },
    branch: `${shortage ? "부족한 양을 채울 만큼 줄이기" : "남는 양 안에서 늘리기"} ${packBig ? "큰" : "작은"} 잔 묶음`,
    content: `잔을 빚어도 점토의 무게는 변하지 않는다. ${recipe} 준비한 점토로 잔을 모두 $${total}$개 만들려고 한다. 전부 ${shortage ? "큰" : "작은"} 잔으로 만들 때 점토가 ${kg(raw)} ${shortage ? "모자란다" : "남는다"}.\n\n${kind}은 전부 $${pack}$개씩 상자에 꼭 채워 담아야 한다. 점토가 가장 적게 남도록 만들 때 큰 잔과 작은 잔의 개수, 남는 점토의 무게를 구하고 더 적게 남길 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `잔을 모두 $${total}$개 만들어야 하므로 작은 잔 한 개를 큰 잔으로 바꾸면 두 잔의 무게 차만큼만 점토가 더 든다. 이 차가 일정하므로 큰 잔을 많이 만들수록 점토가 적게 남는다.`,
      `두 무게를 ${kg(frac(1, common))} 단위로 비교하기 위해 통분하면 각각 ${commonMass(first, one)}, ${commonMass(second, two)}이다. ${bothFirst ? `한 쌍에서 큰 잔을 빼면 작은 잔은 ${kg(`${frac(one, common)}-${frac(two, common)}=${line(small)}`)}이다.` : bothSecond ? `한 쌍에서 작은 잔을 빼면 큰 잔은 ${kg(`${frac(two, common)}-${frac(one, common)}=${line(large)}`)}이다.` : "앞의 무게가 작은 잔, 뒤의 무게가 큰 잔의 무게이다."}`,
      `한 개를 바꿀 때의 차는 ${kg(`${frac(large, common)}-${frac(small, common)}=${extra}`)}이다. ${shortage ? "모두 큰 잔이라고 보고 부족한 양 이상을 덜어 내려면" : "모두 작은 잔이라고 보고 남는 양을 넘지 않게 쓰려면"} ${kg(raw)}를 이 차로 나누어야 한다.`,
      `분모가 달라 조각의 크기가 다르므로 둘 다 ${kg(frac(1, den))} 단위로 센다. 분모를 $${den}$로 맞추면 $${raw}\\div${extra}=${frac(gift, den)}\\div${frac(cost, den)}=${gift}\\div${cost}=${reduced(gift, cost)}$이다.`,
      `$${cost}\\times${quotient}=${cost * quotient}<${gift}$이고 $${cost}\\times${quotient + 1}=${cost * (quotient + 1)}>${gift}$이다. ${shortage ? `작은 잔으로 $${quotient}$개만 바꾸면 아직 모자라므로 적어도 $${quotient + 1}$개를 바꾸어야 한다. 큰 잔은 많아야 $${total}-${quotient + 1}=${limit}$개이다.` : `큰 잔으로 $${quotient}$개까지 바꿀 수 있고 $${quotient + 1}$개는 만들 수 없다. 따라서 큰 잔은 많아야 $${limit}$개이다.`}`,
      `${packBig ? `큰 잔 수가 $${limit}$ 이하인 $${pack}$의 배수여야 한다.` : `작은 잔 수는 적어도 $${total}-${limit}=${bound}$개이며 $${pack}$의 배수여야 한다.`} $${pack}\\times${bundles}=${pack * bundles}$개는 맞지만 ${packBig ? "한 상자 더 담으면" : "한 상자 덜 담으면"} $${pack}\\times${next}=${pack * next}$개가 되어 $${bound}$개보다 ${packBig ? "많다" : "적다"}. 따라서 ${kind}은 $${pack * bundles}$개이고 ${packBig ? "작은 잔" : "큰 잔"}은 $${total}-${pack * bundles}=${total - pack * bundles}$개이다.`,
      `처음 점토는 모두 ${shortage ? "큰" : "작은"} 잔으로 만드는 데 필요한 ${kg(`${line(shortage ? large : small)}\\times${total}=${mass(initial)}`)}에서 ${kg(raw)}를 ${shortage ? "뺀" : "더한"} ${kg(`${mass(initial)}${shortage ? "-" : "+"}${raw}=${mass(stock)}`)}이다.`,
      `실제로 $${big}+${little}=${total}$개를 만들 때 쓰는 점토는 ${kg(`${line(large)}\\times${big}+${line(small)}\\times${little}=${mass(l * big)}+${mass(s * little)}=${mass(used)}`)}이다. 남는 양은 ${kg(`${mass(stock)}-${mass(used)}=${mass(left)}`)}이다.`,
      `큰 잔을 더 만들려면 포장 조건 때문에 적어도 $${pack}$개를 더 만들어야 한다. 그러면 $${big}+${pack}=${big + pack}$개가 되어 한계인 $${limit}$개를 넘는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `한 개씩의 점토량 ${kg(line(small))}, ${kg(line(large))}에서 바꿀 때 달라지는 양 ${kg(extra)}를 구하고 ${shortage ? "큰" : "작은"} 잔만 만든 경우를 기준으로 잡는다.`,
        partial: `두 무게의 분모를 $${common}$로 맞춰 같은 크기의 조각으로 나타낸다.`,
        alternative: `처음부터 ${kg(frac(1, stockDen))}씩 세어 작은 잔 $${s}$조각과 큰 잔 $${l}$조각을 비교한다.`,
        error: `${kg(raw)}를 두 무게의 차로 나누지 않고 큰 잔 한 개의 무게 ${kg(line(large))}로 나눈다.`,
      },
      {
        full: `통분한 뒤 $${gift}\\div${cost}$를 계산하고 ${shortage ? `적어도 작은 잔 $${quotient + 1}$개가 필요하므로` : "잔의 일부만 바꿀 수 없으므로"} 큰 잔은 $${limit}$개까지 가능함을 보인다.`,
        partial: `공통 단위로 나눈 값 $${reduced(gift, cost)}$를 구하나 온전한 잔 수를 판단하지 못한다.`,
        alternative: `큰 잔 $${limit}$개와 $${limit + 1}$개일 때 필요한 점토량을 각각 구해 준비한 양 ${kg(mass(stock))}의 양쪽에 놓임을 보인다.`,
        error: `나눈 값의 분수 부분을 잘못 처리하여 큰 잔 $${limit + 1}$개를 만들 수 있다고 본다.`,
      },
      {
        full: `${kind}을 $${bundles}$상자에 채우고 다른 상자 수가 불리한 이유와 남는 양 ${kg(mass(left))}을 확인한다.`,
        partial: `${kind} 수를 $${pack}$의 배수로 제한하지만 알맞은 상자 수는 고르지 못한다.`,
        alternative: `${kind}을 $${pack}$개씩 묶은 모든 경우에 대해 필요한 양을 비교하여 ${kg(mass(used))}가 가능한 가장 큰 양임을 찾는다.`,
        error: `포장 단위를 무시하고 큰 잔 $${limit}$개, 작은 잔 $${total - limit}$개를 답으로 쓴다.`,
      },
    ],
  });
}
export const pottery: ReasoningFamily = {
  id: "reasoning-g6-bridge-pottery",
  grade: "초6",
  difficulty: "심화중",
  section: "2-1-2 분모가 다른 (분수)÷(분수) 알아보기",
  title: "포장할 잔의 개수와 남는 점토",
  insight:
    "한 개를 바꾸는 데 드는 점토의 차로 분수 나눗셈을 하고 남거나 모자라는 쪽에 따라 온전한 잔 수를 정한 뒤 상자 단위까지 맞추어야 한다.",
  cases: batches.map(potteryCase),
  solve(content, figure) {
    const [left, a, b, right, c, d, n, kind, e, g, sign, group, k] = readPrompt(
      content,
      /^잔을 빚어도 점토의 무게는 변하지 않는다\. (작은 잔 한 개의 무게|작은 잔과 큰 잔 한 개씩을 합한 무게)는 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{kg\}\$이고, (큰 잔 한 개의 무게|작은 잔과 큰 잔 한 개씩을 합한 무게)는 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{kg\}\$이다\. 준비한 점토로 잔을 모두 \$([1-9]\d?)\$개 만들려고 한다\. 전부 (큰|작은) 잔으로 만들 때 점토가 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{kg\}\$ (모자란다|남는다)\.\n\n(큰|작은) 잔은 전부 \$([1-9]\d?)\$개씩 상자에 꼭 채워 담아야 한다\. 점토가 가장 적게 남도록 만들 때 큰 잔과 작은 잔의 개수, 남는 점토의 무게를 구하고 더 적게 남길 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    if (left === right || (kind === "큰") !== (sign === "모자란다"))
      throw Error("점토량 기록을 확인하세요.");
    // Weigh every box combination directly in 1/(b*d*g) kilograms.
    const den = +b * +d * +g;
    const first = +a * +d * +g,
      second = +c * +b * +g;
    const small = left.includes("합한") ? first - second : first;
    const large = right.includes("합한") ? second - first : second;
    if (small <= 0 || large <= small)
      throw Error("큰 잔과 작은 잔의 무게가 맞지 않습니다.");
    const offset = +e * +b * +d;
    const stock = kind === "큰" ? large * +n - offset : small * +n + offset;
    let best = Infinity,
      chosen = 0;
    for (let big = 0; big <= +n; big++) {
      const little = +n - big;
      if ((group === "큰" ? big : little) % +k) continue;
      const spare = stock - big * large - little * small;
      if (spare >= 0 && spare < best) {
        best = spare;
        chosen = big;
      }
    }
    if (!Number.isFinite(best)) throw Error("만들 수 있는 조합이 없습니다.");
    return `큰 잔 $${chosen}$개, 작은 잔 $${+n - chosen}$개, 남는 점토 ${kg(reduced(best, den))}`;
  },
};
