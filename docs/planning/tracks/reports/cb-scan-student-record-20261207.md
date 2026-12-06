# 개념 백지 채점 기록을 학생에게 남기기 — 설계 초안 (2026-12-07)

원장님 2026-12-07: «선생님 · 반 · 학생이 동기화되므로 개념 백지 채점 기록이 학생에게 남을 수 있게 할 것. 가능한 모든 팩터들로».
같은 날 «채점에서 ? 인 경우 왜 ? 인지 이유를 설명할 수 있게»는 화면 쪽을 `a5aad35ea` 로 먼저 냈다(읽기 기록에서 칸마다 까닭).

12-04 협의(`cb-scan-records-consult-codex-20261204.md` A2)는 «사실 표 · 구체화 뷰 보류»였다. 이번 지시는 그 보류를 연다 —
아래 «빠진 것» 셋은 읽기 함수로는 메울 수 없다(그때의 값이 어디에도 없다).

## 1. 지금 상태 (코드 · 운영 DB 읽기 전용 실측)

- **글 기록은 지워지지 않는다.** 판독 · 직접 입력 · 판정 · 발행 지면은 트리거로 덧쓰기만(`20261125120000` 196-209), 첨삭은 DELETE 막힘.
  지워지는 것은 사진 파일뿐(사용 30일 · 미사용 7일, `retention.ts`). 판정 글 보존 기간(12개월 제안)은 **결정 없음**.
- **학생 연결**: `concept_blank_scan_submission.student_id`(NOT NULL, NoAction). 에이와 동기화는 학생을 `eywaStudentId` 로 upsert —
  로컬 id 는 그대로, `student.class_id` 는 지금 주된 반으로 덮인다. 퇴원은 `eywaWithdrawnAt`, 끝난 수강은 `endedAt`.
- **빠진 것**
  1. **그때의 반 · 선생님이 없다.** 제출에 `class_id` · `branch_id` 가 없고, 화면은 오늘의 반 이름을 붙인다.
  2. **반을 옮기거나 퇴원한 학생은 기록 화면에서 사라진다.** 권한(`scanSubmissionAccess`)과 목록(`records.ts` 103-122)이
     «지금 이 교사의 반에 있는 학생»으로 INNER JOIN 한다.
  3. **난이도가 문항마다 없다.** 직접 고른 지면의 `selection.pick[].level` 뿐 — 나머지는 지금 은행에서 찾아야 하고 은행은 바뀐다.
     분류(학년 · 대단원 · 소단원 · 개념)는 12-04 뒤 발행 지면만 동결(`targets[].classification`), 그 전 지면은 지금 은행으로 읽는다.
  4. **학생의 다른 기록과 에이와로 안 간다.** 성취 리포트(`lib/achievement/load.ts`) · 에이와 피드(`managedTestResults.ts` ·
     `v2/students/[id]`)가 개념 백지를 안 읽는다. 에이와 쪽 연결은 SSO 입구 `concept-blank-records` 하나뿐.

## 2. 제안

### 2.1 기록 표 `concept_blank_scan_record` — 판정 한 행마다 그때의 팩터를 얼려 한 행

판정 행(`concept_blank_scan_grade`)을 쓰는 **같은 트랜잭션**에서 한 행을 더 쓴다(규칙 · 모델 · 교사 판정 모두). 덧쓰기만(트리거 —
UPDATE · DELETE 거절). 최신 판정은 지금처럼 `(submission_id, target_id)` 의 최대 `grade_sequence`.

| 무리 | 칸 | 출처 |
| --- | --- | --- |
| 열쇠 | `id` · `grade_id`(unique, FK) · `submission_id` · `printed_sheet_id` · `target_id` · `grade_sequence` | 판정 · 제출 |
| 학생 | `student_id` · `eywa_student_id` · `school_level` · `school_grade` | 학생(그때) |
| 반 | `class_id` · `eywa_class_id` · `class_name` · `class_grade` | 학생의 그때 주된 반 |
| 선생님 | `issuer_user_id`(발행) · `captured_by_user_id`(촬영) · `graded_by_user_id`(교사 판정만) · 각 `eywa_*_user_id` | 발행 지면 · 제출 · 판정, 에이와 계정 묶음 |
| 지점 | `branch_id` | 발행 지면 |
| 지면 | `sheet_code` · `sheet_title` · `issued_at` | 발행 지면 · 스냅숏 |
| 때 | `submitted_at` · `graded_at`(이 판정) · `first_published_at` | 제출 · 판정 |
| 문항 | `page` · `question_number` · `question_id` · `bank_source_id` · `form` · `target_kind` · `unit` · `slot_count` | 스냅숏 |
| 분류 | `section_key`(학년::대단원::소단원) · `concept_id` · `classification_basis`(frozen · legacy-bank · unconfirmed) | 스냅숏 / 은행 |
| 난이도 | `level` · `level_basis`(picked · bank-at-record · unknown) | 고른 지면 / 그때 은행 |
| 판정 | `label` · `origin` · `reason` · `directly_entered` · `review_cause` | 판정 |
| 읽기 | `reads` jsonb — 칸마다 `{slotId, status, corrected, resolution}` (글은 싣지 않는다) | 판독 · 직접 입력 |
| 모델 | `prompt_version` · `requested_model` | 판정 |

- `review_cause` 는 `a5aad35ea` 의 화면 규칙과 같은 갈래(`read-uncertain` · `read-unreadable` · `marked-unsure` · `no-model-row` ·
  `manual` · `model` · `teacher`)를 한 함수로 — 화면과 표가 따로 정하지 않는다.
- 학생 답 글 · 이름 · 첨삭 말은 싣지 않는다(원천에 있다 · 이 표는 팩터만). 첨삭은 판정 뒤에 따로 생기므로 피드 때 원천에서 센다.
- **기존 판정 20행**은 한 번 채운다 — 반 · 선생님은 «채운 때의 값»이라 `basis = 'backfill'` 로 표시한다.

### 2.2 기록이 학생을 따라간다 — 보는 권한

지금 «발행 교사와 보는 교사 둘 다 지금 그 학생의 반을 맡음»을 다음으로 넓힌다(읽기만 — 고치기 · 다시 채점은 지금 규칙 그대로).

- 발행한 교사는 자기가 낸 지면의 기록을 늘 본다(학생이 반을 옮기거나 퇴원해도).
- 지점 원장(`branchRole owner`) · 관리자는 지점의 기록 전부.
- 지금 그 학생을 맡은 교사는 그 학생의 지난 기록 전부(앞 반에서 낸 지면 포함).
- 목록의 반 이름은 **그때의 반**(`class_name`), 지금 반이 다르면 곁에 지금 반 · 퇴원 표지.

### 2.3 에이와로 — 끌어가는 피드

`GET /api/integrations/eywa/v2/concept-blank-records` (날짜별 지문) · `.../[date]` (그날 행 전부) — 채점 결과 피드
(`managedTestResults.ts`)와 같은 꼴 · 같은 규칙(연결이 꺼졌거나 확인 안 되면 빈 목록이 아니라 오류). 한 행 = 학생 × 지면 × 문항의
최신 공개 판정 + 위 팩터 중 에이와 id 로 가리킬 수 있는 것. 학생 이름 · 답 글은 보내지 않는다. 에이와 쪽 소비는 에이와 세션에 handoff.

### 2.4 차례 (DB 먼저 · 코드 나중)

1. 마이그레이션: 표 · 색인(`student_id, submitted_at` · `eywa_student_id` · `branch_id`) · 덧쓰기 트리거 · RLS(다른 scan 표와 같이) — 공유 DB 적용.
2. 판정을 쓰는 세 곳(`jobs.ts` 채점 · 교사 수정 · 규칙 판정)에서 같은 트랜잭션으로 기록 행 · 기존 20행 채우기.
3. 권한 넓히기 + 목록의 그때 반 표시(화면 문구는 Codex UI 협의).
4. 에이와 피드 + handoff.
5. (뒤) 성취 리포트가 이 표를 읽는다 — 리포트 화면이 선 뒤.

## 3. Codex 에게 묻는 것

- (가) 판정 행마다 얼리는 표가 맞나, 아니면 «제출 × 문항 최신 한 행» upsert 가 맞나(덧쓰기 원칙 · 재채점 이력).
- (나) 칸 목록에서 빼거나 더할 것. 특히 `reads` jsonb · `level_basis` · 그때 반을 «주된 반»으로 정하는 규칙(수강이 여럿일 때).
- (다) 2.2 권한 넓히기의 위험(퇴원 학생 · 다른 지점으로 옮긴 학생 · 테스트 학생).
- (라) 에이와 피드의 행 단위(문항 행 vs 제출 행 + 문항 배열)와 지문 규칙.
- (마) 기존 20행 채우기의 표시 방법.
