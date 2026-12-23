import { arithmeticCurriculum } from "@/lib/arithmetic-v2/curriculum";
import { arithmeticV2Definitions } from "@/lib/arithmetic-v2/registry";
import type {
  ArithmeticV2Answer,
  ArithmeticV2Definition,
  ArithmeticV2Prompt,
} from "@/lib/arithmetic-v2/types";
import { BLANK_TREE } from "@/lib/concept-blank/sections";
import { fitsCrushBlock, type CrushItem } from "./crushItems";
import { arcadeRng } from "./rng";

/**
 * 오락실 연산의 «같은 기준» — 연산대장(`arithmetic-v2`)의 유형 · 식 · 답을 그대로 쓰고, 문제은행 `Unit` · 개념 은행과
 * 같은 대단원 열쇠(`학년::대단원`)로 묶는다(원장님 2026-12-23 «내부의 문제은행이나 개념을 활용해서 같은 기준»).
 * 게임이 따로 유형을 만들거나 단원 이름을 짓지 않는다 — `kind` 는 연산대장의 유형 id 다.
 *
 * 🔴 서버에서만 부른다. 연산대장의 도형 자료까지 딸려 와서 브라우저 묶음에 실으면 크다 — 화면에는 뽑은 재료만 보낸다.
 */

/** 시드의 대단원 이름과 연산대장의 단원 이름이 다른 것 — `학년|학기|단원` → 시드의 대단원. 나머지 초등은 이름이 같다. */
const CHAPTER_BY_UNIT: Readonly<Record<string, string>> = {
  "초3|2|자료의 정리": "2-6 그림그래프",
  "초5|1|규칙과 대응": "1-3 대응 관계",
  "중1|1|소인수분해": "1. 소인수분해",
  "중1|1|정수와 유리수": "2. 정수와 유리수",
  "중1|1|문자와 식": "3. 방정식",
  "중1|1|일차방정식": "3. 방정식",
  "중1|1|그래프와 비례관계": "4. 그래프와 비례",
  "중1|2|기본 도형": "5. 기본 도형",
  "중1|2|평면도형의 성질": "6. 평면도형",
  "중1|2|입체도형의 성질": "7. 입체도형",
  "중1|2|자료의 정리와 해석": "8. 통계",
  "중2|1|유리수와 순환소수": "1. 수와 식",
  "중2|1|식의 계산": "1. 수와 식",
  "중2|1|일차부등식": "2. 부등식",
  "중2|1|연립일차방정식": "3. 방정식",
  "중2|1|일차함수의 그래프": "4. 함수",
  "중2|1|일차함수와 일차방정식의 관계": "4. 함수",
  "중2|2|삼각형과 사각형의 성질": "5. 도형의 성질",
  "중2|2|피타고라스 정리": "8. 피타고라스 정리",
  "중2|2|확률과 그 기본 성질": "9. 확률",
  "중3|1|제곱근과 실수": "1. 실수와 그 계산",
  "중3|1|다항식의 곱셈과 인수분해": "2. 다항식의 곱셈과 인수분해",
  "중3|1|이차방정식": "3. 이차방정식",
  "중3|1|이차함수와 그래프": "4. 이차함수",
  "중3|2|삼각비": "5. 삼각비",
  "중3|2|원의 성질": "6. 원의 성질",
  "중3|2|통계": "7. 통계",
};

/**
 * 연산대장은 중2 닮음을 한 단원으로 묶지만 시드 · 개념 은행은 «도형의 닮음»(닮은 도형 · 닮음 조건)과
 * «닮음의 활용»(평행선 · 이등분선 · 중점 연결 · 무게중심 · 넓이비와 부피비)으로 나눈다 — 유형 id 로 가른다.
 */
const CHAPTER_BY_TYPE: readonly (readonly [RegExp, string])[] = [
  [/^m2-same-height-area-ratio$/, "5. 도형의 성질"],
  [
    /^m2-(?:similarity-(?:ratio-power-1|length-(?:enlarge|reduce)|perimeter)|right-altitude-product)$/,
    "6. 도형의 닮음",
  ],
];

const chapterTitles = new Map(
  BLANK_TREE.map((node) => [
    node.grade,
    node.chapters.map((chapter) => chapter.title),
  ]),
);

/** 유형이 속한 대단원의 열쇠(`초5::2-4 소수의 곱셈`). 시드에서 못 찾으면 null — 초3 ~ 중3 은 시험이 전수로 지킨다. */
export function calcChapterKey(type: ArithmeticV2Definition): string | null {
  const { semester, unit } = arithmeticCurriculum(type);
  const titles = chapterTitles.get(type.grade) ?? [];
  const named =
    type.grade === "중2" && unit === "도형의 닮음"
      ? (CHAPTER_BY_TYPE.find(([pattern]) => pattern.test(type.id))?.[1] ??
        "7. 닮음의 활용")
      : CHAPTER_BY_UNIT[`${type.grade}|${semester}|${unit}`];
  const title = titles.find((each) =>
    named
      ? each === named
      : each.startsWith(`${semester}-`) &&
        each.replace(/^\d+-\d+\s+/, "") === unit,
  );
  return title ? `${type.grade}::${title}` : null;
}

/**
 * 식만 보여도 할 일이 하나로 정해지는 지시문. «최대공약수를 구하세요 — 12, 18»처럼 지시문이 있어야 뜻이 통하는
 * 유형은 블록에 식만 적을 수 없어 뺀다.
 */
const SELF_EVIDENT: ReadonlySet<string> = new Set([
  "",
  "계산하시오.",
  "계산하세요.",
  "계산 순서를 지켜 계산하세요.",
  "소수 또는 자연수로 계산하세요.",
  "몫을 소수로 나타내세요.",
  "방정식을 풀어 x의 값을 구하시오.",
  "비례식이 성립하도록 빈칸의 수를 구하세요.",
]);

/** 답에 영향을 주는 숫자의 개수 — 0.60 · 600 은 하나, 0.62 · 620 은 둘. */
const figures = (number: string) =>
  number.replace(".", "").replace(/^0+|0+$/g, "").length;

/**
 * 게임에서 암산할 만한 식인가. 연산대장은 지면용이라 987×64 도 낸다 — 3분짜리 판에는 버겁다.
 * 0 을 더하거나 1 을 곱하는 것처럼 셈이 없는 식도 뺀다.
 */
export function easyToCarry(text: string): boolean {
  const numbers = text.match(/\d+(?:\.\d+)?/g) ?? [];
  if (numbers.some((number) => Number(number) === 0 || Number(number) === 1))
    return false;
  const sizes = numbers.map(figures);
  if (numbers.length !== 2) return sizes.every((size) => size <= 2);
  const [a, b] = sizes as [number, number];
  if (text.includes("×")) return a * b <= 2;
  if (text.includes("÷")) {
    const quotient = Number(numbers[0]) / Number(numbers[1]);
    return b * figures(String(Number(quotient.toPrecision(12)))) <= 2;
  }
  return Math.min(a, b) <= 2 && Math.max(a, b) <= 3;
}

function blockText(prompt: ArithmeticV2Prompt): string | null {
  if (!SELF_EVIDENT.has(prompt.instruction ?? "")) return null;
  if (prompt.layout === "math" && (prompt.figureId || prompt.answerUnit))
    return null;
  const raw =
    prompt.layout === "vertical"
      ? `${prompt.left}${prompt.operator}${prompt.right}`
      : prompt.text;
  const text = raw.replace(/\s+/g, "").replaceAll("-", "−");
  // 분수 · 거듭제곱 · 근호는 한 줄 글자로 쓰면 교과서 표기가 아니다 — 블록에 조판하는 모양이 정해질 때까지 뺀다.
  if (/[/^√$]/.test(text)) return null;
  return fitsCrushBlock(text) && easyToCarry(text) ? text : null;
}

/** 자판으로 칠 수 있는 정수 · 유한소수 답. 분수 답은 null. */
function typedAnswer({ kind, exact }: ArithmeticV2Answer): number | null {
  const [head, tail] = exact.map(Number);
  if (head === undefined) return null;
  if (kind === "integer") return head;
  // 나눗셈 한 번이면 자판으로 친 소수를 읽은 값과 끝자리까지 같다(둘 다 가장 가까운 수로 맺는다)
  if (kind === "decimal") return head / 10 ** (tail ?? 0);
  if (kind === "rational" && (tail ?? 1) === 1) return head;
  return null;
}

/** 판(9줄 × 6칸)을 서로 다른 답으로 채우고도 새 블록을 낼 만큼. 이보다 적은 단원은 예전 학년 판으로 논다. */
export const ARCADE_CALC_MIN_ANSWERS = 70;
/** 유형 하나에서 싣는 재료의 끝과, 그만큼 찾아보는 횟수의 끝. */
const PER_TYPE = 80;
const TRIES = 3_000;

export const seedOf = (text: string) =>
  [...text].reduce(
    (hash, char) => Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0,
    0x811c9dc5,
  );

/** 대단원 하나의 블록 깨기 재료 — 그 단원의 연산대장 유형마다 고르게. 모자라면 빈 목록. */
export function buildArcadeCalcPool(chapterKey: string): CrushItem[] {
  const pool: CrushItem[] = [];
  for (const type of arithmeticV2Definitions()) {
    if (!chapterKey.startsWith(`${type.grade}::`)) continue;
    if (calcChapterKey(type) !== chapterKey) continue;
    const rng = arcadeRng(seedOf(type.id));
    const seen = new Set<string>();
    for (let i = 0; i < TRIES && seen.size < PER_TYPE; i++) {
      const candidate = type.problemAt(rng.int(0, type.domainSize - 1));
      const answer = typedAnswer(candidate.answer);
      const text = answer === null ? null : blockText(candidate.prompt);
      if (answer === null || text === null || seen.has(text)) continue;
      seen.add(text);
      pool.push({ text, answer: answer + 0, kind: type.id });
    }
  }
  return new Set(pool.map((item) => item.answer)).size < ARCADE_CALC_MIN_ANSWERS
    ? []
    : pool;
}
