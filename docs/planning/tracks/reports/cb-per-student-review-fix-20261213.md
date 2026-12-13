막을 것 3 · 고칠 것 5 중 닫음 8 · 남음 0
재확인 4건 중 닫음 4 · 남음 0

# 개념 백지 학생별 인쇄 독립 검수 반영 · 2026년 12월 13일

[독립 검수](cb-per-student-impl-review-20261213.md)의 재현을 회귀 시험으로 옮겼습니다. 관련 시험 **129파일 1,507건**이 모두 통과했습니다. 1단계에서 고른 H2와 기본값인 같은 문제·여분 1부·이름 인쇄를 유지했습니다.

**리드 확인 사항**　발행 당시 동명이인의 명단 순번을 보존하려고 적용 전 SQL에 두 줄을 더했습니다. [SQL 변경](#마이그레이션-sql-변경)과 [배포 순서](../../cb-per-student-20261213.md)를 확인해 주세요. 격리 시험만 했습니다. 공유 DB 적용·배포·스위치 변경·실물 검수는 남아 있습니다.

## 막을 것 1 · 오류 전송과 저장에서 QR 주소 보호

- [`stripUrlDetails.ts:6–29`](../../../../src/lib/errorLog/stripUrlDetails.ts#L6), [`clientReporter.ts:62–96`](../../../../src/lib/errorLog/clientReporter.ts#L62), [`clientReporter.ts:149–190`](../../../../src/lib/errorLog/clientReporter.ts#L149), [`clientReporter.ts:225–232`](../../../../src/lib/errorLog/clientReporter.ts#L225)에서 파일명·스택·메시지·요청 경로를 전송 대기열에 넣기 전에 주소의 질의와 해시를 제거합니다. 인코딩이 겹친 복귀 주소도 처리하고 줄·열 및 다음 스택 줄은 보존합니다. 질의·해시가 있는 화면을 떠날 때에도 `no-referrer`로 보냅니다.
- [`sanitize.ts:51–72`](../../../../src/lib/errorLog/sanitize.ts#L51), [`record.ts:56–120`](../../../../src/lib/errorLog/record.ts#L56), [`record.ts:149–155`](../../../../src/lib/errorLog/record.ts#L149)에서 구판 요청과 서버 오류의 글·중첩 문맥을 저장 직전에 다시 거릅니다. 저장 실패 경고의 메시지도 같은 처리를 거칩니다.
- **시험**　[`errorLogScanAddress.test.ts:58–168`](../../../../src/__tests__/unit/errorLogScanAddress.test.ts#L58)의 «인라인 오류 파일명·스택·메시지를 전송 전에 정리한다»와 «구판 원문도 실제 저장 직전 한 건과 묶음 모두 보호한다» 등 11건 통과. 처음에는 부별 참조가 남아 9건이 실패했습니다. 촬영, `/login`의 `callbackUrl`, `/learn/login`과 `/learn/password`의 `returnTo` 네 경로를 요청 본문과 저장 대역에 전달한 행에서 확인했습니다. 기존 [`errorLogRouteCoverage.test.ts:193`](../../../../src/__tests__/unit/errorLogRouteCoverage.test.ts#L193) 포함 오류 기록 시험 14파일 166건도 통과했습니다.
- Chrome 158에서 네 주소의 인라인 예외를 실제로 발생시켜 가로챈 전송 4건 중 부별 참조 0건, `Referer` 0건, 오류 줄 보존 4건을 확인했습니다. 주소 원문은 보고에 싣지 않았습니다.

## 막을 것 2 · 명단 잠금과 확정 시각

- [`printBatch.ts:275–308`](../../../../src/lib/concept-blank/scan/printBatch.ts#L275), [`printAccess.ts:92–119`](../../../../src/lib/concept-blank/scan/printAccess.ts#L92), [`operationalClass.ts:19–21`](../../../../src/lib/class/operationalClass.ts#L19)에서 조판 완료 후 요청 번호 잠금과 중복 확인을 거쳐 반·선택 학생·수강 및 관련 교사·지점·관리 계정·담당 행을 `FOR SHARE`로 잠급니다. 잠금 뒤 새 문장의 `clock_timestamp()`로 수강일·권한을 검사하고 운영 반의 종료 시각은 `statement_timestamp()`로 비교합니다. 최종 명단·담당·지점이 어긋나면 저장을 409로 취소합니다. 에이와 동기화 코드는 이번에 수정하지 않았습니다. 종강 반 갈래와 합칠 때도 문장 시각 판정을 유지해야 합니다.
- **시험**　[`conceptBlankScanPrintConcurrency.test.ts:86–122`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L86)은 [`conceptBlankPostgres.ts:15–77`](../../../../src/__tests__/helpers/conceptBlankPostgres.ts#L15)의 임시 소켓 PostgreSQL 17.12와 Prisma 6 두 연결에서 `pg_blocking_pids`로 실제 대기를 확인합니다. [`conceptBlankManagedRoster.ts:4`](../../../../src/__tests__/helpers/conceptBlankManagedRoster.ts#L4)와 [`conceptBlankPrintDraft.ts:5`](../../../../src/__tests__/helpers/conceptBlankPrintDraft.ts#L5)로 수강·조판 조건을 공유합니다. 수정 전 발행 경합 6건 중 5건이 실패했고 수정 후 촬영 경합 포함 10건 전부 통과했습니다.

| 두 연결 시험 | 결과 |
|---|---|
| [`conceptBlankScanPrintConcurrency.test.ts:143–167`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L143) «A · 요청 잠금을 기다리는 동안 종강한 반은 409로 전체 취소한다» | 409, 묶음·발행·배정 각 0건 증가 |
| [`conceptBlankScanPrintConcurrency.test.ts:168–200`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L168) «B · 마지막 명단 조회 뒤의 퇴원·휴원·담당 해제 처리는 발행 확정까지 기다린다» | 3가지 갱신 모두 발행 커밋까지 대기 |
| [`conceptBlankScanPrintConcurrency.test.ts:201–223`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L201) «퇴원이 먼저 잠그면 발행은 기다린 뒤 409이고 단 한 행도 늘지 않는다» | 409, 세 표 모두 0건 증가 |
| [`conceptBlankScanPrintConcurrency.test.ts:343`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L343) «같은 요청을 두 연결로 보내도 묶음과 부가 한 번만 생긴다» | 두 응답의 묶음 일치, 중복 생성 0건 |

## 막을 것 3 · 학생 본인의 배정 QR 조회

- 학생이 자기 종이를 열면 [`ScanApp.tsx:109–119`](../../../../src/components/concept-blank/scan/ScanApp.tsx#L109)에서 [`api.ts:91–98`](../../../../src/components/concept-blank/scan/api.ts#L91)의 `POST /api/concept-blank/scan/assignments`로 부별 참조를 풉니다. [`issuance.ts:185–202`](../../../../src/lib/concept-blank/scan/issuance.ts#L185)와 [`issuance.ts:411–423`](../../../../src/lib/concept-blank/scan/issuance.ts#L411)가 학생 본인과 현재 수강을 확인합니다. 이미 학생에게 허용한 이 메서드가 필요해 [`proxyStudentGate.test.ts:397`](../../../../src/__tests__/unit/proxyStudentGate.test.ts#L397)의 정확한 기대 집합에 한 줄만 더했습니다. 운영 허용 목록은 그대로입니다.
- **시험**　[`proxyStudentGate.test.ts:375–405`](../../../../src/__tests__/unit/proxyStudentGate.test.ts#L375) «학생 학습 화면 · 학생 API · 나가기 · 세션 · 브랜드 이미지 · 랩실 읽기뿐»은 수정 전 기대 177개·실제 178개였고 이제 178개가 정확히 일치합니다. [`studentRouteAccess.test.ts:196–231`](../../../../src/__tests__/unit/studentRouteAccess.test.ts#L196)는 새 취소 DELETE를 교사 전용으로 고정하고 메서드 25개를 역으로 셉니다. [`conceptBlankScanAssigned.test.ts:41–91`](../../../../src/__tests__/unit/conceptBlankScanAssigned.test.ts#L41) «교사와 본인에게만 배정 학생 한 명을 보여 주고 다른 부의 제출은 숨긴다»도 통과했습니다.
- 추가로 [`studentSessionSweep.test.ts:173`](../../../../src/__tests__/api/studentSessionSweep.test.ts#L173)의 별도 학생 세션 시험에서도 이 POST 한 건만 교사 경로로 분류해 실패했습니다. 정확한 메서드 하나를 학생용 목록에 넣고 [`studentSessionSweep.test.ts:382–423`](../../../../src/__tests__/api/studentSessionSweep.test.ts#L382) «배정 QR 조회는 첫 비밀번호를 바꾼 학생만 요청 값을 검사하며 촬영 취소는 교사에게만 연다»를 추가했습니다. 비로그인 401, 변경 전 403, 변경 후 빈 본문 400, 학생의 취소 403, 저장 접근 0건으로 통과했습니다. 교사 전용 경로를 전수 비교하는 조건은 유지했습니다.

## 고칠 것 1 · 사진 없는 촬영 중단과 여분 시작

- [`ScanApp.tsx:225–289`](../../../../src/components/concept-blank/scan/ScanApp.tsx#L225), [`ScanApp.tsx:513–553`](../../../../src/components/concept-blank/scan/ScanApp.tsx#L513), [`ScanCamera.tsx:346`](../../../../src/components/concept-blank/scan/ScanCamera.tsx#L346), [`api.ts:89–90`](../../../../src/components/concept-blank/scan/api.ts#L89)에서 다른 학생 지면, 카메라 닫기, 파일 선택 취소, 촬영 재시도 중단을 처리합니다. 먼저 보낸 사진의 결과를 기다립니다. 다른 탭이 먼저 사진을 저장해 409가 오면 같은 답안을 다시 읽어 재확인합니다.
- [`submissions/[id]/route.ts:10–14`](../../../../src/app/api/concept-blank/scan/submissions/[id]/route.ts#L10), [`httpHandlers.ts:315–331`](../../../../src/lib/concept-blank/scan/httpHandlers.ts#L315), [`submission.ts:191–215`](../../../../src/lib/concept-blank/scan/submission.ts#L191)에서 같은 출처·시작한 교사·같은 배정 부를 확인합니다. 탭이 닫혀 취소를 못 보내도 [`submission.ts:253–295`](../../../../src/lib/concept-blank/scan/submission.ts#L253), [`assignment.ts:70–145`](../../../../src/lib/concept-blank/scan/assignment.ts#L70), [`nameCapture.ts:248–250`](../../../../src/lib/concept-blank/scan/nameCapture.ts#L248)에서 같은 묶음·학생의 새 요청이나 여분 이름 연결 때 빈 제출을 거둡니다. 제출 행을 잠근 뒤 별도 문장에서 사진·이름 촬영·작업·채점 유무를 다시 봅니다.
- 같은 요청의 재시도는 기존 제출을 유지합니다. 사진이 한 장이라도 있거나 업로드 중이면 같은 부로만 재개합니다. [`name.ts:150`](../../../../src/lib/concept-blank/scan/name.ts#L150)에서 주인 변경으로 다른 제출을 지우는 길을 차단했습니다. 답안 이관과 부별 유일 제약 변경은 없습니다.
- **시험**　[`conceptBlankScanEmptyCapture.test.ts:52–145`](../../../../src/__tests__/unit/conceptBlankScanEmptyCapture.test.ts#L52)의 «같은 교사의 같은 배정지에서만 사진 없는 촬영을 취소한다», «배정지 탭이 닫혀도 학생 본인은 여분으로 시작한다», «여분을 이름으로 읽어 새로 받는다» 등 9건 통과. 여분 자동 연결과 직접 선택, 권한이 있는 다른 교사, 업로드 중인 사진도 검사했습니다. [`conceptBlankScanPrintRoutes.test.ts:139–177`](../../../../src/__tests__/api/conceptBlankScanPrintRoutes.test.ts#L139)의 같은 출처 검사와 [`conceptBlankScanScreen.test.tsx:218–319`](../../../../src/__tests__/components/conceptBlankScanScreen.test.tsx#L218), [`conceptBlankScanScreen.test.tsx:1165`](../../../../src/__tests__/components/conceptBlankScanScreen.test.tsx#L1165)의 파일 선택 전 중단·선택창 취소·카메라 닫기·다른 탭의 사진 저장도 실패를 재현한 뒤 통과했습니다.
- [`conceptBlankScanPrintConcurrency.test.ts:245–342`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L245)에서 요청 조회와 잠금 사이에 같은 시작이 먼저 확정된 경우, 사진 저장과 취소·여분 시작의 경합, 취소가 사진보다 빠른 경우 총 4건 통과. [`conceptBlankAssignment.ts:55`](../../../../src/__tests__/helpers/conceptBlankAssignment.ts#L55)로 실제 사진 행을 가진 제출을 만들어 [`conceptBlankScanAssigned.test.ts:91`](../../../../src/__tests__/unit/conceptBlankScanAssigned.test.ts#L91)와 [`conceptBlankScanPrintBatch.test.ts:116`](../../../../src/__tests__/unit/conceptBlankScanPrintBatch.test.ts#L116)의 재개·충돌 조건도 유지했습니다.

## 고칠 것 2 · 이름 촬영 상세의 구판 계약

[`httpHandlers.ts:181–198`](../../../../src/lib/concept-blank/scan/httpHandlers.ts#L181)의 `nameGet`도 제출 상세와 같은 `x-scan-assignment` 분기를 거칩니다. [`api.ts:45–48`](../../../../src/components/concept-blank/scan/api.ts#L45)의 새 화면만 부별 참조를 요청합니다. **시험**　[`conceptBlankScanPrintRoutes.test.ts:178–218`](../../../../src/__tests__/api/conceptBlankScanPrintRoutes.test.ts#L178) «이름 촬영 상세 · 부별 참조 요청»에서 구판 여분 1건의 계약 위반을 재현했고, 아래 4건이 모두 200과 해당 엄격한 응답 계약을 통과했습니다.

| 요청 | 옛 지면 | 여분 |
|---|---|---|
| 헤더 없음 | `assignmentId` 없음 | `assignmentId` 없음 |
| `x-scan-assignment: 1` | `assignmentId` 없음 | 해당 여분의 `assignmentId`만 포함 |

## 고칠 것 3 · 학생마다 다른 문제의 조합

- [`printVariants.ts:17–156`](../../../../src/lib/concept-blank/printVariants.ts#L17)에서 원본이 고른 소단원·난이도와 형식별 후보를 따릅니다. 조합 수가 학생 수의 8배 이하면 사전순으로 순회합니다. 초과하면 서로 멀리 떨어진 초기값으로 최대 `4 × 학생 수 + 32`번 시도하고, 겹치면 순위로 계산한 후보를 최대 `8 × 학생 수`개 더 확인합니다. 큰 후보군은 탐색 상한이 있어 모든 조합의 존재를 증명하지는 않습니다.
- [`printPlan.ts:21–47`](../../../../src/lib/concept-blank/printPlan.ts#L21), [`printPlan.ts:84–125`](../../../../src/lib/concept-blank/printPlan.ts#L84)에서 학생이 보는 문항을 정렬해 순서만 바뀐 묶음을 제외합니다. [`printBatch.ts:178–194`](../../../../src/lib/concept-blank/scan/printBatch.ts#L178)와 [`printRender.server.ts:107–111`](../../../../src/lib/concept-blank/scan/printRender.server.ts#L107)는 미리보기와 같은 초기값 또는 선택 순서를 사용합니다.
- **시험**　[`conceptBlankScanPrintCombinations.test.ts:48–100`](../../../../src/__tests__/unit/conceptBlankScanPrintCombinations.test.ts#L48)의 «초5 1-4-3 통분 B 하 5문항 · 세 명과 여섯 명은 서로 다른 문제로 정확히 채운다»와 «초5 통분 세 명의 미리보기와 서버 발행 문항·순서가 일치하고 여분은 첫 묶음이다» 등 6건 통과. 기존 방식에서 실패한 실제 통분 발문 6개 중 5개 선택은 이제 3명·6명 성공, 7명 부족입니다. 중·상·추가 ○×는 0개입니다. 서버에 저장한 문항 번호와 발문 순서까지 비교했습니다. 동일 발문 중복과 공용 후보를 쓰는 B·D, 큰 후보의 대체 탐색도 통과했습니다.

## 고칠 것 4 · 지면의 절대 좌표

- [`conceptBlankScanPrintGeometry.test.ts:155–224`](../../../../src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts#L155)와 [`conceptBlankScanPrintGeometry.test.ts:227–278`](../../../../src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts#L227)에 승인 당시 기본 B형의 첫 쪽·이어지는 쪽을 고정했습니다. QR·이름 칸·반 칸·첫 답 칸의 왼쪽·위·오른쪽·아래와 네 귀 중심의 가로·세로를 **좌표마다 ±0.05mm**로 검사합니다. 예를 들어 QR의 첫 쪽 네 변은 176.7736, 9.5250, 196.7706, 29.5218mm이고 이어지는 쪽은 176.7736, 6.3500, 196.7706, 26.3468mm입니다.
- **시험**　«첫 쪽과 이어지는 쪽의 승인 절대 좌표를 지킨다» 통과. «승인 절대 좌표는 원본과 배정지 QR 공통 변이를 거절한다»에서 두 쪽 모두에 `translateX(2mm)`, `scale(0.9)`를 각각 적용했습니다. 상대 비교를 통과한 두 변이가 첫 쪽 QR 왼쪽 절대 좌표에서 각각 약 2.000mm·1.000mm 차이로 실패하는 것을 확인하고, 둘 다 반드시 거절되도록 회귀 시험에 남겼습니다.
- [`conceptBlankScanPrintGeometry.test.ts:296–305`](../../../../src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts#L296), [`conceptBlankScanPrintGeometry.test.ts:349–431`](../../../../src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts#L349)에서 이전 승인 순서 0~7을 따로 고정해 학생지 320쪽과 채점표 200쪽, 총 120부·문항 1,460개·답 칸 1,840개를 대조했습니다. 변경한 조합의 쪽수 차이를 숨기지 않도록 새 순서로 학생지 20쪽과 부별 대조용 채점표 12쪽을 별도로 검사했습니다. 실제 채점표는 문제 묶음마다 1부입니다. [`conceptBlankScanPrintGeometry.test.ts:486`](../../../../src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts#L486)의 «배정 QR 모의 사진 48장을 직접 해독하고 사진과 맞춘다»도 전부 부·쪽 일치, 서로 다른 주소 48개, 맞춤 오차 1mm 미만으로 통과했습니다. 실제 운영 인쇄 CSS와 사진 좌표는 바꾸지 않았습니다.

## 고칠 것 5 · 동명이인과 부별 대조표

- [`AssignedPrint.tsx:209–244`](../../../../src/components/concept-blank/print/AssignedPrint.tsx#L209), [`AssignedPrint.tsx:583–629`](../../../../src/components/concept-blank/print/AssignedPrint.tsx#L583), [`assignedPrint.module.css:401–458`](../../../../src/components/concept-blank/print/assignedPrint.module.css#L401)에서 H2 공용 확인창에 순서·학생·반·문제·이름 칸·연결 방식을 복원했습니다. 여분은 부별로 표시하고, 채점표만 인쇄할 때는 학생을 배정하지 않습니다.
- [`printRosterNumbers.ts:2`](../../../../src/lib/concept-blank/printRosterNumbers.ts#L2), [`useAssignedPrint.ts:67–73`](../../../../src/components/concept-blank/print/useAssignedPrint.ts#L67), [`PrintPickers.tsx:19–23`](../../../../src/components/concept-blank/print/PrintPickers.tsx#L19), [`PrintPickers.tsx:191`](../../../../src/components/concept-blank/print/PrintPickers.tsx#L191)에서 일부를 고르기 전 반 전체의 기존 명단 순번을 씁니다. 동명이인은 교사가 고를 때, 인쇄할 때, 촬영할 때 같은 순번을 확인합니다.
- [`printBatch.ts:132`](../../../../src/lib/concept-blank/scan/printBatch.ts#L132), [`printBatch.ts:266`](../../../../src/lib/concept-blank/scan/printBatch.ts#L266), [`printBatch.ts:329–331`](../../../../src/lib/concept-blank/scan/printBatch.ts#L329), [`assignment.ts:27`](../../../../src/lib/concept-blank/scan/assignment.ts#L27), [`issuance.ts:443–450`](../../../../src/lib/concept-blank/scan/issuance.ts#L443), [`conceptBlankScanApi.contract.ts:220`](../../../../src/contracts/conceptBlankScanApi.contract.ts#L220)에서 발행 당시 명단 순번을 보존하고 교사에게만 돌려줍니다. [`ScanAssignmentBand.tsx:26–52`](../../../../src/components/concept-blank/scan/ScanAssignmentBand.tsx#L26)와 [`scan.module.css:1164–1206`](../../../../src/components/concept-blank/scan/scan.module.css#L1164)는 이름을 인쇄하지 않아도 종이와 맞출 수 있도록 배정 번호를 표시합니다. 명단 순번은 인쇄물·학생 응답·QR에 넣지 않습니다.
- **시험**　[`ConceptBlankAssignedPrint.test.tsx:133–171`](../../../../src/__tests__/components/ConceptBlankAssignedPrint.test.tsx#L133) «인쇄 직전 부별 대조표에서 같은 이름의 명단 순번과 배정 순서를 구별하고 여분을 확인한다», [`conceptBlankScanScreen.test.tsx:182–201`](../../../../src/__tests__/components/conceptBlankScanScreen.test.tsx#L182) «같은 이름도 폰 촬영 띠에서 배정 순서·명단 순번을 따로 확인한다» 두 부, [`conceptBlankScanPrintBatch.test.ts:259–313`](../../../../src/__tests__/unit/conceptBlankScanPrintBatch.test.ts#L259) «같은 반 동명이인을 일부만 골라도 배정 번호와 발행 당시 명단 순번을 각각 보존한다» 모두 통과했습니다. 기존에는 표와 번호가 없어서 실패했습니다.

### H2 시안과 수정 화면

이름·반은 예시입니다. 화면은 실제 부품과 스타일, 로컬 글꼴로 열었고 명단·응답·카메라 영상은 대역입니다. H2의 좌우 구성은 유지했습니다. 공통 문제도 대조하기 위해 문제 열을 항상 두고, 여분마다 순번을 표시합니다. 제품의 실행 단추는 «인쇄 시작»입니다. 폰에는 기존 네 모서리 확인 표시와 촬영 안내를 유지했습니다.

| 선택한 H2 | 수정 화면 |
|---|---|
| ![H2 인쇄 확인](cb-per-student-hifi-20261213/h2-08-print.png) | ![1280에서 인쇄 확인](cb-per-student-review-fix-20261213/confirm-default.png) |
| ![H2 폰 촬영](cb-per-student-hifi-20261213/h2-03-phone.png) | ![390에서 배정 번호를 표시한 촬영 띠](cb-per-student-review-fix-20261213/camera-assigned.png) |

| 강하린 · 배정 01 · 명단 02 | 강하린 · 배정 02 · 명단 03 |
|---|---|
| ![동명이인 첫 부](cb-per-student-review-fix-20261213/camera-dup1.png) | ![동명이인 둘째 부](cb-per-student-review-fix-20261213/camera-dup2.png) |

![일부 선택 · 같은 이름 두 명 · 문제 다르게 · 이름 빈칸 · 여분 한 부](cb-per-student-review-fix-20261213/confirm-dup-1280.png)

[빈칸 인쇄 미리보기](cb-per-student-review-fix-20261213/dup2.png) · [좁은 확인창](cb-per-student-review-fix-20261213/confirm-dup-390.png) · [80명 확인창](cb-per-student-review-fix-20261213/many.png) · [폰 320](cb-per-student-review-fix-20261213/phone-320.png) · [폰 가로 844](cb-per-student-review-fix-20261213/phone-844.png) · [여분](cb-per-student-review-fix-20261213/camera-spare.png) · [다른 학생 지면 중단](cb-per-student-review-fix-20261213/stopped.png)

오프라인 Chrome 158에서 23개 화면의 보이는 조작 요소 189개와 대조표 칸·촬영 띠 요소 690개를 검사했습니다. 1px를 초과한 넘침 0건, 겹침 0건, 페이지 가로 넘침 0건입니다. 브라우저 오류와 외부 요청도 0건입니다. 80명 목록은 확인창 안에서 스크롤합니다.

## 마이그레이션 SQL 변경

**바뀐 줄**　전달받은 1단계 SQL과 비교해 [`20261213120000_concept_blank_print_assignment/migration.sql:65–66`](../../../../prisma/migrations/20261213120000_concept_blank_print_assignment/migration.sql#L65)의 `concept_blank_print_assignment`에 아래 두 줄만 추가했습니다. Prisma는 [`schema.prisma:3212`](../../../../prisma/schema.prisma#L3212)에 선택 칸을 반영했습니다.

```sql
  -- 동명이인만 발행 당시 전체 명단 순번을 둔다. 일부 선택의 배부 순서와 다를 수 있다.
  roster_ordinal integer CHECK (roster_ordinal IS NULL OR (kind='assigned' AND roster_ordinal>0)),
```

**까닭**　반 명단 02·03을 골라 배정하면 종이의 번호는 01·02가 됩니다. 발행 후 명단이 바뀌면 당시의 구별 표시를 현재 명단만으로 복원할 수 없습니다. 서버에서 동명이인에게만 양의 순번을 기록합니다. 여분과 나머지 학생은 `NULL`입니다. 옛 행 채우기·유일 제약 완화·RLS 변경은 없습니다. [`conceptBlankScanPrintDb.test.ts:108–118`](../../../../src/__tests__/unit/conceptBlankScanPrintDb.test.ts#L108)의 PGlite 제약 시험에서 0과 여분에 지정한 명단 순번 모두 `23514`로 거절됐습니다. 격리 PostgreSQL에서도 변경한 SQL로 두 연결 시험을 통과했습니다.

## 실행 기록

[검수 실행 기록](cb-per-student-impl-review-20261213.md#실행-기록)에는 87+1+4파일의 집계만 있어 이전 92파일과 개별 파일명을 대조할 수 없었습니다. 해당 범위의 개념 백지 발행·사진·기록·에이와·권한·인쇄 확인·오류 기록 시험을 넓게 골라 새 회귀 시험과 함께 실행했습니다. 중복 재실행은 아래 합계에 넣지 않았습니다.

| 최종 검사 | 결과 |
|---|---|
| 관련 단위·API·화면 및 두 연결 회귀 시험 · `CB_PRINT_POSTGRES_TEST=1` | 122파일 1,303건 통과 |
| 추가 학생 세션·계정 경로·감사·내보내기·에이와 수강 정책·개념 은행 | 6파일 196건 통과 |
| 별도 Chrome 지면 시험 · `CB_PRINT_CHROME_TEST=1` | 1파일 8건 통과 |
| 중복 제거 합계 | **129파일 1,507건 통과 · 실패 0건 · 건너뜀 0건** |
| `npm run type-check` · 변경 TS·TSX 114파일 ESLint · `npm run lint:affordance` | 모두 통과 |
| 오프라인 Prisma 스키마 검증 · `git diff --check c9be4f959` | 모두 통과 |

각 시험 묶음은 파일 경로를 한 줄에 하나씩 나열해 `tr '\n' '\0' | xargs -0 node_modules/.bin/vitest run --maxWorkers=2`로 실행했습니다. 전체 Vitest는 실행하지 않았습니다. 검수 요청대로 ESLint는 변경 파일만 검사했습니다. [1단계 보고의 기존 조사 자료 전체 린트 오류](cb-per-student-impl-20261213.md)는 이번 수정 범위 밖입니다.

<details>
<summary>실행한 129개 시험 파일 목록</summary>

```text
src/__tests__/api/clientErrorLog.test.ts
src/__tests__/api/conceptBlankBankRoutes.test.ts
src/__tests__/api/conceptBlankPrintPage.test.ts
src/__tests__/api/conceptBlankScanIssueRoute.test.ts
src/__tests__/api/conceptBlankScanPage.test.tsx
src/__tests__/api/conceptBlankScanPrintRoutes.test.ts
src/__tests__/api/conceptBlankScanRecords.test.ts
src/__tests__/api/conceptBlankScanRoutes.test.ts
src/__tests__/api/errorLogPurge.test.ts
src/__tests__/api/eywaConceptBlankRecords.test.ts
src/__tests__/api/managedClassAccess.test.ts
src/__tests__/api/studentSessionSweep.test.ts
src/__tests__/api/studioAiErrorLog.test.ts
src/__tests__/components/ClientErrorLog.test.tsx
src/__tests__/components/ConceptBlankAssignedPrint.test.tsx
src/__tests__/components/ConceptBlankAutoOrder.test.tsx
src/__tests__/components/ConceptBlankDocumentGeneration.test.tsx
src/__tests__/components/ConceptBlankFigureSvg.test.tsx
src/__tests__/components/ConceptBlankHistory.test.tsx
src/__tests__/components/ConceptBlankPaper.test.tsx
src/__tests__/components/ConceptBlankPaperCode.test.tsx
src/__tests__/components/ConceptBlankPick.test.tsx
src/__tests__/components/ConceptBlankPickDocument.test.tsx
src/__tests__/components/ConceptBlankPickEdges.test.tsx
src/__tests__/components/ConceptBlankPrintNow.test.tsx
src/__tests__/components/ConceptBlankPrintRecords.test.tsx
src/__tests__/components/ConceptBlankQuestions.test.tsx
src/__tests__/components/ConceptBlankUnitPicker.test.tsx
src/__tests__/components/ConceptBlankView.paperView.test.tsx
src/__tests__/components/ConceptBlankView.test.tsx
src/__tests__/components/LearnPasswordPage.test.tsx
src/__tests__/components/LoginForm.test.tsx
src/__tests__/components/LoginLanding.test.tsx
src/__tests__/components/PrintCheck.test.tsx
src/__tests__/components/PrintCheckTriage.test.tsx
src/__tests__/components/UnifiedLogin.test.tsx
src/__tests__/components/UnifiedWorkspace.access.test.tsx
src/__tests__/components/conceptBlankIssuePrint.test.tsx
src/__tests__/components/conceptBlankMenu.test.tsx
src/__tests__/components/conceptBlankScanCamera.test.tsx
src/__tests__/components/conceptBlankScanNameSuggestion.test.tsx
src/__tests__/components/conceptBlankScanPhotoInk.test.tsx
src/__tests__/components/conceptBlankScanRecords.test.tsx
src/__tests__/components/conceptBlankScanScreen.test.tsx
src/__tests__/components/conceptBlankScanVerdictMarks.test.tsx
src/__tests__/components/conceptBlankWritingArea.test.tsx
src/__tests__/unit/accountRouteAccess.test.ts
src/__tests__/unit/auditPresentation.test.ts
src/__tests__/unit/clientErrorReporter.test.ts
src/__tests__/unit/clientErrorReporterPreview.test.ts
src/__tests__/unit/conceptBlankBank.test.ts
src/__tests__/unit/conceptBlankBankDeployment.test.ts
src/__tests__/unit/conceptBlankBankLoad.test.ts
src/__tests__/unit/conceptBlankCompose.test.ts
src/__tests__/unit/conceptBlankExactPick.test.ts
src/__tests__/unit/conceptBlankGivenCase.test.ts
src/__tests__/unit/conceptBlankKeyNotes.test.ts
src/__tests__/unit/conceptBlankManualPick.test.ts
src/__tests__/unit/conceptBlankScan.test.ts
src/__tests__/unit/conceptBlankScanAssigned.test.ts
src/__tests__/unit/conceptBlankScanAssignedQr.test.ts
src/__tests__/unit/conceptBlankScanAssignedRead.test.ts
src/__tests__/unit/conceptBlankScanClassification.test.ts
src/__tests__/unit/conceptBlankScanEmptyCapture.test.ts
src/__tests__/unit/conceptBlankScanFlatten.test.ts
src/__tests__/unit/conceptBlankScanFrame.test.ts
src/__tests__/unit/conceptBlankScanHifiGuard.test.ts
src/__tests__/unit/conceptBlankScanImage.test.ts
src/__tests__/unit/conceptBlankScanInkLines.test.ts
src/__tests__/unit/conceptBlankScanIssue.test.ts
src/__tests__/unit/conceptBlankScanIssueView.test.ts
src/__tests__/unit/conceptBlankScanJobs.test.ts
src/__tests__/unit/conceptBlankScanKeyNoQr.test.tsx
src/__tests__/unit/conceptBlankScanLayout.test.ts
src/__tests__/unit/conceptBlankScanMarkup.test.ts
src/__tests__/unit/conceptBlankScanName.test.ts
src/__tests__/unit/conceptBlankScanNameCapture.test.ts
src/__tests__/unit/conceptBlankScanNavigation.test.ts
src/__tests__/unit/conceptBlankScanOneSubmission.test.ts
src/__tests__/unit/conceptBlankScanOutput.test.ts
src/__tests__/unit/conceptBlankScanPaperReview.test.ts
src/__tests__/unit/conceptBlankScanPenPlace.test.ts
src/__tests__/unit/conceptBlankScanPersistence.test.ts
src/__tests__/unit/conceptBlankScanPhoto.test.ts
src/__tests__/unit/conceptBlankScanPrintAccess.test.ts
src/__tests__/unit/conceptBlankScanPrintBatch.test.ts
src/__tests__/unit/conceptBlankScanPrintCombinations.test.ts
src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts
src/__tests__/unit/conceptBlankScanPrintDb.test.ts
src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts
src/__tests__/unit/conceptBlankScanPrintHead.test.tsx
src/__tests__/unit/conceptBlankScanPrintPlan.test.ts
src/__tests__/unit/conceptBlankScanQrMatch.test.ts
src/__tests__/unit/conceptBlankScanQuotaReview.test.ts
src/__tests__/unit/conceptBlankScanReadLines.test.ts
src/__tests__/unit/conceptBlankScanRegistration.test.ts
src/__tests__/unit/conceptBlankScanRetention.test.ts
src/__tests__/unit/conceptBlankScanReviewBasisHeader.test.ts
src/__tests__/unit/conceptBlankScanReviewWhy.test.ts
src/__tests__/unit/conceptBlankScanSayLayout.test.ts
src/__tests__/unit/conceptBlankScanSql.test.ts
src/__tests__/unit/conceptBlankScanStorage.test.ts
src/__tests__/unit/conceptBlankScanSubmission.test.ts
src/__tests__/unit/conceptBlankScanSubmissionContext.test.ts
src/__tests__/unit/conceptBlankScanUsage.test.ts
src/__tests__/unit/conceptBlankScanWireGuard.test.ts
src/__tests__/unit/conceptBlankSectionTitle.test.ts
src/__tests__/unit/conceptBlankSelectionCodec.test.ts
src/__tests__/unit/conceptBlankSentence.test.ts
src/__tests__/unit/conceptBlankSheetCode.test.ts
src/__tests__/unit/conceptBlankSheetCodePaging.test.ts
src/__tests__/unit/conceptBlankWritingAreaRegression.test.ts
src/__tests__/unit/errorLogQuery.test.ts
src/__tests__/unit/errorLogRecord.test.ts
src/__tests__/unit/errorLogRouteCoverage.test.ts
src/__tests__/unit/errorLogScanAddress.test.ts
src/__tests__/unit/errorLogUnlogged.test.ts
src/__tests__/unit/exportPerMenu.test.ts
src/__tests__/unit/eywaManagedPolicy.test.ts
src/__tests__/unit/eywaSyncScope.test.ts
src/__tests__/unit/managedRelationPolicy.test.ts
src/__tests__/unit/managedRelations.test.ts
src/__tests__/unit/ownerScope.test.ts
src/__tests__/unit/proxyErrorLog.test.ts
src/__tests__/unit/proxyStudentGate.test.ts
src/__tests__/unit/studentOptionalMenuGate.test.ts
src/__tests__/unit/studentRouteAccess.test.ts
src/__tests__/unit/studioUpstreamErrorLog.test.ts
src/__tests__/unit/withErrorLog.test.ts
```

</details>

## 운영 적용 전 확인

이번 검수는 소스와 격리 시험 범위에서 닫았습니다. 리드는 수정 SQL을 먼저 검토·적용하고 읽기 판을 배포한 뒤, 기존 지면과 새 지면의 로그인 복귀·조회 및 로그 수집 경로를 확인해 주세요. 이어 검수 환경에서만 `CONCEPT_BLANK_ASSIGNED_PRINT=on`으로 쓰기를 열어 **실물 출력 검수 목록**의 배정지·여분·채점표와 실제 폰의 동명이인 대조·중단·재개를 확인한 뒤 운영에서 켭니다. 배정이 생긴 뒤에는 읽기 판을 유지하고 문제가 생기면 새 발행만 끕니다. 이번 작업에서는 운영 DB와 유료 API를 호출하거나 커밋·푸시하지 않았습니다.

## 재확인 반영

[재확인 보고](cb-per-student-recheck-20261213.md)의 네 건을 반영했습니다. **앞 절 「고칠 것 1」의 즉시 회수 규칙을 아래 기준으로 교체합니다.** H2의 화면 구성·인쇄물·QR 형식과 한 학생·한 부 유일 제약은 유지했습니다.

### 막을 것 1 · 같은 부의 재개와 다른 부의 충돌

- [`assignment.ts:68–156`](../../../../src/lib/concept-blank/scan/assignment.ts#L68), [`assignment.ts:160–216`](../../../../src/lib/concept-blank/scan/assignment.ts#L160), [`submission.ts:201–345`](../../../../src/lib/concept-blank/scan/submission.ts#L201), [`submission.ts:424–444`](../../../../src/lib/concept-blank/scan/submission.ts#L424)에서 현재 수강과 열람 권한을 확인하고 제출을 잠급니다. 같은 부·학생은 요청 번호와 촬영자가 달라도 원래 제출을 열고 처음 촬영한 사람을 유지합니다. 교사의 빈 여분 신규 촬영은 이름 확인을 거칩니다. 직접 취소는 그 배정지에서 촬영을 시작한 교사만 가능합니다.
- 같은 학생의 다른 부에서 새로 시작할 때만 **마지막 활동 후 15분 초과**를 검사합니다. 시작·재개·빈 촬영 상세 조회·사진 접수와 처리 결과를 반영합니다. 검사·전송 중이거나 저장 사진·이름 촬영 연결·작업·채점·공개 이력이 있으면 거두지 않습니다. 진행 중인 다른 부나 다른 학생의 촬영은 409 «다른 화면에서 이 학생의 답안을 찍고 있습니다.»로 보호합니다. 취소·만료된 최초 번호와 재개 번호 모두 409입니다. 옛 지면이나 이름 촬영으로 보내도 되살아나지 않습니다.
- [`nameCapture.ts:118–133`](../../../../src/lib/concept-blank/scan/nameCapture.ts#L118), [`nameCapture.ts:225–284`](../../../../src/lib/concept-blank/scan/nameCapture.ts#L225), [`nameCapture.ts:476–492`](../../../../src/lib/concept-blank/scan/nameCapture.ts#L476), [`ScanNameCapture.tsx:320–358`](../../../../src/components/concept-blank/scan/ScanNameCapture.tsx#L320)에 같은 규칙을 적용했습니다. 여분 이름 일치 후 자동 연결이 막히면 비동기 작업이 이름과 답 판독 결과 및 충돌 사유를 남깁니다. 교사가 바로 선택하면 409로 막고, 충돌이 풀리면 판독을 반복하지 않고 선택할 수 있습니다.
- **시험**　처음 재현한 제출·이름·경합 시험 31건 중 15건이 실패했습니다. 수정 뒤 [`conceptBlankScanPrintConcurrency.test.ts:273–452`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L273)의 «처음 촬영자의 빈 제출 보호», «뒤늦은 재시도는 학생의 여분을 바꾸지 않는다»와 [`conceptBlankScanEmptyCapture.test.ts:63–319`](../../../../src/__tests__/unit/conceptBlankScanEmptyCapture.test.ts#L63)의 «여분을 이름으로 읽어 새로 받는다» 등을 통과했습니다. 별도 관리자의 재개, 새 요청과 동일 번호, 같은 여분, 직접 취소·만료 뒤 재시도, 취소 잠금을 기다린 재시도, 이름 일치·직접 선택, 14분·16분과 중간 조회를 포함합니다.

| 먼저 연 사람과 부 | 두 번째 연결 | 결과 |
|---|---|---|
| 교사 · 배정 01 | 다른 관리자 · 배정 01 | 같은 제출 재개 |
| 교사 · 배정 01 | 학생 본인 · 배정 01 | 같은 제출 재개 |
| 학생 본인 · 배정 01 | 교사 · 배정 01 | 같은 제출 재개 |
| 학생 본인 · 여분 01 | 교사 · 배정 01 | 409, 원래 제출 유지 |
| 교사 · 배정 01 | 학생 본인 · 여분 01 | 409, 원래 제출 유지 |

다섯 경우 모두 두 번째 사람의 직접 취소는 403이었고 첫 제출과 최초 촬영자가 유지됐습니다.

### 고칠 것 1 · 첫 사진 검사 중 취소와 새로고침

- [`submission.ts:553–692`](../../../../src/lib/concept-blank/scan/submission.ts#L553)와 [`photoAttempt.ts:5–110`](../../../../src/lib/concept-blank/scan/photoAttempt.ts#L5)에서 부별 촬영의 첫 권한 확인과 같은 짧은 트랜잭션으로 검사 표지와 시각을 남깁니다. QR 검사·보정과 저장소 전송 중에는 DB 잠금을 풀어 둡니다. 거절·실패 때 표지를 해제합니다. 사진 API의 300초 한도를 고려해 검사 응답이 290초간 없으면 실패 처리를 시작합니다. 작업자가 중간에 사라져도 표지가 300초를 넘으면 다음 시도·취소·회수 또는 정리 작업에서 만료 처리합니다. 빈 제출 회수의 15분과 별개입니다.
- [`ScanApp.tsx:110–158`](../../../../src/components/concept-blank/scan/ScanApp.tsx#L110), [`ScanApp.tsx:229–243`](../../../../src/components/concept-blank/scan/ScanApp.tsx#L229), [`ScanApp.tsx:292–461`](../../../../src/components/concept-blank/scan/ScanApp.tsx#L292)에서 다시 읽기가 실패해도 진행 표시를 해제합니다. 사라진 제출은 주소에서 해당 번호만 빼고 부와 쪽을 유지합니다. 저장 뒤 일시적 조회 실패만 있으면 원래 제출을 유지합니다.
- **시험**　[`conceptBlankScanPrintConcurrency.test.ts:453–639`](../../../../src/__tests__/unit/conceptBlankScanPrintConcurrency.test.ts#L453)의 «첫 사진 도착 직후 검사와 전송은 잠금 없이 진행하며 다른 탭의 취소·여분 전환을 막는다»는 수정 전 검사 표지가 없어 실패했습니다. 수정 후 두 단계 모두 다른 연결의 `FOR UPDATE NOWAIT`가 성공했습니다. 취소·여분 시작은 각각 409였고, 관리자는 같은 제출을 열었습니다. 사진 응답 201, 상세 200, 사진 1장과 남은 진행 표지 0건을 확인했습니다. 합성 QR과 보정·저장소 대역로 검사했으며 지면 맞춤은 아래 Chrome 시험에서 따로 확인했습니다.
- [`conceptBlankScanScreen.test.tsx:299–462`](../../../../src/__tests__/components/conceptBlankScanScreen.test.tsx#L299)의 사진 404와 조회 404·503, 저장 뒤 조회 503, 사라진 주소 복귀, 여분 이름 충돌을 통과했습니다. [`conceptBlankScanPhotoAttempt.test.ts:181–245`](../../../../src/__tests__/unit/conceptBlankScanPhotoAttempt.test.ts#L181), [`conceptBlankScanPhotoAttempt.test.ts:308–381`](../../../../src/__tests__/unit/conceptBlankScanPhotoAttempt.test.ts#L308)에서 검사 거절, 응답 중단, 작업자 만료, 만료 후 새 제출 보호도 확인했습니다.

### 고칠 것 2 · 첫 전송 실패와 재시도

- [`submission.ts:609–692`](../../../../src/lib/concept-blank/scan/submission.ts#L609), [`photoAttempt.ts:81–167`](../../../../src/lib/concept-blank/scan/photoAttempt.ts#L81), [`retention.ts:166–191`](../../../../src/lib/concept-blank/scan/retention.ts#L166)에서 배정지·여분은 저장소 전송이 성공한 뒤 사진 행을 확정합니다. 실패 시 진행 표지에서 제출 연결을 끊고 비공개 객체의 정리 정보만 따로 남깁니다. 첫 업로드 실패로는 사진 이력이 생기지 않습니다. 같은 부 재시도·직접 취소가 가능하며 다른 부는 직접 취소 뒤 또는 빈 제출 만료 뒤에 열립니다. 정리가 실패하면 다음 정리 때 다시 시도하고 성공하면 실패 행을 지웁니다.
- **시험**　[`conceptBlankScanPhotoAttempt.test.ts:114–180`](../../../../src/__tests__/unit/conceptBlankScanPhotoAttempt.test.ts#L114)의 «첫 저장 실패 뒤» 네 경우와 삭제 실패·재촬영 실패를 재현했습니다. 처음 11건 중 7건이 실패했고 이후 시간 초과·정리 경합·커밋 응답 단절까지 보강한 16건을 통과했습니다. 저장 실패 후 45일 뒤 정리와 취소, 같은 부 재시도 후 저장 성공, 저장 사진이 있는 제출의 회수 거절을 확인했습니다. [`conceptBlankScanPhotoAttempt.test.ts:335–404`](../../../../src/__tests__/unit/conceptBlankScanPhotoAttempt.test.ts#L335)에서 먼저 회수·정리한 뒤 늦게 올라온 객체는 다시 지우고, 반대로 DB 확정 뒤 응답만 끊겼으면 실제 사진을 보존했습니다.

### 고칠 것 3 · 스택의 단독 줄 번호

- [`stripUrlDetails.ts:6–52`](../../../../src/lib/errorLog/stripUrlDetails.ts#L6)에서 한 줄씩 확인하여 `at 함수 (주소:줄)`과 `함수@주소:줄`·`@주소:줄` 프레임 끝에서만 질의 뒤의 단독 줄 번호를 남깁니다. 기존 줄·열과 다음 프레임은 유지합니다. 일반 주소의 질의 끝 숫자, 사용자가 포함된 주소의 `@`, 질의 안의 괄호로는 단독 줄 번호를 복원하지 않습니다.
- **시험**　[`errorLogScanAddress.test.ts:183–243`](../../../../src/__tests__/unit/errorLogScanAddress.test.ts#L183)의 «스택의 단독 줄 번호만 전송하고 일반 주소의 질의 끝 숫자는 남기지 않는다», «구판 전송 본문과 서버 직접 저장도 스택에만 질의 뒤 단독 줄 번호를 남긴다» 두 건의 실패를 확인한 뒤 수정했습니다. 전송 본문·기록 API 저장 대역·서버 직접 저장에서 `:171`과 `:173:9`를 보존하고, 일반 주소 아홉 가지의 끝 숫자와 부별 참조가 빠지는 것을 확인했습니다.

### 재확인에 따른 SQL 변경

아래는 **직전 검수 반영본과 비교한 이번 변경 줄**입니다. 공유 DB에는 적용하지 않았습니다. 기존 인쇄 마이그레이션 파일이 아직 적용 전이므로 리드가 두 표가 포함된 최종본을 먼저 검토·적용합니다.

| 변경 줄 | 변경 내용과 까닭 |
|---|---|
| [`migration.sql:200–207`](../../../../prisma/migrations/20261213120000_concept_blank_print_assignment/migration.sql#L200) | `concept_blank_scan_start_request`에 시작 요청 번호를 기본 키로, 제출 참조에 `ON DELETE SET NULL`과 조회 인덱스를 둡니다. 취소·회수 뒤 이름·학생·교사·부별 참조 없이 요청 번호만 남겨 뒤늦은 재시도를 막습니다. |
| [`migration.sql:209–224`](../../../../prisma/migrations/20261213120000_concept_blank_print_assignment/migration.sql#L209) | `concept_blank_scan_photo_attempt`에 시도 번호, 유일한 제출 참조, 상태·변경 시각·저장소·객체 경로와 정리용 인덱스를 둡니다. 검사 중은 제출만, 전송 중은 제출과 경로, 실패는 경로만 허용합니다. 저장한 사진의 메타데이터와 구분합니다. |
| [`migration.sql:225–228`](../../../../prisma/migrations/20261213120000_concept_blank_print_assignment/migration.sql#L225), [`migration.sql:235–240`](../../../../prisma/migrations/20261213120000_concept_blank_print_assignment/migration.sql#L235) | 두 새 표에 RLS를 켜고 공개 역할·익명·인증 브라우저 역할의 접근을 회수합니다. 기존 행을 고쳐 채우거나 학생·부·발행 관련 유일 제약을 바꾸지 않습니다. |
| [`schema.prisma:3270–3293`](../../../../prisma/schema.prisma#L3270) | 두 모델과 제출 관계를 같은 제약으로 선언했습니다. [저장과 보안](../../cb-per-student-20261213.md#저장과-보안), [재개·회수 기준](../../cb-per-student-20261213.md#qr과-판독-경계)에도 반영했습니다. |

[`conceptBlankScanPersistence.test.ts:41–76`](../../../../src/__tests__/unit/conceptBlankScanPersistence.test.ts#L41)에서 종전 표 14개 검사가 실패해 16개 표의 정확한 이름과 행 보안·권한을 확인하도록 변경했습니다. [`conceptBlankScanPhotoAttempt.test.ts:246–307`](../../../../src/__tests__/unit/conceptBlankScanPhotoAttempt.test.ts#L246)에서 적용 전 정리 호환과 상태 제약 위반(`23514`), 중복 진행(`23505`), 진행 중 제출 삭제(`23503`) 거절을 시험했습니다.

### 재확인 실행 기록

앞의 129파일 목록 전부에 [`conceptBlankScanPhotoAttempt.test.ts:1–404`](../../../../src/__tests__/unit/conceptBlankScanPhotoAttempt.test.ts#L1) 한 파일을 더했습니다. 파일명과 중복 여부를 대조하고 각 묶음을 `tr '\n' '\0' | xargs -0 node_modules/.bin/vitest run --maxWorkers=2`로 따로 실행했습니다. 아래는 최종 실행만 집계했습니다.

| 최종 확인 | 결과 |
|---|---|
| 관련 단위·화면·API 및 격리 PostgreSQL 두 연결 · `CB_PRINT_POSTGRES_TEST=1` | 123파일 1,341건 통과 |
| 학생 세션·계정·감사·내보내기·수강 정책·개념 은행 | 6파일 196건 통과 |
| Chrome 지면 · `CB_PRINT_CHROME_TEST=1` | 1파일 8건 통과. 학생지 320쪽·채점표 200쪽 대조, 사진 48장 해독·맞춤 통과 |
| 합계 | **130파일 1,545건 통과 · 실패 0건 · 건너뜀 0건** |
| `npm run type-check`, 기준 커밋 이후 변경·신규 TS/TSX 117파일 ESLint, `npm run lint:affordance` | 통과. ESLint 경고 0건 |
| 독립 사본으로 Prisma 스키마 검사, `git diff --check c9be4f959` | 통과 |

격리 PostgreSQL·PGlite와 대역만 썼습니다. 운영·공유 DB 접속, 실제 판독과 유료 API 호출, 커밋·푸시, 운영 스위치 변경은 하지 않았습니다. **리드 확인은 최종 SQL 검토와 선적용 → 읽기 판·정리 작업 배포 → 검수 환경에서만 쓰기 활성화 → 배정지·여분 실물 및 폰 두 대로 중단·재개 확인 → 운영 활성화 순서로 남아 있습니다.**
