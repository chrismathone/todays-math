# 미사용 발행 교재 삭제 검토

12월 16일 결정에 따라 교재 주인이 배정, 시청 세션, 개념 시도, 다른 교재의 파생 판본이 모두 없는 교재를 삭제할 수 있게 했다. 회수된 배정과 종료된 발행 판본도 검사한다. 시청 세션은 판본, QR 대상, 배정 중 어느 경로로 연결되든 한 번만 센다. 개념 시도에는 학생 입력과 교사 관찰 기록이 모두 포함된다. 파생 판본은 판본 출처 FK와 배치의 출처 ID를 모두 확인해 판본 단위로 센다.

리드가 확인한 운영 검수 교재는 발행 판본 1개와 QR 대상 8개가 있고 보관 상태다. 리드가 측정한 배정·시청 세션·개념 시도·다른 교재 파생은 모두 0건이다. 배포 후 삭제를 요청하는 시점에 저장된 기록으로 다시 판정한다.

## 외래 키 전수 확인

[Prisma 모델](../../../../prisma/schema.prisma)과 [교재 초기 DDL](../../../../prisma/migrations/20261003120000_textbook_studio/migration.sql), [시청 증빙 DDL](../../../../prisma/migrations/20261213210000_lecture_watch_evidence/migration.sql)을 대조했다. 실제 DDL에만 있는 판본 자기 참조와 복합 QR→개념 제약도 포함했다. 표의 방향은 참조하는 행 → 참조되는 행이다.

| 삭제 시 참조되는 표                         | 참조하는 표와 `ON DELETE`                                                                                                              | 삭제 경로의 처리                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `textbook`                                  | `textbook_edition` RESTRICT (1)                                                                                                        | 판본을 먼저 삭제                                                                                            |
| `textbook_edition`                          | `textbook_section`, `textbook_item`, `textbook_concept`, `textbook_edition_asset`, `textbook_artifact`, `textbook_request` CASCADE (6) | 판본 소속 행을 함께 삭제                                                                                    |
| `textbook_edition`                          | `textbook_edition.derived_from_edition_id`, `textbook_qr_target`, `textbook_assignment` RESTRICT (3)                                   | 다른 교재의 파생과 모든 배정은 차단. 같은 교재의 판본은 한 문장으로 삭제. QR은 판본 트리거 안에서 먼저 삭제 |
| `textbook_edition`                          | `lecture_watch_session.edition_id` SET NULL (1)                                                                                        | 연결된 시청 세션이 있으면 차단                                                                              |
| `textbook_section`                          | `textbook_item`, `textbook_concept` NO ACTION (2)                                                                                      | 판본 CASCADE에서 모두 삭제                                                                                  |
| `textbook_item`                             | `textbook_qr_target` RESTRICT (1)                                                                                                      | QR 선삭제                                                                                                   |
| `textbook_concept`                          | `textbook_qr_target`, `textbook_concept_attempt` RESTRICT (2)                                                                          | QR 선삭제. 개념 시도는 차단                                                                                 |
| `textbook_qr_target`, `textbook_assignment` | `lecture_watch_session.qr_target_id`, `lecture_watch_session.assignment_id` SET NULL (2)                                               | 이 경로로 연결된 시청 세션도 차단                                                                           |
| `textbook_request`                          | `textbook_publish_step` CASCADE (1)                                                                                                    | 완료한 발행 요청도 명시적 교재 삭제의 판본 트리거 안에서 지우며 조판 걸음이 따라감                          |
| `lecture_watch_session`                     | `lecture_watch_event` CASCADE (1)                                                                                                      | 세션을 보전하므로 이벤트도 보전                                                                             |

위 경로의 FK는 총 20개다. 산출물, 발행 걸음, 판본 자산 색인, 개념 시도, 영상 연결 행을 다른 표에서 다시 가리키는 FK는 없다. 영상 연결은 판본 배치가 함께 참조하는 문항 확정본과 영상 레코드를 각각 RESTRICT로 가리킨다. 산출물·발행 걸음은 바이트를, 판본 자산 색인은 공유 자산을 RESTRICT로 가리킨다. 문항 확정본은 교재 바깥의 시험지 문항도 RESTRICT로 참조한다. 이 행들은 삭제 대상의 바깥에 있다. [시험지 문항 FK](../../../../prisma/migrations/20261003120100_textbook_test_problem_snapshot/migration.sql)

FK가 없는 배치 출처 `derived_from_item_id`는 삭제 차단에 포함했다. `derived_from_concept_key`는 같은 판본 안에서 해석한다. 배정의 구획·배치 목록은 JSON이지만 상위 배정 행 자체가 판본을 가리킨다. 시청 요약과 기존 `concept_lecture_view`는 학생과 영상/강의 단위로 집계하므로 특정 판본에 귀속할 수 없다. 시청 세션 보존 기간은 기존과 같이 90일이다. 실제 교재 QR 시청 경로는 배정이 있어야 열리며, 회수된 배정도 삭제 검사에 남는다. [학생 영상 접근](../../../../src/lib/learn/watchEvidenceRoutes.ts), [시청 증빙 정리](../../../../src/lib/learn/watchEvidenceStore.ts)

## 삭제와 보관

앱은 기존 소유권 검사 후 교재와 판본을 잠그고 DB 함수로 건수를 읽는다. 거절 안내에 근거가 된 항목과 건수를 표시한다. 삭제를 요청하면 트랜잭션 한정 `textbook.delete_book_id`에 대상 교재 UUID를 지정한다. 판본 트리거는 발행·종료 판본에는 이 값의 일치를 요구한다. 판본과 QR 잠금을 확보한 뒤 같은 DB 함수로 다시 판정하고, 통과한 경우에만 QR 대상과 완료된 발행 요청을 먼저 삭제한다. 외래 키는 종전 동작을 유지하며, 뒤 단계가 실패하면 교재 삭제 전체가 롤백된다.

현재 목록 권한은 자기 교재 전체와 읽을 수 있는 지점 공유 발행 교재를 반환하며 `archived_at`은 목록의 제외 조건에 쓰이지 않는다. 화면은 보관 여부로 편집 흐름을 결정한다. 보관 교재도 목록에서 삭제할 수 있게 기존 목록 범위를 유지했다. 발행 여부 표시가 초안이나 조판 중인 복수 판본 교재도 경고를 받도록, 기존 삭제 확인 창에 인쇄 QR 경고를 공통으로 넣었다. [목록 범위](../../../../src/lib/textbook/access.ts), [삭제 화면](../../../../src/components/textbook/TextbookStudioView.tsx)

PDF·교환 JSON·조판 조각은 외부 버킷이 아닌 DB의 SHA-256 기반 `textbook_blob`에 저장한다. 삭제할 때 판본별 파일 색인은 제거하고, 바이트는 다른 판본·조판·자산·가져온 보관본과 공유할 수 있어 보관한다. 참조가 0개가 된 바이트도 이번 삭제로 바로 회수하지 않는다. 다운로드와 인쇄 QR 접근은 판본 또는 QR 대상을 찾을 수 없어 종료된다. [바이트 저장](../../../../src/lib/textbook/server/blobs.ts)

## 배포와 되돌림

1. 리드가 [migration.sql](../../../../prisma/migrations/20261216200000_textbook_delete_unused/migration.sql)을 검토한 뒤 DB에 먼저 적용한다. 공유 사용 판정 함수를 추가하고 판본·QR·요청의 트리거 함수에서 삭제 분기만 바꾼다. 마이그레이션 실행 자체는 기존 행이나 외래 키를 변경하지 않는다. 기존 앱은 계속 발행본 삭제를 거절한다.
2. 새 코드를 배포한다. 새 앱의 삭제는 DB 함수가 있어야 동작한다. 배포 뒤 원장님이 대상 교재의 삭제 확인 문구를 보고 실행할 수 있다.
3. 되돌릴 때는 기존 앱을 먼저 배포하고 [rollback.sql](../../../../prisma/migrations/20261216200000_textbook_delete_unused/rollback.sql)을 적용한다. 세 함수의 기존 본문을 복원한 뒤 공용 검사 함수를 제거한다. Prisma 적용 이력은 그대로이므로 재활성화는 별도의 정방향 마이그레이션으로 처리한다. 이미 완료된 삭제의 데이터 복구에는 별도 백업이 필요하다.

## 검증 결과

- 관련 Vitest 4개 파일 157건 통과. 새 삭제 시험은 Prisma 6의 TEXT·INT8 파라미터 형과 void 결과 제한을 재현하는 PGlite 어댑터를 거쳐 앱 SQL과 실제 트리거를 함께 실행했다. 미사용 발행·종료본 삭제, 같은 교재의 파생 초안, 회수 배정, 시청 단독 연결과 중복 집계, 개념 시도, 다른 교재 파생, 직접 DELETE, 트랜잭션 밖의 삭제 의도, 되돌림 SQL, 화면 경고와 거절을 확인했다.
- 교재 DDL 변이 대조군 152건 통과. 판본과 QR의 삭제 가드를 각각 느슨하게 하자 두 변이 모두 해당 시험이 실패했다.
- `npm run type-check`, 변경 TS·TSX의 ESLint, `git diff --check` 통과. ESLint 오류는 0건이며 기존 경고 10건이 있다.

이번 작업의 시험은 로컬 메모리 PGlite와 화면 대역을 사용했다. 두 DB 연결 사이의 경합은 PGlite 하네스로 재지 않았다. 운영 DB 조회·쓰기, 운영 마이그레이션 적용, 유료 API 호출, 커밋은 하지 않았다.
