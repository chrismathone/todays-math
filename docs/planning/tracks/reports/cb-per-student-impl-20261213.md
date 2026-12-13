- **완료**　[H2 이름 강조](../../../design/mockups/cb-per-student-hifi-20261213.html#h2/edit)로 반·학생 선택, 학생별 발행·재인쇄, 배정 QR 촬영과 채점 기록을 구현했습니다. 새 발행의 기본값은 꺼짐입니다.
- **남은 확인**　지면 520쪽과 모의 사진 48장은 통과했습니다. 공유 DB 적용, 운영 배포, 실물 인쇄와 실제 폰·모델 검수는 하지 않았습니다. 전체 린트는 손대지 않은 기존 조사 자료 21개 파일에서 실패했습니다.
- **리드가 할 일**　[마이그레이션](../../../../prisma/migrations/20261213120000_concept_blank_print_assignment/migration.sql)을 검토·적용하고 쓰기를 닫은 채 읽기 판을 배포합니다. 성공한 커밋을 하한으로 기록하고 검수 환경에서만 스위치를 켠 뒤 실물 검수를 통과하면 운영에 엽니다.

# 개념 백지 학생별 인쇄와 배정 QR · 1단계 구현 보고

2026년 12월 13일 · `cb-per-student` · 기준 `c9be4f959` · [적용 계획](../../cb-per-student-20261213.md) · [사진 채점 §13](../../26-concept-blank.md#13-사진-채점2026-11-25) · [확정 시안의 검증과 DB 초안](cb-per-student-hifi-20261213.md)

## 교사가 확인할 동작

1. **출제**　«개념 백지»에서 운영 반을 고르면 현재 배정할 수 있는 학생 전원이 선택됩니다. 공용 `PickerDialog`에서 일부만 고를 수 있습니다. 단원·형식·문항·날짜·제목을 정하고 오른쪽에서 이름을 바꾸며 공용 `PaperStrip`으로 학생지와 채점표를 확인합니다. 기본값은 **같은 문제, 여분 1부, 이름 인쇄**입니다. 이름을 빈칸으로 바꿔도 학생 배정은 유지합니다.
2. **인쇄**　예시의 학생 4명과 여분 1부는 학생지 2쪽씩에 채점표 1쪽을 더해 총 11쪽입니다. «다르게»는 자동 출제에서 난이도별 수량을 지키며 문제 묶음이 실제로 달라지는지 비교합니다. 개별 문항은 겹칠 수 있습니다. 순서만 다르면 같은 묶음으로 셉니다. 직접 고른 문항은 공통입니다. 다른 묶음이 부족하면 설정을 고치도록 안내합니다. 여분은 첫 묶음, 채점표는 묶음별 1부입니다. 채점표만 인쇄하면 학생 배정과 미제출을 만들지 않습니다.
3. **배정과 촬영**　학생지의 모든 쪽에 배부 순서와 반·이름·QR을 표시합니다. «배정 01»은 배부 순서이고 «문제 01»은 문제 묶음 번호입니다. 교사는 폰의 «강하린 · 솔빛반»과 «배정 QR»을 보고 바로 촬영합니다. 서버가 학생을 결정하며 이름 읽기와 학생 변경은 닫습니다. 다른 학생의 계정이나 다른 부의 쪽은 거절합니다. 교사가 실제 작성자와 배정이 다름을 알았을 때는 «다른 학생 지면»으로 연결을 멈추고 본인 지면이나 여분에 다시 작성하도록 합니다. 답안 이관 기능은 없습니다. 종이 작성자가 누구인지는 QR만으로 확인할 수 없습니다.
4. **여분**　여분도 부별 QR이 있습니다. 교사가 여분의 1쪽을 찍으면 손글씨 이름과 답을 함께 읽습니다. 허용 범위에서 한 명만 일치하면 자동으로 연결하고 동명이거나 불명확하면 교사가 고릅니다. 본인 학생 계정은 기존 인증을 유지합니다. 새 지면의 판독용 사본은 사진 맞춤 후 이름·반·QR을 가립니다. 여분은 첫 쪽의 손글씨 이름 칸을 남깁니다. 보관하는 사진은 그대로입니다. 종전 이름과 답도 함께 판독했으므로 호출 수나 요금 감소는 산정하지 않았습니다.
5. **기록·재인쇄**　학생별 인쇄 기록에는 미제출, 촬영 중, 확인 필요, 채점 완료와 여분 제출이 보입니다. 배정 학생이 여분으로 다시 작성해 제출해도 한 줄입니다. 전체 기록·요약·처음 공개 맥락과 에이와 피드에 `assigned-qr`를 반영했습니다. 새 발행을 닫은 뒤에도 전체 제출 기록에서 학생별 인쇄 기록으로 돌아가 당시 QR로 재인쇄할 수 있습니다. 프린터는 1부로 둡니다. 새 시험은 다시 발행합니다.

## 저장과 배포 경계

| 대상 | 구현과 확인점 |
|---|---|
| 새 표 2개 | `concept_blank_print_batch`에 교사·지점·반·설정과 요청 지문을, `concept_blank_print_assignment`에 부별 참조·구분·배부 순서·학생·당시 수강·학생지와 지문을 둡니다. 학생과 여분 각각 한 부 한 행입니다. 반·수강 번호는 과거 사실을 보존하고 학생은 외래 키를 둡니다. 두 표에 RLS, 공개·브라우저 역할 권한 회수와 갱신 금지 트리거를 둡니다. |
| 기존 표 4개 | 발행에 묶음·판 번호 쌍, 제출에 배정·묶음, 이름 촬영에 선택 배정 참조를 추가합니다. 제출과 최초 공개 맥락의 연결 방식 검사식에 `assigned-qr`를 추가합니다. 구판 행은 갱신하지 않습니다. 학생지 쪽 수·순서, 교사·지점·학생 일치, 여분의 첫 문제 묶음, 한 부당 한 제출과 한 묶음·학생당 한 제출을 강제합니다. |
| 발행 | 명단과 미리보기의 지문을 서버에서 다시 대조하고, 조판과 좌표 검증 뒤 한 트랜잭션에서 요청별 잠금·명단과 권한 재검사·묶음·발행·배정 저장을 마칩니다. 같은 교사와 같은 요청 번호·내용은 기존 결괏값을 돌려주고 다른 내용은 409입니다. 조판 중 명단 변경과 마지막 저장 실패 시험에서 일부 행이 남지 않았습니다. 새 창이 막혀도 발행한 주소를 다시 열 수 있습니다. |
| 조회와 로그 | 기존 `p`와 새 `a`를 구분합니다. 새 QR은 부별 임의 UUID 4판, 쪽, `part=student`만 담습니다. 이름·반·학생 ID는 넣지 않습니다. 로그인과 첫 비밀번호 변경 뒤에도 같은 부로 돌아옵니다. 새 조회는 요청 본문을 쓰고 관련 API 오류 기록에는 메타데이터만 남깁니다. 촬영 화면은 참조 주소 전송을 끄고 응답에 개인 캐시 금지를 적용합니다. 호스팅·접속 로그의 쿼리 제거는 운영에서 별도 확인합니다. |
| 권한 | 기존 소유 범위와 현재 지점·담당·운영 반·수강의 교집합입니다. 관리형 일반 교사는 동기화 유효 기간과 권한 판, 반·학생 읽기 및 시험 쓰기 권한까지 확인합니다. 최초 소유자와 현재 담당이 달라 기존 사진 채점 범위 밖인 학생은 제외합니다. 종강·휴원·퇴원 뒤 전체 열람은 막고 과거 공개 기록은 기존 요약 권한을 적용합니다. `operationalClassWhere(now)`와 SQL 조건은 `closed-class-sync`의 동명 파일과 내용이 같았습니다. 병합할 때 하나만 남깁니다. |

### 멈춤선

1. **SQL**　리드가 기존 검사식 이름, 잠금 시간과 색인, 권한 회수, 기존 행 보존을 검토하고 공유 DB에 먼저 적용합니다. 지금은 파일과 메모리 PGlite 시험만 있습니다.
2. **읽기 판**　`CONCEPT_BLANK_ASSIGNED_PRINT`를 설정하지 않은 상태로 웹·인쇄·판독 작업자를 모두 배포합니다. 구판 지면, 기존 탭, 로그인 복귀와 에이와 수신처의 선택 필드를 확인합니다. 배정 정보는 기존 화면 응답에 섞지 않고 새 화면이 `x-scan-assignment`를 요청할 때 제공합니다. 성공한 실제 배포 커밋과 시각을 기록할 때까지 쓰기를 열지 않습니다.
3. **제한 검수**　검수 환경에서만 `CONCEPT_BLANK_ASSIGNED_PRINT=on`으로 엽니다. [실물 출력 검수 목록](../../../../src/app/dev/print-check/items.ts#L85)의 «개념 백지 · 학생별 배정지와 여분, 채점표, 폰 촬영»은 **대기**입니다. 두 학생 이상, 각 두 쪽 이상, 같은 문제·다른 문제, 이름·빈칸, 여분, 채점표, 재인쇄를 A4 실제 크기 흑백으로 확인합니다. 폰에서 그림자·종이 휨·다른 부 혼입·답 칸 좌표·실제 판독 결과를 확인한 뒤 운영에 엽니다. 500명·여분 99부·총 4,000쪽은 입력 상한입니다. 실제 처리 가능한 규모와 조판 시간도 측정해야 합니다.
4. **되돌림 하한**　새 배정을 처음 저장하거나 새 QR을 처음 배부한 때 중 앞선 때부터 2번에서 검증한 읽기 판보다 오래된 코드로 공유 DB를 열지 않습니다. 장애 시 새 발행만 닫고 기존 QR, 기록, 재인쇄와 대기 작업을 호환 판에 남깁니다. 새 표와 기존 근거를 삭제하지 않습니다.

## 시험과 실패 재현

| 먼저 실패한 조건 | 수정 뒤 확인 |
|---|---|
| 실물 검수 항목 수와 확인표 분류에서 빠진 새 검수 항목 | [판정 표](../../../../src/app/dev/print-check/triage.ts#L115)에 실물로 등록하고 [확인표 4번](../../../../src/app/dev/print-check/paperSheet.ts#L128)에 묶었습니다. 같은 표에 빠져 있던 기존 성적표 기호 항목 한 건도 원래 검수 조건대로 분류했습니다. 기존 대기 상태와 성적표 기능은 그대로입니다. |
| 새 표·참조·연결 검사식이 없고 학생지에 채점표가 섞여도 저장됨 | [제약 시험](../../../../src/__tests__/unit/conceptBlankScanPrintDb.test.ts)에서 이전 판으로 발행·조회·제출한 뒤 메모리에서만 SQL을 읽혀 기존 행 보존과 오류 거절을 검증했습니다. [기존 어댑터](../../../../src/__tests__/helpers/prismaPglite.ts#L86)의 Prisma 6 매개변수 형과 `void` 반환 거절을 사용했습니다. 잠금은 정수 한 칸을 반환합니다. |
| 새 QR과 로그인 복귀 주소가 거절되고 배정된 학생도 이름 판독으로 진입 | [주소 시험](../../../../src/__tests__/unit/conceptBlankScanAssignedQr.test.ts), [배정 시험](../../../../src/__tests__/unit/conceptBlankScanAssigned.test.ts), [판독 시험](../../../../src/__tests__/unit/conceptBlankScanAssignedRead.test.ts)에서 섞인 주소, 구판 주소 우회, 다른 학생 계정, 배정 변경, 이름 저장을 거절했습니다. 배정지 전 쪽과 여분 2쪽 이후에는 이름 항목을 아예 요청하지 않습니다. |
| 명단 변경·휴원·퇴원·담당 권한 만료, 종강 후 전체 열람으로 남는 기록 | [권한 시험](../../../../src/__tests__/unit/conceptBlankScanPrintAccess.test.ts)과 배정 시험에서 발행·촬영·전체 기록의 현재 담당과 수강 조건을 대조했습니다. 구판 자료만 있으면 새 표·열을 읽지 않습니다. |
| 발행 재시도, 여분과 채점표 순서, 마지막 배정 저장 실패 | [묶음 시험](../../../../src/__tests__/unit/conceptBlankScanPrintBatch.test.ts)과 [출제 화면 시험](../../../../src/__tests__/components/ConceptBlankAssignedPrint.test.tsx)에서 동일 요청, 중복 클릭, 응답 단절, 새 창 차단과 전부 취소를 확인했습니다. PGlite 단일 연결은 실제 여러 DB 연결의 잠금 경합을 증명하지 않습니다. |
| 카메라 뒤쪽에 «다른 학생 지면»이 두 번 노출되고 배정지에도 이름 전송 안내가 남음 | [촬영 화면 시험](../../../../src/__tests__/components/conceptBlankScanScreen.test.tsx)에서 카메라 밖 조작을 막고 전송 사본의 차이를 촬영 전에 표시했습니다. |
| 모의 사진의 여분 2쪽에서 이름 응답을 계속 요구하고 실제 출력과 채점표 쪽 수가 달라짐 | [Chrome 시험](../../../../src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts)에서 원래 지면을 매번 다시 재어 쪽 수와 좌표를 비교했습니다. [촬영 통합 시험](../../../../src/__tests__/helpers/conceptBlankPrintCapture.ts)에서 모의 판독 입력의 QR 미검출, 스위치를 닫은 뒤 제출·채점과 최초 공개의 `assigned-qr` 및 `name-exact`를 확인했습니다. |

**최종 실행 결과**

- `vitest run --maxWorkers=2`로 관련 단위·API·화면 시험만 실행했습니다. 74개 파일 **672개 통과**입니다. 전체 시험은 실행하지 않았습니다.
- `CB_PRINT_CHROME_TEST=1 node_modules/.bin/vitest run --maxWorkers=2 src/__tests__/unit/conceptBlankScanPrintGeometry.test.ts`는 별도 1개 파일 **4개 통과**입니다. 실제 초5 은행과 인쇄 렌더러, 메모리 PGlite, 모의 저장소와 판독기를 사용했습니다. 외부 유료 호출은 없습니다.
- `npm run type-check`, `npm run lint:affordance`, 변경한 TS·TSX 98개 파일 ESLint, 오프라인 Prisma 스키마 검증, `git diff --check`가 통과했습니다.
- **`npm run lint` 실패**　오류 275건과 경고 116건입니다. 오류는 모두 [2026년 10월 기존 조사 자료](concept-student-clear-20261006/)의 21개 파일에서 나왔습니다. 해당 폴더와 린트 설정은 변경하지 않았습니다.

### 지면과 촬영 검증

[현재 인쇄용 CSS 5~47행](../../../../src/components/concept-blank/issuedPaper.module.css#L5)의 오른쪽 20mm QR, 모서리에서 5mm 안쪽의 3mm 표식과 0.6mm 선을 유지했습니다. [지면 측정](../../../../src/lib/concept-blank/scan/paperMeasure.ts#L124)과 [좌표 대조](../../../../src/lib/concept-blank/scan/printRender.server.ts#L66)는 QR과 네 귀, 문항·번호·답 칸의 원래 좌표가 0.001mm 안에 있는지 확인합니다. 머리의 학생 정보가 영역 밖으로 나가거나 답 칸을 가릴 수 있으면 발행을 중단합니다.

- **120부·520쪽**　학생지 320쪽, 채점표 200쪽, 문항 1,460개, 답 칸 1,840개를 대조했습니다. 기본·다섯 형식·40자 제목·날짜 생략·다른 문제에 이름 인쇄와 빈칸, 여분을 조합했습니다. 별도로 긴 이름·반명과 세 자리 배부 번호를 대조하고 머리를 넘는 이름과 반명은 거절했습니다.
- **48장**　학생 4명과 여분 2부에 문제·이름 선택을 바꿔 1,744 × 2,400 모의 사진을 만들었습니다. 서로 다른 부·쪽 주소 48개를 직접 해독하고 모두 사진 맞춤에 성공했습니다. 시험의 오차 상한은 1mm 미만입니다. [기존 사진 맞춤 허용치](../../../../src/lib/concept-blank/scan/registration.ts#L263)는 그대로입니다.

## 화면 증거와 H2 대조

반·학생·교사 이름과 제출 상태는 모두 예시입니다. 설치된 Chrome 158에서 실제 출제·지면·촬영·기록 컴포넌트를 오프라인으로 열었습니다. 작업실의 메뉴와 스타일을 사용하고 바깥 틀과 로그인 상태, API 응답, 카메라 영상은 시험용으로 구성했습니다. 개발 서버와 운영 계정을 사용하지 않았습니다. 화면 자료의 QR은 미리보기 안내 문구입니다. 실제 주소를 만들고 해독하는 검사는 위 로컬 Chrome 시험에서 분리했습니다.

| 화면 | 구현 화면 | 확정 시안과 대조 |
|---|---|---|
| 출제 · 1280 × 960 | [처음](cb-per-student-impl-20261213/initial.png) · [학생 고르기](cb-per-student-impl-20261213/picker.png) · [기본 설정](cb-per-student-impl-20261213/editor.png) | [H2 출제](cb-per-student-hifi-20261213/h2-01-editor.png)의 왼쪽 세 카드와 오른쪽 이름·머리·총 쪽수·인쇄 위치를 유지했습니다. 시안 전환 띠는 없고, 교사·요일 예시 대신 실제 배정 가능 인원과 학년을 표시합니다. |
| 변경과 인쇄 · 1280 × 960 | [다르게·0부·빈칸](cb-per-student-impl-20261213/variants.png) · [인쇄 확인](cb-per-student-impl-20261213/confirm.png) · [지면 확대](cb-per-student-impl-20261213/preview.png) | 공용 선택창의 완료·취소 위치와 실제 지면 띠의 여백을 따릅니다. 첫 묶음 여분과 묶음별 채점표 원칙을 안내하고 프린터에서 복제하지 않도록 확인합니다. |
| 지면 · 첫 쪽 | [배정 01](cb-per-student-impl-20261213/paper.png) · [여분](cb-per-student-impl-20261213/spare.png) · [채점표](cb-per-student-impl-20261213/keys.png) | [H2 지면](cb-per-student-hifi-20261213/h2-02-paper.png)의 배정 테두리와 이름 강조를 기존 인쇄 머리에 넣었습니다. 학생지에는 네 귀 표식이 있고 채점표에는 QR과 표식이 없습니다. |
| 폰 · 390 × 844 | [배정 확인](cb-per-student-impl-20261213/entry-assigned.png) · [배정 촬영](cb-per-student-impl-20261213/camera-assigned.png) · [여분 안내](cb-per-student-impl-20261213/entry-spare.png) · [여분 촬영](cb-per-student-impl-20261213/camera-spare.png) · [연결 중지](cb-per-student-impl-20261213/stopped.png) | [H2 폰](cb-per-student-hifi-20261213/h2-03-phone.png)의 학생·반 확인 띠를 유지했습니다. 실제 카메라에는 기존 네 모서리 확인 안내와 사진 파일 선택이 있습니다. 촬영 전에 외부 판독에 보내는 사본의 범위를 표시합니다. |
| 다른 폰 크기 | [320 × 640](cb-per-student-impl-20261213/phone-320.png) · [375 × 667](cb-per-student-impl-20261213/phone-375.png) · [844 × 390](cb-per-student-impl-20261213/phone-844.png) | 가로 화면에서는 지면과 촬영 조작을 나란히 둡니다. |
| 채점 기록 · 1280 × 960 | [학생별 기록](cb-per-student-impl-20261213/records.png) | [H2 기록](cb-per-student-hifi-20261213/h2-04-records.png)의 배부 번호·이름과 연결 방식을 표시합니다. 현재 기록 페이지에서 열람 권한에 따라 상세·요약을 나누고 미제출 지면 열기와 같은 QR 재인쇄를 제공합니다. |

교사·폰 화면 **15개 상태에서 보이는 조작 요소 183개**를 측정했습니다. 가로 넘침 0건, 단추 안쪽 넘침 0건, 조작 요소끼리 겹침 0건, 브라우저 오류·경고와 외부 요청 0건입니다. 1px를 넘는 경계 이탈과 교차를 셌습니다. 가로로 넘기는 지면 띠는 스크롤 영역의 경계를 재고 마지막 채점표가 끝까지 보이는지도 확인했습니다. 1,191 × 1,685 지면 3장은 별도입니다. 원장님 확인표도 실제 목록과 인쇄 스타일로 그려 10mm 여백의 A4 한 쪽에 4번 검수 문구와 항목 번호가 보임을 확인했습니다.

## 바뀐 파일

아래는 계획·코드·시험 106개 파일입니다. 이 보고와 [검수용 PNG 18장](cb-per-student-impl-20261213/)을 함께 남깁니다.

<details>
<summary>폴더별 파일 목록</summary>

- `docs/planning/`　`26-concept-blank.md` · `cb-per-student-20261213.md`
- 저장소 최상위　`next.config.ts`
- `prisma/migrations/20261213120000_concept_blank_print_assignment/`　`migration.sql`
- `prisma/`　`schema.prisma`
- `src/__tests__/api/`　`conceptBlankPrintPage.test.ts` · `conceptBlankScanPage.test.tsx` · `conceptBlankScanPrintRoutes.test.ts` · `eywaConceptBlankRecords.test.ts`
- `src/__tests__/components/`　`ConceptBlankAssignedPrint.test.tsx` · `ConceptBlankPrintRecords.test.tsx` · `PrintCheck.test.tsx` · `PrintCheckTriage.test.tsx` · `conceptBlankScanScreen.test.tsx`
- `src/__tests__/helpers/`　`conceptBlankAssignment.ts` · `conceptBlankPrintCapture.ts` · `conceptBlankPrintPaper.ts` · `conceptBlankScanDb.ts`
- `src/__tests__/unit/`　`conceptBlankScanAssigned.test.ts` · `conceptBlankScanAssignedQr.test.ts` · `conceptBlankScanAssignedRead.test.ts` · `conceptBlankScanPersistence.test.ts` · `conceptBlankScanPrintAccess.test.ts` · `conceptBlankScanPrintBatch.test.ts` · `conceptBlankScanPrintDb.test.ts` · `conceptBlankScanPrintGeometry.test.ts` · `conceptBlankScanPrintHead.test.tsx` · `conceptBlankScanPrintPlan.test.ts` · `studentRouteAccess.test.ts`
- `src/app/(main)/concept-blank/print/`　`page.tsx`
- `src/app/(main)/concept-blank/records/`　`page.tsx`
- `src/app/(main)/concept-blank/scan/`　`page.tsx`
- `src/app/api/concept-blank/scan/assignments/`　`route.ts`
- `src/app/api/concept-blank/scan/name-captures/`　`route.ts`
- `src/app/api/concept-blank/scan/print-batches/`　`route.ts`
- `src/app/api/concept-blank/scan/submissions/`　`route.ts`
- `src/app/dev/print-check/`　`items.ts` · `paperSheet.ts` · `triage.ts`
- `src/components/concept-blank/`　`ConceptBlankPaper.tsx` · `ConceptBlankView.tsx` · `IssuedPaper.tsx`
- `src/components/concept-blank/paper/`　`KeyBody.tsx` · `PaperParts.tsx` · `PrintNow.tsx` · `paper.module.css`
- `src/components/concept-blank/print/`　`AssignedPrint.tsx` · `PrintPickers.tsx` · `PrintPreview.tsx` · `assignedPrint.module.css` · `printSource.ts` · `useAssignedPrint.ts`
- `src/components/concept-blank/records/`　`PrintRecordsApp.tsx` · `ScanRecordsApp.tsx` · `printRecords.module.css` · `recordPresentation.ts` · `recordsSource.ts`
- `src/components/concept-blank/scan/`　`ScanApp.tsx` · `ScanAssignmentBand.tsx` · `ScanCamera.tsx` · `ScanNameCapture.tsx` · `ScanWrittenName.tsx` · `api.ts` · `scan.module.css`
- `src/components/unified/`　`UnifiedWorkspace.tsx` · `WorkspacePage.tsx`
- `src/contracts/`　`conceptBlankPrint.contract.ts` · `conceptBlankScanApi.contract.ts` · `conceptBlankScanIssued.contract.ts` · `conceptBlankScanName.contract.ts` · `conceptBlankScanRecords.contract.ts` · `eywaConceptBlankRecords.contract.ts`
- `src/lib/class/`　`operationalClass.ts`
- `src/lib/concept-blank/`　`printNavigation.ts` · `printPlan.ts`
- `src/lib/concept-blank/scan/`　`assignment.ts` · `database.ts` · `flatten.server.ts` · `frame.ts` · `httpHandlers.ts` · `issuance.ts` · `jobs.ts` · `layout.ts` · `name.ts` · `nameCapture.ts` · `navigation.ts` · `output.ts` · `paper.server.ts` · `paperMeasure.ts` · `photo.server.ts` · `printAccess.ts` · `printBatch.ts` · `printGate.ts` · `printRecords.ts` · `printRender.server.ts` · `qrMatch.ts` · `read.ts` · `readPhoto.server.ts` · `records.ts` · `snapshot.ts` · `submission.ts` · `submissionContext.ts`
- `src/lib/eywa/`　`managedConceptBlankRecords.ts` · `managedPolicy.ts`
- `src/lib/`　`studentRouteAccess.ts`
- `src/`　`proxy.ts`

</details>
