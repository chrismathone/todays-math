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
 *    쓰는 함수(`buildDictation` · `itemNames` · `settleExam` · 답 창)에 넣은 출력의 지문을 박는다. 신호가 안 쓰는 곳(채점 · 판정 ·
 *    주석 · 꼴)을 고치면 울지 않는다. 울면 사실이 바뀐 것이다 — «지문만 갈기»를 내놓지 않고 신호 갈래 · 리드와 정하게 한다.
 * 3. 신호 폴더에 새 파일이 생기면 운다 — `FILES` 나 `NOT_COMPUTE`(까닭과 함께) 가운데 하나에 넣는다.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildDictation,
  itemNames,
} from "@/lib/english/listening/practice/dictation";
import {
  EXAM_ANSWER_WINDOW_MS,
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
  dictation: "0612dc33eff0cd29ac500cd94de007f80aa080e75b4c1c40a7983d3d90b3c494",
  names: "39994d5f8096d68840944eb348736a6dca1a38395a75e4ff83e5a5e26eae5336",
  exam: "2fe0bdba5e5f947181b7772e136cd64915e1f56d5a2437df8dbdd6a6d9bd74da",
};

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
  const out: { state: ExamState; now: string }[] = [];
  for (const state of [base, played, ended])
    for (const now of [1_000, 31_999, 32_001, 35_000, 75_000, 600_000])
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
      exam: "../exam.ts settleExam · EXAM_ANSWER_WINDOW_MS(실전 시각 정산 · 답 창)",
    };
    expect(
      changed,
      [
        `연습 갈래의 «그 판을 풀 때의 사실»이 바뀌었다: ${changed.map((k) => where[k]).join(" · ")}.`,
        "신호가 안 쓰는 곳(채점 · 판정 · 주석 · 꼴)만 고쳤으면 이 시험은 울지 않는다 — 운 것은 신호가 쓰는 출력이 바뀐 것이다(지문만 갈 일이 아니다).",
        "🔴 갈아 박기 전에 신호 갈래 · 리드와 정한다. 이 두 파일은 결과 캐시의 열쇠에 없다 — 이미 저장된 옛 판의 결과는 옛 지면 · 옛 창의 값 그대로이고, 아직 계산 안 된 옛 판(그리고 규칙 지문이 바뀌어 다시 계산되는 판)은 새 지면 · 새 창으로 푼다. 판의 사실을 판에 싣기 전까지 남는 틈이다(signals.md §7.5).",
        `정했으면 ${SELF} 의 PRACTICE_FACTS 를 아래 값으로 갈아 박고, 정한 것을 signals.md §7.5 에 한 줄 적는다.`,
        `const PRACTICE_FACTS = ${JSON.stringify(now, null, 2)};`,
      ].join("\n"),
    ).toEqual([]);
  });
});
