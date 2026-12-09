-- 2026-12-08 원장님 승인 — 오늘 영어 «문제 추출»의 작업과 ④ 시험지를 계정에 저장한다(수학과 같은 아래 줄).
--
-- 내 시험지(`workspace_document`)의 종류에 영어 자료 둘을 더한다 — 작업 `englishExtraction` · ④ 시험지 `englishDraft`.
-- 수학 자료 목록(`LIBRARY_DOCUMENT_KINDS`)에는 넣지 않는다 — 영어 «내 시험지»만 이 둘을 묻는다.
-- 🔴 넓히기만 한다 — 지금 저장된 행은 새 목록 안이라 깨지지 않는다. DB 먼저 · 코드 나중.
-- 종류를 더할 때 이 목록도 같이 고친다 — `src/__tests__/unit/workspaceDocumentKindConstraint.test.ts` 가 막는다.

-- One ALTER keeps the previous kinds constrained throughout this widening.
ALTER TABLE "workspace_document"
  DROP CONSTRAINT "workspace_document_kind_check",
  ADD CONSTRAINT "workspace_document_kind_check"
    CHECK ("kind" IN ('draft', 'extraction', 'conceptBlank', 'arithmeticSheet', 'englishDraft', 'englishExtraction', 'examCondition', 'printPreset'));
