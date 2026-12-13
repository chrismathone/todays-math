**된 것**　H3 ‘교재 머리띠’로 이번 주 진도·차시 판·전체 현황·강의 묶음 등록을 구현했다. [독립 검수 네 건](#독립-검수-반영)을 반영해 관련 시험 575건을 통과했고 1280px 다섯 화면에서 넘침과 겹침은 각각 0건이다.
**남은 것**　실물 130편 중 업로드 일지에 있는 9편 모두 현재 파일과 지문이 달라 게시 가능 0편이다. 확인 문제 적재와 교재 고정 배치는 다른 갈래에서 진행 중이다. 전체 린트는 변경 밖 84개 파일에서 실패했다.
**리드가 할 것**　[공유 DB 적용 스크립트](#공유-db-적용-스크립트)로 드라이런 후 DB 적용 → main 병합 → 배포 순으로 진행한다. 9편의 영상 판과 재업로드 여부를 확인하고 제작 도구에 서명 전송을 연결한다. 첫 목록에서 보류 사유를 확인한 뒤 관리자가 게시한다.

# 오늘의 개념 H3 구현 보고

2026년 12월 13일 · [구현 계획](../../concept-page-v2-20261213.md) · [원장님이 고른 H3](../../../design/mockups/concept-page-hifi-20261213.html#H3-week) · 시안 기준 `03972e282`

## 실물 대조와 첫 등록

`at-lec`의 제작 결과와 업로드 일지를 읽었다. 각 강의의 `meta.json`에서 작업과 차시를 확인하고 `ffprobe`로 현재 영상의 재생 시간과 프레임 수를 대조했다. 실물 영상의 SHA-256을 다시 계산해 일지의 업로드 당시 지문과 비교했다. 제작 폴더를 바꾸거나 서버에 목록을 보내지 않았다.

| 읽은 자료와 가정 | 대조 결과 |
| --- | --- |
| 교육과정 시드 735차시와 중등 제작본 130편 | 130편 모두 차시를 찾았다. |
| 유튜브 업로드 일지 9편 | 9편 모두 지문과 파일 크기가 다르다. 현재 파일 수정 시각도 업로드보다 늦다. |
| 기존 등록이 없다고 가정한 `planProduction` | 기본 선택 0편, 영상 불일치 9편, 주소가 없어 직접 골라야 초안이 되는 강의 121편이다. |

일지에는 현재 제작본과 다른 영상이 올라간 것으로 기록돼 있다. 두 판의 내용 차이는 확인하지 않았다. 의도한 판을 정한 후 그 파일과 업로드 기록을 다시 대조해야 한다. 기존 등록과 게시 상태는 공유 DB를 조회하지 않아 알 수 없다. 아래 캡처의 10편 업로드·3편 기본 선택은 H3의 가상 예시다.

## 단계와 변경 파일

### 1. 운영 반과 진도, 전체 강의 현황

- `src/lib/class/operationalClass.ts`의 `operationalClassWhere(now)`는 활성 반 중 종강 시각이 없거나 현재 시각보다 뒤인 반만 남긴다. `src/lib/concept/adminService.ts`에서 기존 접근 범위와 동시에 만족하는 반을 고른다. 적용처는 오늘의 개념 반 표 한 곳이다. `closed-class-sync`를 합칠 때 같은 이름·인자의 함수를 하나로 남긴다.
- `src/contracts/conceptAdmin.contract.ts`와 `src/lib/concept/unitStatus.ts`에 선택 정보와 차시별 집계를 뒀다. 한 차시에 강의가 여러 편이어도 지표마다 한 차시다. 등록에는 초안·내림도 포함하고 업로드에는 불일치도 포함해 별도 수를 보인다. 제작 목록이 없으면 제작과 업로드는 ‘—’다.
- `src/components/unified/`의 `ConceptView.tsx`, `ConceptWeek.tsx`, `ConceptUnitPanel.tsx`, `ConceptUnitTree.tsx`, `ConceptParts.tsx`, `conceptFormat.ts`, `conceptRequest.ts`, `ConceptView.module.css`에서 반 표와 차시 판을 나란히 놓았다. 진도 없는 반은 아래 ‘진도 기록 없음 N개 반’으로 접었다. 학년·단원 표와 차시 찾기를 연결했다. 새 강의를 만들지 않는다는 안내는 지웠다. 운영 반이 없어도 전체 현황과 관리자 등록은 열 수 있다.
- `src/app/globals.css`에 교재 H1의 `--learn-book`, `--learn-book-ink`, `--learn-book-wash`, `--learn-book-line`과 상태 테두리 `--learn-done-line`, `--learn-warning-line`을 추가했다. 값은 순서대로 `#086c61`, `#073f3b`, `#edf5f0`, `#d6e4df`, `#b9dcc8`, `#f0d9a8`이다. 간격·라벨·숫자·판 제목·조작 높이는 `--learn-space-*`, `--learn-text-*`, `--learn-control-height`에 뒀다. 실행 단추와 표는 작업실의 공용 스타일을 따른다.

### 2. 제작 목록 수신, 고르기, 미리 보기, 확정

- `scripts/concept/register-lectures.ts`와 `scripts/concept/production.ts`가 제작 폴더의 완성본과 `youtube/uploads.json`을 묶는다. `meta.json`에 남은 옛 주소는 사용하지 않는다. 처리 중인 영상, 작업 ID 오류, 업로드 일지와 주소의 영상 ID 불일치, 읽는 중 파일 변경은 전송을 중지한다.
- `src/contracts/conceptProduction.contract.ts`, `src/lib/concept/`의 `productionSignature.ts`, `productionSource.ts`, `productionPlan.ts`, `productionService.ts`, `productionRoute.ts`를 추가했다. 기존 `parseLectureMeta`, `planRegistration`, `checkPublish`, `planLectureChange`를 사용한다. 한 편 등록·주소 변경·단건 게시와 기존 초안 CLI도 제작 목록을 확인한다.
- `src/app/api/concept/production/route.ts`와 `batch/route.ts`를 추가했다. 새 목록 수신은 강의를 자동 게시하지 않는다. 화면에는 서명·영상 지문을 보내지 않는다. 미리 보기와 확정에서 서버가 최신 목록과 기존 강의를 다시 판정한다.
- `src/components/unified/ConceptBatch.tsx`, `ConceptBatchPicker.tsx`, `ConceptBatchPreview.tsx`에서 `PickerDialog`로 학년·상태·검색어를 조합해 고른다. 서명 파일 가져오기와 ‘한 편만 등록’은 ‘제작 목록을 쓸 수 없을 때’ 아래 뒀다. 선택을 바꾸면 이전 미리 보기를 지운다. H3 예시에 없던 기본 선택 0편은 ‘게시 가능한 강의가 없습니다.’라고 알리고, 직접 고를 수 있는 초안이 있으면 그 방법을 안내한다.

| 경로 | 허용 범위와 처리 |
| --- | --- |
| `POST /api/concept/production` | 제작 도구의 HMAC-SHA256 서명과 원문을 검증한다. 한 벌을 1MiB로 제한하고 생성 후 15분, 미래 시각 오차 1분까지 허용한다. 같은 판 재전송은 수신 시각을 유지하고 이전 판은 거절한다. |
| `GET /api/concept/production` | 관리자만 최신 목록과 판정을 읽는다. 저장 전이거나 새 표가 없으면 `data: null`과 ‘목록 없음’을 반환한다. 권한·연결 장애는 그대로 오류다. |
| `POST /api/concept/batch` | 같은 출처의 관리자만 사용한다. `import`는 같은 서명을 검증한다. `preview`는 최신 판과 선택 ID로 미리 볼 행과 계획 지문을 만든다. `apply`는 같은 판·ID·계획 지문과 게시 여부를 받는다. 제목·길이·주소는 서버 자료로 정한다. |

일부 공개이면서 현재 영상과 일지의 지문이 같고 게시 관문을 통과한 새 강의와 주소 보충 가능 초안만 기본 선택한다. 주소가 없으면 직접 고른 강의만 초안으로 저장한다. 기존 빈 초안의 주소는 묶음에서 저장한 영상 지문과 차시·작업·제목·길이·고지가 모두 맞아야 보충한다. 지문이나 기등록 주소가 다르면 ‘영상 불일치’로 막는다. 주소 중복, 일부 공개 미확인, 차시 미확정, 기게시·내림은 자동 처리하지 않는다.

### 3. 강의와 함께 풀기와 실린 교재

- `src/app/api/concept/route.ts`와 `lectures/route.ts`에서 교재 권한 확인을 전달한다. `src/lib/concept/lectureLinks.ts`는 같은 차시에서 `lecture-pilot:<강의 ID>`와 `lecture:<강의 ID>:` 접두사가 맞는 승인 문항을 읽는다. 공유 문항을 읽고, 비공개 문항은 직접 사용이 차단된 강의용 자작 문항에 한해 읽는다. 문항 순번과 선택적인 24자리 판 지문을 구분한다. 판이 섞이거나 번호가 겹치면 연결을 보류한다.
- `textbook_item` → `textbook_problem_snapshot.problem_id`로 배치된 문항만 찾는다. 실제 절에 배치된 발행본 중 보관되지 않았고 `readableEditionSql`로 읽을 수 있는 책만 노출한다. 교재 권한이 없으면 책을 조회하지 않는다. 교재명·인쇄 쪽·서로 다른 책 수를 표시하고 발행본 전환과 쪽별 문항 확대를 지원한다.
- `src/components/unified/ConceptChecks.tsx`는 `ProblemContent`, `PickerDialog`, `PaperStrip`을 쓴다. `assertSafeSvg`의 인라인 검사를 통과한 그림만 보여 준다. 판의 문항 정보는 번호·발문·검사된 그림이고 정답·해설은 전달하지 않는다. 묶음 미리 보기에는 문항 수만 보인다. 연결 전에는 ‘확인 문제 준비 중’ 한 줄, 문항만 있으면 ‘아직 실린 교재가 없습니다.’를 보인다.
- 이번 범위는 읽기까지다. 문제은행 적재, 강의 판과 문항 판의 최종 대조, 교재 고정 배치와 발행은 해당 갈래가 맡는다. 쪽별 확대는 수록 문항의 발췌다. 완성된 인쇄 지면을 복제하지 않는다.

## DB 초안과 배포 순서

[마이그레이션 SQL](../../../../prisma/migrations/20261213033500_concept_production_list/migration.sql)과 `prisma/schema.prisma`에 `concept_production_list` 한 표를 추가했다. **공유 DB에는 적용하지 않았다.** 기존 `concept_lecture`와 학생 기록의 열은 그대로다.

1. 리드가 단일 행 제약, RLS, `PUBLIC`·`anon`·`authenticated` 권한 회수와 서버 역할의 읽기·쓰기 권한을 검토한 후 **DB부터 적용한다**. 최신 목록·판·생성 시각·수신 시각과 초안별 원본 영상 지문을 한 행에 저장한다. 새 목록을 받아도 기존 초안의 원본 지문은 유지한다.
2. Prisma 클라이언트를 생성하고 서버·화면 코드를 배포한다. 새 표가 없는 동안 읽기는 ‘목록 없음’으로 동작한다. 목록 저장과 묶음 쓰기는 보류한다. 확정은 `Serializable` 트랜잭션에서 새 행 생성, 기존 빈 초안의 조건부 변경, 원본 지문 기록을 한 번에 처리한다. 목록 변경이나 충돌 시 모두 되돌리고 새 미리 보기를 요구한다.
3. 서버와 제작 도구에 전용 `CONCEPT_PRODUCTION_SECRET`을 설정한다. 제작 도구에만 HTTPS 원점 `CONCEPT_PRODUCTION_ORIGIN`을 설정한다. 업로드 일지가 확정된 뒤 제작 환경에서 아래 명령으로 전송 전 검사 결과를 확인한다. 업로드 완료 단계에 이 명령을 연결하고 실제 수신을 열 때만 `--send`를 덧붙인다. 별도 갈래의 업로더는 이 작업에서 바꾸지 않았다.
4. 초안과 보류 사유를 관리자가 확인하고 미리 본 항목만 확정한다. 파일 전달이 필요하면 `--send` 대신 `--write-list=<새 파일 경로>`로 저장한 서명 파일을 15분 안에 가져온다. 파일은 이미 있으면 덮어쓰지 않는다. 일부 공개 주소가 들어 있으므로 저장소에 넣지 않는다.

```sh
node_modules/.bin/tsx scripts/concept/register-lectures.ts --production=../at-lec/.qa-artifacts/lecture-pilot
```

**되돌림 하한**　목록을 받기 시작한 뒤에는 지문 검사를 갖춘 이 구현부터 제작 강의를 쓸 수 있다. 이전 코드는 기존 강의를 읽을 수 있지만 지문 검사가 없다. 되돌릴 때는 전송과 등록·주소 변경·게시를 멈추고 새 표와 기존 강의·시청 자료를 보존한다. 이미 게시한 항목은 관리자의 ‘게시 내리기’로 처리한다.

## 실패부터 확인한 시험

시험 대역은 `src/mocks/prismaTestDouble.ts`의 제작 목록·조건부 갱신·묶음 생성·롤백과 `src/__tests__/helpers/conceptProduction.ts`의 가상 자료를 사용했다. 아래 묶음은 단계별로 일부 시험이 겹친다.

| 단계와 시험 파일 | 처음 실패한 동작 | 구현과 재검사 |
| --- | --- | --- |
| `api/conceptAdmin.test.ts`, `unit/conceptPage.test.ts` | 종강 시각과 같은 반이 남았고 차시별 제작 집계가 없었다. | 권한과 운영 반 조건을 묶고 중복 차시를 합산해 36건 통과 |
| `unit/conceptProduction.test.ts`, `unit/conceptProductionSender.test.ts` | 서명·계획·전송 모듈이 없었다. | 서명·공개 범위·영상 판·중복·기존 등록 관문 40건, 전송 도구 관련 8건 통과 |
| `api/conceptProduction.test.ts` | 수신·묶음 경로가 없었다. 추가 뒤에도 불일치 강의를 한 편 등록하거나 게시하면 201·200으로 허용했다. | 단건 경로도 막고 판 변경·중복·롤백·표 미적용을 시험해 관련 61건 통과 |
| `unit/conceptLectureLinks.test.ts` | 강의별 발문과 발행본 조회가 없었다. | 강의·차시 범위, 승인, 책 권한, 중복·판 섞임, 최신 발행본을 포함해 48건 통과 |
| `components/ConceptView.test.tsx`, `components/ConceptBatch.test.tsx`, `unit/conceptHifiFixture.test.ts` | H3 첫 화면과 조작 시험 13건이 실패했고 묶음·예시가 없었다. | 선택·초안·오류 복구·한 편 예외와 개발 예시를 추가했다. 제작 초안의 수동 주소 우회 3건도 막아 관련 54건 통과 |
| `components/ConceptBatch.test.tsx`의 실물 조건 | 게시 가능한 강의가 0편인 경우에도 일반 선택 안내만 나왔다. | 0편을 명시하고 불일치 강의 제외와 초안만 미리 보기를 확인해 묶음 화면 6건 통과 |
| 차시 판·미리 보기 후속 확인 | 한국 시각 연말 발행 연도, 3번 도형, 승인된 확인 문제 수가 빠졌다. | 연말 경계, 안전한 그림과 거절할 그림, 문항 수만 전달하는 응답까지 관련 55건 통과 |

### 최초 구현 검사

- `node_modules/.bin/vitest run --maxWorkers=2`로 오늘의 개념 관련 18개 파일과 새 경로의 오류 기록 검사 `errorLogRouteCoverage.test.ts`만 실행했다. **19개 파일 253건 통과**. 전체 시험은 실행하지 않았다.
- `npm run type-check`, `npm run lint:affordance`, 변경한 TS·TSX·MJS 43개 파일의 ESLint, `prisma validate`, `git diff --check`를 통과했다.
- `npm run lint`는 오류 275건·경고 116건으로 실패했다. 결과의 84개 파일과 변경 파일의 교집합은 0개다. 예전 개념 문항 검토 보고의 보조 스크립트 등 이번 범위 밖의 파일은 건드리지 않았다.
- 개발 서버는 화면을 확인할 때만 로컬에서 열고 종료했다. 실제 DB 조회·쓰기, 마이그레이션 적용, 유료 API, 실서버 전송·등록·게시, 커밋·푸시는 하지 않았다. 최초 구현 검사 당시 SQL·트랜잭션의 실 DB 동작과 실제 동영상 재생은 검증 범위 밖이었다.

## 1280px 시안 대조

`src/app/dev/concept-hifi/`의 `page.dev.tsx`, `ConceptHifiClient.tsx`, `h3Example.ts`에서 기존 개발 화면 **‘오늘의 개념 원장 화면 확인’**에 H3 예시를 연결했다. `?h3=1&embed=1#concept`에서 시안과 같은 가상 반·학생·교사·주소·교재를 사용한다. 실제 화면은 서버 응답으로 집계한다.

[측정값 원본](concept-page-impl-20261213/layout.json) · `node scripts/qa/concept-admin-layout.mjs --report` · 헤드리스 Chrome 158 · 폭 1280px, 높이 900px, 배율 1. 내용이 긴 장면은 세로 전체를 캡처했다. 대조 PNG의 왼쪽은 시안 선택 막대 93px만 덜어낸 H3, 오른쪽은 개발 서버 화면이다. 옆 메뉴는 실제 작업실의 구성과 개발 도구를 유지했다.

| 장면 | 좌우 대조 | 구현 원본 | 넘침 / 겹침 / 어포던스 위반 | 차이와 이유 |
| --- | --- | --- | --- | --- |
| 이번 주 진도 | [대조](concept-page-impl-20261213/compare-week.png) | [1280×900](concept-page-impl-20261213/impl-week.png) | 0 / 0 / 0 | 반 표 바깥 폭 584px, 사이 16px, 차시 판 400px이다. 8초 시안 영상 자리에 실제 화면은 유튜브 재생기를 쓴다. 캡처에서만 시안의 판서 한 장과 ‘영상 예시’를 넣었다. |
| 차시 판 | [대조](concept-page-impl-20261213/compare-plate.png) | [1280×983](concept-page-impl-20261213/impl-plate.png) | 0 / 0 / 0 | 같은 3번 그림과 미완료 3명을 표시했다. 공용 발문·수식 렌더러의 줄바꿈과 글꼴로 판의 높이가 다르다. |
| 전체 강의 현황 | [대조](concept-page-impl-20261213/compare-status.png) | [1280×900](concept-page-impl-20261213/impl-status.png) | 0 / 0 / 0 | 구현 지시대로 학년과 단원 표에도 ‘제작’ 열을 추가했다. 초3~6의 녹음 예정 표지는 실제 제작·등록 기록이 있으면 그 기록으로 바뀐다. |
| 묶음 고르기 | [대조](concept-page-impl-20261213/compare-pick.png) | [1280×900](concept-page-impl-20261213/impl-pick.png) | 0 / 0 / 0 | 공용 선택 창 높이를 따른다. 확인할 수 있는 주소는 관리자가 대조할 수 있게 표시하고 불일치 주소는 숨긴다. 130편 목록은 창 안에서 세로로 스크롤한다. |
| 미리 보기 | [대조](concept-page-impl-20261213/compare-preview.png) | [1280×900](concept-page-impl-20261213/impl-preview.png) | 0 / 0 / 0 | 제목을 누르면 주소가 맞는 영상이 새 창에서 열린다. 문항 수는 승인된 연결이 있을 때만 보인다. |

다섯 장면의 요소 2,259개와 비교 대상 2,159쌍을 검사했다. 1px를 넘는 가로 넘침과 잘린 세로 내용, 형제 요소·조작 영역 겹침, 44px 미만 버튼과 잘못된 커서를 확인했다. 의도한 목록 세로 스크롤은 따로 기록했다. 12개 반 4개 폭, 25개 반 3개 폭, 읽기 전용과 시청 기록 없음까지 추가 9건을 통과했다. 브라우저 외부 요청과 페이지 오류는 각각 0건이다.

## 독립 검수 반영

[독립 검수 보고](concept-page-impl-review-20261213.md)의 병합 보류 사유 두 건과 수정 요청 두 건을 재현하고 고쳤다. [네 건 재확인](concept-page-impl-review-20261213.md#네-건-재확인)도 모두 통과했다.

| 대상 | 수정 전 실패한 시험 | 수정과 확인 결과 |
| --- | --- | --- |
| 보류 영상의 주소 | 관리자 목록에서 숨긴 비공개 주소가 반 표·차시 응답에 남았다. 보류 사유가 있어도 영상 칸이 열렸다. | `productionPlan.ts`와 `productionSource.ts`가 `uploadPrivacyIssue`를 함께 쓴다. `adminBoard.ts`와 `adminService.ts`에서 반 표·차시·단건 변경 응답을 만들 때 보류 주소를 `null`로 바꾸고 게시 가능 여부를 다시 계산한다. 일반 계정에는 `productionHeld`만, 관리자에게는 `productionIssue`도 전달한다. `ConceptUnitPanel.tsx`는 보류 영상의 재생기·빈 영상 칸·수동 입력·시청 확인을 숨긴다. 원래 저장된 주소는 유지한다. |
| 단건 게시·주소 수정 | 로컬 PostgreSQL에서 강의 행이 잠긴 동안 새 목록이 먼저 저장돼도 게시와 주소 수정이 성공했다. 첫 목록이 들어올 때도 같은 문제가 났다. | `adminService.ts`의 단건 변경은 `ReadCommitted` 트랜잭션에서 목록을 읽고 강의를 조건부 갱신한다. 이어 `productionService.ts`의 수신과 같은 트랜잭션 자문 잠금을 얻고 다음 쿼리로 판을 다시 읽는다. 첫 수신을 포함해 판이 바뀌면 예외를 던져 강의 갱신을 되돌리고 HTTP 409와 ‘다시 확인하세요.’를 돌려준다. 내리기는 허용하되 응답을 만들 때 최신 목록에서 보류한 주소를 숨긴다. |
| 수신 크기 | 1,048,577바이트 요청이 프록시를 지나 라우트에서 400으로 끝났다. | `src/proxy.ts`는 `POST /api/concept/production`에서만 `Content-Length`가 1MiB를 넘으면 413 ‘제작 목록 요청 크기가 1MiB를 넘습니다.’를 반환한다. `productionRoute.ts`는 실제 본문이 초과하면 413 ‘제작 목록 본문이 1MiB를 넘습니다.’를 반환한다. 형식 오류는 400, 서명·시각 오류는 403이다. 분할 전송은 라우트 1MiB와 기존 Next.js 전역 복제 상한 10MiB를 따른다. 전역 설정은 유지했다. |
| 확대 창의 Esc | 오늘의 개념과 영어듣기 화면에서 첫 Esc에 창 두 개가 모두 닫혔다. 공용 부품 시험에서도 부모의 닫기 함수가 호출됐다. | 공용 `PaperStrip.tsx` 확대 창의 `cancel`에서 전파를 멈춘다. `PickerDialog`의 기본 동작은 유지했다. 첫 Esc에는 확대만 닫히고 해당 쪽 단추로 초점이 돌아온다. 둘째 Esc에는 바깥 창이 닫히고 처음 연 단추로 돌아온다. |

### 재검수 근거

- [제작 목록과 계정별 API 시험](../../../../src/__tests__/api/conceptProduction.test.ts), [제작 판정 시험](../../../../src/__tests__/unit/conceptProduction.test.ts), [차시 판 시험](../../../../src/__tests__/components/ConceptView.test.tsx)에서 비공개·공개 범위 미확인·전체 공개를 각각 확인했다. 같은 주소를 쓴 두 강의의 공개 범위가 다를 때와 작업 ID가 없는 옛 단축 주소도 보류한다. 정상 일부 공개와 제작 기록이 없는 기존 강의는 주소를 유지한다. 보류 사유와 주소가 함께 있던 이전 응답도 화면에서 재생하지 않는다.
- [두 연결 시험](../../../../src/__tests__/integration/conceptProduction.postgres.test.ts) 7건을 PostgreSQL 17.12에서 통과했다. 임시 유닉스 소켓에만 연결하고 시험이 만든 DB와 데이터 경로를 확인한 뒤 합성 표와 강의만 썼다. `pg_blocking_pids`로 두 번째 연결의 실제 대기를 확인한 뒤 첫 연결에서 목록을 저장했다. 강의 상태·주소·게시 시각·시청 확인 시각은 되돌아오고 새 목록은 유지됐다. 영상이 같아도 새 판이면 409였다. 같은 판의 정상 게시, 게시 내리기 중 보류, 새 표가 없을 때 주소 수정과 게시도 확인했다. 새 표 조회의 `P2021`에만 실패한 트랜잭션을 끝내고 기존 경로를 새로 연다.
- [프록시 시험](../../../../src/__tests__/unit/proxyRoleGate.test.ts)에서 다른 경로와 GET에 새 제한을 적용하지 않음을 확인했다. 로컬 개발 서버에서 길이 헤더와 분할 전송 각각 1,048,575·1,048,576바이트의 서명 없는 요청은 403, 1,048,577바이트는 413이었다. 별도 라우트 시험에서는 합성 1,000편의 유효한 최대 서명 목록 1,048,512바이트와 관리자 가져오기 요청 1,048,543바이트가 모두 200이었다.
- [공용 부품 시험](../../../../src/__tests__/components/PaperStrip.test.tsx)과 [브라우저·본문 검사](../../../../scripts/qa/concept-admin-guards.mjs)를 추가했다. Playwright와 로컬 Chrome 1280×900에서 **오늘의 개념 원장 화면 확인**의 실린 교재, **듣기평가 연습 · 교사 화면**의 반 전체 A4, **성적표 원장 화면 Hi-fi**의 반 성적표 인쇄 검토를 확인했다. 세 화면 모두 열린 창 수가 2 → 1 → 0이었고 두 단계의 초점 복귀도 통과했다.
- 관련 Vitest 37개 파일 568건과 로컬 PostgreSQL 1개 파일 7건을 각각 `--maxWorkers=2`로 실행했다. **총 38개 파일 575건 통과**. `npm run type-check`, 변경한 TS·TSX·MJS 50개 파일의 `npx --no-install eslint`, `npm run lint:affordance`, `git diff --check`도 통과했다. 최초 구현 때 기록한 전체 린트 실패는 이번 재검사 대상 밖이다.
- 로컬 개발 서버와 시험용 PostgreSQL은 종료하고 임시 DB를 삭제했다. 운영 DB, 유튜브, 유료 API, 실제 제작 목록 전송, 마이그레이션 적용, 커밋·푸시는 수행하지 않았다.

아래 첫 명령은 `initdb`·`pg_ctl`·`createdb`가 설치된 환경에서 실행한다. 둘째 명령은 로컬 개발 서버를 연 동안에만 실행한다.

```sh
RUN_CONCEPT_LOCAL_POSTGRES=1 node_modules/.bin/vitest run --maxWorkers=2 src/__tests__/integration/conceptProduction.postgres.test.ts
BASE=http://127.0.0.1:3217 node scripts/qa/concept-admin-guards.mjs
```

## 공유 DB 적용 스크립트

[제작 목록 적용기](../../../../scripts/qa/apply-concept-production-list-migration.ts)를 작성하고 격리한 PostgreSQL 17.12에서 검증했다. **공유·운영 DB에는 접속하지 않았다.** 원장님이 승인한 순서는 DB 적용 → main 병합 → 배포다.

### 리드 실행 순서

저장소 루트에서 앱 서버와 같은 DB 역할로 실행한다. 첫 명령은 적용을 끝까지 시험하고 되돌린다. 출력에서 기존 강의 행 수 유지, 브라우저 권한 0, 서버 조회·삽입·갱신 가능을 확인한 뒤 둘째 명령으로 저장한다. 같은 명령을 다시 실행하면 표와 이력을 재검사한다.

```sh
npx tsx scripts/qa/apply-concept-production-list-migration.ts
ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/apply-concept-production-list-migration.ts --apply
```

- 적용 대상은 [제작 목록 SQL](../../../../prisma/migrations/20261213033500_concept_production_list/migration.sql) 한 파일이다. CR 제거 후 SHA-256을 검토본과 대조하고, [공용 SQL 분할 함수](../../../../scripts/qa/textbook-sql-statements.ts)로 `DO $$ … $$` 본문을 유지해 네 문장을 실행한다. `_prisma_migrations`에 같은 체크섬으로 완료 이력 한 줄을 남긴다.
- 표와 이력이 모두 없을 때만 새로 만든다. 적용·되돌리기는 각각 한 트랜잭션이고 검증은 읽기만 한다. 이력 중복·미완료·체크섬 불일치, 표와 이력 중 하나만 있는 상태, 여섯 칸의 형·기본값·필수 여부, `id` 단독 기본 키와 `CHECK (id = 1)`, 검증된 CHECK 수, 기존 강의 행 수를 대조한다. 조건이 맞지 않으면 저장하지 않는다.
- RLS가 켜져 있고 정책이 0개여야 한다. `anon`·`authenticated`의 상속을 포함한 실효 권한과 `PUBLIC`의 표·칸 권한을 확인한다. `has_table_privilege`로 **현재 접속 역할**의 `SELECT`·`INSERT`·`UPDATE`를 각각 확인하고, 권한이 있어도 RLS가 실제로 적용되면 중단한다. 적용 계정과 앱 계정이 다르면 이 결과만으로 앱 계정의 접근을 보장할 수 없다.
- 되돌리기는 첫 명령에 `--revert`를 붙여 시험한다. 빈 표일 때만 둘째 명령에 `--revert`를 붙여 저장할 수 있다. 배타 잠금 후 행이 하나라도 있으면 중단한다. 표와 해당 이력 한 줄만 지우며 연쇄 삭제와 행 강제 삭제 옵션은 없다.

### 격리 실행 출력

TCP를 끄고 임시 유닉스 소켓과 전용 데이터 디렉터리를 확인했다. 일반 서버 역할로 실행했고, 새 표에 `anon`·`authenticated`·`PUBLIC`의 기본 권한을 미리 부여해 회수 여부를 검증했다. 대괄호는 시험 실행기가 붙인 단계와 종료 코드다. 매 단계 뒤 별도 연결로 표·이력·기존 강의 3행과 다른 이력 1행을 확인했다. 재적용 전후 이력 ID와 시작·완료 시각도 같았다.

```text
[1. 적용 전 되돌리기 · 종료 0]
20261213033500_concept_production_list · 되돌리기
  되돌릴 표와 이력이 없습니다.
  기존 강의 3행 → 3행
되돌리기 확인 완료 · COMMIT
[2. 드라이런 · 종료 0]
20261213033500_concept_production_list · 적용 드라이런
  적용 전 · 표 없음 · 이력 0행
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 0행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
  기존 강의 3행 → 3행
적용 드라이런 완료 · ROLLBACK
[3. 가드 없는 적용 · 종료 1]
저장하려면 ALLOW_SHARED_IMPORT=1과 --apply가 모두 필요합니다.
[4. 적용 · 종료 0]
20261213033500_concept_production_list · 적용
  적용 전 · 표 없음 · 이력 0행
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 0행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
  기존 강의 3행 → 3행
적용 확인 완료 · COMMIT
[5. 다시 적용 · 종료 0]
20261213033500_concept_production_list · 적용
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 0행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
  이미 적용됨 · 변경 없음
  기존 강의 3행 → 3행
적용 확인 완료 · COMMIT
[6. 되돌리기 드라이런 · 종료 0]
20261213033500_concept_production_list · 되돌리기 드라이런
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 0행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
  되돌린 뒤 · 표 없음 · 이력 0행
  기존 강의 3행 → 3행
되돌리기 드라이런 완료 · ROLLBACK
[7. 실제 되돌리기 · 종료 0]
20261213033500_concept_production_list · 되돌리기
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 0행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
  되돌린 뒤 · 표 없음 · 이력 0행
  기존 강의 3행 → 3행
되돌리기 확인 완료 · COMMIT
각 단계 직후 독립 조회 통과 · 다른 이력 1행, 기존 강의 3행 보존
임시 PostgreSQL 종료·삭제
```

별도 임시 DB에 합성 목록을 한 행 넣은 뒤 같은 두 가지 되돌리기를 시도했다.

```text
[행이 있는 표의 되돌리기 드라이런 · 종료 1]
20261213033500_concept_production_list · 되돌리기 드라이런
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 1행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
제작 목록에 행이 있어 되돌릴 수 없습니다.
[행이 있는 표의 실제 되돌리기 · 종료 1]
20261213033500_concept_production_list · 되돌리기
  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능
  제작 목록 1행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치
제작 목록에 행이 있어 되돌릴 수 없습니다.
행 있는 표에서 되돌리기 두 방식 모두 거절, 멱등 재검사 통과
```

추가로 두 프로세스가 동시에 적용해도 이력은 한 줄이었다. 첫 수신이 커밋되기 전에 되돌리기를 시작한 경우 잠금 대기 후 새 행을 확인하고 거절했다. 기존 강의 행 수를 바꾸는 시험용 트리거를 두자 표 생성과 이력 추가도 함께 롤백됐다. 서버 권한 세 가지를 하나씩 회수한 경우, RLS 강제 적용, 브라우저 직접·상속·칸 권한, 정책 추가, 기본 키 누락, 단일 행 CHECK 교체, 시각 정밀도 변경, 이력 불일치도 모두 거절했다. 연결 오류에는 접속 정보와 스택이 노출되지 않았다.

`npm run type-check`, 적용기 ESLint·Prettier, `git diff --check`를 통과했다. 임시 PostgreSQL은 모두 종료하고 시험 DB를 삭제했다.
