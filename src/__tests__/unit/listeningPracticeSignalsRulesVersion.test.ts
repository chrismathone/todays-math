// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 규칙 판 번호를 잊지 않게(2차 검토 2F2 · 리드 2026-12-11 «2F2 ② 도 지문 안에»). 판마다의 계산 결과는 규칙 판
 * 번호(`SIGNAL_RULES_VERSION`)와 함께 저장한 캐시다. 끝난 판은 판 번호도 꾸러미도 다시 바뀌지 않으므로, 계산을 고치고 번호를 안
 * 올리면 그 판들은 옛 값이 **영영** 나온다 — 사람이 올리는 번호를 이 시험이 대신 기억한다.
 *
 * 저장되는 값을 정할 수 있는 파일(`FILES`)의 바이트 지문(sha256 · 줄바꿈은 LF 로 맞춰 잰다)을 규칙 판 번호와 함께 박아 둔다.
 * 파일이 바뀌면 운다 — 목적은 사람이 «규칙 판을 올릴지, 지문만 고칠지»를 고르게 하는 것이다(고르는 법은 실패 글에 있다).
 *  - 신호 폴더의 계산 파일 · 판 줄 읽기(`heads.ts` — 계산의 입력 칸) · 판 줄 → 입력(`inputs.ts`).
 *  - 연습 갈래의 «그 판을 풀 때의 사실»(`PRACTICE_FACTS`) — `../dictation.ts`(받아쓰기 지면 — 칸 → 낱말) · `../exam.ts`(실전
 *    답 창 · 시각 정산 `settleExam`). 이것이 바뀌면 규칙 판을 올려 다시 계산할 때 옛 판을 새 지면 · 새 창으로 푼다 — 그래서 실패
 *    글이 따로 경고한다(검토 2F2 ②).
 *  - 신호 폴더에 새 파일이 생기면 운다 — `FILES` 나 `NOT_COMPUTE`(까닭과 함께) 가운데 하나에 넣는다.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIGNAL_RULES_VERSION } from "@/lib/english/listening/practice/signals/constants";

const DIR = "src/lib/english/listening/practice/signals";
const SELF = "src/__tests__/unit/listeningPracticeSignalsRulesVersion.test.ts";

/** 연습 갈래의 파일 — 그 판을 풀 때의 사실(신호 폴더 밖) */
const PRACTICE_FACTS = ["../dictation.ts", "../exam.ts"];

/** 저장되는 판마다의 결과를 정할 수 있는 파일(신호 폴더 기준 경로) */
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
  ...PRACTICE_FACTS,
];

/** 신호 폴더에서 저장되는 결과를 정하지 않는 파일 — 까닭 */
const NOT_COMPUTE: Record<string, string> = {
  "http.ts": "받는 길 · 교사 읽기 길(본문 상한 · 쿼리)",
  "rejudge.ts": "읽을 때 덧씌우는 다시 판정 — 저장된 결과를 바꾸지 않는다",
  "runtime.server.ts": "운영 배선(DB · 세트 목록 · 반 학생)",
  "service.ts":
    "받기 · 읽기의 차례(결과 서명 · 펴는 상한 · 요약) — 계산의 입력은 inputs.ts · heads.ts",
  "store.ts":
    "꾸러미 받기 · 결과 캐시 표 읽기 · 쓰기 — 판 · 실전 줄의 칸 읽기는 heads.ts",
  "summary.ts":
    "요약 · 취약 낱말 차례 · 유형 — 저장하지 않고 읽을 때마다 결과에서 낸다",
};

/** 🔴 규칙 판 번호와 그 판의 지문 — 손으로 고치는 곳은 여기 한 곳(실패 글이 갈아 박을 값을 통째로 준다) */
const FINGERPRINT = {
  rulesVersion: 2,
  files: {
    "constants.ts":
      "4b141a59e5b52a867b013dab9f87e101df94d29852f336b765ce6b7481984bdc",
    "dictationSignals.ts":
      "b68aa340da14dd42571aeafc58d2f99ec33006dc08449e1eea8da587294b3aba",
    "examSignals.ts":
      "cbf0549d850ad5d2f6d5d7d58cc4ed109435cf5e17cdbb85c46700743f42b3df",
    "heads.ts":
      "17bbad68ac2558e1ba7ab1384699f86e2d86d8d177434579592aa40182b0c2b8",
    "inputs.ts":
      "b7001aae1fd36e059e618100fcbec48491362e0e2d1d9e473225ff917cf10e91",
    "pageSignals.ts":
      "8bd64dbd2184ebd7e82473ea9894b00b05f60d258dc338bca3cf86f448e8aa43",
    "runSignals.ts":
      "27cfa009bc5bef7df010105719bab6c258e2c3db10b6e59625530a51bbeea0d2",
    "timeline.ts":
      "e492d7c7503a8e4298188095cabc75aca2d86431d4242d3fd4b7775fec8696fc",
    "words.ts":
      "3689456cebe581aeef31a534aa80b3c751bbbf1c047f974f9a79af4efc8928bf",
    "../dictation.ts":
      "d5affdf1b989dd6e4ca8b385a830fae851c3e9244e750ad7de7b4a05bc8d2fe1",
    "../exam.ts":
      "5c9e8e9d6234381e868e0f345f313a975d1c952e70b286fdfa2bd45e625d1fba",
  },
};

/** 붙여 넣은 값 그대로 읽는다(타입 표시 없이 갈아 박아도 되게) */
const pinned: Record<string, string> = FINGERPRINT.files;

const fingerprint = (file: string) =>
  createHash("sha256")
    .update(readFileSync(`${DIR}/${file}`, "utf8").replace(/\r\n/g, "\n"))
    .digest("hex");

/** 실패 글 — 무엇이 바뀌었나 · 고르는 법 · 갈아 박을 값 */
function advice(changed: string[], pin: string): string {
  const facts = changed.filter((f) => PRACTICE_FACTS.includes(f));
  return [
    `신호 결과를 정할 수 있는 파일이 바뀌었다: ${changed.join(" · ")}. 규칙 판(SIGNAL_RULES_VERSION = ${SIGNAL_RULES_VERSION})은 그대로다 — 둘 가운데 하나를 고른다.`,
    `① 저장된 결과의 값이 바뀌는 고침 → ${DIR}/constants.ts 의 SIGNAL_RULES_VERSION 을 1 올린다(다음 읽기들이 판마다 꾸러미에서 다시 계산한다). 그러면 이 시험이 한 번 더 운다 — 그때 그 실패 글의 값으로 FINGERPRINT 를 갈아 박는다.`,
    `② 뜻이 안 바뀐 고침(주석 · 꼴 · 이름 · 옮김 · 신호가 안 쓰는 곳만 고침) → 번호는 그대로 두고 ${SELF} 의 FINGERPRINT 를 아래 값으로 통째로 바꾼다.`,
    ...(facts.length
      ? [
          `🔴 ${facts.join(" · ")} 는 연습 갈래의 «그 판을 풀 때의 사실»이다(받아쓰기 지면 — 칸 → 낱말 · 실전 답 창 · 시각 정산). 그 사실이 안 바뀐 고침이면 ②. ` +
            "사실이 바뀌면 — ① 은 이미 끝난 옛 판도 새 지면 · 새 창으로 다시 계산하고(옛 판의 키가 새 칸에 안 맞을 수 있다), ② 는 저장된 옛 판은 옛 값 · 아직 계산 안 된 옛 판은 새 지면으로 푼다. " +
            "어느 쪽이 맞는지 신호 갈래 · 리드와 정한다(signals.md §7.5 — 판의 사실을 판에 싣는 길).",
        ]
      : []),
    `const FINGERPRINT = ${pin};`,
  ].join("\n");
}

describe("규칙 판 번호 — 계산 파일 지문(2차 검토 2F2)", () => {
  it("신호 폴더의 파일은 다 «지문» · «계산 아님» 가운데 하나에 있다(새 파일은 갈래를 정한다) · 지문의 파일 = FILES", () => {
    const files = readdirSync(DIR)
      .filter((f) => f.endsWith(".ts"))
      .sort();
    expect(
      files,
      "신호 폴더에 새 파일이 생겼거나 빠졌다 — 저장되는 결과를 정할 수 있으면 FILES · FINGERPRINT 에, 아니면 NOT_COMPUTE 에 까닭과 함께 넣는다",
    ).toEqual(
      [
        ...FILES.filter((f) => !f.startsWith("../")),
        ...Object.keys(NOT_COMPUTE),
      ].sort(),
    );
    expect(Object.keys(pinned).sort()).toEqual([...FILES].sort());
  });

  it("지문 파일의 바이트가 바뀌었으면 규칙 판을 올렸거나 지문을 갈아 박았다", () => {
    const now = Object.fromEntries(FILES.map((f) => [f, fingerprint(f)]));
    const changed = FILES.filter((f) => now[f] !== pinned[f]);
    const pin = JSON.stringify(
      { rulesVersion: SIGNAL_RULES_VERSION, files: now },
      null,
      2,
    );
    if (SIGNAL_RULES_VERSION === FINGERPRINT.rulesVersion)
      expect(changed, advice(changed, pin)).toEqual([]);
    else
      expect.fail(
        `규칙 판이 바뀌었다(${FINGERPRINT.rulesVersion} → ${SIGNAL_RULES_VERSION}) — ${SELF} 의 FINGERPRINT 를 아래 값으로 통째로 바꾼다:\nconst FINGERPRINT = ${pin};`,
      );
  });

  it("규칙 판 번호는 1 이상의 정수 · 지문의 번호보다 낮아지지 않는다", () => {
    expect(Number.isInteger(SIGNAL_RULES_VERSION)).toBe(true);
    expect(SIGNAL_RULES_VERSION).toBeGreaterThanOrEqual(
      FINGERPRINT.rulesVersion,
    );
  });
});
