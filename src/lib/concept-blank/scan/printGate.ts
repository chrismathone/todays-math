import "server-only";

/** 읽기·재인쇄에는 적용하지 않는다. 올바른 설정 한 값으로만 새 발행을 연다. */
export const assignedPrintEnabled = () =>
  process.env.CONCEPT_BLANK_ASSIGNED_PRINT === "on";
