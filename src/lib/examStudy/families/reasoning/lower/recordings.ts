import type { ReasoningCase } from "../types";

const comparisons = {
  longest: "나머지 두 곡보다 길었습니다",
  shortest: "나머지 두 곡보다 짧았습니다",
  between: "다른 두 곡 중 한 곡보다 길고 나머지 한 곡보다 짧았습니다",
};

type Recording = readonly [
  firstTwo: number,
  lastTwo: number,
  oneSong: number,
  rank: keyof typeof comparisons,
];

// Seconds only. Each of the three positions gives a possible performance
// before we use the length comparison. None can be discarded for being empty.
const clues: readonly Recording[] = [
  [258, 226, 124, "longest"],
  [279, 342, 128, "shortest"],
  [305, 260, 145, "between"],
  [317, 372, 177, "longest"],
  [395, 326, 172, "shortest"],
  [241, 303, 165, "between"],
  [389, 348, 204, "longest"],
  [225, 272, 116, "shortest"],
  [448, 367, 237, "between"],
  [309, 268, 143, "longest"],
  [331, 385, 153, "shortest"],
  [342, 269, 133, "between"],
  [257, 339, 182, "longest"],
  [403, 356, 193, "shortest"],
  [308, 354, 149, "between"],
  [292, 351, 169, "longest"],
];

function duration(seconds: number) {
  return `${Math.floor(seconds / 60)}분 ${seconds % 60}초`;
}

function inSeconds(time: number) {
  return `$60\\times${Math.floor(time / 60)}+${time % 60}=${time}$초`;
}

function recordingCase([
  firstTwo,
  lastTwo,
  oneSong,
  rank,
]: Recording): ReasoningCase {
  const slots = ["첫째", "둘째", "셋째"];
  const options = [firstTwo - oneSong, oneSong, lastTwo - oneSong].map(
    (middle, i) => {
      const first = firstTwo - middle,
        last = lastTwo - middle;
      if (
        Math.min(first, middle, last) <= 0 ||
        new Set([first, middle, last]).size !== 3
      )
        throw new Error("각 곡의 길이와 순서를 확인하세요.");
      const order =
        middle > Math.max(first, last)
          ? "longest"
          : middle < Math.min(first, last)
            ? "shortest"
            : "between";
      return { first, middle, last, order, slot: slots[i]! };
    },
  );
  if (new Set(options.map((o) => o.order)).size !== 3)
    throw new Error("길이 비교로 둘째 곡이 정해지지 않습니다.");
  const chosen = options.find((option) => option.order === rank)!;
  const { first, middle, last, slot } = chosen;
  const other = options.find((option) => option !== chosen)!;
  const total = first + middle + last;
  const minutes = Math.floor(total / 60);
  const answer = duration(total);
  const trials = options.map((t, i) => {
    // Follow the subtraction from the known slot into the other file.
    const firstStep = `첫 파일의 ${firstTwo}초에서 ${t.middle}초를 빼면 첫째 곡은 ${t.first}초입니다.`;
    const lastStep = `두 번째 파일의 ${lastTwo}초에서 ${t.middle}초를 빼면 셋째 곡은 ${t.last}초입니다.`;
    const work = [
      `첫 파일의 ${firstTwo}초에서 ${oneSong}초를 빼면 둘째 곡은 ${t.middle}초입니다. ${lastStep}`,
      `${firstStep} ${lastStep}`,
      `두 번째 파일의 ${lastTwo}초에서 ${oneSong}초를 빼면 둘째 곡은 ${t.middle}초입니다. ${firstStep}`,
    ][i];
    const comparison =
      t.order === "between"
        ? `${Math.min(t.first, t.last)}초보다 길고 ${Math.max(t.first, t.last)}초보다 짧아`
        : t.order === "longest"
          ? "가장 길어"
          : "가장 짧아";
    return `${t.slot} 곡이 ${oneSong}초라고 해 봅시다. ${work} 둘째 곡이 ${comparison} ${t === chosen ? "조건에 맞습니다" : "조건에 맞지 않습니다"}.`;
  });
  return {
    parameters: { firstTwo, lastTwo, oneSong, rank },
    branch: rank,
    content:
      `음악회에서 세 곡을 쉬지 않고 이어서 연주했습니다. 첫째 곡과 둘째 곡을 함께 녹음한 파일은 ${duration(firstTwo)}, 둘째 곡과 셋째 곡을 함께 녹음한 파일은 ${duration(lastTwo)}입니다.\n\n` +
      `세 곡 중 한 곡의 길이는 ${duration(oneSong)}입니다. 둘째 곡은 ${comparisons[rank]}. 세 곡을 연주한 시간은 모두 몇 분 몇 초인지 그 까닭과 함께 쓰세요.`,
    answer,
    steps: [
      "둘째 곡만 두 파일에 모두 들어 있습니다. 각 파일의 길이에서 둘째 곡의 길이를 빼면 첫 파일에서는 첫째 곡의 길이가, 두 번째 파일에서는 셋째 곡의 길이가 남습니다.",
      `1분은 60초입니다. 초로 바꾸면 첫 파일은 ${inSeconds(firstTwo)}, 두 번째 파일은 ${inSeconds(lastTwo)}, 길이를 아는 한 곡은 ${inSeconds(oneSong)}입니다. 이 곡이 들어갈 자리는 첫째, 둘째, 셋째뿐입니다.`,
      ...trials,
      `따라서 ${oneSong}초인 곡은 ${slot} 곡입니다. 확인해 보면 첫째 ${first}초와 둘째 ${middle}초를 합쳐 ${firstTwo}초, 둘째 ${middle}초와 셋째 ${last}초를 합쳐 ${lastTwo}초로 두 파일의 길이와 같습니다.`,
      `두 파일의 길이를 더한 ${firstTwo + lastTwo}초에는 둘째 곡이 두 번 들어 있습니다. ${middle}초를 한 번 빼면 ${total}초입니다. 세 곡을 따로 더해도 $${first}+${middle}+${last}=${total}$초입니다.`,
      `${minutes}분은 $60\\times${minutes}=${60 * minutes}$초입니다. ${total}초에서 ${60 * minutes}초를 빼면 ${total % 60}초가 남으므로 연주 시간은 ${answer}입니다.`,
    ],
    methods: [
      {
        full: `${oneSong}초인 곡의 위치를 세 곳 모두 고려하여 둘째 곡이 ${options.map((o) => o.middle).join("초, ")}초 중 하나임을 밝힌다.`,
        partial: `두 파일을 초로 바꾸고, ${oneSong}초인 곡을 한 곳에 넣어 나머지 곡의 길이를 구한다.`,
        alternative: `두 파일에서 공통인 둘째 곡을 빼면 첫째 곡과 셋째 곡이 ${Math.abs(firstTwo - lastTwo)}초 차이임을 이용해 세 위치를 조사한다.`,
        error: `${oneSong}초가 어느 곡인지 주어지지 않았는데도 ${other.slot} 곡으로 단정한다.`,
      },
      {
        full: `${oneSong}초인 곡이 ${slot} 곡일 때만 비교 조건에 맞음을 보이고, 겹치는 ${middle}초를 한 번만 센다.`,
        partial: `첫째 ${first}초, 둘째 ${middle}초, 셋째 ${last}초가 조건에 맞음을 확인하지만 다른 경우를 제외하지 못한다.`,
        alternative: `길이 비교로 순서를 정한 뒤 첫 파일 ${firstTwo}초에 셋째 곡 ${last}초만 더한다.`,
        error: `둘째 곡을 두 번 세어 전체 시간을 ${duration(firstTwo + lastTwo)}로 잘못 구한다.`,
      },
    ],
  };
}

export const recordingCases = clues.map(recordingCase);
