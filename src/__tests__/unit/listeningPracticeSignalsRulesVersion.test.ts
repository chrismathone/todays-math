// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 규칙 지문(2차 검토 2F2 · 3차 3F1). 판마다의 계산 결과는 캐시다. 끝난 판은 판 번호도 꾸러미도 다시 바뀌지
 * 않으므로, 계산을 고치고 캐시 열쇠가 그대로면 그 판들은 옛 값이 **영영** 나온다.
 *
 * 1. 신호 폴더 — 저장되는 값을 정할 수 있는 파일(`FILES`)의 바이트 지문(sha256 · 줄바꿈은 LF)을 소스 상수 `SIGNAL_RULES_PIN`
 *    (`signals/rulesDigest.ts`)에 적고, 그 지문(`SIGNAL_RULES_DIGEST`)을 결과 캐시의 **열쇠**로 쓴다. 이 시험은 «적힌 값 = 지금
 *    파일»만 본다. 파일이 바뀌면 울고, 실패 글이 주는 값으로 갈아 박으면 열쇠가 바뀌어 다음 읽기가 다시 계산한다 — 뜻이 바뀐
 *    고침을 «뜻은 그대로»로 잘못 골라도 옛 값이 남지 않는다(3F1 — 고르는 일이 안전해졌다). 규칙 판 번호는 이름표다.
 * 2. 연습 갈래의 «그 판을 풀 때의 사실»(`../dictation.ts` 받아쓰기 지면 · `../exam.ts` 실전 시각 정산)은 열쇠에 넣지 않는다(넣으면
 *    그 갈래가 고칠 때마다 끝난 옛 판을 새 지면으로 다시 푼다 — 2차 2F2 ②). 대신 **값 지문** — 지어낸 문장 · 실전 상태를 신호가
 *    쓰는 함수(`USED` — `buildDictation` · `itemNames` · `numberValue` · `normalizeTyped` · `settleExam` …)에 넣은 출력의 지문을
 *    박고(4차 4F1 — 빈칸 셋 문장 · 늦은 음성 끝 알림 등으로 넓혔다), 기능어 · 숫자 낱말 표는 낱말마다 훑고(`SCAN_WORDS`), 신호가
 *    쓰는 상수 다섯은 값 그대로 박는다(`PRACTICE_CONSTANTS`). `USED` 밖(채점 · 통과 점수 · 재생기 반올림 여유 · 주석)을 고치면
 *    울지 않는다. 울면 사실이 바뀐 것이다 — «지문만 갈기»를 내놓지 않고 신호 갈래 · 리드와 정하게 한다.
 * 커밋 훅(lint-staged — 4S1)이 신호 폴더 · dictation.ts · exam.ts 를 건드린 커밋에서 이 파일을 돌린다.
 * 3. 신호 폴더에 새 파일이 생기면 운다 — `FILES` 나 `NOT_COMPUTE`(까닭과 함께) 가운데 하나에 넣는다.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BASIC_CANDIDATES_PER_BLANK,
  BASIC_MAX_BLANKS,
  buildDictation,
  itemNames,
} from "@/lib/english/listening/practice/dictation";
import {
  EXAM_ANSWER_WINDOW_MS,
  EXAM_GRACE_MS,
  EXAM_PLAY_SLACK_MS,
  settleExam,
  startExam,
  type ExamState,
} from "@/lib/english/listening/practice/exam";
import { SIGNAL_RULES_VERSION } from "@/lib/english/listening/practice/signals/constants";
import {
  SIGNAL_RULES_DIGEST,
  SIGNAL_RULES_PIN,
} from "@/lib/english/listening/practice/signals/rulesDigest";

const DIR = "src/lib/english/listening/practice/signals";
const PIN_FILE = `${DIR}/rulesDigest.ts`;
const SELF = "src/__tests__/unit/listeningPracticeSignalsRulesVersion.test.ts";

/** 저장되는 판마다의 결과를 정할 수 있는 파일(신호 폴더) — 규칙 지문 · 캐시 열쇠에 든다 */
const FILES = [
  "constants.ts",
  "dictationSignals.ts",
  "examSignals.ts",
  "heads.ts",
  "inputs.ts",
  "pageSignals.ts",
  "runSignals.ts",
  "timeline.ts",
  "words.ts",
];

/** 신호 폴더에서 저장되는 결과를 정하지 않는 파일 — 까닭 */
const NOT_COMPUTE: Record<string, string> = {
  "http.ts": "받는 길 · 교사 읽기 길(본문 상한 · 쿼리)",
  "rejudge.ts": "읽을 때 덧씌우는 다시 판정 — 저장된 결과를 바꾸지 않는다",
  "rulesDigest.ts": "규칙 지문 그 자체(이 시험이 지킨다)",
  "runtime.server.ts": "운영 배선(DB · 세트 목록 · 반 학생)",
  "service.ts":
    "받기 · 읽기의 차례(결과 서명 · 펴는 상한 · 요약) — 계산의 입력(문항 문맥 `runItemOf` 포함)은 inputs.ts · heads.ts",
  "store.ts":
    "꾸러미 받기 · 결과 캐시 표 읽기 · 쓰기 — 판 · 실전 줄의 칸 읽기는 heads.ts",
  "summary.ts":
    "요약 · 취약 낱말 차례 · 유형 — 저장하지 않고 읽을 때마다 결과에서 낸다",
};

/**
 * 🔴 연습 갈래의 판의 사실 — 값 지문(부분마다). 손으로 고치는 곳은 여기 한 곳이고, 실패 글이 갈아 박을 값을 통째로 준다 —
 * 단 신호 갈래 · 리드와 정한 뒤에(실패 글).
 */
const PRACTICE_FACTS = {
  dictation: "97900a0a2dbcb4896007fdefdc4aa845bb8c79a4e5013d7c778684b0776ba476",
  names: "39994d5f8096d68840944eb348736a6dca1a38395a75e4ff83e5a5e26eae5336",
  exam: "ada19624c0938b35ab76bd61b8742d074ffcf9ca9cf153ce5437cff7f0f02e1b",
  scan: "abe737648a36580ede3710be3d71a9ba4e58f742035c24e8e38b8bfdcccd3ee6",
};

/**
 * 🔴 신호가 쓰는 연습 갈래의 상수 — 값 그대로 박는다(4차 검토 4F1 — 고정 입력이 그 갈래를 밟든 안 밟든 운다).
 * 묶음이 안 밟는 상수(빈칸 상한 · 재생 늦춤)는 값 지문만으로는 초록이었다.
 */
const PRACTICE_CONSTANTS = {
  BASIC_MAX_BLANKS: 3,
  BASIC_CANDIDATES_PER_BLANK: 4,
  EXAM_ANSWER_WINDOW_MS: 10_000,
  EXAM_GRACE_MS: 2_000,
  EXAM_PLAY_SLACK_MS: 10_000,
};
const practiceConstants = (): typeof PRACTICE_CONSTANTS => ({
  BASIC_MAX_BLANKS,
  BASIC_CANDIDATES_PER_BLANK,
  EXAM_ANSWER_WINDOW_MS,
  EXAM_GRACE_MS,
  EXAM_PLAY_SLACK_MS,
});

/** 신호가 쓰는 연습 갈래의 함수 — 이 밖(채점 `scoreDictation` · `judgeSlot` · `gradeExam` · `examNextOpensAt` · 주석)을 고치면 울지 않는다 */
const USED = [
  "dictation.ts: buildDictation · itemNames · tokenize · basicBlankIndexes · numberValue · normalizeTyped(numberValue 가 거친다) · 기능어 표 · 숫자 낱말 표",
  "exam.ts: settleExam · examDeadline · moveOn",
  `상수 다섯: ${Object.keys(PRACTICE_CONSTANTS).join(" · ")}`,
];

/**
 * 낱말 훑기 — 기능어 · 숫자 낱말 표는 내보내지 않으므로 넉넉한 낱말 목록을 하나씩 문장에 넣어 기본형 빈칸을 본다(4F1).
 * 표에서 낱말 하나를 넣거나 빼면 · 짧은 낱말 문턱 · 숫자 판정(대문자 첫머리 — normalizeTyped)이 바뀌면 운다.
 *  - «It is w.»: w 가 후보인가(기능어 · 짧은 낱말이면 빈칸 없음)
 *  - «It is w or elephants.»: w 가 숫자로 먼저 뽑히나(숫자가 아니면 더 긴 elephants)
 *  - «W is it.»: 첫머리 대문자 — 숫자 낱말은 소문자로 바꿔 읽는다
 */
const SCAN_WORDS = [
  // 기능어 표(지금 것)
  ..."a an the i you he she it we they me him her us them my your his its our their mine yours ours theirs".split(
    " ",
  ),
  ..."this that these those one ones someone something anyone anything everyone everything".split(
    " ",
  ),
  ..."am is are was were be been being do does did done have has had will would can could shall should may might must".split(
    " ",
  ),
  ..."in on at to for of with from by about into over after before up down out off than through during until".split(
    " ",
  ),
  ..."and or but so if because when while as then also too very just not no yes".split(
    " ",
  ),
  ..."oh okay ok well um uh hi hello hey bye there here what who whom whose how why where which".split(
    " ",
  ),
  ..."let get got go going all some any much many more most really sure".split(
    " ",
  ),
  // 표 밖의 흔한 낱말(넣으면 운다)
  ..."around above below near along across behind under without within since toward against".split(
    " ",
  ),
  ..."each every both either neither other another such own same few less least lot lots".split(
    " ",
  ),
  ..."maybe please thanks thank sorry right left good bad new old big small".split(
    " ",
  ),
  // 짧은 내용어(문턱)
  ..."ox ax pi cat dog sun box red map pen cup bus car".split(" "),
  // 숫자 낱말 표 · 합성
  ..."zero two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  ),
  ..."twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million dozen first second half".split(
    " ",
  ),
  "twenty-five",
  "one-hundred",
  "two-thousand",
  "ninety-nine",
  "25",
  "1,500",
  "7:30",
  "3.50",
];
const capital = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const fileDigest = (file: string) =>
  sha(readFileSync(`${DIR}/${file}`, "utf8").replace(/\r\n/g, "\n"));
/** 파일 목록의 지문 — 이름 차례로 «이름 지문» 줄을 이어 잰다(`rulesDigest.ts` 의 `digest`) */
const digestOf = (files: Record<string, string>) =>
  sha(
    Object.keys(files)
      .sort()
      .map((f) => `${f} ${files[f]}\n`)
      .join(""),
  );

/** 지어낸 문장 — 줄임 · 붙임표 · 시각 · 소수 · 천 단위 쉼표 · 이름(화자) · 약어 */
const SENTENCES = [
  { index: 1, speaker: "Minji", en: "Minji, I don't think it's ready yet." },
  {
    index: 2,
    speaker: "Junho",
    en: "It's a well-known twenty-five-year-old shop near Junho's house.",
  },
  {
    index: 3,
    speaker: "Minji",
    en: "The bus leaves at 7:30 and the ticket costs 3.50 dollars.",
  },
  {
    index: 4,
    speaker: "Junho",
    en: "About 1,200 people came, and each paid 12,000 won!",
  },
  { index: 5, speaker: "M", en: "Okay. Let's meet at 9 a.m., Mr. Kim." },
  { index: 6, speaker: "W", en: "Why not? We can't miss the 2nd-floor sale." },
  // 4F1 — 기본형 빈칸 셋(후보 아홉 이상) · thousand 합성 · 첫머리 대문자 숫자 낱말 · 세 글자 내용어 · 기능어가 유일한 긴 낱말
  {
    index: 7,
    speaker: "M",
    en: "Our science club planned seven outdoor trips, twelve museum visits, and several weekend camping events.",
  },
  { index: 8, speaker: "W", en: "We sold two thousand tickets." },
  { index: 9, speaker: "M", en: "Twenty students came." },
  { index: 10, speaker: "W", en: "The cat ran." },
  { index: 11, speaker: "M", en: "Kids ran about." },
  { index: 12, speaker: "W", en: "It costs one hundred dollars." },
];

/** 실전 상태 몇 — 문항 셋 · 걸음 둘(둘째는 묶음) · 보인 때만 · 재생 · 음성 끝 알림 · 답 하나 */
const T0 = Date.UTC(2026, 11, 11, 1);
const at = (ms: number) => new Date(T0 + ms).toISOString();
function examStates(): { state: ExamState; now: string }[] {
  const base = startExam(
    [
      { itemId: "q1", type: "purpose", answer: 2, choiceCount: 5 },
      { itemId: "q2", type: "reply", answer: 1, choiceCount: 5 },
      { itemId: "q3", type: "reply", answer: 4, choiceCount: 5 },
    ],
    [
      { items: [0], durationMs: 20_000 },
      { items: [1, 2], durationMs: 30_000 },
    ],
    at(0),
  );
  const played: ExamState = {
    ...base,
    steps: base.steps.map((s, i) =>
      i === 0 ? { ...s, playedAt: at(3_000) } : s,
    ),
  };
  const ended: ExamState = {
    ...played,
    steps: played.steps.map((s, i) =>
      i === 0 ? { ...s, audioEndedAt: at(21_000) } : s,
    ),
    entries: played.entries.map((e, i) =>
      i === 0 ? { ...e, choice: 2, answeredAt: at(25_000) } : e,
    ),
  };
  // 4F1 — 음성 끝 알림이 «보인 때 + 늦춤 + 길이»보다 늦다(늦춤 상한을 밟는다): 재생 8초 · 알림 33초(첫 걸음 20초)
  const late: ExamState = {
    ...base,
    steps: base.steps.map((s, i) =>
      i === 0 ? { ...s, playedAt: at(8_000), audioEndedAt: at(33_000) } : s,
    ),
  };
  const out: { state: ExamState; now: string }[] = [];
  for (const state of [base, played, ended, late])
    for (const now of [
      1_000, 31_999, 32_001, 35_000, 42_001, 45_000, 75_000, 600_000,
    ])
      out.push({ state, now: at(now) });
  return out;
}

/** 신호가 쓰는 연습 갈래의 출력 — 부분마다 지문 */
function practiceFacts(): typeof PRACTICE_FACTS {
  const names = itemNames(SENTENCES);
  return {
    dictation: sha(
      JSON.stringify(
        SENTENCES.flatMap((s) =>
          (["basic", "advanced"] as const).map((form) =>
            buildDictation(s.en, form, names),
          ),
        ),
      ),
    ),
    names: sha(JSON.stringify([...names].sort())),
    scan: sha(
      JSON.stringify(
        SCAN_WORDS.map((w) =>
          [`It is ${w}.`, `It is ${w} or elephants.`, `${capital(w)} is it.`]
            .map((en) => buildDictation(en, "basic", new Set()).answers)
            .join("|"),
        ),
      ),
    ),
    exam: sha(
      JSON.stringify({
        window: EXAM_ANSWER_WINDOW_MS,
        settled: examStates().map(({ state, now }) => settleExam(state, now)),
      }),
    ),
  };
}

describe("규칙 지문 — 결과 캐시의 열쇠(2차 2F2 · 3차 3F1)", () => {
  it("신호 폴더의 파일은 다 «지문» · «계산 아님» 가운데 하나에 있다(새 파일은 갈래를 정한다)", () => {
    const files = readdirSync(DIR)
      .filter((f) => f.endsWith(".ts"))
      .sort();
    expect(
      files,
      "신호 폴더에 새 파일이 생겼거나 빠졌다 — 저장되는 결과를 정할 수 있으면 FILES 에(그리고 실패 글대로 rulesDigest.ts 를 갈아 박는다), 아니면 NOT_COMPUTE 에 까닭과 함께 넣는다",
    ).toEqual([...FILES, ...Object.keys(NOT_COMPUTE)].sort());
  });

  it("rulesDigest.ts 에 적힌 지문 = 지금 파일 — 다르면 갈아 박는다(열쇠가 바뀌어 다음 읽기가 다시 계산한다)", () => {
    const files = Object.fromEntries(FILES.map((f) => [f, fileDigest(f)]));
    const pinned: Record<string, string> = SIGNAL_RULES_PIN.files;
    const changed = [...new Set([...FILES, ...Object.keys(pinned)])].filter(
      (f) => files[f] !== pinned[f],
    );
    const pin = JSON.stringify({ files, digest: digestOf(files) }, null, 2);
    const advice = [
      `신호 결과를 정하는 파일이 바뀌었다: ${changed.join(" · ")}.`,
      `${PIN_FILE} 의 SIGNAL_RULES_PIN 을 아래 값으로 통째로 바꾼다. 결과 캐시의 열쇠가 이 지문이라, 갈아 박으면 다음 읽기들이 판마다 원 기록(꾸러미)에서 다시 계산한다 — 옛 값은 남지 않는다.`,
      `저장되는 값이 바뀌는 고침이면 ${DIR}/constants.ts 의 SIGNAL_RULES_VERSION(지금 ${SIGNAL_RULES_VERSION})도 1 올리고 그 위 주석에 한 줄을 적는다 — 사람이 읽는 판 이름표다(번호를 고치면 이 시험이 한 번 더 운다 — 그 값으로 갈아 박는다). 주석 · 꼴 · 이름 · 옮김뿐이면 번호는 둔다(값은 «다시 계산 한 번»이다).`,
      `export const SIGNAL_RULES_PIN = ${pin};`,
    ].join("\n");
    expect(changed, advice).toEqual([]);
    expect(SIGNAL_RULES_PIN.digest, advice).toBe(digestOf(files));
    expect(SIGNAL_RULES_DIGEST).toBe(SIGNAL_RULES_PIN.digest);
  });

  it("규칙 판 번호는 1 이상의 정수 · 번호는 constants.ts 에 있어 지문에 든다(번호만 올려도 열쇠가 바뀐다)", () => {
    expect(Number.isInteger(SIGNAL_RULES_VERSION)).toBe(true);
    expect(SIGNAL_RULES_VERSION).toBeGreaterThanOrEqual(1);
    expect(readFileSync(`${DIR}/constants.ts`, "utf8")).toContain(
      `export const SIGNAL_RULES_VERSION = ${SIGNAL_RULES_VERSION};`,
    );
    expect(FILES).toContain("constants.ts");
  });
});

describe("연습 갈래의 판의 사실 — 값 지문(3차 3F1 의 2)", () => {
  it("신호가 쓰는 출력(받아쓰기 지면 · 이름 · 실전 시각 정산 · 답 창)이 박은 값과 같다", () => {
    const now = practiceFacts();
    const changed = (Object.keys(now) as (keyof typeof now)[]).filter(
      (k) => now[k] !== PRACTICE_FACTS[k],
    );
    const where: Record<keyof typeof now, string> = {
      dictation: "../dictation.ts buildDictation(받아쓰기 지면 — 칸 → 낱말)",
      names: "../dictation.ts itemNames(빈칸에서 빼는 이름)",
      scan: "../dictation.ts 기능어 표 · 숫자 낱말 표 · 짧은 낱말 문턱 · numberValue · normalizeTyped(낱말 훑기)",
      exam: "../exam.ts settleExam · EXAM_ANSWER_WINDOW_MS(실전 시각 정산 · 답 창)",
    };
    expect(
      changed,
      [
        `연습 갈래의 «그 판을 풀 때의 사실»이 바뀌었다: ${changed.map((k) => where[k]).join(" · ")}.`,
        `신호가 쓰는 것: ${USED.join(" / ")}. 이 밖만 고쳤으면 이 시험은 울지 않는다 — 운 것은 신호가 쓰는 출력이 바뀐 것이다(지문만 갈 일이 아니다).`,
        "🔴 갈아 박기 전에 신호 갈래 · 리드와 정한다. 이 두 파일은 결과 캐시의 열쇠에 없다 — 이미 저장된 옛 판의 결과는 옛 지면 · 옛 창의 값 그대로이고, 아직 계산 안 된 옛 판(그리고 규칙 지문이 바뀌어 다시 계산되는 판)은 새 지면 · 새 창으로 푼다. 판의 사실을 판에 싣기 전까지 남는 틈이다(signals.md §7.5).",
        `정했으면 ${SELF} 의 PRACTICE_FACTS 를 아래 값으로 갈아 박고, 정한 것을 signals.md §7.5 에 한 줄 적는다.`,
        `const PRACTICE_FACTS = ${JSON.stringify(now, null, 2)};`,
      ].join("\n"),
    ).toEqual([]);
  });

  it("신호가 쓰는 연습 갈래의 상수 다섯이 박은 값과 같다(4차 4F1 — 고정 입력이 밟든 안 밟든)", () => {
    expect(
      practiceConstants(),
      [
        `연습 갈래에서 신호가 쓰는 상수가 바뀌었다. 신호가 쓰는 것: ${USED.join(" / ")}.`,
        "🔴 받아쓰기 지면 · 실전 시각 정산이 바뀐다 — 갈아 박기 전에 신호 갈래 · 리드와 정한다(signals.md §7.5). 정했으면 PRACTICE_CONSTANTS 를 새 값으로 · 값 지문 시험이 같이 울면 그 값도 갈아 박는다.",
      ].join("\n"),
    ).toEqual(PRACTICE_CONSTANTS);
  });
});
