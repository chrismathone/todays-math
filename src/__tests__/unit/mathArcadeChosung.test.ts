// @vitest-environment node
// B «초성 빈칸»의 한 판(`chosung.ts`) — 초성 뽑기 · 답 견주기 · 판 고르기 · 채점 · 한 판 끝. 화면 없이 순수 함수만 잰다.
// 자모 조합 중간 상태(IME)는 화면의 일이다 — 여기는 완성된 글만 받는다.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ConceptBlankBank } from "@/contracts/conceptBlank.contract";
import { joinBanks } from "@/lib/concept-blank/bank/plus";
import {
  CHOSUNG_ROUND_SIZE,
  chosungAnswer,
  chosungNext,
  chosungOf,
  chosungRetryItems,
  chosungStart,
  chosungSummary,
  chosungTargetMs,
  clozeMatches,
  normalizeHangulAnswer,
  pickChosungRound,
  type ChosungState,
} from "@/lib/math-arcade/chosung";
import { chosungCrumb } from "@/lib/math-arcade/chosungCrumb";
import {
  DEFAULT_ARCADE_CHAPTER,
  arcadeChapters,
  buildArcadePool,
} from "@/lib/math-arcade/pool";
import { arcadeRng } from "@/lib/math-arcade/rng";
import { readingTargetMs, streakWindowMs } from "@/lib/math-arcade/streak";
import type { ArcadeClozeItem } from "@/lib/math-arcade/types";

describe("chosungCrumb — 지금 묻는 낱말만 머리글에서 가린다", () => {
  it("대단원에 대표 답이나 다른 인정 답이 들어 있으면 대단원을 가린다", () => {
    expect(chosungCrumb("초3", "나눗셈", ["나눗셈"])).toBe("초3 · 초성 빈칸");
    expect(
      chosungCrumb("초5", "자연 수의 혼합 계산", [
        "양의 정수",
        "자연수".normalize("NFD"),
      ]),
    ).toBe("초5 · 초성 빈칸");
  });

  it("다른 문항으로 가면 그 문항의 답으로 다시 확인한다", () => {
    expect(chosungCrumb("초3", "나눗셈", ["몫", " "])).toBe("초3 · 나눗셈");
    expect(chosungCrumb("초3", "나눗셈", [])).toBe("초3 · 나눗셈");
  });
});

/* ───────── 초성 ───────── */

describe("chosungOf — 글자마다 초성", () => {
  it("한글 음절은 초성으로", () => {
    expect(chosungOf("자연수")).toEqual(["ㅈ", "ㅇ", "ㅅ"]);
    expect(chosungOf("최대공약수").join("")).toBe("ㅊㄷㄱㅇㅅ");
    expect(chosungOf("나누어떨어진다").join("")).toBe("ㄴㄴㅇㄸㅇㅈㄷ");
  });

  it("쌍자음은 쌍자음 그대로", () => {
    expect(chosungOf("꼭짓점")).toEqual(["ㄲ", "ㅈ", "ㅈ"]);
    expect(chosungOf("뺄셈")).toEqual(["ㅃ", "ㅅ"]);
    expect(chosungOf("쌍둥이 짝")).toEqual(["ㅆ", "ㄷ", "ㅇ", " ", "ㅉ"]);
    expect(chosungOf("띠그래프")).toEqual(["ㄸ", "ㄱ", "ㄹ", "ㅍ"]);
  });

  it("초성 열아홉 자를 모두, 화면에 홀로 설 수 있는 호환 자모로 낸다", () => {
    const all = chosungOf("가까나다따라마바빠사싸아자짜차카타파하");
    expect(all.join("")).toBe("ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ");
    // 조합용 자모(U+1100 ~)가 아니라 호환 자모(U+3131 ~)다 — 조합용은 글꼴에 따라 빈 채움 글자가 붙어 보인다.
    expect(all.map((jamo) => jamo.codePointAt(0))).toEqual([
      0x3131, 0x3132, 0x3134, 0x3137, 0x3138, 0x3139, 0x3141, 0x3142, 0x3143,
      0x3145, 0x3146, 0x3147, 0x3148, 0x3149, 0x314a, 0x314b, 0x314c, 0x314d,
      0x314e,
    ]);
  });

  it("모음 · 받침이 달라도 초성은 같다 — 음절 범위의 양끝까지", () => {
    expect(chosungOf("가값깋")).toEqual(["ㄱ", "ㄱ", "ㄱ"]);
    expect(chosungOf("하힣")).toEqual(["ㅎ", "ㅎ"]);
    expect(chosungOf("깋까")).toEqual(["ㄱ", "ㄲ"]); // «깋» 은 ㄱ 의 마지막 음절, 바로 다음이 «까»
  });

  it("한글 음절이 아닌 글자는 그대로 — 글자 수가 바뀌지 않는다", () => {
    expect(chosungOf("3의 배수")).toEqual(["3", "ㅇ", " ", "ㅂ", "ㅅ"]);
    expect(chosungOf("ㄱa$")).toEqual(["ㄱ", "a", "$"]);
    expect(chosungOf("")).toEqual([]);
    // 대리 쌍으로 적히는 글자(수학 기울임 x · U+1D465)도 한 글자다 — 반으로 갈라 내지 않는다.
    const italicX = String.fromCodePoint(0x1d465);
    expect(italicX).toHaveLength(2);
    expect(chosungOf(`${italicX}가`)).toEqual([italicX, "ㄱ"]);
  });

  it("풀어 적힌 한글(NFD)도 음절로 모아 읽는다", () => {
    const decomposed = "자연수".normalize("NFD");
    expect(decomposed).not.toBe("자연수");
    expect(chosungOf(decomposed)).toEqual(["ㅈ", "ㅇ", "ㅅ"]);
  });
});

/* ───────── 답 견주기 ───────── */

describe("normalizeHangulAnswer — 견주기 전에 다듬는다", () => {
  it.each([
    [" 자연 수 ", "자연수"],
    ["자연\t수\n", "자연수"],
    ["자연\u3000수", "자연수"], // 전각 공백
    ["자연\u200b수", "자연수"], // 폭 없는 공백
    ["자연수.", "자연수"],
    ["자연수!?", "자연수"],
    ["(자연수)", "자연수"],
    ["“자연수”", "자연수"],
    ["'자연수',", "자연수"],
    [" ( 자연 수 ) . ", "자연수"],
    ["자연수", "자연수"],
    ["", ""],
    ["  ", ""],
    ["...", ""],
  ])("%j → %j", (text, expected) => {
    expect(normalizeHangulAnswer(text)).toBe(expected);
  });

  it("풀어 적힌 한글(NFD)을 모은다", () => {
    expect(normalizeHangulAnswer("자연수".normalize("NFD"))).toBe("자연수");
  });

  it("앞뒤의 문장부호만 걷는다 — 글 가운데 것은 글의 일부다", () => {
    expect(normalizeHangulAnswer("가.나")).toBe("가.나");
    expect(normalizeHangulAnswer("(가)나")).toBe("가)나");
  });
});

describe("clozeMatches — 인정 답 가운데 같은 것이 있는가", () => {
  it("띄어쓰기 · 앞뒤 문장부호가 달라도 같은 답이다", () => {
    expect(clozeMatches(" 자연 수 ", ["자연수"])).toBe(true);
    expect(clozeMatches("자연수.", ["자연수"])).toBe(true);
    expect(clozeMatches("괄호안", ["괄호 안"])).toBe(true);
    expect(clozeMatches("나누어 떨어진다", ["나누어떨어진다"])).toBe(true);
  });

  it("풀어 적힌 한글(NFD)로 들어와도 맞다", () => {
    expect(clozeMatches("자연수".normalize("NFD"), ["자연수"])).toBe(true);
    expect(clozeMatches("자연수", ["자연수".normalize("NFD")])).toBe(true);
  });

  it("인정 답 어느 것과 같아도 맞다", () => {
    const accepted = ["곱한", "곱해서 얻은", "곱해서 나온"];
    expect(clozeMatches("곱한", accepted)).toBe(true);
    expect(clozeMatches("곱해서나온", accepted)).toBe(true);
    expect(clozeMatches("더한", accepted)).toBe(false);
  });

  it("다른 낱말 · 일부만 쓴 낱말 · 덧붙인 낱말은 틀리다", () => {
    expect(clozeMatches("자연", ["자연수"])).toBe(false);
    expect(clozeMatches("자연수들", ["자연수"])).toBe(false);
    expect(clozeMatches("정수", ["자연수"])).toBe(false);
    // 초성만 쓴 것은 답이 아니다.
    expect(clozeMatches("ㅈㅇㅅ", ["자연수"])).toBe(false);
  });

  it("빈 글은 어떤 답과도 같지 않다", () => {
    expect(clozeMatches("", ["자연수"])).toBe(false);
    expect(clozeMatches("  ", ["자연수"])).toBe(false);
    expect(clozeMatches("", [""])).toBe(false);
    expect(clozeMatches("...", ["", "."])).toBe(false);
    expect(clozeMatches("자연수", [])).toBe(false);
  });
});

/* ───────── 판 고르기 ───────── */

const cloze = (
  id: string,
  answer: string,
  label = "가",
  accepted: string[] = [answer],
): ArcadeClozeItem => ({
  id,
  label,
  before: `${id} 의 앞 글 `,
  after: " 뒤 글",
  answer,
  accepted,
});
/** 딱지마다 답을 늘어놓은 풀 — `stock({ 가: ["약수", "배수"] })`. */
const stock = (
  byLabel: Readonly<Record<string, readonly string[]>>,
): ArcadeClozeItem[] =>
  Object.entries(byLabel).flatMap(([label, answers]) =>
    answers.map((answer, i) => cloze(`${label}-${i}`, answer, label)),
  );
const WORDS = [
  ...["약수", "배수", "공약수", "공배수", "최대공약수", "최소공배수"],
  ...["자연수", "나머지", "곱셈", "나눗셈", "분수", "소수"],
  ...["분모", "분자", "통분", "약분", "합동", "대칭"],
  ...["평균", "가능성", "직육면체", "정육면체", "겨냥도", "전개도"],
  ...["올림", "버림", "반올림", "이상", "이하", "초과"],
  ...["미만", "둘레", "넓이", "밑변", "높이", "대응"],
];
const LABELS = ["가", "나", "다", "라", "마", "바"];
/** 딱지 여섯에 낱말 여섯씩 — 답이 서른여섯 가지로 모두 다르다. */
const RICH = WORDS.map((word, i) => cloze(`w${i}`, word, LABELS[i % 6]));
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

const ids = (round: readonly ArcadeClozeItem[]) => round.map((each) => each.id);
const answersOf = (round: readonly ArcadeClozeItem[]) =>
  round.map((each) => each.answer);
const perLabel = (round: readonly ArcadeClozeItem[]) => {
  const counts = new Map<string, number>();
  for (const each of round)
    counts.set(each.label, (counts.get(each.label) ?? 0) + 1);
  return counts;
};
const mostPerLabel = (round: readonly ArcadeClozeItem[]) =>
  Math.max(0, ...perLabel(round).values());
const distinct = (round: readonly ArcadeClozeItem[]) =>
  new Set(answersOf(round)).size;

describe("pickChosungRound — 씨앗으로 한 판을 고른다", () => {
  it("한 판은 풀에서 겹치지 않게 고른 10개다", () => {
    expect(CHOSUNG_ROUND_SIZE).toBe(10);
    expect(new Set(WORDS).size).toBe(36);
    for (const seed of SEEDS.slice(0, 20)) {
      const round = pickChosungRound(RICH, seed);
      expect(round).toHaveLength(10);
      expect(new Set(ids(round)).size).toBe(10);
      for (const each of round) expect(RICH).toContain(each);
    }
  });

  it("같은 씨앗이면 같은 판, 다른 씨앗이면 다른 판", () => {
    expect(pickChosungRound(RICH, 7)).toEqual(pickChosungRound(RICH, 7));
    const rounds = new Set(
      SEEDS.slice(0, 30).map((seed) =>
        ids(pickChosungRound(RICH, seed)).join(),
      ),
    );
    expect(rounds.size).toBeGreaterThan(25);
  });

  it("한 판에 같은 답이 두 번 나오지 않는다 — 풀에 같은 답의 문장이 여럿이어도", () => {
    // 낱말 열두 가지가 딱지 넷에 한 번씩 — 문장은 마흔여덟, 답은 열두 가지.
    const twelve = WORDS.slice(0, 12);
    const pool = stock({ 가: twelve, 나: twelve, 다: twelve, 라: twelve });
    for (const seed of SEEDS) {
      const round = pickChosungRound(pool, seed);
      expect(round).toHaveLength(10);
      expect(distinct(round)).toBe(10);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
    }
  });

  it("재료가 되면 같은 딱지는 셋까지", () => {
    for (const seed of SEEDS)
      expect(mostPerLabel(pickChosungRound(RICH, seed))).toBeLessThanOrEqual(3);
  });

  it("판의 차례는 풀을 씨앗으로 섞은 차례다 — 고른 것끼리 다시 줄 세우지 않는다", () => {
    // 같은 답의 문장이 딱지마다 있어 «어느 문장을 낼지» 가 고르는 도중에 바뀌는 풀이다.
    const twelve = WORDS.slice(0, 12);
    const pool = stock({ 가: twelve, 나: twelve, 다: twelve, 라: twelve });
    for (const seed of SEEDS.slice(0, 50)) {
      const shuffled = arcadeRng(seed).shuffle(pool);
      const places = pickChosungRound(pool, seed).map((each) =>
        shuffled.indexOf(each),
      );
      expect(places).not.toContain(-1);
      expect(places).toEqual([...places].sort((a, b) => a - b));
    }
  });

  it("딱지 상한 때문에 «아무거나 먼저» 로는 못 채우는 풀에서도 길을 찾는다", () => {
    // 답이 꼭 열 가지다. «하나 · 둘째 · 셋째» 를 딱지 «가» 에서 집으면 «넷째 · 다섯 · 여섯» 이 들어갈 자리가 없다.
    const pool = stock({
      가: ["하나", "둘째", "셋째", "넷째", "다섯", "여섯"],
      나: ["하나", "둘째", "셋째"],
      다: ["일곱", "여덟", "아홉"],
      라: ["열째"],
    });
    for (const seed of SEEDS) {
      const round = pickChosungRound(pool, seed);
      expect(distinct(round)).toBe(10);
      expect(Object.fromEntries(perLabel(round))).toEqual({
        가: 3,
        나: 3,
        다: 3,
        라: 1,
      });
      expect(
        answersOf(round.filter((each) => each.label === "가")).sort(),
      ).toEqual(["넷째", "다섯", "여섯"].sort());
    }
  });

  it("size 를 주면 그만큼 — 빈 풀 · size 0 은 빈 판", () => {
    expect(pickChosungRound(RICH, 3, 4)).toHaveLength(4);
    expect(pickChosungRound(RICH, 3, 36)).toHaveLength(36);
    expect(pickChosungRound(RICH, 3, 99)).toHaveLength(36);
    expect(pickChosungRound(RICH, 3, 2.9)).toHaveLength(2);
    expect(pickChosungRound(RICH, 3, 0)).toEqual([]);
    expect(pickChosungRound(RICH, 3, -1)).toEqual([]);
    expect(pickChosungRound([], 3)).toEqual([]);
  });

  it("받은 풀을 고치지 않는다", () => {
    const frozen = Object.freeze([...RICH]);
    const before = ids(frozen);
    pickChosungRound(frozen, 11);
    expect(ids(frozen)).toEqual(before);
  });
});

describe("pickChosungRound — 재료가 모자라면", () => {
  it("답의 가짓수가 size 보다 적으면 그 가짓수만큼만 낸다 — 같은 답을 두 번 내지 않는다", () => {
    const six = WORDS.slice(0, 6);
    const pool = stock({ 가: six, 나: six, 다: six, 라: six });
    for (const seed of SEEDS.slice(0, 50)) {
      const round = pickChosungRound(pool, seed);
      expect(round).toHaveLength(6);
      expect(answersOf(round).sort()).toEqual([...six].sort());
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
    }
  });

  it("딱지가 모자라면 상한을 꼭 필요한 만큼만 푼다(딱지 셋이면 넷까지, 둘이면 5 · 5, 하나면 10)", () => {
    const three = WORDS.slice(0, 18).map((word, i) =>
      cloze(`w${i}`, word, LABELS[i % 3]),
    );
    const two = WORDS.slice(0, 16).map((word, i) =>
      cloze(`w${i}`, word, LABELS[i % 2]),
    );
    const one = WORDS.slice(0, 15).map((word, i) => cloze(`w${i}`, word, "가"));
    for (const seed of SEEDS.slice(0, 50)) {
      const triple = pickChosungRound(three, seed);
      const double = pickChosungRound(two, seed);
      const single = pickChosungRound(one, seed);
      expect(mostPerLabel(triple)).toBe(4);
      expect([...perLabel(double).values()]).toEqual([5, 5]);
      expect([...perLabel(single).values()]).toEqual([10]);
      for (const round of [triple, double, single]) {
        expect(round).toHaveLength(10);
        expect(distinct(round)).toBe(10);
      }
    }
  });

  it("작은 풀을 전부 세어 본 답과 같다 — 답이 다른 문장을 되도록 많이, 그 안에서 딱지 상한을 가장 덜 푼다", () => {
    const combos = <T>(xs: readonly T[], k: number): T[][] =>
      k === 0
        ? [[]]
        : xs.length < k
          ? []
          : [
              ...combos(xs.slice(1), k - 1).map((rest) => [xs[0]!, ...rest]),
              ...combos(xs.slice(1), k),
            ];
    const capOf = (round: readonly ArcadeClozeItem[]) =>
      Math.max(3, mostPerLabel(round));
    const rng = arcadeRng(20261211);
    let relaxed = 0;
    for (let trial = 1; trial <= 300; trial++) {
      const labels = rng.int(1, 3);
      const vocabulary = WORDS.slice(0, rng.int(2, 9));
      const pool = Array.from({ length: rng.int(1, 11) }, (_, i) =>
        cloze(`i${i}`, rng.pick(vocabulary), `딱지${rng.int(1, labels)}`),
      );
      const size = rng.int(1, 8);
      const count = Math.min(size, distinct(pool));
      const round = pickChosungRound(pool, trial, size);
      const about = `시도 ${trial}: 풀 ${pool.map((each) => `${each.label}:${each.answer}`).join(" ")} · ${size}개`;
      expect(round, about).toHaveLength(count);
      expect(distinct(round), about).toBe(count);
      expect(new Set(ids(round)).size, about).toBe(count);
      const best = Math.min(
        ...combos(pool, count)
          .filter((candidate) => distinct(candidate) === count)
          .map(capOf),
      );
      expect(capOf(round), about).toBe(best);
      if (best > 3) relaxed += 1;
    }
    // 상한을 풀어야 하는 풀도 실제로 섞여 있었다 — 위 대조가 «셋 이하» 만 본 것이 아니다.
    expect(relaxed).toBeGreaterThan(5);
  });
});

/* ───────── 한 판의 걸음 ───────── */

const ROUND = [
  cloze("a", "자연수"),
  cloze("b", "약수"),
  cloze("c", "배수", "가", ["배수", "곱한 수"]),
  cloze("d", "공약수"),
  cloze("e", "공배수"),
  cloze("f", "나머지"),
  cloze("g", "꼭짓점"),
];
/** 지금 문장의 «제때» 창을 1ms 넘긴 시간. */
const lateFor = (state: ChosungState) =>
  streakWindowMs(chosungTargetMs(state.items[state.index]!)) + 1;
type Step = "fast" | "late" | "pass" | "wrong";
/** 지금 문장에 그 걸음으로 답한다(다음으로 넘기지는 않는다). */
function answerAs(state: ChosungState, step: Step): ChosungState {
  const current = state.items[state.index]!;
  const input =
    step === "pass" ? null : step === "wrong" ? "모르는말" : current.answer;
  return chosungAnswer(state, input, step === "late" ? lateFor(state) : 1000);
}
const play = (items: ArcadeClozeItem[], steps: readonly Step[]) =>
  steps.reduce(
    (state, step) => chosungNext(answerAs(state, step)),
    chosungStart(items),
  );

describe("chosungStart", () => {
  it("첫 문장을 묻는 상태로 연다", () => {
    expect(chosungStart(ROUND)).toEqual({
      items: ROUND,
      index: 0,
      answers: [],
      streak: 0,
      bestStreak: 0,
      grew: false,
      phase: "asking",
      retryOnly: false,
    });
  });

  it("틀린 것만 다시 하는 판은 표시를 달고, 문장이 없으면 곧바로 끝난 판이다", () => {
    expect(chosungStart(ROUND, { retryOnly: true }).retryOnly).toBe(true);
    expect(chosungStart([]).phase).toBe("done");
  });

  it("받은 배열을 붙들지 않는다", () => {
    const mine = [...ROUND];
    const state = chosungStart(mine);
    mine.length = 0;
    expect(state.items).toHaveLength(ROUND.length);
  });
});

describe("chosungAnswer — 채점", () => {
  const start = chosungStart(ROUND); // 첫 문장의 답은 «자연수»

  it("인정 답과 같으면 맞음, 다르면 틀림, 쓰지 않고 넘기면(null) 모르겠어요", () => {
    expect(chosungAnswer(start, "자연수", 1000).answers[0]!.mark).toBe("right");
    expect(chosungAnswer(start, "정수", 1000).answers[0]!.mark).toBe("wrong");
    expect(chosungAnswer(start, null, 1000).answers[0]!.mark).toBe("pass");
  });

  it("띄어 써도, 풀어 적혀(NFD) 들어와도, 대표 답이 아닌 인정 답이어도 맞다", () => {
    expect(chosungAnswer(start, " 자연 수 ", 1000).answers[0]!.mark).toBe(
      "right",
    );
    expect(
      chosungAnswer(start, "자연수".normalize("NFD"), 1000).answers[0]!.mark,
    ).toBe("right");
    const third = play(ROUND, ["fast", "fast"]); // 셋째 문장은 «배수» · «곱한 수» 를 받는다
    expect(chosungAnswer(third, "곱한수", 1000).answers[2]!.mark).toBe("right");
  });

  it("빈 글은 답으로 받지 않는다 — 상태가 그대로다", () => {
    expect(chosungAnswer(start, "", 1000)).toBe(start);
    expect(chosungAnswer(start, "   ", 1000)).toBe(start);
    expect(chosungAnswer(start, "\n\t\u3000", 1000)).toBe(start);
    // 문장부호만 쓴 것은 빈 글이 아니다 — 틀린 답이다.
    expect(chosungAnswer(start, "?", 1000).answers[0]!.mark).toBe("wrong");
  });

  it("답한 것을 그대로 적는다 — 쓴 글은 앞뒤 공백만 걷어서", () => {
    const state = chosungAnswer(start, "  자연 수 ", 2345);
    expect(state.answers).toEqual([
      {
        item: ROUND[0],
        input: "자연 수",
        mark: "right",
        elapsedMs: 2345,
        inTime: true,
      },
    ]);
    expect(state.phase).toBe("feedback");
    expect(state.index).toBe(0);
    expect(chosungAnswer(start, null, 10).answers[0]!.input).toBeNull();
  });

  it("목표 시간은 읽는 시간에 낱말을 치는 시간(음절마다 1.5초)을 더한다", () => {
    const item: ArcadeClozeItem = {
      id: "long",
      label: "",
      before: "가".repeat(20),
      after: "나".repeat(10),
      answer: "자연수",
      accepted: ["자연수"],
    };
    expect(chosungTargetMs(item)).toBe(
      readingTargetMs(item.before + item.after, 3 * 1500),
    );
    expect(chosungTargetMs(item)).toBe(2500 + 30 * 170 + 4500);
    // 답이 길수록 길다 — 빈칸 낱말은 읽는 글자로 세지 않고 치는 시간으로만 센다.
    expect(
      chosungTargetMs({ ...item, answer: "최소공배수" }) -
        chosungTargetMs(item),
    ).toBe(2 * 1500);
    const state = chosungStart([item]);
    const window = chosungTargetMs(item) * 1.5;
    expect(chosungAnswer(state, "자연수", window).answers[0]!.inTime).toBe(
      true,
    );
    expect(chosungAnswer(state, "자연수", window + 1).answers[0]!.inTime).toBe(
      false,
    );
  });

  it("잴 수 없는 시간이 와도 기록이 깨지지 않는다 — 0 으로 적고, 제때로 치지는 않는다", () => {
    for (const broken of [Number.NaN, Infinity, -Infinity]) {
      const state = chosungAnswer(start, "자연수", broken);
      expect(state.answers[0]).toMatchObject({ elapsedMs: 0, inTime: false });
      expect(state.streak).toBe(0);
    }
    expect(chosungAnswer(start, "자연수", -50).answers[0]).toMatchObject({
      elapsedMs: 0,
      inTime: true,
    });
  });
});

describe("연속 정답 — 한 걸음 복습의 규칙 그대로", () => {
  it("제때 맞히면 하나 더, 늦게 맞히면 그대로, 모르겠어요도 그대로, 틀리면 0", () => {
    let state = chosungStart(ROUND);
    const seen: [number, boolean, number][] = [];
    for (const step of [
      "fast",
      "fast",
      "late",
      "pass",
      "fast",
      "wrong",
      "fast",
    ] as const) {
      state = answerAs(state, step);
      seen.push([state.streak, state.grew, state.bestStreak]);
      state = chosungNext(state);
    }
    expect(seen).toEqual([
      [1, true, 1],
      [2, true, 2],
      [2, false, 2], // 늦게 맞힘 — 끊지 않는다
      [2, false, 2], // 모르겠어요 — 끊지 않는다
      [3, true, 3],
      [0, false, 3], // 틀림 — 0, 최장은 남는다
      [1, true, 3],
    ]);
  });

  it("다음 문장으로 넘어가면 «이번 답으로 늘었다» 는 꺼진다", () => {
    const answered = answerAs(chosungStart(ROUND), "fast");
    expect(answered.grew).toBe(true);
    expect(chosungNext(answered)).toMatchObject({ grew: false, streak: 1 });
  });
});

describe("걸음 — asking → feedback → asking … → done", () => {
  it("답하면 풀이를 보여 주는 상태, 넘기면 다음 문장을 묻는 상태", () => {
    let state = chosungStart(ROUND.slice(0, 2));
    state = answerAs(state, "fast");
    expect([state.phase, state.index]).toEqual(["feedback", 0]);
    state = chosungNext(state);
    expect([state.phase, state.index]).toEqual(["asking", 1]);
    state = answerAs(state, "pass");
    expect([state.phase, state.index]).toEqual(["feedback", 1]);
    state = chosungNext(state);
    expect([state.phase, state.index]).toEqual(["done", 2]);
  });

  it("걸음이 어긋난 부름은 상태를 그대로 돌려준다 — 던지지 않는다", () => {
    const asking = chosungStart(ROUND);
    const feedback = answerAs(asking, "fast");
    const done = play(ROUND.slice(0, 1), ["fast"]);
    expect(chosungNext(asking)).toBe(asking);
    expect(chosungAnswer(feedback, "약수", 10)).toBe(feedback);
    expect(chosungAnswer(feedback, null, 10)).toBe(feedback);
    expect(done.phase).toBe("done");
    expect(chosungAnswer(done, "약수", 10)).toBe(done);
    expect(chosungNext(done)).toBe(done);
  });

  it("받은 상태를 고치지 않는다 — 얼린 상태로도 걸음을 뗀다", () => {
    const freeze = (state: ChosungState) => {
      Object.freeze(state.items);
      Object.freeze(state.answers);
      for (const answer of state.answers) Object.freeze(answer);
      return Object.freeze(state);
    };
    const asking = freeze(chosungStart(ROUND));
    const feedback = freeze(chosungAnswer(asking, "자연수", 1000));
    const next = chosungNext(feedback);
    expect(asking.answers).toHaveLength(0);
    expect(feedback.index).toBe(0);
    expect(next.index).toBe(1);
  });

  it("상태는 JSON 으로 옮겨도 그대로 이어진다", () => {
    const half = play(ROUND, ["fast", "wrong", "pass"]);
    const moved = JSON.parse(JSON.stringify(half)) as ChosungState;
    expect(moved).toEqual(half);
    const finish = (state: ChosungState) =>
      (["late", "fast", "fast", "wrong"] as const).reduce(
        (s, step) => chosungNext(answerAs(s, step)),
        state,
      );
    expect(finish(moved)).toEqual(finish(half));
    expect(finish(moved).phase).toBe("done");
  });
});

describe("chosungSummary · chosungRetryItems — 한 판 끝", () => {
  const steps = [
    "fast",
    "wrong",
    "pass",
    "late",
    "fast",
    "fast",
    "wrong",
  ] as const;
  const done = play(ROUND, steps);
  const summary = chosungSummary(done);

  it("수가 답과 맞는다 — 맞힌 수 · 문항 수 · 눈금 · 걸린 시간", () => {
    expect(done.phase).toBe("done");
    expect(summary.game).toBe("chosung");
    expect(summary.total).toBe(7);
    expect(summary.marks).toEqual([
      "right",
      "wrong",
      "pass",
      "right",
      "right",
      "right",
      "wrong",
    ]);
    expect(summary.score).toBe(4);
    expect(summary.score).toBe(
      summary.marks.filter((mark) => mark === "right").length,
    );
    expect(summary.elapsedMs).toBe(
      done.answers.reduce((sum, answer) => sum + answer.elapsedMs, 0),
    );
    expect(summary.elapsedMs).toBeGreaterThan(6 * 1000);
    expect(summary.extras).toEqual([]);
    expect(summary.retryOnly).toBe(false);
  });

  it("최장 연속이 눈금과 어긋나지 않는다", () => {
    // 걸음: 제때 ○(1) · ×(0) · 모름(0) · 늦은 ○(0) · 제때 ○(1) · 제때 ○(2) · ×(0)
    expect(summary.bestStreak).toBe(2);
    const runs = summary.marks
      .join(" ")
      .split("wrong")
      .map((run) => run.split(" ").filter((mark) => mark === "right").length);
    expect(summary.bestStreak).toBeLessThanOrEqual(Math.max(...runs));
  });

  it("틀린 것 — 초성으로 가린 문장 · 내가 쓴 글 · 답 · 답을 채운 문장을, 낸 차례대로", () => {
    expect(summary.wrong).toEqual([
      {
        id: "b",
        prompt: "b 의 앞 글 ㅇㅅ 뒤 글",
        mine: "모르는말",
        correct: "약수",
        why: "b 의 앞 글 약수 뒤 글",
      },
      {
        id: "c",
        prompt: "c 의 앞 글 ㅂㅅ 뒤 글",
        mine: "모르겠어요",
        correct: "배수",
        why: "c 의 앞 글 배수 뒤 글",
      },
      {
        id: "g",
        prompt: "g 의 앞 글 ㄲㅈㅈ 뒤 글",
        mine: "모르는말",
        correct: "꼭짓점",
        why: "g 의 앞 글 꼭짓점 뒤 글",
      },
    ]);
  });

  it("다시 풀 것 — 틀림 · 모르겠어요 였던 문장만, 낸 차례대로", () => {
    expect(ids(chosungRetryItems(done))).toEqual(["b", "c", "g"]);
    expect(
      chosungRetryItems(play(ROUND.slice(0, 2), ["fast", "late"])),
    ).toEqual([]);
  });

  it("다시 푸는 판의 요약은 «다시 푼 판» 이라고 적는다", () => {
    const retry = chosungStart(chosungRetryItems(done), { retryOnly: true });
    const finished = (["fast", "fast", "wrong"] as const).reduce(
      (state, step) => chosungNext(answerAs(state, step)),
      retry,
    );
    expect(chosungSummary(finished)).toMatchObject({
      retryOnly: true,
      score: 2,
      total: 3,
      marks: ["right", "right", "wrong"],
    });
  });

  it("판 중간에도 낼 수 있다 — 문항 수는 판의 크기, 눈금은 답한 데까지", () => {
    const middle = answerAs(play(ROUND, ["fast", "wrong"]), "fast");
    expect(chosungSummary(middle)).toMatchObject({
      score: 2,
      total: 7,
      marks: ["right", "wrong", "right"],
    });
    expect(chosungSummary(chosungStart(ROUND))).toMatchObject({
      score: 0,
      total: 7,
      marks: [],
      wrong: [],
      elapsedMs: 0,
      bestStreak: 0,
    });
  });
});

/* ───────── 실물 은행 ───────── */

describe("실물 은행", () => {
  const PARTS: Readonly<Record<string, string>> = {
    초3: "e3",
    초4: "e4",
    초5: "e5",
    초6: "e6",
    중1: "m1",
    중2: "m2",
    중3: "m3",
  };
  const read = (part: string) =>
    JSON.parse(
      readFileSync(
        path.join(process.cwd(), "data/concept-blank", `${part}.json`),
        "utf8",
      ),
    ) as ConceptBlankBank;
  const gradeBank = (grade: string) => {
    const part = PARTS[grade];
    // 대단원 목록에 새 학년이 끼면 «undefined.json 이 없다» 가 아니라 이 말로 운다 — 위 표에 그 학년의 파일을 더한다.
    if (!part)
      throw new Error(`이 시험이 은행 파일을 모르는 학년이다: ${grade}`);
    return joinBanks([read(part), read(`${part}plus`)]);
  };

  it("기본 대단원(초5 «약수와 배수») — 낱말 열 개가 모두 다르고 같은 딱지는 셋까지다", () => {
    const pool = buildArcadePool(
      gradeBank("초5"),
      DEFAULT_ARCADE_CHAPTER,
    ).cloze;
    for (const seed of SEEDS.slice(0, 50)) {
      const round = pickChosungRound(pool, seed);
      expect(round).toHaveLength(10);
      expect(distinct(round)).toBe(10);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
      // 재료의 답은 저마다 제 인정 답과 맞는다 — 답을 그대로 치면 맞음이다.
      for (const each of round)
        expect(clozeMatches(each.answer, each.accepted)).toBe(true);
    }
  });

  it("모든 대단원 — 한 판의 낱말이 겹치지 않고, 답의 가짓수가 되는 만큼 채운다", () => {
    const broken: string[] = [];
    let rounds = 0;
    for (const grade of arcadeChapters()) {
      const bank = gradeBank(grade.grade);
      for (const chapter of grade.chapters) {
        const pool = buildArcadePool(bank, chapter.key).cloze;
        const want = Math.min(10, distinct(pool));
        for (const seed of [1, 2, 3, 4, 5]) {
          const round = pickChosungRound(pool, seed);
          rounds += 1;
          if (round.length !== want || distinct(round) !== round.length)
            broken.push(
              `${chapter.key} 씨앗 ${seed}: ${round.length}개(바란 수 ${want}) · 답 ${distinct(round)}가지`,
            );
        }
      }
    }
    expect(rounds).toBe(72 * 5);
    expect(broken).toEqual([]);
  });
});
