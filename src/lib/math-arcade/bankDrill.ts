import { normalizeMathgenText } from "@/lib/math/normalizeMathgenText";
import { solutionForDisplay } from "@/lib/solutionSteps";
import type { DrillAnswer, DrillItem } from "./drill";
import { isReduced } from "./entry";
import { speak } from "./speak";

/**
 * «유형 계산»에 섞는 문제은행 문항 — 엔진 문항의 본문 · 정답 · 풀이를 그대로 게임 문항으로 옮긴다.
 * 답이 수 하나로 떨어지고, 폰 한 화면에서 읽히고, 풀이가 짧은 단답형만 받는다. 하나라도 어긋나면 null — 고쳐 싣지 않는다.
 * 순수 함수다. DB 는 `bankDrillPool.ts` 가 읽는다.
 */
export type BankDrillRow = {
  problemCode: string;
  familyKey: string | null;
  difficulty: string;
  actualFormat: string | null;
  content: string;
  answer: string;
  solution: string | null;
  figureSvg: string | null;
  figureUrls: string[];
};

/** 학습실은 하루 공부 뒤의 연습이다 — 심화는 학습지에서 푼다. */
const LEVELS: ReadonlySet<string> = new Set(["연산", "기본", "응용"]);
const MAX_TEXT = 170;
const MAX_WHY = 200;
const MAX_SVG = 40_000;

/** `$-\dfrac{9}{4}$` · `$12\,\mathrm{cm}^2$` · `$30^\circ$` · `$4$개` · `$5$분 후` */
const ANSWER =
  /^\$(-?)(?:(\d+)(?:\.(\d+))?|\\d?frac\{(\d+)\}\{(\d+)\})(?:(?:\\,|\s)*\\mathrm\{([a-zA-Z]+)(?:\^\{?([23])\}?)?\}(?:\^\{?([23])\}?)?|(\^\{?\\circ\}?))?\$\s*([가-힣]{1,3}(?: [가-힣]{1,2})?)?$/;

export function bankAnswer(
  raw: string,
): { answer: DrillAnswer; unit: string } | null {
  const match = ANSWER.exec(raw.trim());
  if (!match) return null;
  const [, sign, whole, decimals = "", top, under, letters, in1, in2, degree] =
    match;
  // 약분 안 된 분수가 정답이면 «꼴»을 묻는 문항이다
  if (top && !isReduced({ n: BigInt(top), d: BigInt(under!) })) return null;
  const power = in1 ?? in2;
  const unit = letters
    ? letters + (power === "2" ? "²" : power === "3" ? "³" : "")
    : degree
      ? "°"
      : (match[10] ?? "");
  return {
    answer: {
      values: [
        top
          ? [sign + top, under!]
          : [sign + whole! + decimals, `1${"0".repeat(decimals.length)}`],
      ],
    },
    unit,
  };
}

/** 표 · 상자 · 보기 · 작은 물음은 이 화면에 놓을 자리가 없다. */
const NEEDS_LAYOUT =
  /[|│]|\[|<보기>|\(1\)|[㉠-㉻①-⑳]|[ㄱ-ㅎ]\.|\\begin\{(?!cases)/;
/** 값이 같아도 꼴이 답인 물음, 여러 개를 다 적는 물음 — 수 하나로 판정할 수 없다. */
const NEEDS_FORM =
  /소수로|분수로|모두 (?:구|쓰|고르|찾)|반올림|어림|차례로|각각 구/;

export function bankDrillItem(row: BankDrillRow): DrillItem | null {
  if (row.actualFormat !== "short_answer" || !LEVELS.has(row.difficulty))
    return null;
  const topic = row.familyKey?.startsWith("mid:")
    ? row.familyKey.split("|")[1]?.replace(/\s+/g, " ").trim()
    : "";
  const read = bankAnswer(row.answer);
  if (!topic || !read || !row.solution) return null;
  if (row.content.length > MAX_TEXT || row.solution.length > MAX_WHY)
    return null;
  if (NEEDS_LAYOUT.test(row.content) || NEEDS_FORM.test(row.content))
    return null;
  // 그림을 말하는데 그림이 없거나, 이 화면이 못 그리는 그림 파일이면 풀 수 없다
  if (row.figureUrls.length || (row.figureSvg?.length ?? 0) > MAX_SVG)
    return null;
  if (/그림|오른쪽/.test(row.content) && !row.figureSvg) return null;
  const lines = normalizeMathgenText(row.content)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) =>
      /^\$[^$]+\$$/.test(line)
        ? { text: line, formula: true as const }
        : { text: speak(line) },
    );
  return {
    id: `bank:${row.problemCode}`,
    kind: `bank:${row.familyKey}`,
    label: topic,
    lines,
    ...(row.figureSvg ? { svg: row.figureSvg } : {}),
    answer: read.answer,
    unit: read.unit,
    correct: normalizeMathgenText(row.answer.trim()),
    why: normalizeMathgenText(solutionForDisplay(row.solution) ?? "").replace(
      /\s*\n+\s*/g,
      " ",
    ),
  };
}
