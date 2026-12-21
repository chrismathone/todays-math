import "server-only";
/**
 * 온톨로지 라우트 25개(`src/app/api/math-ontology/**` · `students/[id]/math-ontology/evidence`)의
 * 하나뿐인 진입 모듈. 라우트는 처리기를 여기서만 가져온다.
 *
 * 2026-12-21 — 라우트가 아래 넷으로 나뉘어 들어오자 Turbopack 운영 빌드가 질의 엔진
 * (@comunica/query-sparql · n3 · rdf-validate-shacl) 4.6MB 청크를 진입 모듈마다 이름만 달리해
 * 같은 내용으로 네 벌 냈다(서버 JS 13.85MB 중복 · 같은 진입을 쓰는 라우트끼리만 한 벌을 나눴다).
 * 모두 여기를 거치게 하자 한 벌이 됐다(95.64MB → 82.66MB).
 * 처리기를 라우트에서 따로 부르지 말 것 — `mathOntologyRouteEntry.test.ts` 와 빌드 예산의
 * `largeChunkCopies`(`scripts/deploy/build-budget.mjs`)가 운다.
 */
export { handleOntologyRead } from "./retrieval/read.server";
export { handleOntologyAssist } from "./retrieval/assist.server";
export { handleOntologyOperations } from "./actions/production.server";
export { handleOntologyStage } from "./publish/stageHandler";
