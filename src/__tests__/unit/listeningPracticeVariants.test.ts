/**
 * 듣기평가 연습 변형본(D-166) 제작 도구의 결정적 부분 — 겹침 · 사다리 · 전사 견줌 · 차례표 · 계약 세트.
 * 원본 글은 쓰지 않는다(합성한 글만). 값이 드는 호출은 여기서 하지 않는다.
 */
import { describe, expect, it } from "vitest";
import {
  alignWords,
  englishTokens,
  ngramOverlap,
  werTokens,
  wordErrorRate,
  vocabProfile,
  type WordList,
} from "../../../scripts/listening-practice/variants/lib/textMetrics";
import {
  clipVerdict,
  itemFeedback,
  joinSplitNames,
  koreanCer,
  lineErrors,
  longestInnerSilenceMs,
  nameKey,
} from "../../../scripts/listening-practice/variants/lib/transcriptCheck";
import {
  sinoKorean,
  spokenItemNumbers,
} from "../../../scripts/listening-practice/variants/lib/korean";
import {
  ORIGINAL_TIMING,
  SAMPLES_PER_MS,
  introText,
  itemSpans,
  placeTimeline,
  planSetAudio,
  trimSilence,
  type ClipStep,
} from "../../../scripts/listening-practice/variants/lib/timeline";
import {
  START_CHIME,
  START_CHIME_SAMPLES,
  startChimePcm,
  wavBytes,
} from "../../../scripts/listening-practice/variants/lib/chime";
import {
  gradeCode,
  levelDir,
  originalDir,
  parseRoundRef,
  roundFromArgs,
} from "../../../scripts/listening-practice/variants/lib/paths";
import { needsSmallerUpload } from "../../../scripts/listening-practice/variants/measure-original";
import {
  answerDistribution,
  isAnswerBalanced,
  nameUuid,
  sameAnswerPositions,
  setKey,
  toPracticeSet,
} from "../../../scripts/listening-practice/variants/lib/build";
import {
  sharedWithMap,
  spokenItemTexts,
  variantSourceSchema,
  type VariantSource,
} from "../../../scripts/listening-practice/variants/lib/source";
import { parseOriginalScript } from "../../../scripts/listening-practice/variants/lib/originalScript";
import {
  alignDialogueSpans,
  findItemStarts,
  summarizeOriginalStructure,
  type WhisperWord,
} from "../../../scripts/listening-practice/variants/lib/originalStructure";
import {
  krBand,
  krProfile,
  parseKrVocabList,
} from "../../../scripts/listening-practice/variants/lib/krVocab";
import {
  ladderRow,
  nameTokens,
  overlapByItem,
} from "../../../scripts/listening-practice/variants/lib/metrics";
import { assignVoices } from "../../../scripts/listening-practice/variants/lib/voices";
import { pickElevenVoices } from "../../../scripts/listening-practice/variants/elevenlabs-sample";
import { solveSheet } from "../../../scripts/listening-practice/variants/solve-sheet";
import { listeningPracticeSetSchema } from "@/contracts/listeningPractice.contract";

/* ───────────── 합성 원고 ───────────── */

/** 시범 회차(중2 2026-2). */
const PILOT = { grade: "중2", year: 2026, round: 2 } as const;

function makeSource(level: VariantSource["level"] = "mid"): VariantSource {
  const answers = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
  const items = answers.map((answer, index) => {
    const number = index + 1;
    const base = {
      number,
      type: "detail" as const,
      function: "시험용",
      stemKo: "대화를 듣고, 알맞은 것을 고르시오.",
      choices: ["가", "나", "다", "라", "마"].map((text) => ({
        kind: "text" as const,
        text,
      })),
      answer,
      lines: [
        { who: "a", en: `Hello, item ${number}.`, ko: `안녕, ${number}번.` },
        { who: "b", en: "Thanks. See you later.", ko: "고마워. 나중에 봐." },
      ],
      evidence: "둘째 말",
      distractorNotes: ["가", "나", "다", "라", "마"],
    };
    if (number === 1)
      return {
        ...base,
        type: "visual" as const,
        choices: [1, 2, 3, 4, 5].map((c) => ({
          kind: "image" as const,
          image: {
            key: `pending/test/q01-c${c}.png`,
            width: 300,
            height: 300,
            alt: `그림 ${c}`,
            draw: "A simple flat illustration for a test. No text.",
          },
        })),
        imageContrast: "그림마다 하나씩 다르다.",
      };
    if (number === 19)
      return {
        ...base,
        groupIntroKo: "19번과 20번. 대화를 듣고, 알맞은 것을 고르시오.",
      };
    return base;
  });
  return variantSourceSchema.parse({
    level,
    speechSpeed: 1,
    turnPauseMs: 500,
    cast: {
      a: { speaker: "M", role: "man", label: "남자" },
      b: { speaker: "W", role: "woman", label: "여자" },
    },
    items,
  });
}

/* ───────────── 낱말 · 겹침 ───────────── */

describe("englishTokens · ngramOverlap", () => {
  it("시각 · 값 · 서수 · 악센트를 한 꼴로", () => {
    expect(englishTokens("It's $5 at 2:15 p.m. on the 20th. Café!")).toEqual([
      "it's",
      "5",
      "dollars",
      "at",
      "2",
      "15",
      "pm",
      "on",
      "the",
      "20th",
      "cafe",
    ]);
  });
  it("4-gram 겹침 비율은 후보 쪽 4-gram 수가 분모", () => {
    const result = ngramOverlap(
      "we go to the park after lunch",
      "we go to the zoo after school",
    );
    // 후보 4-gram 4개 가운데 «we go to the» 하나만 겹친다.
    expect(result.total).toBe(4);
    expect(result.shared).toBe(1);
    expect(result.ratio).toBeCloseTo(0.25);
  });
});

describe("overlapByItem — 같은 번호 · 원본 전체", () => {
  it("문항 경계를 넘는 n-gram 은 만들지 않는다", () => {
    const original = [
      { number: 1, lines: [{ speaker: "M", en: "one two three four" }] },
      { number: 2, lines: [{ speaker: "W", en: "five six seven eight" }] },
    ];
    const rows = overlapByItem(
      [
        { number: 1, lines: ["five six seven eight nine"] },
        { number: 2, lines: ["three four five six"] },
      ],
      original,
    );
    expect(rows[0].sameNumber4gram).toBe(0);
    expect(rows[0].wholeScript4gram).toBeCloseTo(0.5);
    // «three four five six» 는 원본 1 · 2 의 경계를 넘는 줄이라 겹침이 아니다.
    expect(rows[1].wholeScript4gram).toBe(0);
    expect(rows[1].lengthRatio).toBe(1);
  });
});

/* ───────────── 전사 견줌 ───────────── */

describe("werTokens · wordErrorRate", () => {
  it("수 낱말은 숫자로, o'clock · alright · hmm 은 한 꼴로", () => {
    expect(
      werTokens("Twenty five at seven o'clock, alright? Hmmm, OK."),
    ).toEqual(["25", "at", "7", "all", "right", "hmm", "okay"]);
  });
  it("수가 바뀌면 critical 로 잡는다", () => {
    const result = wordErrorRate(
      "It costs 26 dollars.",
      "It costs 36 dollars.",
    );
    expect(result.substitutions).toBe(1);
    expect(result.criticalMisses).toEqual([{ ref: "26", hyp: "36" }]);
  });
  it("정렬은 결정적이다", () => {
    const a = alignWords(["a", "b", "c"], ["a", "c", "c"]);
    expect(alignWords(["a", "b", "c"], ["a", "c", "c"])).toEqual(a);
  });
});

describe("lineErrors — 어느 문장에서 틀렸나", () => {
  it("되풀이(더함)는 앞 낱말의 문장에, 빠짐은 그 문장에 단다", () => {
    const result = lineErrors(
      ["Hello?", "Hi, it's Mina."],
      "Hello? Hello? Hi, it's.",
      ["mina"],
    );
    expect(result.lines[0].insertions).toEqual(["hello"]);
    expect(result.lines[1].deletions).toEqual(["mina"]);
    expect(result.criticalMisses).toEqual([{ ref: "mina", hyp: null }]);
  });
  it("이름을 둘로 나눈 것 · 로마자 표기 차이는 맞은 것으로", () => {
    expect(joinSplitNames("Min su and Ji-su", ["minsu", "jisu"])).toBe(
      "minsu and jisu",
    );
    expect(nameKey("Jisoo")).toBe(nameKey("Jisu"));
    expect(nameKey("Hailey")).toBe(nameKey("Haley"));
    const result = lineErrors(["Jisu, call Jihun."], "Jisoo, call Ji hoon.", [
      "jisu",
      "jihun",
    ]);
    expect(result.wer).toBe(0);
  });
  it("수와 이름을 이어 붙여 이름으로 읽지 않는다(«first Sunday»)", () => {
    const result = lineErrors(
      ["It's on the first Sunday."],
      "It's on the first Sunday.",
      ["sunday"],
    );
    expect(result.wer).toBe(0);
  });
  it("붙여 쓴 합성어는 표기 차이", () => {
    expect(
      lineErrors(["The light bulb went out."], "The lightbulb went out.").wer,
    ).toBe(0);
    expect(
      lineErrors(["My lightbulb is new."], "My light bulb is new.").wer,
    ).toBe(0);
  });
});

describe("itemFeedback — 문항 전사가 짚은 조각", () => {
  it("그 문장의 낱말이 더 들리면 그 문장 · 다음 문장 첫말이면 둘 다 · 내용어가 빠지면 그 문장", () => {
    const lines = [
      "Hello?",
      "Is it okay?",
      "Yes, if you like.",
      "I made this myself!",
    ];
    const check = lineErrors(
      lines,
      "Hello? Hello? Is it okay? Yes. Yes, if you like. I made this!",
    );
    expect(itemFeedback(lines, check)).toEqual([
      { lineIndex: 0, reason: "되풀이 hello" },
      { lineIndex: 1, reason: "다음 말 덧붙음? yes" },
      { lineIndex: 2, reason: "되풀이? yes" },
      { lineIndex: 3, reason: "빠짐 myself" },
    ]);
  });
  it("남의 낱말이 셋 넘게 더 들리면 덧붙음", () => {
    const lines = ["I like it."];
    expect(
      itemFeedback(lines, lineErrors(lines, "I like it. You can come too.")),
    ).toEqual([{ lineIndex: 0, reason: "덧붙음 4낱말" }]);
    expect(itemFeedback(lines, lineErrors(lines, "I like it. Okay."))).toEqual(
      [],
    );
  });
});

describe("clipVerdict — 조각 하나의 판정", () => {
  const clean = lineErrors(["Thank you."], "Thank you.");
  it("짧은 말은 한 낱말만 더해져도 흠", () => {
    const repeated = lineErrors(["Hello?"], "Hello? Hello?");
    expect(
      clipVerdict({ kind: "en", check: repeated, innerSilenceMs: 0 }).defects,
    ).toHaveLength(1);
    expect(
      clipVerdict({ kind: "en", check: clean, innerSilenceMs: 0 }).defects,
    ).toEqual([]);
  });
  it("멈춤 상한은 느리게 읽을수록 길다", () => {
    expect(
      clipVerdict({ kind: "en", check: clean, innerSilenceMs: 1000, speed: 1 })
        .defects,
    ).toEqual(["멈춤 1000ms"]);
    expect(
      clipVerdict({
        kind: "en",
        check: clean,
        innerSilenceMs: 1000,
        speed: 0.8,
      }).defects,
    ).toEqual([]);
  });
  it("내용어 하나가 빠져도 흠", () => {
    const dropped = lineErrors(["I made this myself."], "I made this.");
    expect(
      clipVerdict({ kind: "en", check: dropped, innerSilenceMs: 0 }).defects[0],
    ).toMatch(/빠짐 1/);
  });
  it("글 길이에 견줘 너무 길거나 짧은 녹음은 흠 · 짧은 말은 안 본다", () => {
    const verdict = (chars: number, cps: number) =>
      clipVerdict({
        kind: "en",
        check: clean,
        innerSilenceMs: 0,
        pace: { chars, cps, medianCps: 10.5 },
      }).defects;
    expect(verdict(41, 6.1)).toEqual(["너무 김 ×0.58"]);
    expect(verdict(41, 21)).toEqual(["너무 짧음 ×2.00"]);
    expect(verdict(41, 10)).toEqual([]);
    expect(verdict(11, 3)).toEqual([]);
    expect(
      clipVerdict({
        kind: "ko",
        cer: { distance: 0, cer: 0 },
        innerSilenceMs: 0,
        pace: { chars: 20, cps: 2, medianCps: 6 },
      }).defects,
    ).toEqual(["너무 김 ×0.33"]);
  });
});

describe("한국어 안내 — 번호 읽기 · 글자 오류율", () => {
  it("문항 번호는 한자어 읽기를 한글로", () => {
    expect(sinoKorean(13)).toBe("십삼");
    expect(sinoKorean(20)).toBe("이십");
    expect(sinoKorean(1)).toBe("일");
    expect(sinoKorean(2026)).toBe("이천이십육");
    expect(spokenItemNumbers("19번과 20번. 중학교 2학년")).toBe(
      "십구 번과 이십 번. 중학교 2학년",
    );
  });
  it("숫자와 한글 읽기는 같다 · 세는 말(«열세 번»)은 다르다", () => {
    expect(koreanCer("13번. 대화를 듣고", "십삼 번. 대화를 듣고").cer).toBe(0);
    expect(
      koreanCer("십삼 번. 대화를 듣고", "열세 번. 대화를 듣고").distance,
    ).toBe(2);
  });
  it("영어 이름이 섞이면 받아 적은 음역은 세지 않는다", () => {
    const result = koreanCer(
      "두 사람이 Green Camp에 대해",
      "두 사람이 그린 캠프에 대해",
    );
    expect(result).toMatchObject({ latinMixed: true, distance: 0 });
    expect(
      koreanCer("두 사람이 Green Camp에 대해", "사람이 그린 캠프에 대해")
        .distance,
    ).toBe(1);
  });
});

describe("longestInnerSilenceMs · trimSilence", () => {
  const rate = 24_000;
  const burst = (ms: number) => new Int16Array((rate * ms) / 1000).fill(5000);
  const quiet = (ms: number) => new Int16Array((rate * ms) / 1000);
  const join = (...parts: Int16Array[]) => {
    const out = new Int16Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const part of parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  };
  it("앞뒤 쉼은 빼고 소리 사이의 가장 긴 쉼만 잰다", () => {
    const samples = join(
      quiet(500),
      burst(200),
      quiet(300),
      burst(200),
      quiet(1000),
      burst(100),
      quiet(700),
    );
    expect(longestInnerSilenceMs(samples, rate)).toBe(1000);
  });
  it("trimSilence 는 앞뒤 여백 40ms 만 남긴다", () => {
    const samples = join(quiet(500), burst(200), quiet(500));
    const { start, end } = trimSilence(samples);
    expect((end - start) / SAMPLES_PER_MS).toBeCloseTo(280, 0);
  });
});

/* ───────────── 차례표 · 계약 세트 ───────────── */

describe("planSetAudio · placeTimeline · itemSpans", () => {
  const source = makeSource();
  const steps = planSetAudio(source);
  const clips = steps.filter((s): s is ClipStep => s.kind === "clip");
  it("안내 → 문항마다 «번호 + 발문» → 대화 → 답 쓰는 시간, 묶음 안내는 19 앞에 한 번", () => {
    expect(clips[0].role).toBe("intro");
    expect(clips.find((c) => c.clipId === "q1-prompt")!.text).toBe(
      "일 번. 대화를 듣고, 알맞은 것을 고르시오.",
    );
    expect(clips.find((c) => c.clipId === "q19-group")!.text).toMatch(
      /^십구 번과 이십 번\./,
    );
    // 묶음의 두 문항은 번호만 읽는다.
    expect(clips.find((c) => c.clipId === "q19-prompt")!.text).toBe("십구 번.");
    expect(clips.find((c) => c.clipId === "q20-prompt")!.text).toBe("이십 번.");
    expect(
      steps.filter(
        (s) => s.kind === "silence" && s.ms === ORIGINAL_TIMING.answerGapMs,
      ),
    ).toHaveLength(20);
  });
  it("문장 구간은 조각 길이에서 정확히 나오고, 문항 구간은 다음 문항 앞에서 끝난다", () => {
    const timeline = placeTimeline(steps, () => 24_000); // 조각마다 1초
    const spans = itemSpans(timeline);
    expect(spans).toHaveLength(20);
    const first = spans[0];
    expect(first.sentences[1].startMs - first.sentences[0].endMs).toBe(
      source.turnPauseMs,
    );
    expect(first.endMs).toBe(first.dialogueEndMs + ORIGINAL_TIMING.itemTailMs);
    expect(spans[1].startMs).toBeGreaterThan(first.endMs);
    // 19 는 묶음 안내부터 시작한다.
    const group = timeline.clips.find((c) => c.clipId === "q19-group")!;
    expect(spans[18].startMs).toBe(group.startSample / SAMPLES_PER_MS);
  });
  it("toPracticeSet 은 계약 parse 를 통과하고 D-166 승인을 싣는다", () => {
    const spans = itemSpans(placeTimeline(steps, () => 24_000));
    const set = toPracticeSet(source, spans, PILOT);
    expect(listeningPracticeSetSchema.parse(set)).toEqual(set);
    expect(set.approval.decision).toBe("D-166");
    expect(set.items[0].choices[0]).toMatchObject({
      kind: "image",
      image: { key: "pending/test/q01-c1.png" },
    });
    expect(set.items[0].sentences.every((s) => s.ko.length > 0)).toBe(true);
    // 다시 만들어도 같은 ID.
    expect(toPracticeSet(source, spans, PILOT).setId).toBe(set.setId);
    expect(nameUuid("x")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});

describe("원고 꼴(variantSourceSchema)", () => {
  it("그림 문항에 imageContrast 가 없거나 그림 열쇠가 pending/ 이 아니면 거절", () => {
    const raw = JSON.parse(JSON.stringify(makeSource()));
    delete raw.items[0].imageContrast;
    expect(variantSourceSchema.safeParse(raw).success).toBe(false);
    const raw2 = JSON.parse(JSON.stringify(makeSource()));
    raw2.items[0].choices[0].image.key = "figures/q01.svg";
    expect(variantSourceSchema.safeParse(raw2).success).toBe(false);
  });
  it("cast 에 없는 인물 · 번호 차례가 어긋나면 거절", () => {
    const raw = JSON.parse(JSON.stringify(makeSource()));
    raw.items[3].lines[0].who = "nobody";
    expect(variantSourceSchema.safeParse(raw).success).toBe(false);
    const raw2 = JSON.parse(JSON.stringify(makeSource()));
    raw2.items[4].number = 9;
    expect(variantSourceSchema.safeParse(raw2).success).toBe(false);
  });
});

describe("정답 분포", () => {
  it("넷씩이면 고르고, 원본과 같은 자리를 센다", () => {
    const answers = makeSource().items.map((i) => i.answer);
    expect(answerDistribution(answers)).toEqual([4, 4, 4, 4, 4]);
    expect(isAnswerBalanced(answers)).toBe(true);
    expect(isAnswerBalanced([1, 1, 1, 2])).toBe(false);
    expect(sameAnswerPositions([1, 2, 3], [1, 3, 3])).toBe(2);
  });
});

describe("목소리 — 세트 안에서 인물마다 하나", () => {
  it("같은 문항에 같은 소리가 둘이면 뒤 인물이 갈음 목소리", () => {
    const voices = assignVoices(
      {
        a: { speaker: "M", role: "man", label: "가" },
        b: { speaker: "M", role: "man", label: "나" },
        c: { speaker: "W", role: "woman", label: "다" },
      },
      [["a", "b", "a"], ["c"]],
    );
    expect(voices.a.voice).not.toBe(voices.b.voice);
    expect(voices.c.voice).toBe("marin");
  });
  it("ElevenLabs 목소리 고르기는 목록 차례와 무관", () => {
    const list = [
      {
        voice_id: "2",
        name: "Bob",
        category: "premade",
        labels: { gender: "male", age: "middle_aged", accent: "american" },
      },
      {
        voice_id: "1",
        name: "Amy",
        category: "premade",
        labels: { gender: "female", age: "young", accent: "american" },
      },
      {
        voice_id: "3",
        name: "Cal",
        category: "cloned",
        labels: { gender: "male", age: "young", accent: "american" },
      },
    ];
    const a = pickElevenVoices(list);
    const b = pickElevenVoices([...list].reverse());
    expect(a.man.voice_id).toBe("2");
    expect(a.woman.voice_id).toBe("1");
    expect(b.man.voice_id).toBe(a.man.voice_id);
  });
});

/* ───────────── 원본 읽기(합성 글) ───────────── */

describe("parseOriginalScript — 합성한 대본 꼴", () => {
  it("문항 머리 · 말 차례 · 들여 쓴 이어지는 줄 · 무대 지시 · 쪽 바닥", () => {
    const text = [
      "1번 대화를 듣고 고르시오.",
      "M: Hi there. [Phone rings.] How are",
      "     you today?",
      "W: Fine.",
      " - 1 -   ⓒ 시험 기관",
      "2번 다음을 듣고 고르시오.",
      "W: ________",
      "M: Okay.",
    ].join("\n");
    expect(parseOriginalScript(text)).toEqual([
      {
        number: 1,
        lines: [
          { speaker: "M", en: "Hi there. How are you today?" },
          { speaker: "W", en: "Fine." },
        ],
      },
      { number: 2, lines: [{ speaker: "M", en: "Okay." }] },
    ]);
  });
});

describe("summarizeOriginalStructure — 합성한 낱말 시각", () => {
  const w = (word: string, start: number, end = start + 0.3): WhisperWord => ({
    word,
    start,
    end,
  });
  it("묶음 안내 «3번과 4번»의 «4번»은 건너뛰고, 다음 «4번»에서 4 를 잡는다", () => {
    const words = [
      w("1번", 10),
      w("2번", 40),
      w("3번과", 70),
      w("4번", 71),
      w("3번", 75),
      w("4번", 100),
    ];
    expect(
      findItemStarts(words).map((s) => [s.number, words[s.index].start]),
    ).toEqual([
      [1, 10],
      [2, 40],
      [3, 70],
      [4, 100],
    ]);
  });
  it("발문 끝 → 대화 · 답 쓰는 시간 · 처음과 끝 안내를 잰다", () => {
    const summary = summarizeOriginalStructure(
      [
        w("1번", 10),
        w("고르시오.", 15, 16),
        w("Hi", 17),
        w("bye", 20, 21),
        w("2번", 34),
        w("고르시오.", 40, 41),
        w("Yes", 42, 43),
        w("수고하셨습니다", 56),
      ],
      70,
    );
    expect(summary.introSeconds).toBe(10);
    expect(summary.items[0]).toMatchObject({
      number: 1,
      promptToNextWord: 1,
      answerGap: 13,
    });
    expect(summary.items[1]).toMatchObject({ number: 2, answerGap: 13 });
    expect(summary.outroSeconds).toBe(14);
  });
});

/* ───────────── 어휘 등급 ───────────── */

describe("2022 교육과정 기본 어휘 목록 · 등급", () => {
  const listText = [
    "기본 어휘 목록",
    "A",
    "able** (unable)    apple*    ask*",
    "B",
    "bake**    class*    room*    I*",
    "II. 기본 어휘 관련 지침 개정 내용",
    "zebra*",
  ].join("\n");
  const list = parseKrVocabList(listText);
  it("* 초등 · ** 중고 공통 · 표 없음 그 밖, 괄호 파생어는 대표형을 따른다, 목록 뒤는 읽지 않는다", () => {
    expect(list.get("apple")).toBe("E");
    expect(list.get("able")).toBe("M");
    expect(list.get("unable")).toBe("M");
    expect(list.get("i")).toBe("E");
    expect(list.has("zebra")).toBe(false);
  });
  it("굴절형 · 붙은 합성어를 찾는다", () => {
    expect(krBand("asked", list)).toBe("E");
    expect(krBand("baking", list)).toBe("M");
    expect(krBand("classroom", list)).toBe("E");
    expect(krBand("zebra", list)).toBe("off");
  });
  it("인칭 대명사의 격 · 소유 꼴은 주격 표제어를 따른다", () => {
    expect(krBand("my", list)).toBe("E");
    expect(krBand("Me", list)).toBe("E");
    expect(krBand("myself", list)).toBe("E");
    expect(krBand("their", list)).toBe("off");
  });
  it("이름 · 수는 세지 않는다", () => {
    const profile = krProfile(
      ["apple", "bake", "mina", "5"],
      list,
      new Set(["mina"]),
    );
    expect(profile.counted).toBe(2);
    expect(profile.beyondElementary).toBeCloseTo(0.5);
  });
});

describe("사다리 한 줄 · 이름 낱말", () => {
  const ngsl: WordList = {
    formToLemma: new Map([
      ["we", "we"],
      ["go", "go"],
      ["to", "to"],
      ["the", "the"],
      ["park", "park"],
      ["will", "will"],
    ]),
    lemmaRank: new Map([
      ["we", 10],
      ["go", 50],
      ["to", 2],
      ["the", 1],
      ["park", 1500],
      ["will", 30],
    ]),
  };
  it("축약 · 붙임표 낱말은 이름이 아니다", () => {
    expect([...nameTokens(["We'll buy a T-shirt for Mina."], ngsl)]).toEqual([
      "mina",
    ]);
  });
  it("문장당 낱말 · 대화 속도를 잰다", () => {
    const row = ladderRow(
      "시험",
      [{ number: 1, lines: ["We go to the park.", "We go."] }],
      ngsl,
      new Map(),
      { speechSeconds: 3, dialogueSeconds: 4, timedWords: 7 },
    );
    expect(row.totalWords).toBe(7);
    expect(row.wordsPerSentence).toBeCloseTo(3.5);
    expect(row.dialogueWpm).toBeCloseTo(105);
    expect(
      vocabProfile(["park", "we"], ngsl, new Set()).beyond1000,
    ).toBeCloseTo(0.5);
  });
});

describe("solveSheet — 정답 없는 풀이지", () => {
  it("화자는 M · W 만 — 역할 이름 · 근거를 싣지 않는다", () => {
    const source = makeSource();
    source.cast.a.label = "수의사";
    source.cast.b.label = "개 주인";
    const sheet = solveSheet(source, "시험");
    expect(sheet).toContain("- **M**: Hello, item 14.");
    expect(sheet).toContain("- **W**: Thanks. See you later.");
    expect(sheet).not.toMatch(/수의사|개 주인|둘째 말/);
    expect(sheet).toContain("[그림] 그림 3");
    expect(sheet).toContain("### [19~20] 대화를 듣고, 알맞은 것을 고르시오.");
  });
});

/* ───────────── 학년 · 회차 인자 (2026-12-11) ───────────── */

describe("학년 · 회차 인자 — 기본값 없이", () => {
  it("빠지거나 모르는 값은 거절한다", () => {
    expect(() => parseRoundRef(null, "2025-1")).toThrow(/학년 · 회차/);
    expect(() => parseRoundRef("고1", undefined)).toThrow(/학년 · 회차/);
    expect(() => parseRoundRef("고4", "2025-1")).toThrow(/모르는 학년/);
    expect(() => parseRoundRef("고1", "2024-1")).toThrow(/모르는 회차/);
    expect(() => parseRoundRef("고1", "2025-3")).toThrow(/모르는 회차/);
    expect(() => roundFromArgs(["node", "x.ts", "--level", "mid"])).toThrow();
  });
  it("경로 · 계약 학년 값 · 세트 열쇠가 인자를 따른다", () => {
    const ref = roundFromArgs([
      "node",
      "x.ts",
      "--grade",
      "고1",
      "--round",
      "2025-1",
    ]);
    expect(ref).toEqual({ grade: "고1", year: 2025, round: 1 });
    expect(gradeCode(ref)).toBe("high1");
    expect(originalDir(ref)).toBe(
      "/Users/bagsoseon/todays-math-data/listening-originals/고1/2025-1",
    );
    expect(levelDir(ref, "low")).toBe(
      "/Users/bagsoseon/todays-math-data/listening-variants/고1/2025-1/low",
    );
    // 시범(중2 2026-2)의 ID 는 그대로 — 열쇠가 같다.
    expect(setKey({ grade: "중2", year: 2026, round: 2 })).toBe(
      "middle2:2026:2",
    );
  });
  it("처음 안내는 학년을 읽는다 — 중2 는 시범과 같은 글(받아 둔 조각을 그대로 쓴다)", () => {
    expect(introText("mid", "중2")).toBe(
      "지금부터 오늘의 영어 듣기 연습, 중학교 2학년 중 단계를 시작하겠습니다. 대화와 담화는 한 번씩만 나옵니다. 잘 듣고 알맞은 답을 고르세요.",
    );
    expect(introText("high", "고3")).toMatch(/고등학교 3학년 상 단계/);
  });
  it("전사 상한을 넘는 원본만 줄인 사본을 보낸다", () => {
    expect(needsSmallerUpload(19_250_762)).toBe(false);
    expect(needsSmallerUpload(31_578_937)).toBe(true);
  });
});

/* ───────────── 시작 신호음 ───────────── */

describe("시작 신호음 — 우리가 만든 차임", () => {
  const pcm = startChimePcm();
  it("같은 입력이면 같은 바이트 · 1 ~ 1.5초 · 봉우리 -12 dBFS · 앞뒤가 0 근처", () => {
    const again = startChimePcm();
    expect(Buffer.from(again.buffer).equals(Buffer.from(pcm.buffer))).toBe(
      true,
    );
    expect(pcm.length).toBe(START_CHIME_SAMPLES);
    expect(pcm.length / SAMPLES_PER_MS).toBeGreaterThanOrEqual(1000);
    expect(pcm.length / SAMPLES_PER_MS).toBeLessThanOrEqual(1500);
    let peak = 0;
    for (const v of pcm) peak = Math.max(peak, Math.abs(v));
    expect(peak).toBe(Math.round(START_CHIME.peak * 32767));
    expect(Math.abs(pcm[0])).toBeLessThan(50);
    expect(Math.abs(pcm[pcm.length - 1])).toBeLessThan(50);
    const wav = wavBytes(pcm);
    expect(wav.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(wav.length).toBe(44 + pcm.length * 2);
  });
  it("맨 앞에만 넣고, 모든 문장 · 문항 구간을 «신호음 + 쉼»만큼 민다", () => {
    const source = makeSource();
    const signal = {
      samples: START_CHIME_SAMPLES,
      gapMs: START_CHIME.gapAfterMs,
    };
    const plain = itemSpans(placeTimeline(planSetAudio(source), () => 24_000));
    const steps = planSetAudio(source, { startSignal: signal });
    expect(steps[0]).toEqual({ kind: "signal", samples: START_CHIME_SAMPLES });
    expect(steps.filter((s) => s.kind === "signal")).toHaveLength(1);
    const timeline = placeTimeline(steps, () => 24_000);
    expect(timeline.signals).toEqual([
      { startSample: 0, endSample: START_CHIME_SAMPLES },
    ]);
    const shifted = itemSpans(timeline);
    const shiftMs = START_CHIME.totalMs + START_CHIME.gapAfterMs;
    shifted.forEach((span, i) => {
      expect(span.startMs - plain[i].startMs).toBe(shiftMs);
      expect(span.endMs - plain[i].endMs).toBe(shiftMs);
      span.sentences.forEach((s, j) => {
        expect(s.startMs - plain[i].sentences[j].startMs).toBe(shiftMs);
        expect(s.endMs - plain[i].sentences[j].endMs).toBe(shiftMs);
      });
    });
    const set = toPracticeSet(source, shifted, {
      grade: "중2",
      year: 2026,
      round: 2,
    });
    expect(listeningPracticeSetSchema.parse(set)).toEqual(set);
    expect(set.items[0].audio.startMs).toBeGreaterThanOrEqual(shiftMs);
  });
});

/* ───────────── 한 담화 두 문항(sharedWith) ───────────── */

function makePassageSource(): VariantSource {
  const raw = JSON.parse(JSON.stringify(makeSource()));
  raw.items[18] = {
    ...raw.items[18],
    groupIntroKo: "19번과 20번. 다음을 듣고, 물음에 답하시오.",
    stemKo: "남자가 무엇을 말하는지 고르시오.",
    lines: [
      {
        who: "a",
        en: "Hello, listeners. Today I talk about bridges.",
        ko: "안녕하세요.",
      },
      {
        who: "a",
        en: "First, stone bridges. Second, rope bridges.",
        ko: "첫째.",
      },
    ],
  };
  raw.items[19] = {
    ...raw.items[19],
    stemKo: "언급된 다리가 아닌 것을 고르시오.",
    sharedWith: 19,
    lines: [],
  };
  return variantSourceSchema.parse(raw);
}

describe("한 담화 두 문항 — sharedWith", () => {
  it("뒤 문항은 lines 가 비고 앞 문항을 가리킨다 · 어긋나면 거절", () => {
    const source = makePassageSource();
    expect(source.items[19].sharedWith).toBe(19);
    type Raw = {
      items: { lines: unknown[]; sharedWith?: number; groupIntroKo?: string }[];
    };
    const bad = (mutate: (raw: Raw) => void) => {
      const raw = JSON.parse(JSON.stringify(source));
      mutate(raw);
      return variantSourceSchema.safeParse(raw).success;
    };
    expect(bad((r) => (r.items[19].lines = r.items[18].lines))).toBe(false);
    expect(bad((r) => (r.items[19].sharedWith = 20))).toBe(false);
    expect(bad((r) => (r.items[19].sharedWith = 18))).toBe(false);
    expect(bad((r) => delete r.items[19].sharedWith)).toBe(false);
    expect(bad((r) => delete r.items[18].groupIntroKo)).toBe(false);
  });
  it("담화는 한 번 — 묶음 안내 → 담화 → 19 발문 → 답 시간 → 20 발문 → 답 시간", () => {
    const source = makePassageSource();
    const steps = planSetAudio(source);
    const clips = steps.filter((s): s is ClipStep => s.kind === "clip");
    const tail = clips.slice(clips.findIndex((c) => c.clipId === "q19-group"));
    expect(tail.map((c) => c.clipId)).toEqual([
      "q19-group",
      "q19-l0",
      "q19-l1",
      "q19-prompt",
      "q20-prompt",
      "outro",
    ]);
    expect(clips.find((c) => c.clipId === "q19-prompt")!.text).toBe(
      "십구 번. 남자가 무엇을 말하는지 고르시오.",
    );
    expect(clips.find((c) => c.clipId === "q20-prompt")!.text).toBe(
      "이십 번. 언급된 다리가 아닌 것을 고르시오.",
    );
    expect(clips.some((c) => c.clipId.startsWith("q20-l"))).toBe(false);
  });
  it("set.json 에서 두 문항이 같은 audio 구간 · 같은 sentences — 계약 parse 통과", () => {
    const source = makePassageSource();
    const spans = itemSpans(
      placeTimeline(planSetAudio(source), () => 24_000),
      sharedWithMap(source),
    );
    expect(spans).toHaveLength(20);
    const set = toPracticeSet(source, spans, {
      grade: "고3",
      year: 2025,
      round: 1,
    });
    expect(listeningPracticeSetSchema.parse(set)).toEqual(set);
    expect(set.grade).toBe("high3");
    expect(set.items[19].audio).toEqual(set.items[18].audio);
    expect(set.items[19].sentences).toEqual(set.items[18].sentences);
    expect(set.items[19].sentences).toHaveLength(2);
    expect(set.items[19].itemId).not.toBe(set.items[18].itemId);
  });
  it("겹침 · 길이는 담화를 한 번만 센다", () => {
    const source = makePassageSource();
    const spoken = spokenItemTexts(source);
    expect(spoken).toHaveLength(19);
    expect(spoken.map((i) => i.number)).not.toContain(20);
  });
  it("풀이지는 뒤 문항에 «앞 담화» 표시만", () => {
    const sheet = solveSheet(makePassageSource(), "시험");
    expect(sheet).toContain("## 20. 언급된 다리가 아닌 것을 고르시오.");
    expect(sheet).toContain("(19번과 같은 담화)");
    expect(sheet.match(/Hello, listeners/g)).toHaveLength(1);
  });
});

/* ───────────── 원본 읽기 — 묶음 머리 · 그림 상황 대화 ───────────── */

describe("parseOriginalScript — 【묶음】 머리", () => {
  it("【19-20】 뒤에 담화가 오면 19 의 것 — 앞 문항(18)에 붙이지 않는다 · 20 은 담화가 없다", () => {
    const text = [
      "18번 상황을 듣고 Kate 의 말을 고르시오.",
      "W: Kate and Tom are friends.",
      "   In this situation, what would Kate say?",
      "【19-20】 다음을 듣고, 물음에 답하시오.",
      "M: Hello, listeners. Today, bridges.",
      "   Thanks for tuning in.",
      "19번 남자가 무엇을 말하는지 고르시오.",
      "",
      "20번 언급된 다리가 아닌 것을 고르시오.",
      "시그널 IN",
      " ANN : 이것으로 마칩니다.",
    ].join("\n");
    expect(parseOriginalScript(text)).toEqual([
      {
        number: 18,
        lines: [
          {
            speaker: "W",
            en: "Kate and Tom are friends. In this situation, what would Kate say?",
          },
        ],
      },
      {
        number: 19,
        lines: [
          {
            speaker: "M",
            en: "Hello, listeners. Today, bridges. Thanks for tuning in.",
          },
        ],
      },
    ]);
  });
  it("【16-17】 뒤에 «16번»이 바로 오면 문항마다 제 대화 · 빈 답 칸 «M:» 은 빼고 · 안내(ANN)는 말이 아니다", () => {
    const text = [
      "【16-17】 대화를 듣고, 알맞은 응답을 고르시오.",
      "",
      "16번",
      "W: Where are you going?",
      "M:",
      "",
      "17번",
      "M: Hi.",
      "W: Hello.",
      "M:",
      " ANN : 이것으로 마칩니다.",
    ].join("\n");
    expect(parseOriginalScript(text)).toEqual([
      {
        number: 16,
        lines: [{ speaker: "W", en: "Where are you going?" }],
      },
      {
        number: 17,
        lines: [
          { speaker: "M", en: "Hi." },
          { speaker: "W", en: "Hello." },
        ],
      },
    ]);
  });
});

describe("그림 상황에 알맞은 대화 — 보기가 소리뿐", () => {
  it("발문 그림(pending) · 보기 «첫째 대화» ~ «다섯째 대화» · 번호 읽기 «Number one.» 을 받는다", () => {
    const raw = JSON.parse(JSON.stringify(makeSource()));
    const ordinals = ["첫째", "둘째", "셋째", "넷째", "다섯째"];
    const words = ["one", "two", "three", "four", "five"];
    raw.cast.n = { speaker: "M", role: "man", label: "번호 읽는 이" };
    raw.items[14] = {
      ...raw.items[14],
      type: "visual",
      stemKo: "다음 그림의 상황에 가장 적절한 대화를 고르시오.",
      stemImage: {
        key: "pending/test/q15-stem.png",
        width: 600,
        height: 400,
        alt: "카페 계산대에서 주문하는 장면",
        draw: "A flat illustration of a cafe counter. No text.",
      },
      imageContrast: "그림은 하나 — 대화 다섯이 갈린다.",
      choices: ordinals.map((o) => ({ kind: "text", text: `${o} 대화` })),
      lines: words.flatMap((w) => [
        { who: "n", en: `Number ${w}.`, ko: `${w}번.` },
        { who: "b", en: "Can I help you?", ko: "도와드릴까요?" },
        { who: "a", en: "Yes, please.", ko: "네." },
      ]),
    };
    const source = variantSourceSchema.parse(raw);
    const spans = itemSpans(placeTimeline(planSetAudio(source), () => 24_000));
    const set = toPracticeSet(source, spans, {
      grade: "고1",
      year: 2025,
      round: 1,
    });
    expect(set.items[14].choices[0]).toEqual({
      kind: "text",
      text: "첫째 대화",
    });
    expect(set.items[14].sentences).toHaveLength(15);
    expect(set.items[14].sentences[0]).toMatchObject({
      speaker: "M",
      en: "Number one.",
    });
  });
});

/* ───────────── 원본 대화 구간 — 영어로 받아 적은 원본을 대본에 맞대기 ───────────── */

describe("alignDialogueSpans — 영어 전사(whisper language=en)에서 문항마다 대화의 처음 · 끝", () => {
  const stream = (text: string, start: number, step = 0.4): WhisperWord[] =>
    text.split(" ").map((word, i) => ({
      word,
      start: start + i * step,
      end: start + i * step + 0.3,
    }));
  it("앞 다섯 낱말 · 뒤 다섯 낱말이 넷 이상 맞으면 그 사이가 대화 구간 · 못 찾은 문항은 뺀다", () => {
    const words = [
      ...stream("Number one Listen to the dialogue and choose", 0),
      ...stream(
        "Hi Mina where are you going now I am going to the library to study",
        10,
      ),
      ...stream("Number two choose the answer", 30),
      ...stream("Something completely different was said here today", 40),
      ...stream("Number three", 60),
      ...stream("Do you want fifteen apples or twenty please tell me soon", 70),
    ];
    const items = [
      {
        number: 1,
        lines: [
          { speaker: "W", en: "Hi, Mina. Where are you going now?" },
          { speaker: "M", en: "I'm going to the library to study." },
        ],
      },
      {
        number: 2,
        lines: [
          { speaker: "M", en: "This line was never heard at all by whisper." },
        ],
      },
      {
        number: 3,
        lines: [
          {
            speaker: "W",
            en: "Do you want 15 apples or 20? Please tell me soon.",
          },
        ],
      },
    ];
    const spans = alignDialogueSpans(words, items);
    expect(spans.map((s) => s.number)).toEqual([1, 3]);
    expect(spans[0].start).toBe(10);
    expect(spans[0].end).toBeCloseTo(10 + 14 * 0.4 + 0.3);
    expect(spans[1].words).toBe(11);
  });
});
