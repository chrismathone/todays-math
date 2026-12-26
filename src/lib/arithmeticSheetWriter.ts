/**
 * 연산 학습지 저장 스위치. 문서 목록처럼 «저장할 수 있나»만 묻는 곳은 이 파일만 읽는다 —
 * `arithmeticDocumentPolicy` 를 읽으면 연산 엔진 전체가 함께 올라온다.
 * Open only after the CHECK migration and all compatible readers are deployed.
 */
export function arithmeticSheetWriterEnabled(): boolean {
  return process.env.ARITHMETIC_SHEET_WRITE === "on";
}
