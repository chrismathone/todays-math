/**
 * 교재가 문제은행에서 **새로 고르는** 문항의 조건 — 이 파일 한 곳에만 둔다.
 *
 * 원장님 2026-12-17: «교재에는 '우리 엔진'으로 생성한 문제만 들어가야 하고, 엔진 및 그 외 문제들은
 * 문제은행에서 학습지 출제할 때 쓰는 것».
 * - 엔진 문항의 정의는 **하나다** — 문제은행의 «엔진» 라벨 · 학습지 «엔진만»이 쓰는 `engineProblemWhere`
 *   (`src/lib/problem/engineProvenance.ts`)를 그대로 따른다(리드 결정 2026-12-17). 교재 질의는 원시 SQL 이라
 *   같은 목록에서 만든 SQL 판 `ENGINE_PROBLEM_SQL` 을 쓴다 — 두 판의 짝은 `engineProvenanceSql.test.ts` 가 본다.
 *   source manual · 출처 자료 없음 · 엔진 표지(`elem:` · `mid:` · `reasoning:reasoning-g/m…`) 또는 검수된 공식 키
 *   (재고만 고친 변형은 뺀다) · 따로 지은 객관식 재고(매니페스트의 키 + 엔진 근거 메타데이터).
 * - 교과서 이관 · 변형 · AI 생성 · 기출 · 표지 없는 manual 은 교재가 고르지 않는다. 학습지 · 시험지 출제(문제은행)는 그대로 쓴다.
 * - 🔴 고등(`unit.grade` 가 과목 이름)은 공통수학1 회복 명부의 849행만 엔진 문항이다(`LIVE_HIGH_ENGINE_ENTRIES`).
 *   명부 밖의 옛 고등 행과 다른 과목은 0 이다.
 *
 * 이 조건 밖에 있는 것 — 일부러 따로 간다:
 * - 강의 확인 문제(`lecture:`)는 교재 고정 픽(`lectureChecks.ts`)이 승인 판을 따로 싣는다(원장님 필수 지시 2026-12-12).
 * - 이미 실린 배치(초안 · 발행본의 확정본)는 건드리지 않는다. 그 배치의 원본 문항을 다시 읽는 일(다시 캡처 · 견주기 ·
 *   연결 · 가져오기의 확인 · 은행 등록)은 «새로 고르기»가 아니라 정체 확인이다 — `loadLinkedProblemRows`.
 *
 * 🔴 교재 질의에 손으로 쓴 where 를 남기지 않는다. `textbookBankGuard.test.ts` 가 `src/lib/textbook` 아래의
 *    문제 표 질의를 전수로 읽어, 이 조건을 안 쓰는 질의가 허용 목록 밖에 있으면 운다.
 *
 * 바깥 문항의 별칭은 `p` 로 고정한다(`NON_LECTURE_ROW_SQL` · `ENGINE_PROBLEM_SQL` 과 같다).
 */
import {
  TEXTBOOK_ENGINE_ONLY_REASON,
  TEXTBOOK_ENGINE_ONLY_RECAPTURE_REASON,
} from "@/contracts/textbook.contract";
import { ENGINE_PROBLEM_SQL } from "@/lib/problem/engineProvenance";
import {
  NON_LECTURE_PROBLEM_SQL,
  NON_LECTURE_ROW_SQL,
} from "@/lib/problem/lectureCheck";

/** 목록 · 수 세기 · 후보 — 행의 표지만 본다(강의 표지 둘 + 엔진 정의) */
export const TEXTBOOK_BANK_ROW_SQL = `(
  ${NON_LECTURE_ROW_SQL}
  AND ${ENGINE_PROBLEM_SQL}
)`;

/** 고른 문항을 담기 직전에 다시 볼 때 — 부모(변형의 원본)가 강의 확인 문제인지까지 본다 */
export const TEXTBOOK_BANK_PROBLEM_SQL = `(
  ${NON_LECTURE_PROBLEM_SQL}
  AND ${ENGINE_PROBLEM_SQL}
)`;

/** 엔진이 아닌 문항을 담으려 할 때의 사유 — 글자는 계약에 있다(화면이 한 줄로 묶는다) */
export { TEXTBOOK_ENGINE_ONLY_REASON, TEXTBOOK_ENGINE_ONLY_RECAPTURE_REASON };

/**
 * 손으로 등록한 문항의 꼴 — «새 문항으로 등록»(`itemRegister.ts`)이 만드는 줄: 손 문항 · 자료 없음 · 갈래 키 없음.
 * 엔진 조건을 지나지 못하지만 원고에서 직접 쓴 문항이다(원장님 2026-12-17 «직접 쓴 원고 문항의 등록은 그대로»).
 * **잇는 조건이 아니다** — 연결(`itemLink.ts`)은 여기에 «이 배치의 후보 · 내가 등록»을 더해야 잇고,
 * 패키지 가져오기(`imports.ts`)는 이 꼴의 배치를 빼지 않되 잇지 않은 배치로만 싣는다.
 * 교과서 · 기출 · 변형 · AI · 자료가 붙은 문항 · 엔진이 아닌 갈래 키는 이 꼴이 아니다.
 * «갈래 키 없음»은 `solo:` 키다 — 넣을 때 키가 비면 트리거(`problem_code_assign`)가 `solo:<uuid>`(«자기 혼자 한 무리»)를
 * 적으므로 등록한 줄의 키는 NULL 이 아니다. NULL 은 넣은 뒤 지운 줄뿐이라 같이 받는다.
 */
export const HAND_REGISTERED_SQL = `(
  p."source" = 'manual'
  AND p."source_material_id" IS NULL
  AND (p."family_key" IS NULL OR starts_with(p."family_key", 'solo:'))
)`;
