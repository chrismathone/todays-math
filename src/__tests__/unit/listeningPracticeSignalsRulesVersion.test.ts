// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 규칙 판 번호를 잊지 않게(2차 검토 2F2). 판마다의 계산 결과는 규칙 판 번호(`SIGNAL_RULES_VERSION`)와 함께
 * 저장한 캐시다. 끝난 판은 판 번호도 꾸러미도 다시 바뀌지 않으므로, 계산을 고치고 번호를 안 올리면 그 판들은 옛 값이 **영영**
 * 나온다 — 사람이 올리는 번호를 이 시험이 대신 기억한다.
 *
 * 저장되는 값을 정하는 파일(`COMPUTE`)의 바이트 지문(sha256 · 줄바꿈은 LF 로 맞춰 잰다)을 규칙 판 번호와 함께 박아 둔다.
 *  - 계산 파일이 바뀌었는데 번호가 그대로면 빨강 → 저장된 값이 바뀌는 고침이면 `constants.ts` 의 번호를 올린다 · 값이 안 바뀌는
 *    고침(주석 · 꼴 · 이름)이면 아래 `FINGERPRINT` 의 지문만 갈아 박는다.
 *  - 번호를 올렸으면 빨강 → 아래 `FINGERPRINT` 를 새 번호와 지금 지문으로 갈아 박는다(실패 글에 지금 지문이 있다).
 *  - 폴더에 새 파일이 생기면 빨강 → `COMPUTE` 나 `NOT_COMPUTE`(까닭과 함께) 가운데 하나에 넣는다.
 *
 * 🔴 폴더 밖에도 저장되는 값을 정하는 코드가 있다 — 연습 갈래의 `../dictation.ts`(`buildDictation` — 칸 → 낱말) ·
 *    `../exam.ts`(`EXAM_ANSWER_WINDOW_MS` · `settleExam`). 이것들은 분석 규칙이 아니라 «그 판을 풀 때의 사실»이라 규칙 판을 올려
 *    다시 계산하면 옛 판을 새 지면 · 새 창으로 푼다(검토 2F2 ②). 그래서 여기서 지문을 박지 않는다 — 판의 사실을 판에 싣는 일은
 *    남은 것이다(signals.md §7).
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIGNAL_RULES_VERSION } from "@/lib/english/listening/practice/signals/constants";

const DIR = "src/lib/english/listening/practice/signals";

/** 저장되는 판마다의 결과를 정하는 파일 */
const COMPUTE = [
  "constants.ts",
  "dictationSignals.ts",
  "examSignals.ts",
  "inputs.ts",
  "pageSignals.ts",
  "runSignals.ts",
  "timeline.ts",
  "words.ts",
] as const;

/** 저장되는 결과를 정하지 않는 파일 — 까닭 */
const NOT_COMPUTE: Record<string, string> = {
  "http.ts": "받는 길 · 교사 읽기 길(본문 상한 · 쿼리)",
  "rejudge.ts": "읽을 때 덧씌우는 다시 판정 — 저장된 결과를 바꾸지 않는다",
  "runtime.server.ts": "운영 배선(DB · 세트 목록 · 반 학생)",
  "service.ts":
    "받기 · 읽기의 차례(결과 서명 · 펴는 상한 · 요약) — 계산의 입력은 inputs.ts 로 뺐다",
  "store.ts":
    "표 읽기 · 쓰기 — 🔴 판 줄의 칸(signalRunsOf 의 answers · answer_key · carried · dictation_form)을 바꾸면 규칙 판을 올린다(이 시험이 못 잡는다)",
  "summary.ts":
    "요약 · 취약 낱말 차례 · 유형 — 저장하지 않고 읽을 때마다 결과에서 낸다",
};

/** 🔴 규칙 판 번호와 그 판의 계산 파일 지문 — 손으로 고치는 곳은 여기 한 곳 */
const FINGERPRINT = {
  rulesVersion: 2,
  files: {
    "constants.ts":
      "4b141a59e5b52a867b013dab9f87e101df94d29852f336b765ce6b7481984bdc",
    "dictationSignals.ts":
      "b68aa340da14dd42571aeafc58d2f99ec33006dc08449e1eea8da587294b3aba",
    "examSignals.ts":
      "cbf0549d850ad5d2f6d5d7d58cc4ed109435cf5e17cdbb85c46700743f42b3df",
    "inputs.ts":
      "719bc7c4a5f1fbb5c4c813fad32353d39ab055d0c3c4342daac4b4148e2d1904",
    "pageSignals.ts":
      "8bd64dbd2184ebd7e82473ea9894b00b05f60d258dc338bca3cf86f448e8aa43",
    "runSignals.ts":
      "27cfa009bc5bef7df010105719bab6c258e2c3db10b6e59625530a51bbeea0d2",
    "timeline.ts":
      "e492d7c7503a8e4298188095cabc75aca2d86431d4242d3fd4b7775fec8696fc",
    "words.ts":
      "3689456cebe581aeef31a534aa80b3c751bbbf1c047f974f9a79af4efc8928bf",
  } satisfies Record<(typeof COMPUTE)[number], string>,
};

const fingerprint = (file: string) =>
  createHash("sha256")
    .update(readFileSync(`${DIR}/${file}`, "utf8").replace(/\r\n/g, "\n"))
    .digest("hex");

describe("규칙 판 번호 — 계산 파일 지문(2차 검토 2F2)", () => {
  it("폴더의 파일은 다 «계산» · «계산 아님» 가운데 하나에 있다(새 파일은 갈래를 정한다)", () => {
    const files = readdirSync(DIR)
      .filter((f) => f.endsWith(".ts"))
      .sort();
    expect(
      files,
      "신호 폴더에 새 파일이 생겼거나 빠졌다 — 저장되는 결과를 정하면 COMPUTE · FINGERPRINT 에, 아니면 NOT_COMPUTE 에 까닭과 함께 넣는다",
    ).toEqual([...COMPUTE, ...Object.keys(NOT_COMPUTE)].sort());
  });

  it("계산 파일의 바이트가 바뀌었으면 규칙 판 번호도 올랐다", () => {
    const now = Object.fromEntries(COMPUTE.map((f) => [f, fingerprint(f)]));
    const changed = COMPUTE.filter((f) => now[f] !== FINGERPRINT.files[f]);
    const pin = JSON.stringify(
      { rulesVersion: SIGNAL_RULES_VERSION, files: now },
      null,
      2,
    );
    if (SIGNAL_RULES_VERSION === FINGERPRINT.rulesVersion)
      expect(
        changed,
        `계산 파일(${changed.join(" · ")})이 바뀌었는데 규칙 판(SIGNAL_RULES_VERSION = ${SIGNAL_RULES_VERSION})이 그대로다. ` +
          "저장된 결과의 값이 바뀌는 고침이면 constants.ts 의 SIGNAL_RULES_VERSION 을 올린다. 값이 안 바뀌는 고침(주석 · 꼴)이면 " +
          `이 시험의 FINGERPRINT 만 갈아 박는다:\n${pin}`,
      ).toEqual([]);
    else
      expect.fail(
        `규칙 판이 바뀌었다(${FINGERPRINT.rulesVersion} → ${SIGNAL_RULES_VERSION}) — 이 시험의 FINGERPRINT 를 갈아 박는다:\n${pin}`,
      );
  });

  it("규칙 판 번호는 1 이상의 정수 · 지문의 번호보다 낮아지지 않는다", () => {
    expect(Number.isInteger(SIGNAL_RULES_VERSION)).toBe(true);
    expect(SIGNAL_RULES_VERSION).toBeGreaterThanOrEqual(
      FINGERPRINT.rulesVersion,
    );
  });
});
