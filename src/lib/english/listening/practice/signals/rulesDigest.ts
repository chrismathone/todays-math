/**
 * 듣기평가 연습 신호 — 규칙 지문. 🔴 판마다의 계산 결과 캐시의 열쇠다(결과 표 `rules_digest` — 3차 검토 3F1).
 *
 * 저장되는 값을 정하는 신호 폴더의 파일(계산 · 판 줄 읽기 · 입력 배선 — 목록은 `listeningPracticeSignalsRulesVersion.test.ts`
 * `FILES`)마다 바이트 지문(sha256 · 줄바꿈은 LF)을 적고, 그 목록의 지문을 열쇠로 쓴다. 시험은 «여기 적힌 값 = 지금 파일»만
 * 본다 — 파일이 바뀌면 시험이 울고, 실패 글이 주는 값으로 이 블록을 통째로 갈아 박는다. 갈아 박으면 열쇠가 바뀌어 다음 읽기들이
 * 판마다 원 기록(꾸러미)에서 다시 계산한다 — 뜻이 바뀐 고침을 «주석만 고쳤다»고 잘못 골라도 옛 값이 남지 않는다(값은 «다시
 * 계산 한 번»이 된다). 규칙 판 번호(`SIGNAL_RULES_VERSION`)는 사람이 읽는 이름표다 — 값이 바뀌는 고침이면 같이 올린다.
 * 두 갈래가 같은 번호로 올려도 지문이 달라 서로의 결과를 읽지 않는다.
 *
 * 🔴 연습 갈래의 `../dictation.ts` · `../exam.ts`(그 판을 풀 때의 사실)는 이 지문에 넣지 않는다 — 넣으면 그 갈래가 고칠 때마다
 * 끝난 옛 판을 새 지면 · 새 창으로 다시 푼다(2차 2F2 ②). 그 둘은 값 지문(신호가 쓰는 출력)으로 시험이 지킨다.
 */
export const SIGNAL_RULES_PIN = {
  files: {
    "constants.ts":
      "0210116a3b6b3325eda42c4f11deaf35581957a779e31706554f9673393ccfd1",
    "dictationSignals.ts":
      "7a2995021aabab3da189b156b22747479053e2222b41b7843fa60e43b7943395",
    "examSignals.ts":
      "cbf0549d850ad5d2f6d5d7d58cc4ed109435cf5e17cdbb85c46700743f42b3df",
    "heads.ts":
      "17bbad68ac2558e1ba7ab1384699f86e2d86d8d177434579592aa40182b0c2b8",
    "inputs.ts":
      "d681cd435996f7f7851a71d96cc7e577e7d0b297b615601e5993f08c8221d633",
    "pageSignals.ts":
      "8bd64dbd2184ebd7e82473ea9894b00b05f60d258dc338bca3cf86f448e8aa43",
    "runSignals.ts":
      "27cfa009bc5bef7df010105719bab6c258e2c3db10b6e59625530a51bbeea0d2",
    "timeline.ts":
      "e492d7c7503a8e4298188095cabc75aca2d86431d4242d3fd4b7775fec8696fc",
    "words.ts":
      "3689456cebe581aeef31a534aa80b3c751bbbf1c047f974f9a79af4efc8928bf",
  },
  digest: "ded3eb7f33fd92a6b257f114873e6a525571ccc9b00fe15a3f615767020d7356",
};

/** 결과 캐시의 열쇠(결과 표 `rules_digest`) */
export const SIGNAL_RULES_DIGEST: string = SIGNAL_RULES_PIN.digest;
