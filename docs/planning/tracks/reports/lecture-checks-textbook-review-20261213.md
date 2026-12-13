# 독립 검수 — 강의 확인 문제 2단계 (교재 필수 담기 · H1 조판 · 세 지면 · 발행 대조)

**막을 것 0 · 고칠 것 5 · 병합 가능**

2026-12-13 · 검수자 Claude(Opus 5.5) · 기준 `d2f5686b2` 위의 커밋 안 된 변경 전체(수정 37 · 새 파일 23).
구현 보고 [lecture-checks-textbook-20261213.md](lecture-checks-textbook-20261213.md) · 지시서의 리드 결정 1~7 · 시안 H1 과 대조 사진을 읽었다.
코드는 고치지 않았다. 변이 시험은 백업 복사본으로 되돌렸고, 뒤에 `git diff --stat` 이 변이 전과 같다(37 files, +901 −159).
운영 DB · 유료 API · `.env.local` 은 건드리지 않았다.

스위치가 꺼진 상태로 병합하면 기존 교재의 결과는 달라지지 않는다. 아래 «고칠 것» 가운데 1번은 **스위치를 켜기 전에** 리드가 정해야 한다.

---

## 고칠 것

### 1. 확인 문제 원천이 없는 차시에 게시 강의가 있으면 교재 만들기 전체가 멈춘다 (스위치를 켠 뒤에만)

- `src/lib/textbook/server/lectureChecks.ts:199-231` · `:60-62`
- **근거:** `captureLectures` 는 범위 안의 차시에 `status='published'` 강의가 **하나라도** 있으면 `approvedSource` 를 부른다. 그 차시 코드가 `textbook-manifest.json`(130편)에 없으면 «이 차시의 승인 원천이 없습니다»로 던지고, 일감이 다른 강의만 있으면 «한 편이어야 합니다»로 던진다. `createQuickTextbook` 은 이 오류를 잡지 않으므로 **범위 전체의 교재 만들기가 실패한다.** 시험 `textbookLectureChecks.test.ts:108` 은 «일감이 다른 게시 강의 → 거절»을 의도한 동작으로 잠가 두었다.
- **왜 문제인가:** 리드 결정 1은 «`source_job_id` 가 원천의 등록 일감 ID 와 **같을 때만** 담는다»이다. 일감이 다르거나 원천이 아예 없는 강의는 «연결된 강의»가 아니다. 이런 강의(옛 «오늘의 개념» 이전분 · 130편 밖의 새 강의 · 초등 강의)가 운영에 게시돼 있으면, 스위치를 켜는 순간 그 차시를 포함한 교재를 못 만든다. 계획서 93행(«게시 강의가 있으면 … 다르면 멈춘다»)과 결정 1이 이 경우에서 갈린다.
- **제안:** 리드가 둘 중 하나로 정한다. ⑴ 원천이 매니페스트에 없거나 일감이 맞는 게시 강의가 0편이면 «연결 없음»으로 보고 종전대로 만든다(일감이 맞는 강의가 2편 이상일 때만 멈춤). ⑵ 지금 동작을 유지하되, 스위치를 켜기 전에 운영에서 «게시 강의가 있는데 일감이 원천과 안 맞는 차시 수»를 읽기 전용으로 세어 0인지 확인한다. 어느 쪽이든 시험 108행을 그 결정에 맞춘다.

### 2. 묶음의 **마지막** 문항이 빠지는 경우를 시험이 물지 않는다

- `src/lib/textbook/server/lectureComparison.ts:99-108` · 시험 `src/__tests__/lib/textbookLecturePublish.test.ts:83-107`
- **재현(변이):** `checks.length !== lecture.snapshots.length ||` 를 지워도 관련 시험 6파일 67건이 전부 통과했다.
- **왜 문제인가:** 가운데나 첫 문항이 빠지면 다음 문항의 지문 대조가 따로 잡지만, 마지막 문항이 빠지면 남은 문항이 모두 순서대로 맞으므로 **개수 비교 한 줄만** 막는다. 시험의 «빠짐»은 `ids[1]`(가운데)만 뺀다. «빠짐 0»은 원장님 결정이다.
- **제안:** «빠짐» 경우에 마지막 확인 문항을 빼는 경우를 더한다. 가드 코드는 맞다.

### 3. 같은 일감의 게시 강의가 두 편일 때와 재출제의 새 조건도 시험이 물지 않는다

- `lectureChecks.ts:228` 의 `videos.length !== 1` 을 `< 1` 로 바꿔도 통과(같은 일감 두 편 → 첫 편 자동 선택이 된다. 리드 결정 1이 금지한 것).
- `src/lib/textbook/server/reissue.ts:64` 의 새 절 `s."payload" ? 'lectureCheck' OR` 를 지워도 통과. 시험의 은행 행이 이미 강의 표지를 갖고 있어 옛 조건이 먼저 막는다. 새 절은 «은행 행 표지가 바뀌거나 지워져도 동결본이면 막는다»를 위한 것인데 그 경우가 없다.
- **제안:** 두 경우를 하나씩 더한다(같은 `source_job_id` 로 두 편 게시 → 차시명과 함께 거절, 은행 행의 `external_id`·`family_key` 를 일반 값으로 바꾼 뒤 재출제 → 거절).

### 4. 강의 ID 하나를 제품 코드에 박아 풀이 줄 수를 정한다

- `src/lib/textbook/server/quickCreate/problemStages.ts:175` — `check.lectureId === "m1-8-3-frequency-table" ? 1 : 2`
- **왜 문제인가:** 지면의 세부(풀이 줄 수)가 원천 자료가 아니라 코드의 강의 이름으로 갈린다. 원천의 강의 ID가 바뀌거나 비슷한 짧은 답 강의가 늘면 소리 없이 2줄이 된다. 시안 064쪽에 맞추려는 의도는 이해하지만 «시안에 없는 세부는 추측하지 말고 묻는다»(결정 6)와도 맞닿는다.
- **제안:** 원천 JSON(또는 `answerKind`·답 길이 같은 이미 있는 값)에서 줄 수를 읽는다. 지금 그대로 둘 거면 이 예외를 계획서에 적는다.

### 5. 원천 바이트 지문이 Windows 작업본에서 깨질 수 있고, 되돌림의 하한이 커밋으로 적혀 있지 않다

- `scripts/lecture-pilot/checks/*.json` 은 `.gitattributes` 에 없다. 서버는 파일 전체 바이트의 sha256을 매니페스트와 견준다(`lectureChecks.ts:66`). `core.autocrlf=true` 인 Windows 작업본에서는 줄 끝이 바뀌어 «원천 파일이 없거나 검수한 판과 다릅니다»가 난다. 운영(Linux)에는 영향이 없다. 이 저장소에는 Windows 작업본 기록이 있고, 같은 이유로 `eol=lf` 를 둔 파일이 이미 있다. → `scripts/lecture-pilot/checks/*.json -text` 와 `reviews-20261213.json` 을 더하기를 권한다.
- 보고서 «배포 순서 3»은 «한 번이라도 선택 칸을 저장한 뒤에는 이 칸을 읽을 수 있는 판을 유지한다»라고 바르게 적었다. 다만 CLAUDE.md 의 다른 기능처럼 **병합 커밋 해시를 «되돌림의 하한»으로** 박아 두지 않았다. 옛 판은 `strictObject` 라 `payload.lectureCheck`·`lectureChecks` 를 만나면 교재 열기 · 학생 QR 읽기가 실패한다. 리드가 병합 뒤 그 커밋을 인수인계 문서와 CLAUDE.md 에 적기를 권한다.

---

## 확인했는데 문제 없던 것

1. **스위치 꺼짐에서 아무것도 안 바뀐다.** `quickCreateLectures` 는 `=== "on"` 일 때만 읽고, 아니면 빈 Map 을 준다. 빈 Map 이면 `placeLectureChecks` 가 바로 돌아가 목차의 `lectureChecks` 를 만들지 않는다(`??=` 에 닿지 않는다). `assembleExchange`·`saveStructure`·가져오기는 칸이 있을 때만 싣는다. `captureProblemSnapshot` 은 세 번째 인자가 없으면 payload 에 키를 넣지 않는다 → `contentHash`·`canonical.ts` 지문 그대로(`canonical.ts` 는 바뀌지 않았다). `inspectLectures` 는 강의 칸도 강의 표지 확정본도 없으면 DB 를 읽지 않고 빈 결과를 준다. 조판 쪽 변경(`paginate.ts`·`html.ts` 측정 탐침·`editorialProjection.ts`·`qrHtml`)은 모두 `lectureCheck`/`afterLecture` 가 있을 때만 갈린다. 변이 «스위치를 늘 켬»은 2건 실패로 잡혔다.
2. **읽는 판 먼저 배포.** 읽는 쪽(교환 계약의 선택 칸 · 렌더 · 학생 읽기 · 발행 대조)은 스위치 없이 늘 켜져 있고, 쓰기만 스위치 뒤다. 한 번의 병합으로 «읽는 판 → 나중에 쓰기» 순서가 선다. 하한 표기는 «고칠 것 5».
3. **운영 함수에 원천이 실린다.** `outputFileTracingIncludes["/api/textbook/**"]` 는 이미 `shared-figures.manifest.json` 을 운영에 실어 온 그 열쇠다. 읽는 방식(`join(/* turbopackIgnore */ process.cwd(), …)`)도 `figureBytes.ts`·`sharedFigureManifest.ts` 와 같다. 원천을 읽는 함수(`createQuickTextbook` · 미리보기 · 가져오기 · 사전 검사 · 예약 · 확정 · 발행 단계)를 부르는 라우트는 모두 `src/app/api/textbook/` 아래다(`quick-create`, `quick-create/preview`, `imports`, `editions/[editionId]/publish/{preflight,reserve,finalize,steps/next,…}`). `.vercelignore` 는 `scripts/` 를 빼지 않는다. 원천 JSON 은 추적 파일(`git ls-files` 174개)이다. 서버 전용 모듈(`server/lectureChecks.ts`·`lectureComparison.ts`)은 `server-only` 이고 `.tsx`·`client.ts` 에서 불리지 않는다. 브라우저 미리보기로 가는 `lib/textbook/lectureChecks.ts` 와 계약은 `fs` 의존이 없다. 실제 `.nft.json` 은 빌드를 안 돌려 보지 못했다 — 미리보기 배포에서 `route.js.nft.json` 에 130개 + 승인 기록 1개가 있는지 보기를 권한다.
4. **동시성 · 거래.** 초안 만들기는 거래 안에서 `FOR SHARE OF l, u`(게시 강의 · 차시)와 은행 행 `FOR SHARE` 로 읽고, 저장 직후 같은 거래에서 다시 조립해 `compareLectures` 로 대조한다. 예약은 `collectPreflight(…, lock=true)`, 확정은 거래 안에서 다시 잠그고 대조한다. 확인 문제 payload 의 `video.videoUrl` 이 `contentHash` 에 들어가므로, 예약과 확정 사이에 주소가 바뀌면 확정이 막힌다. 변이 «확정의 대조 결과를 버림»은 시험 1건이 잡았다(«조판 사이에 게시 영상 주소가 바뀌면…»). 새 은행 행이 동시에 들어오는 «유령 행»은 `FOR SHARE` 로 막히지 않지만, 확정 때 개수 대조가 다시 잡는다.
5. **학생 노출.** `readStudentQr` 는 확인 문제면 `available=false` 로 답 · 풀이를 내지 않는다(`assigned` 여도). 변이로 지우면 1건 실패. 응답은 필드를 골라 만들고 `payload.lectureCheck`(답 그림 대체 글 · 자산 ID)를 통째로 내지 않는다. 학생 자산 경로(`qrTargetReferencesAsset`)는 `payload.figures` 만 허용하고 답 그림 · 겹침층은 `lectureCheck` 안에만 있다. 학생용 렌더는 `studentRenderAssets` 로 답 지문과 같은 바이트를 다른 이름으로 걸어도 빼고(변이로 지우면 1건 실패), `projectLecture` 는 학생 지면에 `answerFigures`·`teacherOverlay` 를 넘기지 않는다. 별책은 강의 QR 0(`variant === "answers"` 에서 뺌).
6. **일반 출제 제외는 1단계 그대로.** `NON_LECTURE_PROBLEM_SQL`·`nonLectureProblemWhere`·`problemIneligibleReason` 은 바뀌지 않았다. 새 전용 조회(`captureLectures`)는 `problem` 을 강의 표지로 직접 읽을 뿐 일반 후보 조회에 예외를 더하지 않는다. 담기 · 다시 고정(`recaptured`) · 연결(`linkItem`) · 교재→시험지(`prepareCapture`)는 모두 자격 검사에서 강의 행을 거른다. `loadFrozenSources` 는 강의 확정본을 빼고, 빠진 항목은 오류가 아니라 «제외»로 처리된다. `reissue.ts` 는 강의 확정본을 «강의»로 표시해 막는다(시험 있음 · 새 절은 «고칠 것 3»).
7. **조판.** 쪽 넘김은 확인 문제 사이에서만, «계속» 머리 높이를 따로 잰 값(`continuedHeightMm`, 없으면 `MISSING_MEASUREMENT` 로 실패)으로 한다. 공통 자료는 «그 자료를 처음 쓰는 문항» 또는 «계속 쪽의 첫 문항»에서만 찍혀 한 쪽에 한 번이다. 대조 사진 `중1-도수분포표.jpg` 를 직접 열어 학생용 · 교사용 3쪽에서 «계속» 아래 같은 표 한 번 · 2번 · 3번 순서, 교사용 벽돌색 답, 별책 QR 없음을 확인했다(원장님 12-13 결정대로 064쪽 안내 줄은 없음). 표시 번호 없는 문항은 `tb-lecture-single` 로 번호를 찍지 않는다. 일반 문항은 «일반 문항» 소제목 아래 자기 번호를 쓴다. 상자 QR 하나 · 같은 영상의 개념 QR 거둠은 변이(개념 거둠 끄기)로 1건 실패가 났다.
8. **목차 기대값 보존.** 옛 편집기가 `lectureChecks` 없이 목차를 저장해도 `saveStructure` 가 보존하고, 강의가 있는 단원을 빼면 거절한다. 변이로 보존을 끄면 2건 실패. 새 판 만들기(`createEdition`)는 목차를 통째로 복사한다(시험 있음). 가져오기에서 승인 판 대조를 끄면 1건 실패.
9. **DB 무변경.** `prisma/` · 마이그레이션 변경 없음. 기존 `textbook_problem_snapshot.payload` · `textbook_asset`(`figure`) · 발행 기록 `validation-json` 에만 담는다.
10. **적재기 변경은 같은 값을 낸다.** `projection.ts` 의 `sha256` 을 `shared-figures.mjs` 에서 `createHash` 로 바꿨는데, 둘 다 `createHash("sha256").update(x).digest("hex")` 라 값이 같다. 열 목록 · `parseReviews` 는 옮기기만 했다.

---

## 돌린 시험

`npx prisma generate` 뒤, `PYTHON_BIN=/opt/homebrew/bin/python3`, `--maxWorkers=2`.

| 무엇 | 결과 |
| --- | --- |
| 구현 보고의 «일반·격리 시험 목록» 37파일(보고서에서 그대로 뽑음) | **37파일 674 통과 · 1 건너뜀 · 실패 0** (보고와 같음) |
| 조판 시험 8파일(크롬 · PDF) | 돌리지 않았다 — 대조 사진 한 장을 직접 열어 보는 것으로 갈음 |

변이 시험(관련 6~7파일, 바꾼 뒤 원래대로 되돌림):

| 변이 | 결과 |
| --- | --- |
| 스위치를 늘 켬 (`=== "on"` → 늘 참) | 2건 실패 — 문다 |
| 학생 응답에서 확인 문제의 답 숨김 제거 | 1건 실패 — 문다 |
| 학생 렌더의 답 지문 자산 거름 제거 | 1건 실패 — 문다 |
| 확정 직전 강의 대조 결과 무시 | 1건 실패 — 문다 |
| 같은 영상의 개념 QR 거둠 끄기 | 1건 실패 — 문다 |
| 가져오기의 승인 판 대조 무시 | 1건 실패 — 문다 |
| 목차 기대값 보존 끄기 | 2건 실패 — 문다 |
| 확인 문제 개수 비교 제거 | **전부 통과 — 못 문다**(고칠 것 2) |
| 같은 일감 게시 강의 «정확히 한 편» → «한 편 이상» | **전부 통과 — 못 문다**(고칠 것 3) |
| 재출제의 새 동결본 절 제거 | **전부 통과 — 못 문다**(고칠 것 3) |

---

## 재확인 (2026-12-13 · 반영분)

**재확인 · 막을 것 0 · 고칠 것 0 · 병합 가능**

리드의 반영 지시(`fix-lecture-checks-textbook.md` 1~5)대로 구현자가 고친 부분만 다시 읽고 시험을 돌렸다. 같은 규칙을 지켰다. 코드를 고치지 않았고, 커밋하지 않았고, 운영 DB에 붙지 않았다. 변이는 백업 복사본으로 되돌렸고, 뒤에 `git diff --stat` 이 변이 전과 같다(41 files, +942 −163).

### 앞 회차 기록의 정정

앞 회차 변이 표는 시험 파일 목록을 `echo … | tr ' ' '\0'` 로 넘겼다. 끝의 줄바꿈이 마지막 파일 이름에 붙어 **목록의 마지막 파일 하나가 돌지 않았다**(`lectureCheckExclusion.test.ts`, 둘째 묶음은 `textbookIntegrity.test.ts`). 「문다」로 적은 변이는 다른 파일이 실패해서 나온 것이라 결론은 그대로다. 「못 문다」 셋은 이번 회차에서 목록 문제 없이 다시 걸었다(아래).

### 다섯 항목

| # | 반영 | 확인 |
| --- | --- | --- |
| ① 연결 판정 | `captureLectures`(`server/lectureChecks.ts`)는 차시 코드가 매니페스트에 없는 게시 강의를 건너뛴다. 일감이 맞는 강의가 0편이면 `lectureJobWarning` 한 줄만 남기고 상자를 담지 않는다. 2편 이상이면 차시명과 함께 멈춘다. 독립 승인은 일감이 맞는 차시에만 요구한다. | 시험 넷이 새로 섰다: 게시 안 된 강의만 있음 → 경고·상자 없음 / 130편 밖의 초등 차시 → 일반 문항만·경고 없음 / 일감이 다른 강의만 있음 → 미리보기·초안에 경고 한 줄 / 한 범위에서 일감이 빈 차시만 경고. 변이 «매니페스트 밖 건너뛰기 제거», «경고 줄 제거»가 각각 1건, 2건 실패로 잡혔다. 스위치가 꺼져 있으면 `quickCreateLectures` 가 빈 경고 배열을 주고 `captureLectures` 를 부르지 않는다(기존 `warnings` 지역 배열을 그 배열로 바꿨을 뿐이라 응답 꼴은 같다). |
| ② 마지막 문항 빠짐 | `textbookLecturePublish.test.ts` «확정본 오류가 있으면 … · 마지막 빠짐» | 개수 비교 제거 변이 → **1건 실패, 문다** |
| ③ 같은 일감 두 편 · 재출제 새 절 | «같은 등록 일감의 게시 강의가 두 편이면 차시명과 함께 거절한다», «은행의 외부 식별자와 문항류를 일반 값으로 바꿔도 … 재출제하지 못한다» | `!== 1` → `< 1` 변이 → **1건 실패**, `payload ? 'lectureCheck'` 절 제거 변이 → **1건 실패**. 둘 다 문다. 두 편 시험은 PGlite 질의 결과의 일감을 시험 안에서 바꿔 끼우는 방식이다. DB 에 두 행을 실제로 넣는 것은 아니지만 판정 코드는 그대로 지난다. |
| ④ 풀이 줄 수 | 강의 ID 박기를 걷고 `scripts/import/lectureChecks/textbook-layout.json`(`{"m1-8-3-frequency-table": 1}`)을 정적으로 불러 쓴다. 표에 없으면 2줄이다. 원천 JSON 은 바뀌지 않아 수록 판 해시가 그대로다. 계획서 95행에 «시안 064쪽에 맞춘 배치 자료이고 원천 판 밖»이라고 적었다. | 시험이 표의 키가 모두 매니페스트의 강의 ID 인지, 값이 양의 정수인지, 도수분포표 1줄과 좌표 2줄이 지면 배치에 나오는지 본다. 기본값 고정 변이(`?? 2` → 늘 2) → 1건 실패, 문다. |
| ⑤ 줄바꿈 | `.gitattributes` 에 원천 `*.json` · 승인 기록 · 매니페스트 · 배치 자료를 `-text` 로 더했다. | `git check-attr` 로 원천과 배치 자료 모두 `text: unset`. `git diff -- scripts/lecture-pilot` 0. 매니페스트 130편의 sha256을 작업본 바이트로 다시 계산해 불일치 0. |

### 새로 생긴 것

- **구성 확인 화면의 안내 한 줄**(`src/components/textbook/QuickCreateReview.tsx:604-611`)은 리드 지시대로 «기존 경고 자리»에 섰다. 이미 있는 `styles.notice` 칸(`role="status"`)을 그대로 쓰고, 새 꼴이나 단추는 없다. 문구는 사무적이고 느낌표·이모지가 없다. 클라이언트가 불러오는 `lectureJobWarning` 은 `src/lib/textbook/lectureChecks.ts` 에 있고, 그 파일에는 서버 전용 의존이 없다. 화면 시험(`TextbookQuickCreateReview.test.tsx`)은 경고를 한 번만 보이는지, 초안 담기를 막지 않는지, 다른 카드로 넘기면 사라지는지 본다. `docs/design/workspace-ui-rules-20261008.md` 에도 한 줄을 적었다.
- **참고(고칠 것 아님):** 매니페스트에 있는 차시라면, 일감이 다른 게시 강의만 있어도 일감을 알기 위해 원천을 먼저 읽는다(`readSource`). 그래서 원천 파일이 깨져 있으면 «연결 없음»이 아니라 차시명과 함께 멈춘다. 원천 무결성 쪽으로 기우는 동작이고, 원천은 저장소에 고정돼 있으며 ⑤로 줄바꿈도 막았으니 그대로 둬도 된다.

### 돌린 것

| 무엇 | 결과 |
| --- | --- |
| 구현 보고의 일반·격리 37파일 + `TextbookQuickCreateReview.test.tsx` | **38파일 693 통과 · 1 건너뜀 · 실패 0** |
| `textbookLectureChecks.test.ts` + `textbookLecturePublish.test.ts` 기준 | 32 통과 |
| 변이 여섯(개수 비교 · 한 편 · 재출제 절 · 경고 줄 · 줄 수 기본값 · 매니페스트 밖 건너뛰기) | **6/6 실패로 잡힘**, 전부 되돌림 확인 |
| `npm run type-check` | 종료 0 |
| 바뀐·새 `.ts/.tsx/.mjs` 52파일 `npx eslint` | 종료 0 |
| `npm run lint:affordance` · `git diff --check` | 종료 0 |

조판 시험 8파일(크롬·PDF)은 이번에도 돌리지 않았다. 반영분은 조판 코드를 건드리지 않았다(줄 수 출처만 바뀌었고 값은 같다).
