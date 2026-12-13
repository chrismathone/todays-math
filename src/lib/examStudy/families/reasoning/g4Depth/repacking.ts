import type { ReasoningCase, ReasoningFamily } from "../types";
import { nonempty, range, read, times } from "./shared";

type Shift = "same" | "one" | "two" | "overOne" | "grows";
type Report = readonly [
  size: number,
  left: number,
  add: number,
  remove: number,
  drop: Exclude<Shift, "grows">,
  gain: Shift,
];
const reports: readonly Report[] = [
  [41, 17, 4, 7, "same", "one"],
  [25, 13, 2, 6, "same", "two"],
  [22, 12, 2, 6, "same", "overOne"],
  [34, 13, 4, 3, "one", "same"],
  [21, 5, 3, 2, "one", "one"],
  [36, 14, 2, 7, "one", "two"],
  [17, 1, 2, 4, "one", "overOne"],
  [28, 2, 5, 6, "one", "grows"],
  [48, 22, 8, 2, "two", "same"],
  [48, 25, 7, 4, "two", "one"],
  [44, 15, 7, 5, "two", "two"],
  [19, 5, 5, 4, "two", "overOne"],
  [23, 4, 9, 2, "overOne", "same"],
  [16, 8, 6, 2, "overOne", "one"],
  [17, 13, 7, 3, "overOne", "two"],
];

function describe(change: Shift, bigger: boolean) {
  if (change === "same") return "처음과 같았습니다";
  const verb = bigger ? "줄었습니다" : "늘었습니다";
  return change === "grows"
    ? "처음보다 많아졌습니다"
    : `처음보다 ${change === "one" ? "꼭 한 상자" : change === "two" ? "꼭 두 상자" : "적어도 두 상자"} ${verb}`;
}

function count(change: Shift) {
  return change === "same"
    ? 0
    : change === "two" || change === "overOne"
      ? 2
      : 1;
}

// Work on a row of additional slots (or a row of newly freed books).
// Multiplications on both sides of each endpoint exhibit the strict boundary.
function endpoints(change: number, lo: number, hi: number | null) {
  const first = Math.ceil(lo / change);
  const last = hi === null ? null : Math.floor(hi / change);
  const begin = first
    ? `${times(change, first - 1)}은 ${lo}보다 작고 ${times(change, first)}이므로 처음 상자 수는 적어도 ${first}개이다.`
    : "";
  const end =
    last === null
      ? ""
      : `${times(change, last)}이지만 ${times(change, last + 1)}은 ${hi}보다 크므로 처음 상자 수는 많아야 ${last}개이다.`;
  return { first, last, proof: [begin, end].filter(Boolean).join(" ") };
}

function make([size, left, add, remove, drop, gain]: Report): ReasoningCase {
  const big = size + add,
    small = size - remove;
  const fewer = count(drop),
    more = count(gain);
  const toLose = fewer ? left + (fewer - 1) * big + 1 : 0;
  const toKeep = drop === "overOne" ? null : left + fewer * big;
  const toGain = more ? more * small - left : 0;
  const beforeNext = ["overOne", "grows"].includes(gain)
    ? null
    : (more + 1) * small - left - 1;
  const bigBounds = endpoints(add, toLose, toKeep),
    smallBounds = endpoints(remove, toGain, beforeNext);
  const first = Math.max(bigBounds.first, smallBounds.first);
  const last = Math.min(
    bigBounds.last ?? Infinity,
    smallBounds.last ?? Infinity,
  );
  if (first >= last || !Number.isFinite(last) || left >= small)
    throw new Error("묶음 수의 범위를 확인하세요.");
  const candidates = range(first, last);
  const answer = candidates.map((q) => `$${size * q + left}$권`).join(", ");
  const saving =
    fewer === 0
      ? `상자 수가 그대로이려면 늘어난 자리가 남은 ${left}권으로 채워져야 하므로 ${left}칸까지 가능하다.`
      : `큰 상자 하나를 덜 채울 때마다 필요한 자리가 ${big}칸씩 줄어든다. ${fewer === 1 ? `한 상자를 덜 채우려면 늘어난 자리가 처음 남은 책보다 많아야 하므로 적어도 $${left}+1=${toLose}$칸이다.` : `한 상자를 덜 채워도 모자라야 하므로 늘어난 자리는 $${left}+${big}=${toLose - 1}$칸보다 많아야 한다. 따라서 적어도 $${toLose - 1}+1=${toLose}$칸이다.`}${toKeep === null ? "" : ` ${fewer}상자를 덜 채우면 충분해야 하므로 ${times(big, fewer)}칸과 처음 남은 ${left}권을 합해 $${big * fewer}+${left}=${toKeep}$칸까지이다.`}`;
  const freed = `작은 상자에는 처음 남은 ${left}권도 같이 담는다.${more ? ` ${more}상자를 더 채우려면 ${times(small, more)}권이 필요하므로 꺼낸 책은 적어도 $${small * more}-${left}=${toGain}$권이다.` : ""}${beforeNext === null ? "" : ` ${more + 1}상자를 더 채울 수는 없으므로 합친 책은 ${times(small, more + 1)}권보다 적어야 한다. 따라서 꺼낸 책은 많아야 $${small * (more + 1)}-1-${left}=${beforeNext}$권이다.`}`;
  const trials = candidates.map((q) => {
    const total = size * q + left;
    const proof = (d: number) =>
      `$${d}\\times${Math.floor(total / d)}+${total % d}=${total}$`;
    const qBig = Math.floor(total / big);
    const qSmall = Math.floor(total / small);
    const dropCheck =
      q === qBig ? `${q}개로 그대로이고` : `$${q}-${qBig}=${q - qBig}$개 줄고`;
    const gainCheck =
      q === qSmall
        ? `${q}개로 그대로이다`
        : `$${qSmall}-${q}=${qSmall - q}$개 늘었다`;
    return `처음 ${q}상자이면 책은 ${proof(size)}권이다. 큰 상자로는 ${proof(big)}, 작은 상자로는 ${proof(small)}이다. 꽉 채운 큰 상자는 ${dropCheck} 작은 상자는 ${gainCheck}.`;
  });
  const rejected = first - 1;
  const failedSize = bigBounds.first === first ? big : small;
  const almost = rejected * size + left;
  return {
    parameters: { size, left, add, remove, drop, gain },
    branch:
      drop === "same" || gain === "same"
        ? "unchanged"
        : toKeep === null || beforeNext === null
          ? "one-sided"
          : "both-exact",
    content: `책을 한 상자에 ${size}권씩 최대한 담으니 ${left}권이 남았습니다. 같은 책을 처음부터 다시 담아 보았습니다. 한 상자에 처음보다 ${add}권씩 더 담으면 꽉 채운 상자 수가 ${describe(drop, true)}. 한 상자에 처음보다 ${remove}권씩 덜 담으면 꽉 채운 상자 수가 ${describe(gain, false)}. 처음에 책이 모두 몇 권이었는지 가능한 수를 모두 구하고 빠짐없이 찾은 까닭을 설명하세요.`,
    answer,
    steps: [
      `한 상자에서 책을 몇 권 더 넣거나 빼는 일이 처음에 꽉 채운 상자 수만큼 되풀이된다. 그러므로 처음 상자 수를 기준으로 두 기록을 함께 살핀다.`,
      `큰 상자에는 $${size}+${add}=${big}$권이 들어간다. 처음에 채운 상자를 전부 큰 상자로 바꾸면 상자마다 ${add}칸씩 빈자리가 생긴다. ${saving}`,
      bigBounds.proof,
      `작은 상자에는 $${size}-${remove}=${small}$권이 들어간다. 처음에 채운 상자마다 ${remove}권씩 꺼내면 처음과 같은 수의 작은 상자가 꽉 찬다. ${freed}`,
      smallBounds.proof,
      `두 기록에 모두 맞는 처음 상자 수는 ${first}개부터 ${last}개까지이다. 처음 상자가 하나씩 늘면 큰 상자의 빈자리는 ${add}칸씩, 작은 상자에서 꺼내는 책은 ${remove}권씩 늘어나므로 그 사이에 빠지는 수가 없다.`,
      ...trials,
      `큰 상자에서 남은 책은 모두 ${big}권보다 적고 작은 상자에서 남은 책도 모두 ${small}권보다 적으므로 더 채울 수 없다. 채운 상자 수의 변화도 각각 맞으므로 가능한 책의 수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `큰 상자의 빈자리가 ${add}칸씩 늘고 한 상자를 덜 채우면 ${big}칸씩 줄어드는 원리로 처음 상자 수의 ${toKeep === null ? "아래쪽" : "위쪽"} 끝을 구한다.`,
        partial: `처음 상자가 ${first}개일 때 ${times(add, first)}칸이 더 생김을 구한다.`,
        alternative: `${size}권짜리 묶음을 하나 늘릴 때마다 ${big}권짜리 묶음과의 차가 ${add}권 늘어난다는 사실로 큰 상자 수가 바뀌는 곳을 찾는다.`,
        error: `처음에 남은 ${left}권을 새로 생긴 자리에 채울 수 있다는 사실을 놓친다.`,
      },
      {
        full: `작은 상자를 만들 때 꺼낸 책과 남은 ${left}권을 합쳐 ${small}권씩 묶어 보고 두 기록에 모두 맞는 처음 상자 수 ${first}개부터 ${last}개까지를 찾는다.`,
        partial: `${first}개에서 꺼낸 책 ${remove * first}권과 남은 ${left}권을 합하지만 다른 상자 수는 조사하지 않는다.`,
        alternative: `원래 상자가 하나씩 늘 때마다 남는 책을 ${remove}권씩 더하고 ${small}권이 모일 때마다 한 상자를 늘려 기록한다.`,
        error: `꺼낸 책이 ${small}권과 정확히 같아도 작은 상자를 한 개 더 채우지 못한다고 본다.`,
      },
      {
        full: `${answer}을 처음과 두 가지 새 상자에 각각 나누어 몫의 변화와 나머지의 범위를 모두 확인한다.`,
        partial: `처음 ${first}개에서 ${size * first + left}권이 가능함을 확인한다.`,
        alternative: `각 상자에 채운 책 수에 남은 수를 더해 처음 책 수로 돌아오고 한 상자를 더 채우려면 책이 모자람을 보인다.`,
        error: `${almost}권도 처음에는 ${left}권이 남으므로 ${failedSize}권씩 채운 상자 수를 확인하지 않고 포함한다.`,
      },
    ],
  };
}

export const repacking: ReasoningFamily = {
  id: "reasoning-g4-repacking-bounds",
  grade: "초4",
  section: "1-3-6 몇십몇으로 나누기 (2)",
  title: "두 가지 상자로 다시 담은 책",
  difficulty: "심화상",
  insight:
    "상자마다 생긴 빈자리와 꺼낸 책이 쌓이면 몫이 바뀐다. 새 상자를 하나 더 채우는 경계에서 나머지의 범위를 따져 두 기록이 겹치는 구간을 찾아야 한다.",
  cases: reports.map(make),
  solve(content, figure) {
    const [size, left, add, drop, remove, gain] = read(
      content,
      figure,
      /^책을 한 상자에 \$([1-9]\d)\$권씩 최대한 담으니 \$([1-9]\d?)\$권이 남았습니다\. 같은 책을 처음부터 다시 담아 보았습니다\. 한 상자에 처음보다 \$([1-9]\d?)\$권씩 더 담으면 꽉 채운 상자 수가 (처음과 같았습니다|처음보다 (?:꼭 한 상자|꼭 두 상자|적어도 두 상자) 줄었습니다)\. 한 상자에 처음보다 \$([1-9]\d?)\$권씩 덜 담으면 꽉 채운 상자 수가 (처음과 같았습니다|처음보다 많아졌습니다|처음보다 (?:꼭 한 상자|꼭 두 상자|적어도 두 상자) 늘었습니다)\. 처음에 책이 모두 몇 권이었는지 가능한 수를 모두 구하고 빠짐없이 찾은 까닭을 설명하세요\.$/,
    );
    const large = Number(size) + Number(add),
      small = Number(size) - Number(remove);
    const unbounded = (s: string) =>
      s.includes("적어도") || s.includes("많아졌");
    if (
      large >= 100 ||
      small < 10 ||
      Number(left) >= Number(size) ||
      (unbounded(drop) && unbounded(gain))
    )
      throw new Error("상자 크기와 변화를 확인하세요.");
    const matches = (report: string, delta: number) =>
      report.includes("같았")
        ? delta === 0
        : report.includes("꼭 한")
          ? delta === 1
          : report.includes("꼭 두")
            ? delta === 2
            : report.includes("적어도")
              ? delta >= 2
              : delta > 0;
    // Check whole re-packings. At 300 original boxes each unit change has
    // accumulated at least 300 books. With boxes of at most 99 books and at
    // least one exact shift of at most two, no larger quotient can qualify.
    const answers: string[] = [];
    for (
      let total = Number(left);
      total < 300 * Number(size);
      total += Number(size)
    ) {
      const before = Math.floor(total / Number(size));
      const fewer = before - Math.floor(total / large),
        more = Math.floor(total / small) - before;
      if (matches(drop, fewer) && matches(gain, more))
        answers.push(`$${total}$권`);
    }
    return nonempty(answers).join(", ");
  },
};
