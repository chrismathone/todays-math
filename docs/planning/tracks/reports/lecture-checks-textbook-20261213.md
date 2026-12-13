# 강의 확인 문제 2단계 · 자동 교재와 세 지면 발행

2026-12-13 · 기준 판 `d2f5686b2` · [계획서](../../lecture-checks-textbook-20261213.md) · [문제은행 적재 보고](lecture-checks-bank-20261213.md) · [기본 배치 시안 C](../../../design/mockups/lecture-checks-wire-20261213.html#안-c) · [청록 머리 띠 시안 H1](../../../design/mockups/lecture-checks-hifi-20261213.html#h1)

**독립 검수 반영 후 40개 파일 706건 통과, 실패·건너뜀 0건.** 일반·격리·화면 시험 694건과 실제 조판 시험 12건을 실행했다. 이전에 확인한 다른 조판 시험까지 누적 719건 통과, 이전 비공개 원고 시험 4건 건너뜀.

**데이터베이스 구조 변경 없음.** 격리된 메모리 데이터베이스(PGlite)에 원천 130편·승인 문항 400개를 실었다. 세 학년 여섯 학기 전체를 실제 글꼴과 그림으로 조판했고, 대표 다섯 권은 발행 예약부터 확정까지 거쳐 인쇄 파일 15개와 대조 사진 5개를 만들었다. 운영 데이터베이스 조회·쓰기, 유료 서비스 호출, 실제 영상 열기, 배포, 환경 설정 변경, 커밋은 하지 않았다.

## 자동 교재 만들기

- `TEXTBOOK_LECTURE_CHECKS` 값이 정확히 `on`이면 새 초안과 미리보기에 담는다. 값이 없거나 `off`, `ON`, `on `이면 종전 경로를 쓴다. 기존 확정본을 읽고 검증하는 쪽에는 조건이 없다. 일반 문항만 담은 원문의 칸, 내용 지문, 확정본 지문을 종전 형식으로 직접 계산해 대조했다.
- 차시 코드가 원천 목록에 없거나 게시 강의가 없으면 경고 없이 종전대로 만든다. 목록에 있고 게시 강의도 있지만 `source_job_id`와 원천의 `video.registrationJobId`가 맞는 영상이 없으면 그 차시의 상자를 생략한다. 미리보기와 초안에 차시명과 «게시 강의의 일감이 확인 문제 원천과 달라 담지 않았습니다»를 한 번만 알린다.
- 등록 일감이 일치하는 영상 한 편만 사용한다. 다른 영상이 먼저 게시됐어도 선택에는 영향이 없다. 일치하는 영상이 두 편 이상이거나 연결된 강의의 승인·판·은행 행·그림이 맞지 않으면 차시명과 이유를 알리고 중단한다. 이미 담은 뒤 등록 일감이 바뀌면 발행을 막는다.
- 별도 조회가 적재기의 투영 규칙과 비교 칸을 그대로 쓴다. 승인 원천에서 재현한 문항과 비공개 은행 행의 번호·내용·보기·답·풀이·그림·문항류·잠금 상태를 대조한다. 일반 후보의 자격 조건은 유지했다. 일반 출제·변형 경로와 시험지 재출제에 강의 행이 들어가는 사례는 시험에서 0건이었다.
- 일반 문항을 먼저 배분하고 강의 확인 문제를 모두 더한다. 일반 8개와 확인 3개를 넣은 긴 차시는 구획을 나눠도 총 11개이며 일반 문항의 유형·순서·지문이 같았다. 일반 문항이 부족하면 기존 경고와 실제 개수를 보존한다. 확인 문제는 한 개라도 빠지면 중지한다. 개념·일반 문제 활동이 모두 꺼진 구성도 확인했다. 모든 구성요소를 끈 입력에 대한 종전 제한은 유지했다.

## 저장과 대조

- 교환 형식에 선택 칸 `payload.lectureCheck`와 목차의 `lectureChecks`를 추가했다. 기존 자료에 기본값을 넣지 않는다. 일반 문항 최대치·실제 수, 강의 확인 문제 기대 수와 차시, 수록 판을 목차에 둬 묶음 전체가 빠져도 발견한다. 예전 편집기에서 목차를 다시 저장해도 기대값을 지킨다.
- `captureProblemSnapshot`이 지문을 만들기 전에 인라인 그림의 대체 글, 폭(좌표평면 56밀리미터·닮음 53밀리미터), 보기 순서, 공통 자료와 답 참조를 합친다. 표의 제목 칸, 행과 열의 병합, 위·아래 첨자, 적용 문제 번호를 보존한다. 같은 판과 자료 식별자의 정규 지문이 다르면 거부한다. `raw_source`의 그림 순서는 보존한다.
- 학생 그림 36장, 완성 답 그림 2장, 교사용 겹침층 1장을 분리했다. 기존 `textbook_blob`, `textbook_asset`의 `figure` 종류, `textbook_edition_asset`을 이용한다. 학생 지면과 자산 조회는 학생 그림만 허용한다. 교사용 답 자산을 다른 이름으로 연결해도 지문으로 거절한다. 풀이 공개 설정이 `assigned`인 학생 응답에서도 답과 풀이는 비어 있었고, 학생용 독립 웹 문서·자산에 답 그림·겹침층·후보 판서가 나온 건수는 0이었다.
- 초안을 저장한 직후 다시 읽어 대조한다. 발행 사전 검사, 예약, 확정에서 누락·중복·순서·배치·일반 문항 수·판을 검사한다. 쓰기 거래에서는 게시 강의와 은행 행을 읽기 잠금으로 보호한다. 조판 중 영상 주소가 바뀌면 발행과 연결 코드 활성화를 막는다. 교재 새 판에서는 확정본을 이어 쓴다. `reissue.ts`는 일일·복습 시험지용이므로 동결된 강의 문항도 제외한다.
- `validation-json`의 `lectureChecks`에 강의 식별자, 영상 주소, 등록 일감 식별자, 원천의 64자 수록 판 지문, 확정본·자산 지문과 연결 코드 식별자를 기록한다. 영상 표에 독립 판 칸이 없어 원천 판·은행 행 판·확정본 판과 등록 일감을 대조했다. 영상의 실제 화면·음성은 검증 대상에 포함하지 않았다. 학생은 발행 당시 주소를 사용한다.

## 인쇄 대조

기존 조판기의 문제·제목·표·도형 부품과 쪽 나누기, 별책 조판을 확장했다. 개념 뒤 또는 차시 제목 뒤에 직각 모서리와 두 화소 윗선, 옅은 청록 머리 띠를 둔다. 칠판의 표시 번호가 없는 다섯 문항은 내부 순번만 둔다. 첫 문제와 머리·자료의 실제 높이를 함께 재고, 다음 쪽에서는 테두리를 두른 «계속»과 필요한 자료를 다시 잰다. 일반 문항은 상자 밖에서 자기 번호를 쓴다.

**공통 표 재표시 확정 · 2026-12-13** 원장님 결정에 따라 학생용과 교사용에서 공통 표가 필요한 문항이 다음 쪽으로 넘어가면 «계속» 머리 바로 아래에 같은 표를 다시 싣는다. 같은 쪽에서는 한 번만 싣고, 시안 065쪽의 «064쪽의 통학 시간 표를 함께 보세요» 안내 줄은 생략한다. 기존 조판기의 `sharedHtml`이 이미 이 규칙을 따르고 있어 조판 코드는 그대로 뒀다.

영상 연결 코드(빠른 응답 코드, QR)는 상자 첫머리 오른쪽에 한 개만 둔다. 같은 영상의 개념 코드는 거두고, 다른 영상을 여는 개념 코드는 남긴다. 학생용과 교사용의 인쇄 파일 화소에서 읽은 주소 및 첫 문제 쪽을 확인한다. 교사용은 같은 자리에 단답 또는 벽돌색 `#8A3B12` 답을 넣는다. 좌표평면은 같은 좌표 틀의 겹침층을 쓰고 수직선은 완성 그림을 풀이 칸에 쓴다. 별책은 권두 빠른 정답표, 짧은 풀이 두 단, 긴 풀이 전폭과 완성 그림을 쓴다. 별책 연결 코드는 0개다.

아래 숫자는 휴대용 문서 형식(PDF) 파일의 실제 쪽 수다. 전부 A4 용지 크기이며 총 57쪽이다. 인쇄본의 코드는 시험용 주소를 담고 있다. 운영 영상에 연결하지 않는다.

| 시안과 나란히 본 사진 | 학생용 | 교사용 | 별책 | 확인한 자리 |
| --- | ---: | ---: | ---: | --- |
| [중1 좌표](../../../design/mockups/lecture-checks-proof-20261213/중1-좌표.jpg) | 6 | 6 | 4 | 4쪽 빈 좌표평면과 교사용 겹침층, 5~6쪽 그래프 보기와 이어지는 머리. 개념·일반 문항 없음 |
| [중1 도수분포표](../../../design/mockups/lecture-checks-proof-20261213/중1-도수분포표.jpg) | 3 | 3 | 3 | 2쪽 표와 1번, 3쪽 «계속» 아래 같은 표 한 번과 2·3번. 시안의 경계를 보려고 격리 원고의 개념 일곱 개 중 세 개를 골랐다 |
| [중2 닮음](../../../design/mockups/lecture-checks-proof-20261213/중2-닮음.jpg) | 2 | 2 | 3 | 2쪽 강의 1~3번과 일반 1·2번, 교사용 표지, 별책의 두 단·전폭 풀이 |
| [중2 수직선](../../../design/mockups/lecture-checks-proof-20261213/중2-수직선.jpg) | 4 | 4 | 3 | 4쪽 학생 풀이 칸과 교사용 완성 그림, 별책 수직선 |
| [중3 통계](../../../design/mockups/lecture-checks-proof-20261213/중3-통계.jpg) | 5 | 5 | 4 | 3쪽 산포도, 5쪽 산점도, 개념과 같은 강의의 중복 코드 없음 |

원본은 작업 사본의 `.qa-artifacts/lecture-checks/{중1-좌표,중1-도수분포표,중2-닮음,중2-수직선,중3-통계}-{학생용,교사용,별책}.pdf`다. 같은 폴더의 `*-대조.json`은 쪽 배치와 코드 판독 기록이고, `지면-목록.tsv`는 실제 쪽 수와 용지 크기다. `pages/`에 57쪽을 그림으로, `grid/중1-흑백.jpg`부터 `중3-흑백.jpg`까지는 흑백 화면으로 대조한 결과를 남겼다. 해당 폴더는 버전 관리에서 제외된다. 시안 원본 두 파일은 전달받은 원본과 바이트 단위로 일치한다.

## 서버 함수에 원천을 넣는 방법

`next.config.ts`의 `outputFileTracingIncludes["/api/textbook/**"]`에 `./scripts/lecture-pilot/checks/*.json`과 `./scripts/import/lectureChecks/reviews-20261213.json`을 포함했다. 자동 만들기·미리보기·가져오기·사전 검사·예약·확정 경로가 모두 이 규칙 아래에 있다. `.vercelignore`에서 두 경로를 제외하지 않는다. 이 자료를 공개 폴더에 복사하지 않는다.

서버 전용 모듈은 정적으로 불러온 `textbook-manifest.json`의 차시 코드로 파일을 정한다. 파일 전체 바이트의 지문을 먼저 확인하고 따로 보관한 승인 기록과 수록 판을 대조한다. `textbookLectureChecks.test.ts`가 파일 추적 설정과 정본 재추출·그림 재생성으로 얻은 130편의 목록을 검증한다. 원천을 정식으로 갱신할 때는 독립 승인을 받은 뒤 `PYTHON_BIN=/opt/homebrew/bin/python3 npx tsx scripts/import/lectureChecks/textbookManifest.ts`로 목록을 갱신한다.

이번에는 배포 설정과 해당 시험으로 포함 여부를 확인했다. 실제 배포 파일은 만들지 않았다. 배포 빌드에서는 `.next/server/app/api/textbook/` 아래의 해당 `route.js.nft.json` 추적 목록에서 원천 130개와 독립 승인 기록 한 개가 모두 실렸는지 대조할 수 있다.

## 독립 검수 반영 · 2026-12-13

[독립 검수 보고](lecture-checks-textbook-review-20261213.md)의 다섯 건을 반영했다. 원천이 없는 초등 차시, 다른 일감만 있는 중등 차시, 배치 파일이 없는 상태에서 먼저 실패를 확인했다. 미리보기도 응답의 경고를 화면에 표시하지 않던 것을 화면 시험으로 재현했다.

### 연결 판정과 경고

| 격리 시험 조건 | 결과 |
| --- | --- |
| 원천 목록 밖 초등 차시의 게시 강의 또는 게시 전 초안만 있음 | 경고·상자 없음. 초등 차시의 일반 문항은 미리보기와 저장한 초안에 그대로 남음 |
| 목록 안의 한 차시에 다른 일감의 게시 강의 두 편 | 미리보기와 초안에 차시명과 경고 한 줄만 남기고 일반 문항 유지. 쓰기를 끄면 경고 없음 |
| 등록 일감이 비어 있는 차시와 정상 연결된 차시를 한 범위에 지정 | 앞의 조건에 해당하는 차시만 경고. 정상 차시의 확인 세 문항 모두 수록 |
| 다른 일감과 맞는 일감이 섞임 | 일치하는 한 편만 선택하고 경고 없음 |
| 같은 등록 일감의 게시 강의 두 편 | 차시명을 표시하고 거절. 등록 일감의 유일 제약은 그대로 두고 격리 데이터베이스에서 읽은 서로 다른 두 영상의 조회 결과에만 같은 일감을 부여 |
| 이미 담은 뒤 등록 일감이 바뀜 | 사전 검사와 발행 예약에서 중단 |

첫 소단원 미리보기의 «선택한 쪽» 안내 영역에서 경고를 한 번만 보이며 «초안 담기»는 계속 사용할 수 있다. 다음 응답에 경고가 없으면 사라진다. 초안 결과는 기존 교재 만들기 알림을 이용한다. 외부 요청을 차단한 로컬 크롬에서 격리 시험이 만든 원고와 저장소의 글꼴·그림으로 교재 만들기 화면을 확인했다. 폭 1920·1280·1050·768·760·390·320화소에서 경고가 보이고 가로 넘침이 없었다. 실제 계정의 전체 작업실과 기기별 실물 인쇄는 확인 범위 밖이다.

### 요청한 변이 세 건 모두 검출

각 조건을 실제 코드에서 한 곳씩 바꾸고 해당 시험 파일을 실행했다. 세 번 모두 아래의 시험 한 건만 실패했다. 매번 파일을 되돌려 변이 전 바이트와 일치하는지 확인했다.

| 변이 | 실패한 시험과 관찰값 | 기록 |
| --- | --- | --- |
| `lectureComparison.ts`에서 `checks.length !== lecture.snapshots.length` 삭제 | 마지막 확인 문항만 빼면 차시의 빠짐 오류가 사라졌다. 15건 중 1건 실패 | `mutation-count.log` |
| `lectureChecks.ts`에서 `videos.length !== 1`을 `videos.length < 1`로 변경 | 같은 일감의 두 영상을 거절하지 않고 한 편을 담았다. 17건 중 1건 실패 | `mutation-duplicate.log` |
| `reissue.ts`에서 `s."payload" ? 'lectureCheck' OR` 삭제 | 은행의 `external_id`와 `family_key`를 일반 값으로 바꾸고 공용·직접 출제를 허용하자 동결본에서 시험지 재출제가 성공했다. 15건 중 1건 실패 | `mutation-frozen.log` |

### 배치 자료와 바이트 보존

- `problemStages.ts`는 `scripts/import/lectureChecks/textbook-layout.json`을 정적으로 불러온다. 시안 064쪽의 도수분포표 한 줄과 기본 두 줄을 최소·권장·최대 모두에 적용한다. 원천 판과 은행의 식별자는 그대로다. 배치 자료의 모든 강의가 원천 목록에 있어야 하며 줄 수는 1~100의 정수인지 검사한다. 목록에 없는 강의를 임시로 추가했을 때 이 시험만 실패한 뒤 원상 복구했다.
- `.gitattributes`에 원천 130편, 독립 승인 기록, 원천 목록, 배치 자료의 줄바꿈 변환을 막는 `-text` 규칙을 넣었다. 설정 전후 133개 파일의 바이트 지문이 모두 일치했고 `git check-attr text`에서 133개 모두 `unset`이었다. 해당 경로의 `git diff`는 기본 설정과 `core.autocrlf=true` 양쪽에서 0바이트였다. 새 파일도 별도로 지문을 비교했다. 원천 130개 파일 각각의 전체 바이트 지문과 차시 코드를 목록과 대조했고, 적재기에서 다시 만든 원천 목록도 일치했다.

### 재검증 기록

- 일반·격리 시험 37개 파일 685건과 구성 확인 화면 시험 1개 파일 9건을 합해 **38개 파일 694건 통과, 실패·건너뜀 0건**. 변이를 모두 되돌린 뒤 같은 결과를 확인했다.
- 배치 자료를 분리한 뒤 `textbookLectureAll.integration.test.ts`와 `textbookLecturePdf.integration.test.ts`도 다시 실행했다. 중등 여섯 학기의 130차시 400문항, 대표 다섯 권의 세 지면과 기존 두 지면 발행까지 12건이 통과했다. 기록은 `layout-final.log`에 있다. **이번 실행 합계는 40개 파일 706건**이다. 앞선 조판 시험 25건 가운데 이 12건을 중복 집계하지 않았다.
- `npm run type-check` 종료 상태 0, 변경한 코드 52개 파일의 `npx eslint` 오류·경고 0, `npm run lint:affordance`와 `git diff --check` 종료 상태 0.
- 작업 사본의 `.qa-artifacts/lecture-checks/review/`에 `red-fixed.log`·`red-screen.log`·`suite-final.log`·`type.log`·`eslint.log`·`affordance.log`·`mutations.log`와 위 변이별 기록을 남겼다. 추가 증거는 `layout-unknown.log`·`before.sha256`·`after.log`·`attributes.log`·`bytes.diff`·`bytes-crlf.diff`·`screen.json`·`화면-{320,390,1280}.png`다.

## 시험과 재현

- 처음 작업 사본을 받은 뒤 `npx prisma generate`를 실행했다. 먼저 실패하는 시험으로 계약·필수 담기·누락·판과 영상·세 지면·실물 검수 목록을 확인하고 구현했다. 이후 실제 그림 보기의 순서, 그림 저장소 실패 때 차시명, 구형 해설판의 코드 개수, 첫 문제와 다른 쪽에서 읽히는 코드까지 회귀 시험에 넣었다.
- 첫 검증에서 일반·격리 시험 37개 파일 674건 통과. 조판 시험 8개 파일 중 7개에서 25건 통과. `textbookAnswerLayout.integration.test.ts`의 네 건은 비공개 원고 `exchange.private.json`과 이전 오류 기록 `failure.json`이 필요한 조건부 시험이라 건너뛰었다. 그 원고를 조회하지 않았다. 첫 검증의 합계는 699건이다.
- 공통 표 결정 후 `textbookLectureRender.test.ts`에 학생용과 교사용의 쪽별 표 대조 시험을 한 건 추가하고 `textbookLecturePdf.integration.test.ts`에서 발행한 학생용 문서도 검사했다. 두 파일 13건이 통과했다. 앞쪽 안내문만 넣거나 같은 쪽에 표를 두 번 넣은 시험용 변형은 각각 실패했다. 인쇄 파일의 글을 별도로 추출해 두 지면 모두 3쪽에서 «계속»·표·2번·3번의 순서를 확인했다. 중복 실행을 제외한 누적 통과는 700건이며 추가 시험 기록은 `.qa-artifacts/lecture-checks/shared-final.log`에 있다.
- 기존 세 지면 재열기 시험은 미리보기와 예약의 기준 주소가 달라 첫 실행에서 실패했다. 격리 시험이 쓰는 고정 주소로 `TEXTBOOK_PUBLIC_ORIGIN`을 맞춘 뒤 두 계약 모두 통과했다. 주소를 실제로 열지 않는다. 기존 대형 견본 203쪽의 연결 코드 404개도 전부 다시 읽었다.
- 첫 검증의 `npm run type-check` 종료 상태 0, 변경 코드 50개 파일의 `npx eslint` 오류·경고 0, `npm run lint:affordance`와 `git diff --check` 종료 상태 0. 시험 기록은 `.qa-artifacts/lecture-checks/`의 `suite2.log`, `real2.log`, `type8.log`, `lint2.log`, `affordance1.log`에 있다.

다음 두 파일 목록을 보고서에서 그대로 뽑아 실행한다. 목록이 예상한 길이와 다르면 중지한다. 도형 검증은 지정된 파이썬으로 하고 실제 조판은 로컬 크롬을 쓴다. 대조 사진 생성에는 `pdftoppm`도 필요하다.

```sh
set -e
report=docs/planning/tracks/reports/lecture-checks-textbook-20261213.md
base=.qa-artifacts/lecture-checks
mkdir -p "$base"
awk '/^```text$/{n++} n == 1 && /^src\//{print}' "$report" > "$base/일반시험.list"
awk '/^```text$/{n++} n == 2 && /^src\//{print}' "$report" > "$base/조판시험.list"
test "$(wc -l < "$base/일반시험.list")" -eq 38
test "$(wc -l < "$base/조판시험.list")" -eq 8
export PYTHON_BIN=/opt/homebrew/bin/python3
export TEXTBOOK_PREVIEW_DUMP="$base/기존-추천-미리보기.json"
tr '\n' '\0' < "$base/일반시험.list" | xargs -0 npx vitest run --maxWorkers=2
unset TEXTBOOK_PREVIEW_DUMP
export TEXTBOOK_PDF_TEST=1 TEXTBOOK_LARGE_PDF_TEST=1 TEXTBOOK_LECTURE_PROOF=1
export TEXTBOOK_PUBLIC_ORIGIN=https://textbook.todays-math.kr
tr '\n' '\0' < "$base/조판시험.list" | xargs -0 npx vitest run --maxWorkers=2
node scripts/qa/lectureCheckProof.mjs
```

### 일반·격리·화면 시험 목록

```text
src/__tests__/api/lectureCheckExclusion.test.ts
src/__tests__/api/textbookQuickCreateRoute.test.ts
src/__tests__/api/textbookQuickCreatePreviewRoute.test.ts
src/__tests__/components/TextbookQuickCreateReview.test.tsx
src/__tests__/lib/textbookLectureChecks.test.ts
src/__tests__/lib/textbookLecturePublish.test.ts
src/__tests__/lib/textbookLectureRender.test.ts
src/__tests__/lib/textbookFrozenSources.test.ts
src/__tests__/lib/textbookDraft.test.ts
src/__tests__/lib/textbookPublish.test.ts
src/__tests__/lib/textbookPublishArtifacts.test.ts
src/__tests__/lib/textbookConceptForms.test.ts
src/__tests__/lib/textbookRegisterAndRefs.test.ts
src/__tests__/lib/textbookSectionPreview.test.ts
src/__tests__/lib/textbookTeacherFlows.test.ts
src/__tests__/unit/lectureCheckPrisma.test.ts
src/__tests__/unit/lectureChecksLoad.test.ts
src/__tests__/unit/textbookArchive.test.ts
src/__tests__/unit/textbookCanonical.test.ts
src/__tests__/unit/textbookIntegrity.test.ts
src/__tests__/unit/textbookLayout.test.ts
src/__tests__/unit/textbookEditorialProjection.test.ts
src/__tests__/unit/textbookAnswerLayout.test.ts
src/__tests__/unit/textbookQuickCreate.test.ts
src/__tests__/unit/textbookQuickCreateAvailability.test.ts
src/__tests__/unit/textbookQuickCreateLayout.test.ts
src/__tests__/unit/textbookQuickCreateOrder.test.ts
src/__tests__/unit/textbookQuickCreatePreview.test.ts
src/__tests__/unit/textbookQuickCreateVariety.test.ts
src/__tests__/unit/textbookQuickCreateSectionLimit.test.ts
src/__tests__/unit/textbookStudentRead.test.ts
src/__tests__/unit/textbookStudentProjection.test.ts
src/__tests__/unit/textbookStudentConceptVideo.test.ts
src/__tests__/unit/textbookTestFrozenFlow.test.ts
src/__tests__/unit/textbookTestSnapshotAssets.test.ts
src/__tests__/unit/textbookVisualRender.test.ts
src/__tests__/unit/textbookV15Editorial.test.ts
src/__tests__/unit/pickPaperProblems.test.ts
```

### 조판 시험 목록

```text
src/__tests__/lib/textbookLecturePdf.integration.test.ts
src/__tests__/lib/textbookPublishReal.integration.test.ts
src/__tests__/unit/textbookRender.integration.test.ts
src/__tests__/unit/textbookThreeEditions.integration.test.ts
src/__tests__/unit/textbookSolutions.integration.test.ts
src/__tests__/unit/textbookAnswerLayout.integration.test.ts
src/__tests__/unit/textbookOfflineReferences.integration.test.ts
src/__tests__/lib/textbookLectureAll.integration.test.ts
```

## 배포 순서와 남은 확인

1. 먼저 `TEXTBOOK_LECTURE_CHECKS`를 비워 두거나 꺼 둔 채 선택 칸을 읽는 서버와 화면을 모두 배포한다. 기존 교재의 열기·미리보기·가져오기·새 판·발행과 서버 원천 포함 여부를 확인한다.
2. 게시 강의와 원천 등록 일감이 맞는 차시를 갖춘 뒤 세 지면 설정 `TEXTBOOK_THREE_EDITIONS=on`과 교재의 공식 주소를 확인한다. 리드가 쓰기를 시작할 때만 `TEXTBOOK_LECTURE_CHECKS=on`으로 설정한다. 게시 강의가 없는 차시는 종전처럼 제작할 수 있다.
3. 문제가 생기면 새로 담는 스위치를 끈다. 한 번이라도 선택 칸을 저장한 뒤에는 이 칸을 읽을 수 있는 판을 유지한다. 옛 판의 엄격한 계약은 새 칸을 거절한다. 되돌림 하한 커밋은 병합 뒤 리드가 기록한다.
4. 개발 화면 «실물 출력 검수 목록»(`/dev/print-check`)의 머리 띠·계속·공통 표·답 그림·상자 코드·별책·개념과 일반 문항이 없는 구성·두 번호 묶음 등 8개는 모두 대기다.
5. 실제 등록·발행 후 종이 크기 100%의 컬러·흑백 인쇄와 휴대폰 인식, 배정된 학생 계정에서 영상 제목·첫 장·확인 면과 풀이 판서를 맞춰 보는 검수가 남았다. 현재 대조 사진의 코드와 흑백은 이 실물 검사를 대신하지 않는다.

## 바꾼 파일 65개

코드와 시험 52개, 승인 원천 목록과 배치 자료 2개, 줄바꿈 설정 1개, 시안 2개, 대조 사진 5개, 계획서·메뉴 적용표·구현 보고서 3개다. 독립 검수자의 보고서는 이 수에 포함하지 않았다. 운영 표나 마이그레이션 파일은 바꾸지 않았다.

| 위치 | 파일 |
| --- | --- |
| `docs/design` | `workspace-ui-rules-20261008.md` |
| `docs/design/mockups` | `lecture-checks-hifi-20261213.html` · `lecture-checks-wire-20261213.html` |
| `docs/design/mockups/lecture-checks-proof-20261213` | `중1-도수분포표.jpg` · `중1-좌표.jpg` · `중2-닮음.jpg` · `중2-수직선.jpg` · `중3-통계.jpg` |
| `docs/planning` | `lecture-checks-textbook-20261213.md` |
| `docs/planning/tracks/reports` | `lecture-checks-textbook-20261213.md` |
| `.` | `.gitattributes` · `next.config.ts` |
| `scripts/import/lectureChecks` | `load.ts` · `projection.ts` · `source.ts` · `textbook-layout.json` · `textbook-manifest.json` · `textbookManifest.ts` |
| `scripts/qa` | `lectureCheckProof.mjs` |
| `src/__tests__/components` | `TextbookQuickCreateReview.test.tsx` |
| `src/__tests__/helpers` | `textbookLectureChecks.ts` · `textbookServerWorld.ts` |
| `src/__tests__/lib` | `textbookLectureAll.integration.test.ts` · `textbookLectureChecks.test.ts` · `textbookLecturePdf.integration.test.ts` · `textbookLecturePublish.test.ts` · `textbookLectureRender.test.ts` |
| `src/__tests__/unit` | `lectureChecksLoad.test.ts` |
| `src/app/dev/print-check` | `items.ts` |
| `src/components/textbook` | `QuickCreateReview.tsx` |
| `src/contracts` | `textbookExchange.contract.ts` · `textbookLectureCheck.contract.ts` |
| `src/lib/textbook` | `integrity.server.ts` · `lectureChecks.ts` · `references.ts` · `snapshotFromProblem.ts` · `studentRead.ts` |
| `src/lib/textbook/layout` | `paginate.ts` |
| `src/lib/textbook/publish` | `finalize.ts` · `preflight.ts` · `reserve.ts` |
| `src/lib/textbook/render/blocks` | `front.ts` · `lectureCheck.ts` · `problem.ts` · `shared.ts` |
| `src/lib/textbook/render` | `browser.ts` · `editorialProjection.ts` · `html.ts` · `lectureCheckCss.ts` · `model.ts` · `server.ts` · `solutions.ts` · `solutionsCss.ts` |
| `src/lib/textbook/server` | `editions.ts` · `exchange.ts` · `imports.ts` · `items.ts` · `lectureChecks.ts` · `lectureComparison.ts` · `quickCreate.ts` · `reissue.ts` |
| `src/lib/textbook/server/quickCreate` | `context.ts` · `indexes.ts` · `preview.ts` · `problemStages.ts` |
