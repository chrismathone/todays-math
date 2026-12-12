import type { ReasoningCase, ReasoningFamily } from "../types";
import { lcm, readPrompt } from "../upper/shared";
import { reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";

const observations = {
  together: "어느 한 부서에라도 든 학생은 모두",
  single: "한 부서에만 든 학생은 모두",
  difference: "두 부서의 전체 부원 수의 차는",
} as const;
type Survey = [
  artOnly: boolean,
  dramaOnly: boolean,
  artPart: number,
  artBase: number,
  dramaPart: number,
  dramaBase: number,
  kind: keyof typeof observations,
  count: number,
];

const surveys: Survey[] = [
  [false, false, 1, 4, 3, 5, "together", 56],
  [true, false, 2, 3, 1, 6, "together", 45],
  [false, true, 1, 3, 4, 9, "together", 105],
  [true, true, 1, 6, 3, 7, "together", 112],
  [false, false, 4, 5, 1, 6, "single", 63],
  [true, false, 2, 5, 1, 6, "single", 90],
  [false, true, 3, 7, 1, 8, "single", 112],
  [true, true, 1, 6, 2, 9, "single", 105],
  [false, false, 3, 8, 5, 6, "difference", 44],
  [true, false, 3, 4, 1, 3, "difference", 10],
  [false, true, 2, 5, 4, 9, "difference", 21],
  [true, true, 1, 7, 2, 9, "difference", 10],
];

function roster([
  artOnly,
  dramaOnly,
  p,
  q,
  r,
  s,
  kind,
  count,
]: Survey): ReasoningCase {
  const both = lcm(p, r);
  function group(name: string, only: boolean, part: number, whole: number) {
    const times = both / part;
    const base = times * whole;
    const one = only ? base : base - both;
    const wording = only ? `${name}에만 든 학생 수` : `${name} 전체 부원 수`;
    return {
      one,
      wording,
      text: `${wording}가 기준이다. 두 부서에 모두 든 학생 수가 $${part}\\times${times}=${both}$몫이면 기준량은 $${whole}\\times${times}=${base}$몫이다. ${name}에만 든 학생은 ${only ? `이 $${base}$몫 전부` : `여기에서 두 부서에 든 학생을 뺀 $${base}-${both}=${one}$몫`}이다.`,
    };
  }
  const art = group("미술부", artOnly, p, q);
  const drama = group("연극부", dramaOnly, r, s);
  const a = art.one,
    b = drama.one;
  const units = a + b + both;
  const recorded =
    kind === "together" ? units : kind === "single" ? a + b : Math.abs(a - b);
  const rule =
    kind === "together"
      ? `두 부서에 모두 든 학생도 한 번만 세므로 세 무리를 합한 $${a}+${both}+${b}=${recorded}$몫`
      : kind === "single"
        ? `두 부서에 모두 든 학생을 빼고 양쪽 끝의 두 무리만 더한 $${a}+${b}=${recorded}$몫`
        : `양쪽 부원 수에서 똑같이 들어 있는 $${both}$몫을 함께 빼도 차는 그대로이므로 $${Math.max(a, b)}-${Math.min(a, b)}=${recorded}$몫`;
  const scale = count / recorded;
  const x = a * scale,
    y = b * scale,
    z = both * scale,
    total = units * scale;
  const sampleArt = x + (artOnly ? 0 : z),
    sampleDrama = y + (dramaOnly ? 0 : z);
  const check =
    kind === "together"
      ? `${x}+${z}+${y}`
      : kind === "single"
        ? `${x}+${y}`
        : `${Math.max(x, y) + z}-${Math.min(x, y) + z}`;
  const ratio = reduced(z, total);
  const answer = `두 부서에 모두 든 학생 $${z}$명, 비율 $${ratio}$`;
  return printed({
    parameters: { artOnly, dramaOnly, art: [p, q], drama: [r, s], kind, count },
    branch: {
      together: "중복을 한 번 세는 합",
      single: "중복을 뺀 합",
      difference: "같이 든 수가 지워지는 차",
    }[kind],
    content: `미술부와 연극부에는 두 부서에 모두 든 학생도 있다. 이 학생 수의 비율은 ${art.wording}를 기준으로 하면 $\\frac{${p}}{${q}}$, ${drama.wording}를 기준으로 하면 $\\frac{${r}}{${s}}$이다. ${observations[kind]} $${count}$명이다.\n\n두 부서에 모두 든 학생 수를 구하시오. 어느 한 부서에라도 든 학생 수를 기준으로 한 이 학생 수의 비율을 기약분수로 나타내고, 두 결과가 정해지는 까닭을 설명하시오.`,
    answer,
    steps: [
      `미술부에만 든 학생, 두 부서에 모두 든 학생, 연극부에만 든 학생으로 나누면 같은 학생을 거듭 세지 않는다. 두 비율에서 기준량은 다르지만 분자에 해당하는 학생은 같은 무리이다.`,
      `분자가 각각 $${p}$, $${r}$이므로 두 수의 공배수인 $${both}$로 맞춘다. 이렇게 하면 두 부서에 모두 든 학생을 똑같이 $${both}$몫으로 놓고 한 몫의 크기도 같게 볼 수 있다.`,
      art.text,
      drama.text,
      `${observations[kind]} $${count}$명이다. ${rule}이 바로 이 인원에 해당한다. 따라서 한 몫은 $${count}\\div${recorded}=${scale}$명으로 정해진다.`,
      `세 무리의 인원은 차례로 $${a}\\times${scale}=${x}$명, $${both}\\times${scale}=${z}$명, $${b}\\times${scale}=${y}$명이다. 미술부는 $${x}+${z}=${x + z}$명, 연극부는 $${y}+${z}=${y + z}$명이다.`,
      `처음의 두 기준량으로 나누면 $\\frac{${z}}{${sampleArt}}=\\frac{${p}}{${q}}$, $\\frac{${z}}{${sampleDrama}}=\\frac{${r}}{${s}}$이다. 인원 기록도 $${check}=${count}$명으로 맞는다.`,
      `새 기준량은 세 무리를 한 번씩 더한 $${x}+${z}+${y}=${total}$명이다. 비율은 $${z}\\div${total}=\\frac{${z}}{${total}}=${ratio}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 분자를 $${both}$로 맞추고 두 기준량에 중복 인원이 들어 있는지 구별하여 한 부서에만 든 몫을 각각 $${a}$, $${b}$로 찾는다.`,
        partial: `두 부서에 모두 든 학생을 $${both}$몫으로 놓고 미술부에만 든 학생 $${a}$몫을 찾는다.`,
        alternative: `중복 인원을 한 몫으로 놓고 각 기준량을 그 몫의 $\\frac{${q}}{${p}}$배, $\\frac{${s}}{${r}}$배로 보아 한쪽에만 든 양을 구한다.`,
        error: `${art.wording} 대신 미술부${artOnly ? " 전체 부원 수" : "에만 든 학생 수"}를 분모로 해석한다.`,
      },
      {
        full: `어떤 무리의 인원으로 $${count}$명을 계산했는지 밝혀 $${recorded}$몫으로 나타내고 한 몫 $${scale}$명을 복원한다.`,
        partial: `한쪽에만 든 두 무리의 합이 $${a + b}$몫임을 구하지만 $${count}$명에 맞춰 한 몫을 정하지 못한다.`,
        alternative: `두 명단의 전체 부원 수를 $${a + both}$몫, $${b + both}$몫으로 놓고 ${kind === "difference" ? "두 수의 차를 구한다" : `더한 뒤 중복 인원 $${both}$몫을 ${kind === "together" ? "한" : "두"} 번 뺀다`}.`,
        error:
          kind === "difference"
            ? `부원 수의 차 $${count}$명에서 두 부서에 모두 든 $${z}$명을 한 번 더 제외한다.`
            : `두 명단의 부원 수를 그대로 더한 $${a + b + 2 * both}$몫을 $${count}$명으로 본다.`,
      },
      {
        full: `두 기록과 인원 조건을 모두 확인하고 새 기준량 $${total}$명으로 $${z}$명을 나누어 $${ratio}$를 구한다.`,
        partial: `두 부서에 모두 든 $${z}$명을 확인하나 새 기준량을 정하지 못한다.`,
        alternative: `세 무리의 몫으로 먼저 $${both}\\div${units}=${ratio}$를 구한 뒤 실제 인원으로 검산한다.`,
        error: `두 명단을 그대로 합친 $${total + z}$명을 기준으로 삼아 $${z}$명을 두 번 센다.`,
      },
    ],
  });
}

export const rosters: ReasoningFamily = {
  id: "reasoning-g6-bridge-rosters",
  grade: "초6",
  difficulty: "심화중",
  section: "1-4-3 비율",
  title: "두 명단에 함께 오른 학생의 비율",
  insight:
    "같은 학생들을 서로 다른 기준으로 센 두 비율에서 비교하는 양을 맞추고, 두 명단의 합과 실제 인원 사이의 중복을 가려야 한다.",
  cases: surveys.map(roster),
  solve(content, figure) {
    const [art, p, q, drama, r, s, clue, n] = readPrompt(
      content,
      /^미술부와 연극부에는 두 부서에 모두 든 학생도 있다\. 이 학생 수의 비율은 (미술부에만 든 학생 수|미술부 전체 부원 수)를 기준으로 하면 \$\\frac\{([1-9])\}\{([1-9]\d?)\}\$, (연극부에만 든 학생 수|연극부 전체 부원 수)를 기준으로 하면 \$\\frac\{([1-9])\}\{([1-9]\d?)\}\$이다\. (어느 한 부서에라도 든 학생은 모두|한 부서에만 든 학생은 모두|두 부서의 전체 부원 수의 차는) \$([1-9]\d{0,2})\$명이다\.\n\n두 부서에 모두 든 학생 수를 구하시오\. 어느 한 부서에라도 든 학생 수를 기준으로 한 이 학생 수의 비율을 기약분수로 나타내고, 두 결과가 정해지는 까닭을 설명하시오\.$/,
      figure,
    );
    // Every positive tally per shared student is a multiple of 1/(p*r).
    // Even a difference therefore bounds the headcount search by n*p*r.
    for (let shared = 1; shared <= +n * +p * +r; shared++) {
      const first = (shared * +q) / +p + (art.includes("에만") ? shared : 0);
      const second = (shared * +s) / +r + (drama.includes("에만") ? shared : 0);
      if (![first, second].every((v) => Number.isInteger(v) && v >= shared))
        continue;
      const distinct = first + second - shared;
      const recorded = clue.startsWith("두")
        ? Math.abs(first - second)
        : clue.startsWith("한")
          ? distinct - shared
          : distinct;
      if (recorded === +n)
        return `두 부서에 모두 든 학생 $${shared}$명, 비율 $${reduced(shared, distinct)}$`;
    }
    throw Error("세 무리의 인원이 기록과 맞지 않습니다.");
  },
};
