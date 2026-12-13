- **된 것** · 130편 400문항과 도구를 복사했다. 격리 DB에서 전수 적재·되읽기·재실행과 일반 출제 제외를 확인했다. 새 DB 열·제약은 필요 없다.
- **멈춘 것** · 원천 130편 모두 승인 기록이 비어 있고 보기 SVG 6장은 운영 목록에 없다. 공유·운영 DB 접속과 그림 업로드는 하지 않았다.
- **리드가 할 것** · 실제 검수자와 검수한 수록 판을 대조하고 보기 6장의 운영 목록·영수증을 갱신한다. 제외 코드 반영 뒤 대상 DB에서 드라이런과 적용을 진행한다.

# 강의 확인 문제은행 적재와 일반 출제 제외 · 2026-12-13

[원장님 결정과 저장 계획](../../lecture-checks-textbook-20261213.md) · [적재기](../../../../scripts/import/lectureChecks/load.ts) · [전수 시험](../../../../src/__tests__/unit/lectureChecksLoad.test.ts)

## 원천과 판정

- 강의 워크트리 `at-lec`의 `8e6c62682`에서 확인 문제 130편, `_scope` 44개, 정본 강의 130편, 꺼내기·보충 대조 도구와 시험 및 실행 의존 파일 7개를 가져왔다. 311개 파일의 Git 블롭을 대조해 변경 0개, 확인 문제 디렉터리의 누락 0개를 확인했다. 정본 재추출과 그림 재생성도 130편 모두 일치했다.
- 중1 152문항, 중2 177문항, 중3 71문항이다. 차시 코드 130개가 각각 학년·대단원·차시명과 일치했다. 표시 번호가 없는 단독 문항 5개는 원본 표시를 유지하고 은행에는 순번 1을 넣는다.
- 독립 검수 수정은 `41d47de46`과 `8e6c62682`에 반영됐다. 원천의 `review.status`는 모두 `needs-independent-review`이고 `reviewedBy`와 `reviewedEditionRevision`은 모두 `null`이다. 원천에 임의로 승인자를 쓰지 않았다. 원천 그대로 드라이런은 가능하며 실제 적용은 막힌다. 아래 PGlite 성공 시험에서는 **메모리 안에서만** 같은 판의 시험용 검수 기록을 사용했다.

## 확정본에 담을 네 가지

| 항목 | 이번 단계의 은행 행과 원천 | 다음 단계에서 확정할 자리 |
| --- | --- | --- |
| 공통 표와 문항별 참조 | `problem.content`에 해당 문항의 지시·자료·제목·표를 펼친다. 공통 자료 28건에 대해 72문항이 75번 참조한다. 두 표의 칸 순서와 이상·미만 윗첨자를 유지한다. | `textbook_problem_snapshot.payload.lectureCheck`에 원천 판·순번과 `sharedMaterialIds`, 자료별 ID·정규 JSON 지문·대상 범위·제목·셀 순서·병합·첨자를 고정한다. 같은 표는 필요한 쪽마다 한 번 그린다. |
| 그림 폭과 대체 글 | 인라인 한 장은 `figure_svg`, 추가 그림은 `figure_urls`와 같은 순서의 `figure_dims`·`figure_source_mm`·`choice_figure_index`를 쓴다. 인라인 폭과 대체 글은 원천 그림 지문으로 찾는다. | 기존 `payload.figures[].sourceWidthMm`·`altText`에 넣는다. 좌표평면 56 mm와 닮음 도식 53 mm를 기존 계약으로 검증했다. 현재 인라인 변환기가 주는 두 `null`을 해시 계산 전에 채운다. |
| 학생·별책·교사용 그림 | 학생 그림만 은행 그림 칸으로 보낸다. 별책 답 그림 2장과 교사용 겹침층 1장은 비공개 원천에서만 대조한다. | 학생용은 `payload.figures`, 답 그림과 겹침층은 `payload.lectureCheck` 아래 별도 ID·지문 참조로 묶는다. `textbook_blob`·`textbook_asset`·`textbook_edition_asset`에 보존하며 학생 자산 허용 목록과 분리한다. |
| 별책 배치와 답 종류 | `problem.answer`에는 짧은 답, `solution`에는 풀이를 저장한다. 두 단 389건·전폭 11건, 글 답 398건·그림 답 2건이다. | `payload.lectureCheck.solutionLayout`·`answerKind`를 고정한다. 그림 답은 빠른 정답과 완성 자산을 연결한다. 본지의 단 너비는 따로 둔다. |

`prisma/schema.prisma`와 `20261003120000_textbook_studio`의 객체 검사·자산 형식·불변 트리거를 확인했다. `20260824223000_register_quarantined_problem_corpus`의 격리 목록에는 새 전용 행이 포함되지 않는다. `textbookExchange.contract.ts`의 엄격한 문항 계약은 현재 `lectureCheck`를 거부한다. 다음 단계는 기존 확정본을 유지하면서 교환·자산 참조·학생 응답을 읽는 쪽부터 확장해야 한다. 이번에는 교환 계약과 DB를 바꾸지 않았다.

## 격리 DB 전수 결과

저장소의 Prisma 마이그레이션 전체와 기존 `supabase/migrations/20261018063016_question_group_identity.sql`을 PGlite에 적용했다. 제품과 같은 SQL을 실행하고, 임시 경로에서 보기 6장의 목록·영수증 검사를 거쳤다.

| 실행 | 편 | 문항 | 서로 다른 그림 | 신규 대상 | 삽입 | 건너뜀 | 되읽기 | 멈춤 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 원천 그대로 드라이런 | 130 | 400 | 39 | 400 | 0 | 0 | 0 | 0 |
| 격리 승인 자료로 드라이런 | 130 | 400 | 39 | 400 | 0 | 0 | 0 | 0 |
| 격리 적용 | 130 | 400 | 39 | 400 | 400 | 0 | 400 | 0 |
| 같은 판 재적용 | 130 | 400 | 39 | 0 | 0 | 400 | 400 | 0 |
| 적용 뒤 드라이런 | 130 | 400 | 39 | 0 | 0 | 400 | 400 | 0 |

- 그림 39장은 학생용 36장, 별책 2장, 교사용 1장이다. 공통 그림 3장이 각각 세 문항에 쓰여 학생용 참조는 인라인 36건과 공개 보기 6건이다. 공개 보기 6장의 합은 11,358바이트다. 임시 폴더에서 첫 준비 6개, 재준비 0개였다.
- `external_id`는 `lecture:<강의 ID>:<순번>:<수록 판 해시 앞 24자>`, `family_key`는 같은 형식의 전체 64자 해시를 쓴다. 행은 `manual`, `private`, `direct_use_allowed=false`, `review_status=approved`, `solution_source=original`이다. 적재기는 새 행만 삽입한다. 재실행 전후 행 ID·문항 코드·시각을 포함한 전 행이 일치했다.
- 은행에서 되읽은 경로·순번을 검증된 원천 목록에서 찾아 판 지문과 파일 바이트를 다시 대조한다. 발문·보기·공통 자료·답·풀이·그림과 연결 순서를 확인했다. 위치 토큰 3곳은 선언된 앞·다음 표현으로 풀었다. 앞 문항의 보기를 참조한 1건은 보기를 복사하고 본문에 보기가 있는 1건은 중복하지 않았다. 그림 보기 2문항은 칠판의 ㄱ·ㄴ·ㄷ 순서를 함께 적고 은행 파서의 ①~③과 연결했다.
- 별도로 승인 누락·빈 검수자·다른 판·중복 승인, 원천 변조, 차시명 변경, 같은 키의 다른 판·본문·답·풀이·보기 그림 순서, 다른 SVG와 영수증을 검사했다. 발행 판 참조가 있는 행도 덮어쓰지 않았다. 삽입 직후 그림을 바꾼 시험에서는 한 번의 중지로 400건 모두 취소됐다.

## 일반 출제 제외 시험

먼저 실패를 확인한 뒤 코드를 고쳤다. 최초 API 시험은 15개 중 11개, 원고·재출제는 6개 중 3개가 실패했다. 적재 시험은 구현 파일이 없어 실패했다. 이후 목록과 인쇄 전 재검증에서도 공용으로 풀린 세 사례가 추가로 재현돼 함께 고쳤다.

| 시험 파일 | 실제 진입점과 확인 결과 |
| --- | --- |
| `src/__tests__/api/lectureCheckExclusion.test.ts` | 일반 후보와 개수, 일일·확인 `POST /api/tests/generate`, 일반·검수 상태별 은행 목록과 상세, 인쇄 전 `checkBankProblems`. 일반 1개만 있는 차시에서 2개 요청은 가용 1개로 거절하고 1개 요청은 그 문항만 저장했다. |
| 같은 파일 | `POST /api/basket`과 기존 바구니의 `/api/basket/test`, 이전 시험지 초안의 `/api/exam-publications`, `/api/tests/[id]/retry`를 거절했다. 복습 후보에서도 해당 행을 제외했다. |
| 같은 파일 | 변형 미리보기와 채택은 요청한 문항·대표·부모 출처를 확인한다. 비공개 원본, 공용으로 잘못 풀린 원본, 문항류를 물려받은 변형, 문항류가 달라도 부모가 강의인 변형을 모두 호출·저장 전에 거절했다. 일반 잠금 문항은 기존대로 변형할 수 있다. 외부 생성 호출은 시험 대역을 썼다. |
| `src/__tests__/lib/textbookFrozenSources.test.ts` | 일반 교재 후보·직접 담기, 원고 `recaptureItem`, 가져온 원고 `linkItem`, 발행본 `reissueTest`, 기존 시험지 확정본을 통한 재담기에서 원본·변형 모두 제외했다. |
| `src/__tests__/unit/lectureChecksLoad.test.ts` | 적재 후 문제은행 조건 SQL과 `scopedUnits`·`createQuickTextbook`을 실행했다. 일반 문항 1개, 강의 전용과 그 변형을 섞어 3개를 요청했을 때 확정본은 일반 문항 1개였다. |

## 실행 확인

- `PYTHON_BIN=/opt/homebrew/bin/python3 node scripts/lecture-pilot/extract-checks.mjs --check`는 130편 모두 통과했다. 추출·구조·보충 대조, 그림 배포와 저장소 도구의 Node 시험은 65개 모두 통과했다. macOS 임시 경로의 심볼릭 링크 검사를 위해 실제 경로를 사용했다.
- 관련 Vitest 47개 파일에서 746개 통과, 3개 조건부 생략이다. 생략된 시험은 기존 PDF 실물 출력 두 건과 미리보기 덤프 한 건이다. 파일 목록은 널 문자로 분리해 `xargs -0 npx vitest run --maxWorkers=2`로 실행했다.
- 추가로 실행한 `src/__tests__/unit/problemActualFormatReader.test.ts`의 4개 중 3개 통과, **기존 형식 판정기 버전 지문 1개 실패**다. `formatRuleVersion()`이 읽는 의존 파일 15개를 기준 커밋 `cef50b244`과 작업본에서 각각 계산해 두 쪽 모두 `c4bd8943…`임을 확인했다. 선언된 `ACTUAL_FORMAT_VERSION`은 `0abe8076…`이다. 관련 파일의 변경은 0개이며, 버전과 DB 갱신은 이번 작업에서 제외했다.
- `npm run type-check`와 `git diff --check`가 통과했다. 변경한 TS·JS·MJS 43개 파일의 `npx eslint`는 오류 0개, 경고 6개다. 원본 그대로 복사한 `extract-checks.mjs` 4개·`player/player.js` 1개와 기존 `quickCreate.ts`의 `_retired` 1개다.
- DB 연결 정보 없이 CLI를 실행했다. 기본은 원천만 드라이런했고, 적용 허용값이 없을 때와 허용값만 있고 승인이 없을 때 각각 DB 연결 전 중지했다. 공유 DB·운영 DB·유료 API·개발 서버를 사용하지 않았다. 작업 브랜치의 커밋과 푸시도 하지 않았다.

## 리드의 실행 순서

1. 원천에 승인이 없는 편은 별도 JSON 배열에 `lectureId`, `status`(`approved`), 실제 `reviewedBy`, 실제 검수한 `reviewedEditionRevision`(수록 판 해시 전체 64자)을 기록한다. `--reviews`는 이 파일의 경로다. 중복 ID·다른 판·빈 검수자·원천 승인과의 충돌은 거절한다. 시험용 검수 기록은 운영에 쓰지 않는다.
2. `PYTHON_BIN=/opt/homebrew/bin/python3`를 지정하고 아래 첫 명령으로 학생 보기 파일만 준비한다. `public/figures-svg/lecture-checks/`에 해시 이름의 SVG 6장이 생긴다. DB 연결이나 업로드는 하지 않는다.
3. [기존 운영 그림 절차](../../../../scripts/storage/README.md)에 따라 그림을 추적하고 깨끗한 커밋에서 전체 목록을 다시 만든다. 운영 버킷 `todays-math-shared-figures`에 올리고 공개 바이트를 검증해 발급받은 영수증과 목록을 `src/config/shared-figures.receipt.json`·`shared-figures.manifest.json`에 함께 반영한다. 이번 작업본의 공개 경로와 운영 목록·영수증은 변경하지 않았다.
4. 일반 출제 제외 코드 반영 후, 리드가 확인한 대상 DB의 연결 정보를 실행 환경에 지정한다. 아래 두 번째 명령으로 차시와 기존 행을 대조한 뒤 세 번째 명령으로 적재한다. 같은 판으로 다시 드라이런해 신규 0건, 건너뜀과 되읽기 각 400건을 확인한다.

```sh
export PYTHON_BIN=/opt/homebrew/bin/python3
ALLOW_SHARED_IMPORT=1 npx tsx scripts/import/lectureChecks/load.ts --reviews "$REVIEW_FILE" --prepare-figures --apply
# 그림 업로드와 목록·영수증 검증, 제외 코드 배포 뒤 대상 DB에서 실행한다.
npx tsx scripts/import/lectureChecks/load.ts --reviews "$REVIEW_FILE"
ALLOW_SHARED_IMPORT=1 npx tsx scripts/import/lectureChecks/load.ts --reviews "$REVIEW_FILE" --apply
```

교재 필수 담기, H1 조판, 세 지면·발행 대조와 개발 화면 등록은 다음 단계다. 일반 문항 목표 수에 확인 문제 수를 더하는 규칙도 그 단계에서 적용한다.
