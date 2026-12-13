막을 것 0 · 고칠 것 0 · 병합 가능

중등 제작 목록, 묶음 확정, 강의 차시 판을 독립 검수했다. 비교 기준은 `origin/main`의 `603140ee5`, 검수 대상은 `concept-page-v2`의 `03972e282`와 그 작업본이다. 합성 자료로 만든 로컬 PostgreSQL 17과 PGlite, 수신 경계와 화면을 확인하는 로컬 개발 서버를 사용했다. [구현 계획](../../concept-page-v2-20261213.md) · [구현 보고](concept-page-impl-20261213.md) · [확정 H3 시안](../../../design/mockups/concept-page-hifi-20261213.html#H3-week)

## 막을 것

### 1. 제작 목록에서 비공개로 확인한 영상 주소가 일반 차시 응답에 남는다

- **위치**　`src/lib/concept/productionPlan.ts:79–102`, `src/lib/concept/productionSource.ts:60–68`, `src/lib/concept/adminService.ts:240–247, 284–296`, `src/lib/concept/adminBoard.ts:56–68`, `src/app/api/concept/lectures/route.ts:24–44`, `src/components/unified/ConceptUnitPanel.tsx:253–257`.
- **재현**　합성 차시에 주소가 있는 기존 초안을 넣고, 같은 강의의 새 제작 목록을 비공개로 확인했다. 관리자 제작 목록에서 해당 `videoUrl`은 비어 있었지만 기존 강의를 읽는 서비스 결과에는 보류 문구와 원래 `videoUrl`이 함께 들어 있었다. 이 차시 GET은 승인 계정에 그 응답을 전달한다. 반 표도 같은 강의 변환 함수를 사용하며, 차시 판은 보류 문구가 있는 강의에도 영상 칸을 렌더링한다.
- **제안**　제작 목록과 기존 강의 읽기에 공개 범위 판정을 공유하고, 비공개 또는 공개 범위 미확인으로 판정한 기존 주소는 화면용 응답을 만들 때 빼도록 한다. 운영자가 문제를 해결할 수 있도록 보류 사유는 남긴다. 관리자 제작 목록과 승인된 일반 계정의 반 표·차시 응답에 같은 합성 초안을 넣어 회귀 시험한다.

### 2. 단건 게시가 대기하는 사이 들어온 불일치 판이 게시를 막지 못한다

- **위치**　`src/lib/concept/adminService.ts:394–439`, `src/lib/concept/productionService.ts:76–94, 213–229`.
- **재현**　격리된 PostgreSQL에서 정상 판의 주소가 연결된 합성 초안으로 단건 게시를 시작했다. 강의 갱신이 기다리는 동안 영상 불일치를 기록한 새 제작 목록이 저장됐다. 갱신 대기가 끝난 뒤 단건 요청은 성공했고 강의는 게시 상태였다. 단건 쓰기의 조건은 강의 ID·상태·주소까지이며, 방금 읽은 제작 목록의 판을 확인하는 조건은 없다. 묶음에는 목록 행을 트랜잭션에서 함께 갱신하는 방어가 있다.
- **제안**　단건 주소 수정·게시도 최신 제작 목록을 강의 갱신과 같은 트랜잭션에서 검사하고, 목록 행이 바뀌면 재확인을 요구하도록 한다. 새 표가 없는 배포 구간의 기존 동작을 보존하고, 목록 수신이 강의 쓰기보다 먼저 완료된 경합을 두 연결로 시험한다.

## 고칠 것

### 1. 1MiB는 라우트에서 거절하며 프록시가 먼저 더 많이 읽는다

- **위치**　`src/lib/concept/productionRoute.ts:10–19`, `src/lib/textbook/strictJson.ts:165–195`, `src/proxy.ts:394–396`, `next.config.ts`. Next.js 설치본의 `next/dist/server/body-streams.js:30, 92–108`과 [2026-10-21 본문 상한 교훈](../../20-lessons-learned.md#L2605)도 함께 대조했다.
- **재현**　로컬 개발 서버의 제작 수신 경로에 합성 본문을 보냈다. 길이 헤더를 명시한 요청과 분할 전송에서 모두 1,048,575바이트·1,048,576바이트는 서명 단계에서 403, 1,048,577바이트는 본문 단계에서 400이었다. Next.js 16.3.8의 프록시 복제 기본값은 10MiB이며 이 경로도 프록시를 지난다. 따라서 앱이 받아들이는 본문 크기는 1MiB로 제한되지만, 라우트에 도달하기 전의 메모리 복제 한도는 그보다 크다. [Next.js 프록시 본문 설정](https://nextjs.org/docs/app/api-reference/config/next-config-js/proxyClientMaxBodySize)
- **제안**　수신 전 자원 상한까지 1MiB로 운영하려면 제작 수신 경로의 앞단에 경로별 실제 바이트 상한을 둔다. 큰 파일을 받는 기존 경로가 있으므로 전역 상한은 따로 검토한다. 송신기가 만든 최대 크기의 유효한 서명 봉투와 파일 가져오기 바깥 봉투를 각각 로컬 전체 경로로 시험하고, 상한 초과 문구를 서명 실패와 구분한다.

### 2. 교재 쪽 확대에서 Esc를 한 번 누르면 두 창이 함께 닫힌다

- **위치**　`src/components/unified/ConceptChecks.tsx:80–86, 160–181`, `src/components/paper-strip/PaperStrip.tsx:405–418, 435–443`, `src/components/picker-dialog/PickerDialog.tsx:133–143`.
- **재현**　합성 H3 차시에서 최근 발행본을 열고 수록 문항을 확대했다. 확대 직후 대화상자 두 개를 확인했다. Esc 한 번에 둘 다 사라졌고 초점이 쪽 확대 단추가 아니라 바깥 ‘최근 발행본’ 단추로 돌아갔다. [확대 직후 장면](concept-page-impl-review-20261213/교재-확대-직후.png)
- **제안**　안쪽 확대 창의 취소를 안쪽에서 끝내고 바깥 창에 넘기지 않는다. 첫 Esc는 확대만 닫고 그 쪽 단추에 초점을 돌리며, 둘째 Esc는 바깥 창을 닫는 순서를 브라우저 시험으로 고정한다.

## 권한 · 수신 · 확정에서 통과한 항목

| 항목 | 확인 결과 |
| --- | --- |
| 제작 목록 읽기와 수신 권한 | 관련 라우트 시험에서 미승인·일반 계정의 관리자 읽기와 다른 출처의 묶음 쓰기가 거절됐다. 서명을 바꾸거나 서명한 원문을 바꾼 경우도 거절됐다. 수신 확인에는 건수·수신 시각만 있고 관리자 판정 응답에는 영상 파일 지문과 서명 필드가 없었다. 판 지문은 미리 보기 대조에 사용한다. `src/app/api/concept/production/route.ts:13–29`, `src/app/api/concept/batch/route.ts:15–26`, `src/contracts/conceptProduction.contract.ts:83–122`. |
| 시각과 재전송 | 기준 시각보다 미래 60.001초인 목록과 작성 900.001초가 지난 목록은 거절됐다. 미래 60초 및 작성 후 900초의 경계는 허용됐다. 동일 판을 다시 보내면 처음 받은 시각이 유지됐다. 더 옛 판과 작성 시각이 같은 다른 판은 각각 409였다. `src/lib/concept/productionSignature.ts:29–47`, `src/lib/concept/productionService.ts:66–94`. |
| 묶음 확정 경합과 최신성 | 로컬 PostgreSQL의 동시 확정 두 건 중 하나만 성공했고 다른 하나는 409였다. 게시 행은 한 개였다. 새 목록을 받은 뒤 옛 미리 보기로 확정하면 409였고 강의가 생성되지 않았다. 이미 게시한 강의의 주소가 달라진 경우, 기존 주소가 있는 초안의 다른 주소, 업로드와 현재 제작본 지문 불일치도 선택을 거절했다. `src/lib/concept/productionPlan.ts:95–119`, `src/lib/concept/productionService.ts:126–138, 159–229`. [PostgreSQL 직렬화 격리](https://www.postgresql.org/docs/17/transaction-iso.html) |
| 확인 문제와 그림 | 실제 조회 SQL을 합성 PostgreSQL에 적용했다. 정답·해설이 들어 있는 승인 문항 두 개의 응답에서 문항 번호·발문·검사를 통과한 그림만 받았다. 허용 범위 밖의 도형 요소가 든 그림은 빠지고 발문은 남았다. 교재가 없는 권한으로는 책 이름과 쪽이 0건, 소유자는 발행 쪽 2개, 같은 지점은 공유 발행 쪽 1개, 다른 지점은 0건이었다. 초안 쪽은 모두 빠졌다. 양쪽 화면 읽기가 같은 권한 함수를 사용한다. `src/lib/concept/lectureLinks.ts:30–55, 121–156`, `src/lib/textbook/server/authorize.ts:29–69`, `src/lib/textbook/access.ts:162–171`, `src/components/unified/ConceptChecks.tsx:16–25`. |
| 표가 없는 상태의 읽기 | 로컬 PostgreSQL에서 신설 표를 적용하기 전 실제 Prisma 조회가 `P2021`을 냈고, 제작 목록은 비어 있으며 기존 게시 강의와 전체 차시 읽기는 정상으로 완료됐다. 반 표와 차시 읽기의 누락 표 회귀 시험도 통과했다. 학생 목록·재생 상세·시청 기록 경로는 신설 표를 참조하지 않으며 학생 라우트 시험이 통과했다. 실제 외부 영상 재생은 합성 화면에서 대체했다. `src/lib/concept/productionService.ts:30–37`, `src/lib/concept/adminService.ts:173–183, 251–283`, `src/app/api/learn/lectures/[id]/route.ts:38–61`, `src/app/api/learn/lectures/route.ts:29–56`. |

## 운영 반

| 비교 | `concept-page-v2` | `closed-class-sync` |
| --- | --- | --- |
| `operationalClassWhere(now)` | `src/lib/class/operationalClass.ts:1–9`. 활성이며 종강 시각이 없거나 현재보다 뒤인 반. 종강과 같은 시각은 제외한다. | 같은 파일 1–9행의 함수와 주석이 같다. |
| 추가 내보내기 | 함수 한 개. | 같은 파일 11–21행에 권한 조건을 AND로 묶는 `operationalClassListWhere`와 사진 채점용 `OPERATIONAL_CLASS_SQL`이 더 있다. 전체 파일에는 차이가 있다. |
| 현재 갈래에서의 사용 | `src/lib/concept/adminService.ts:140–152`의 반 표 진입점 한 곳이다. 반 표 내부에서는 해당 반 ID로 최근 진도와 시청 인원을 계산한다(184–189, 214–230행). | 두 갈래를 합칠 때 동일 함수는 한 벌로 두고, 이 갈래가 추가한 내보내기는 사용하는 경로와 함께 확인하면 된다. |

이력·학생 시청 기록 경로의 변경 목록과 함수 참조를 확인했다. 이 갈래의 운영 반 필터는 기존 이력 조회나 학생 시청 API에 추가되지 않았다.

## 마이그레이션

새 SQL을 PGlite에 적용했다. 사전 기본 권한으로 브라우저 역할과 PUBLIC에 준 권한은 이관 후 0이었다. `anon`과 `authenticated`의 읽기·쓰기는 각각 `42501`, 다른 ID를 넣으면 `23514`, ID 1 중복은 `23505`였다. 문서나 근거가 배열인 경우와 잘못된 판 지문도 `23514`였다. RLS는 켜져 있고 정책은 0개였다. 합성 서버 역할은 별도로 부여한 권한과 `BYPASSRLS`로 읽기·삽입·갱신이 모두 됐다. SQL 자체는 운영 서버 역할에 권한을 부여하지 않으므로 DB 적용 때 기존 서버 역할의 테이블 권한을 확인해야 한다. PUBLIC과 브라우저 역할을 회수하고 정책을 두지 않는 방식은 기존 백지 스캔 이관과 같다. [새 이관 SQL](../../../../prisma/migrations/20261213033500_concept_production_list/migration.sql) · [기존 이관 268–296행](../../../../prisma/migrations/20261125120000_concept_blank_scan/migration.sql#L268) · [PostgreSQL 행 보안](https://www.postgresql.org/docs/17/ddl-rowsecurity.html)

## H3 화면과 시험

폭 1280px에서 확인한 다섯 장면의 겹침·넘침·어포던스 검출은 모두 0이었다. 구현에서 반 표 안쪽 폭은 582px, 차시 판 폭은 400px이었다. 시안과 대조해 반 표·차시 판 순서, 교재 머리띠, 장면별 주요 조작이 대응한다. 실제 작업실 메뉴, 수식 줄바꿈, 전체 현황의 제작 열은 구현 쪽 차이를 확인했다. D-30은 누르는 역할과 커서를 확인했고, D-08은 눈에 보이는 새 문구를 확인했다. D-159의 고르기 창과 교재 쪽 띠는 공용 부품을 사용한다. 확대 창의 키보드 동작은 위에 따로 적었다. [화면 측정값](concept-page-impl-review-20261213/화면-측정.json) · [작업실 디자인 규칙](../../05-design-system.md)

| 장면 | 대조 PNG |
| --- | --- |
| 이번 주 진도 | [H3와 구현](concept-page-impl-review-20261213/이번-주-진도.png) |
| 차시 판 | [H3와 구현](concept-page-impl-review-20261213/차시-판.png) |
| 전체 강의 현황 | [H3와 구현](concept-page-impl-review-20261213/전체-강의-현황.png) |
| 강의 고르기 | [H3와 구현](concept-page-impl-review-20261213/강의-고르기.png) |
| 미리 보기 | [H3와 구현](concept-page-impl-review-20261213/미리-보기.png) |

- 관련 Vitest 23개 파일 300건 통과. 오늘의 개념 21개 파일 260건과 학생 라우트·그림 검사 2개 파일 40건이다.
- `npm run type-check`, 변경된 스크립트·TS·TSX 43개 파일의 ESLint, `git diff --check` 통과. 전체 린트는 구현 보고의 범위와 견줬다.
- 합성 화면 다섯 장면과 추가 회귀 아홉 경우에서 브라우저 오류 0건, 외부 요청 전송 0건. 영상 예시를 별도로 차단한 교재 확대 검사에서도 외부 전송은 없었다. 로컬 개발 서버와 임시 DB를 종료했다.

## 네 건 재확인

2026년 12월 13일 · 위의 첫 검수에서 보고한 네 건을 고친 작업본에서 각각 다시 확인했다. 네 건 모두 통과했고 이번 변경에서 새로 막을 항목은 없었다.

| 항목 | 다시 확인한 결과 | 근거 |
| --- | --- | --- |
| 비공개 영상 주소와 영상 칸 | 같은 기존 초안에 합성 주소를 저장한 뒤 비공개·공개 범위 미확인·전체 공개를 각각 적용했다. 관리자 제작 목록과 일반·관리자 계정의 반 표 및 차시 GET 모두에서 주소가 빠졌다. 일반 계정에는 보류 표시만, 관리자에게는 보류 사유도 전달됐다. 저장된 원래 주소는 유지됐다. 정상 일부 공개와 제작 기록 없는 기존 강의는 주소가 남았다. 보류 강의에는 재생기·빈 영상 칸이 없었고, 예전 응답처럼 주소와 보류 사유를 함께 받은 화면도 재생기를 열지 않았다. | 공개 범위는 `uploadPrivacyIssue` 한 함수로 판정한다. 반 표·차시와 단건 응답의 주소 가리기는 `lectureForScreen`을 공유한다. `src/lib/concept/productionPlan.ts:34–39, 102–119`, `src/lib/concept/productionSource.ts:64–87`, `src/lib/concept/adminService.ts:82–97, 257–270, 318–321`, `src/components/unified/ConceptUnitPanel.tsx:258–266`. |
| 단건 게시와 주소 변경의 경합 | 지난 검수처럼 로컬 PostgreSQL의 강의 행을 잠그고 단건 요청이 행 갱신을 기다리는 동안 새 목록을 먼저 저장했다. 게시와 주소 수정은 각각 409였고 기존 강의 행과 시청 확인 시각이 유지됐다. 별도 PG 통합 시험 7건에서 첫 목록 수신, 같은 영상의 새 판, 같은 판의 정상 게시, 게시 내리기도 확인했다. 새 표가 없을 때는 기존 주소 수정과 게시가 성공했다. | 수신과 단건의 마지막 판 확인이 같은 트랜잭션 자문 잠금을 사용한다. 단건은 잠금 뒤 새 조회에서 판이 달라지면 예외를 던져 강의 갱신을 되돌린다. `src/lib/concept/productionSource.ts:21–26`, `src/lib/concept/productionService.ts:73–101`, `src/lib/concept/adminService.ts:418–449, 477–517`. |
| 1MiB와 다른 업로드 | 로컬 Next.js에서 길이 헤더를 명시한 전송과 분할 전송으로 각각 1,048,575·1,048,576·1,048,577바이트를 보냈다. 앞 두 크기는 두 방식 모두 403과 서명 안내였다. 초과 시 길이 헤더가 있으면 프록시가 413과 ‘요청 크기’를, 분할 전송은 라우트가 413과 ‘본문’을 반환했다. 유효한 최대 서명 목록과 가져오기 봉투의 라우트 시험도 통과했다. 사진·영어 자료·듣기 음원 조각 경로에서는 1바이트와 1MiB+1바이트가 각각 같은 권한 응답으로 끝나 새 413이 적용되지 않았다. 영어 자료의 4MiB 허용 경계와 듣기 음원의 기존 분할 시험도 통과했다. | 프록시 제한은 정확한 제작 수신 POST에만 적용된다. 분할 전송은 기존 Next.js의 전역 복제 상한을 거친 뒤 라우트의 실제 바이트 한도를 적용받는다. `src/proxy.ts:141–154`, `src/lib/concept/productionRoute.ts:10–27`, `scripts/qa/concept-admin-guards.mjs:27–77`. |
| 확대 창의 Esc와 초점 | Chrome 1280×900에서 오늘의 개념의 실린 교재, 교재 제작의 책 전체 보기, 영어듣기의 반 전체 A4, 성적표 인쇄 검토를 열었다. 네 화면 모두 첫 Esc에서 확대만 닫히고 쪽 단추에 초점이 돌아왔으며, 둘째 Esc에서 바깥 창을 닫고 처음 연 단추로 돌아왔다. 개념 백지의 실제 화면 부품을 합성 은행 자료로 띄운 경우에도 단독 확대 창이 Esc로 닫히고 1쪽 단추로 돌아왔다. | 확대 창의 취소 이벤트만 그 자리에서 멈춘다. 공용 `PickerDialog`의 취소와 초점 복귀는 그대로다. `src/components/paper-strip/PaperStrip.tsx:405–418, 435–445`, `src/components/picker-dialog/PickerDialog.tsx:96–110, 133–143`. |

관련 Vitest 33개 파일 461건 통과. 외부 저장소 환경이 필요한 음원 시험 1개 파일 12건은 건너뛰었다. 다른 업로드의 로컬 HTTP 대조는 권한 단계까지 확인했고, 파일 처리 동작은 합성 단위·라우트 시험에서 확인했다. `npm run type-check`, 변경 파일 50개의 ESLint, `git diff --check`도 통과했다. 로컬 개발 서버, 개념 백지 확인용 서버, 임시 PostgreSQL을 종료했다.
