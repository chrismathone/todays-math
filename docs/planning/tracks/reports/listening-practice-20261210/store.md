# 듣기평가 연습 — 세트 저장소 · 음원 길 · 그림 길 · 싣기 도구 (D-166)

갈래 `listen-store` · 가지 `chrismathone/listen-store`(`chrismathone/listen-feature` c9042aba0 위) · 2026-12-11.
화면은 만지지 않았다(다른 갈래). 🔴 표는 **미적용 초안**이고, 싣기 도구의 `--apply` 는 돌리지 않았다 — 공유 DB · 운영 저장소에는
읽기도 쓰기도 하지 않았다. 원본 대본 · 발문 · 보기 글은 코드 · 시험 · 이 문서 어디에도 없다(시험의 글은 지어낸 것).

> **2차(같은 날 오후) — 리드의 §9 결정(원장님 «추천으로 진행» 위임)과 §8 나눔을 반영했다.** 사람 확인이 남은 회차는 싣지 않는다(§3.5) ·
> 실전 «한 번»은 이 수준 그대로(feature.md §8.2 에 한계 한 줄) · **교사 미리 듣기 길을 더했다(§4.1)** · §8 · §9 는 결정과 맡은 곳으로 고쳐 적었다.

## 0. 한 줄

연습 서비스의 세트 목록이 503 이던 자리(`unavailablePracticeCatalog`)를 **표에서 읽는 운영 목록**으로 바꿨고, 학생이 회차 음원 · 실전
문항 구간 · 그림을 받을 길을 기존 듣기 음원 자산 위에 냈으며, 폴더 하나를 계획 → 싣기로 넣는 도구를 만들었다. 표가 없으면 지금처럼 503 이다.

## 1. 만든 것

| 파일 | 하는 일 |
|---|---|
| `prisma/drafts/listening-practice-set-tables.sql` | 표 초안 셋 — 세트 · 판 · 그림(§2). 미적용 |
| `src/lib/english/listening/practice/setStore.ts` | 운영 `PracticeCatalog`(`createStoredPracticeCatalog` — 지금 판 · 옛 판 · 원본 스위치 · 판 기억) · 판 넣기(`putPracticeSetVersion`) · 그림 넣기/읽기 · 내용 지문 |
| `src/lib/english/listening/practice/mediaMap.ts` | 판의 `media` 칸 꼴(음원 자산 · 실전 구간 · 그림 지문) · 실전 구간을 MP3 프레임 경계로 재는 함수 · PNG 크기 읽기 |
| `src/lib/english/listening/practice/media.ts` | 학생 음원 · 그림 판정(§4) — 회차 음원 전체 · 실전 지금 문항 구간 · 그림. 교사 미리 듣기(§4.1 — `preview*`) |
| `src/lib/english/listening/practice/mediaHttp.ts` · `mediaPaths.ts` | 경로 나누기(학생 · 교사) · 화면이 쓸 주소 함수 `practiceMediaPaths` · `practicePreviewPaths`(아무것도 import 하지 않아 화면이 불러도 된다) |
| `src/lib/english/listening/practice/media.server.ts` | 운영 연결 — 기존 `createListeningMediaService` + 비공개 Storage. 허락은 «운반 세트의 이 자산 하나»뿐 · 교사 판정은 기존 `prismaPracticeAccess.teacher` |
| `src/app/api/english/learn/listening/practice/media/[...path]/route.ts` | 학생 라우트(GET · HEAD) — 영어 울타리 안 · `withErrorLog` |
| `src/app/api/english/listening/practice/preview/[...path]/route.ts` | 교사 미리 듣기 라우트(GET · HEAD · 2차) — `auth()` · `withErrorLog`. 옆 `practice/[[...path]]` 보다 정적 자리가 먼저 |
| `src/lib/accountRouteAccess.ts` | 교사 관문에 한 규칙(2차) — 미리 듣기 넷은 영어듣기 메뉴 · 읽기만 |
| `src/lib/english/listening/practice/setImport.ts` · `.server.ts` | 싣기의 속(계획 · 쓰기) · 운영 자리(운반 세트 · 음원 자산 올리기 — 32MB 넘으면 조각) |
| `scripts/listening-practice/load-practice-sets.mts` | CLI — 기본은 계획만 · `--against-db` 는 읽기만 · `--apply --owner <id>` 만 쓴다 |
| `src/lib/studentRouteAccess.ts` | 학생 관문에 세 줄(회차 음원 · 실전 구간 · 그림 `/**`) |
| `runtime.server.ts` | 한 줄 바꿈 — `catalog: unavailablePracticeCatalog` → 표 목록(`practiceCatalog` 를 내보낸다) |

시험: `listeningPracticeSetStore.test.ts`(11) · `listeningPracticeSetImport.test.ts`(9) · `listeningPracticeMedia.test.ts`(12 — 2차에 교사 4) — 새로 32건.
관문 시험 둘(`studentRouteAccess` · `listeningPracticeRouteAccess`)에 새 줄(2차에 교사 미리 듣기 줄) · 영어 울타리 허용 목록에 초안 SQL 한 줄(§5).

## 2. 표 초안

`prisma/drafts/listening-practice-set-tables.sql` — 숙제 · 판 · 실전 초안(`listening-practice-tables.sql`)과 같은 결(원시 SQL · 모든 매개변수에 형).
두 초안 사이에 FK 는 없다. 적용 차례는 이 파일을 먼저 적는다.

- `english_listening_practice_set` — 세트 한 벌. `id`(= 계약의 setId) · 학년 · 해 · 회 · 난이도(`kind`) · 원본/변형(`origin`) · 지금 판 · 만든 때 · 바꾼 때.
  회차 · 난이도마다 세트는 하나(유일 색인) — 같은 회차를 다른 setId 로 들이면 거절된다.
- `english_listening_practice_set_version` — 판. 문서(자리표를 실제 자산 ID 로 바꾼 계약 세트) · 승인 기록(D-166 — 문서 안의 것과 같아야 한다 · CHECK) ·
  매체 지도(`media`) · 내용 지문(sha256) · 들인 출처(폴더 이름 · 원본 음원 sha256 · 사람 확인 남은 수 — 글 없음) · 들인 때 · 들인 사람.
  세트의 «지금 판»은 이 표를 가리키는 FK 로, 거래 끝에 잰다(세트 줄과 첫 판을 한 거래에서 넣는다).
- `english_listening_practice_image` — 그림. 지문(sha256)이 열쇠 · PNG 만 · 2MB 이하 · `CHECK (sha256 = encode(sha256(bytes),'hex'))`.
- 세 표 모두 RLS 를 켜고 anon · authenticated 권한을 걷는다(기존 듣기 표와 같은 처리 — Supabase 공개 키로 읽히지 않게).

**판** — 같은 setId 를 다시 들이면 **지금 판**의 내용 지문과만 견준다. 같으면 아무것도 쓰지 않고(«그대로»), 다르면 판을 하나 올리고
옛 판은 남긴다. 되돌린 내용(판 1 → 판 2 → 판 1 의 글)도 새 판(판 3)이다. 내용 지문 = 자리표 그대로의 세트 + 재생 음원 sha256 + 그림 sha256 의
정렬된 JSON — 자산 ID(올릴 때 정해지는 값)를 넣지 않아 같은 폴더면 같은 지문이다.

## 3. 고른 것과 까닭

### 3.1 음원 — 기존 음원 자산 · 숨긴 운반 세트

새 음원 저장소를 짓지 않았다. 기존 신뢰 등록 길(`registerStorageListeningAsset`)의 부품을 그대로 쓴다 — 32MB 이하는 비공개 Storage 에
한 덩이(`storage.upload` → `storageReadyRecord` + `insertStorageAsset`), 넘으면 1MB 조각(`writeStorageChunkAsset`). 쿼터 · 자문 잠금 ·
실패 시 올린 것 걷기까지 같다. 학생에게는 기존 음원 길(`createListeningMediaService().serve`)이 범위 요청 그대로 내 준다.

걸림이 하나 있었다 — 자산 표의 `"setId"` 는 `english_listening_set` 을 가리키는 FK 인데 연습 세트는 그 표에 없다. 그래서 들인 사람마다
**숨긴 운반 세트** 한 줄을 둔다: `english_listening_set(id = 이름에서 정한 UUID, owner_id = 들인 사람, branch_id NULL,
document = {id, ownerId, branchId: null, practiceMediaCarrier: {decision: "D-166"}}, deleted_at = 만든 때)`.
`deleted_at` 이 있어 기존 듣기의 목록 · 상세 · 음원 · 발행(`ownedSet` · `readablePublishedSet` · `mediaAccess`)이 모두 거절한다.
연습 음원 길만 이 줄을 «운반 세트»로 읽고(`practiceCarrierScope` — 표지와 `deleted_at` 이 둘 다 있어야), 기존 음원 길에 넘기는 허락은
«이 운반 세트의 이 자산 하나»뿐이다(연습 판정을 지난 뒤에만 만든다).

자산 ID 는 `운반 세트 + 원본 음원 sha256` 에서 정한다 — 올린 뒤 판 쓰기가 끊겨 다시 돌려도 같은 자산을 다시 쓴다(시험 «올린 뒤 판 쓰기가 끊겨도»).

### 3.2 실전 «지금 문항 구간만 · 한 번» — 바이트 구간(MP3 프레임 경계)

들일 때 문항마다 재생 표현(ID3 를 걷은 MP3 프레임 열) 안의 바이트 구간을 정해 판에 적는다(`practiceClipRanges` — 기존 엄격한 프레임
읽기 `parseMp3` 를 그대로 쓰고, 시각 → 프레임은 «정보 프레임 + 표본 위치 ÷ 프레임당 표본», 앞뒤로 4프레임씩 더 넣어 인코더 지연과 비트 저장소를
덮는다). 싣기는 구간마다 **그 바이트만으로 풀어 보고**(`decodeMp3`) 문항 길이보다 짧으면 거절한다. 내 줄 때는 음원을 풀지 않는다 —
기존 음원 길에 절대 바이트 범위로 묻고, 돌아온 전체 크기가 판의 재생 크기와 다르면(자산이 바뀌었다) 404 로 닫는다. 학생의 범위 요청은
구간 안의 자리로 읽는다(206 · 416 `bytes */구간길이`).

견준 다른 길과 버린 까닭:

- **기존 PCM 자르기(`clip.ts` · `mp3Clip.ts` · `sampleClip.ts`)** — WAV 로 나온다. 1분에 약 10MB 라 실전 한 번에 회차 MP3(약 1MB/분)의
  열 배를 내보내고, 미리 만들어 두면 96세트 × 20문항이 20GB 남짓이다. 학생 폰 망에 무겁다.
- **한 번 쓰는 서명 주소** — 표가 하나 더 들고(발급 · 사용 기록), 브라우저 `<audio>` 는 한 재생에도 범위 요청을 여러 번 보낸다 — «한 번»을
  요청 수로 세면 정상 재생이 끊긴다.

그래서 «한 번»은 **시각 창**으로 잰다: 실전 상태(`settleExam` — 저장하지 않고 시각만 반영)에서 지금 문항일 때만(`MOVED_ON`) · 재생 사건
`played` 를 적은 뒤에만(`NOT_PLAYED`) · «음성 끝» 알림 전이고 재생 + 문항 길이 + 5초 안에서만(`ALREADY_PLAYED`). 그 창 안의 범위 요청
재시도는 받는다. 두 번째 재생은 서비스가 이미 막는다(`played` 두 번 거절 — feature.md §8.2). 한계는 §10.

실측(실제 원본 14 ~ 21회차 · 계획만): 구간 하나 0.23 ~ 1.84MB · 모든 구간이 그 바이트만으로 끝까지 풀렸다.

### 3.3 그림 — 비공개 DB 표(공개 버킷이 아니다)

공개 버킷 `todays-math-shared-figures` 를 쓰지 않았다. 🔴 원본 그림은 권리 확인 전이라 공개 주소로 낼 수 없고, 변형 그림도 «보이는 세트의
것만 · 실전 중이면 지금 문항의 것만»이라는 권한을 지키려면 주소만 알면 누구나 받는 버킷은 맞지 않는다. 듣기 비공개 Storage 는 음원 전용이다
(올리기의 MIME 이 오디오만 · 객체 열쇠 꼴이 자산 단위). 그림은 작다 — 원본 회차 실측 108장 3.3MB(그때 읽힌 14회차) · 한 장 2.6 ~ 380KB.
그래서 DB 표에 지문으로 한 번만 둔다: 판과 한 거래로 들어가고, PGlite 로 시험할 수 있고, 학생에게는 권한 확인을 지나서만 나간다
(`private, no-cache` · 지문 ETag 로 304). 열쇠는 계약 그대로 둔다(`listening-original/{학년}/{해-회}/qNN-stem.png`) — 판의 매체 지도가
열쇠 → 지문을 잇는다.

PNG 만 받는다(서명 · IHDR 크기가 세트의 width · height 와 같아야). 계약은 webp 도 받지만 지금 자료에 없어 거절해 둔다.

### 3.4 원본 스위치 — 싣기와 읽기 둘 다

`ENGLISH_LISTENING_NATIONAL_IMPORT=on` 이 아니면 싣기 도구가 원본 폴더를 계획에서부터 거절하고(`NATIONAL_IMPORT_OFF`), 운영 목록도 원본을
목록 · `get` · 음원 · 그림에서 뺀다(없는 세트 — 404). 이미 실린 원본도 스위치를 끄면 학생에게서 사라진다 — **그대로 두기로 정해졌다**(§9 ① —
권리 확인 전 상태를 지킨다). 교사 미리 듣기도 같은 목록을 읽어 원본은 스위치 뒤에 있다.

### 3.5 사람 확인을 마친 회차만 싣는다(2차 — §9 ②)

listen-core(검토 F1)가 확인 목록이 빈 회차만 `set.json` 으로 쓰고, 남은 회차는 `set.pending.json` 으로 가른다. 싣기는 `set.json` 만 읽는다.

- `set.json` 이 없고 `set.pending.json` 이 있으면 계획에 «확인 대기 N건 — 확인을 마친 뒤에 싣는다»를 찍고 `REVIEW_PENDING` 으로 거절(N 은 `review.json` 의 확인 목록 수).
- `set.json` 인데 `review.json` 의 확인 목록이 남아 있으면(두 갈래가 어긋난 상태) `REVIEW_LEFT` 로 거절.
- 1차의 `--allow-review` 손잡이는 걷었다 — 넘기는 길이 없다. 쓰기(`applyPracticeImportPlan`)도 확인 수가 남은 계획을 한 번 더 거절한다.
- 실제 자료로 계획만 돌려 봤다(2026-12-11 오후): `중2/2025-2`(pending 뿐) → «확인 대기 1건» · `REVIEW_PENDING`, `고3/2026-2`(set.json) → «사람 확인: 끝(0건)» · 통과.
  그 시각에 `set.pending.json` 뿐인 원본 폴더는 10개였다.

## 4. 학생 권한 (`media.ts`)

| 요청 | 여는 조건 | 거절 |
|---|---|---|
| `media/sets/{setId}/audio/{assetId}` 회차 음원 전체 | 학생(활성 · 영어듣기 메뉴) · 세트가 지금 목록에 있음(원본은 스위치) · 자산이 그 세트의 판에 있음 · 그 회차의 실전이 열려 있지 않음 | 404 · 409 `EXAM_OPEN` · 503(저장소 설정 없음) |
| `media/exams/{examId}/items/{i}/audio` 실전 지금 문항 구간 | 본인의 실전 · 끝나지 않음 · `i` = 지금 문항 · `played` 뒤 · 음성 끝 전 · 재생 + 길이 + 5초 안 | 404(남의 실전) · 409 `FINISHED` · `MOVED_ON` · `NOT_PLAYED` · `ALREADY_PLAYED` |
| `media/sets/{setId}/images/{열쇠…}` 그림 | 세트가 지금 목록에 있음 · 열쇠가 그 판에 있음 · 그 회차의 실전 중이면 지금 문항의 그림만 | 404 · 409 `EXAM_OPEN` |

숙제는 목록의 세트로만 짜이므로 «숙제가 따로 여는 세트»는 없다 — 목록에 있는 세트면 혼자 연습 · 숙제 둘 다 같은 길로 듣는다.
화면은 `mediaPaths.ts` 의 `practiceMediaPaths` 로 주소를 짓는다(문항 보기 `view.ts` 의 `setId` · `audio.assetId` · 실전의 `examId` · `current`).

### 4.1 교사 미리 듣기 (2차 — §9 ⑤ · 교사 Hi-fi 최종의 «회차» 탭)

교사 Hi-fi 최종(main `docs/design/mockups/listening-practice-teacher-hifi-20261211/final-9-rounds.png`)의 «회차» 탭은 세트마다 [재생] ·
아래 재생 줄(문항 고르기 · 시각 막대) · «대본 보기»를 쓴다. 그 셋이 읽을 길이다. 주소는 `practicePreviewPaths`.

| 요청 (`/api/english/listening/practice/preview/…`) | 내 주는 것 | 여는 조건 · 거절 |
|---|---|---|
| `sets` | 보이는 세트 요약 — 학년 · 해 · 회 · 난이도 · 문항(번호 · 유형) + 판 · 원본/변형 · 회차 음원 길이. 학년 → 해 → 회 → 난이도 차례 | 영어듣기 메뉴 교사(기존 교사 듣기 판정 — 아니면 403) |
| `sets/{setId}` | 계약 세트 그대로(문항 · 보기 · 정답 · 문장 영문 · 해석 · 화자 · 구간 시각) + 판 · 회차 음원 자산 · 길이 | 위 + 보이는 세트(원본은 스위치) — 아니면 404 |
| `sets/{setId}/audio/{assetId}` | 회차 음원 전체(범위 요청 206/416 · HEAD). **실전 제한 없음** — 학생이 실전 중이어도 교사는 듣는다 | 위 + 자산이 그 판의 것 — 아니면 404 · 503(저장소 설정 없음) |
| `sets/{setId}/images/{열쇠…}` | 그림(지문 ETag · 304) | 위 + 열쇠가 그 판의 것 — 아니면 404 |

- 관문(`accountRouteAccess.ts`)은 이 넷만 영어듣기 메뉴 · 읽기만으로 연다. 쓰기 · 적지 않은 꼴(`preview` 맨 · `sets/{id}/script` 등)은 닫힌다.
- 재생 줄의 «3/20번»은 `sets/{setId}` 의 `items[].audio.startMs · endMs` 로 화면이 회차 음원 안에서 시각을 고른다 — 문항 구간 주소는 따로 두지 않았다.
- 🔴 **«회차» 탭의 상태 «준비됨 / 검수 대기 / 만드는 중» 셋 가운데 DB 는 «준비됨»만 안다** — 표에는 실린(확인을 마친) 세트만 있다. 검수 대기
  (`set.pending.json`) · 만드는 중(폴더 없음 · `pending/` 그림)은 작업 폴더에만 있는 상태라 이 길로 못 준다. 화면 갈래 · 리드가 정할 일(§8 ⑧).
- 숙제 쪽 «쓰는 숙제» 칸은 숙제 API(연습 서버 갈래)의 일이라 여기서 주지 않는다.

## 5. 시험 · 변이

- 저장소(11): 판 1 → 그대로 → 판 2(옛 판 남음) · 되돌린 내용도 새 판 · 회차가 다른 같은 setId 와 같은 회차의 다른 setId 는 409 ·
  매체 지도가 어긋난 판은 쓰지 않음 · 지금 판 FK · 원본 스위치(목록 · get) · 계약을 못 지나는 판은 500 · 표 없음 503 · 그림 CHECK · RLS.
- 싣기(9): 계획(원본 스위치 꺼짐 거절 · 음원 · 구간 · 그림 · 지문 · 구간이 그 바이트만으로 풀림 · 계획 줄에 글 없음) · ID3 머리 · `pending/` ·
  없는 그림 · 크기 다른 그림 · 다른 회차 음원(자리표 불일치) · 짧은 음원 · 폴더와 세트 불일치 · 계약 실패 · 자리표 → 실제 자산 ID ·
  두 번 돌려도 하나(올리기 1번) · 글을 고치면 판 2(음원 다시 씀) · 끊긴 뒤 다시 돌려도 올리기 1번 · 같은 ID 다른 자산 ·
  (2차) `set.pending.json` 뿐 → «확인 대기 2건» `REVIEW_PENDING` · `set.json` 인데 목록 남음 → `REVIEW_LEFT` · 둘 다 쓰지 않음(올리기 0번) · 확인을 마치면 판 1 ·
  손으로 확인 수를 남긴 계획은 쓰기가 한 번 더 거절.
- 음원 · 그림(8): 실제 연습 서비스(실전 시작 · `played` · `audioEnded` · `next`) + 실제 기존 음원 길(비공개 Storage API · 가짜 fetch)로
  위 표의 거절을 모두 · 구간 바이트가 판의 구간과 같고 풀림 · 범위 요청 206/416 · 다른 세트의 자산 · 스위치 꺼진 원본 · 저장소 없음 503 ·
  그림 304 · 주소 나누기(읽기만 · `..` · 모르는 꼴).
- 교사 미리 듣기(2차 · 4): 목록 차례 · 판 · 원본/변형 · 세트의 문장 · 해석 · 정답 · 원본 스위치를 끄면 목록 · 세트 · 음원 404 ·
  학생이 실전 중(그 학생은 409)이어도 교사는 범위 요청 206 · 다른 세트의 자산 · 그림 404 · 교사 아닌 사람은 넷 다 403 · 주소(읽기만 405 · 모르는 꼴 404).
- 변이 12개를 넣어 모두 잡혔다: 다른 문항 허용 · 창 없앰 · 실전 중 전체 음원 허용 · 재생 전 허용 · 원본 스위치(읽기) · 지문 견주기 ·
  원본 스위치(싣기) · 자리표 그대로 · 실전 중 그림 허용 · 남의 실전 허용 · 구간 끝 줄임 · 자산 다시 올리기.
  2차에 8개를 더 넣어 모두 잡혔다: 교사 판정 뺌(음원 · 목록 · 그림 각각) · 미리 듣기의 자산 검사 뺌 · 관문 «읽기만» 뺌 ·
  «확인 대기» 거절 뺌 · «set.json 인데 목록 남음» 거절 뺌 · 쓰기의 한 번 더 뺌.
- 돌린 시험(관련만 · `--maxWorkers=2`): 연습 시험 전부 · 관문 넷 · 영어 울타리 · 오류 기록 라우트 전수 · 듣기 Storage · 메뉴 관문 — 초록.
  `npm run type-check` 초록 · 바꾼 파일 eslint 초록.
- 영어 울타리: 초안 SQL 머리말이 운반 세트를 설명하느라 `english_listening_set` 이름을 적어 «표 이름» 검사에 걸렸다. 영어 초안의 선례
  (`prisma/drafts/english-set-schema-version/`)대로 허용 목록에 이 파일 한 줄을 더했다.

## 6. 실제 자료로 계획만 돌린 것(2026-12-11 새벽 두 번 · 쓰기 · DB 없음)

자료는 다른 갈래가 지금도 다시 만드는 중이라 시각마다 다르다(아래는 그 시각의 사진).

- 원본(스위치를 그 명령에만 켜고): 첫 실측에서 24회차 중 21 통과 · 셋(고2 2025-2 · 고3 2025-1 · 고2 2026-1, 32.2 ~ 32.9MB)이 32MB 문턱에
  걸렸다 → 기존 등록 길처럼 조각 올리기를 넣어 고쳤고, 셋만 다시 돌려 통과를 봤다(§3.1). 둘째 실측(몇 분 뒤)에는 10회차가 `set.pending.json` 만 있어 «set.json 없음»으로 거절되고
  나머지 14회차는 모두 통과(음원 342.8MB · 그림 108장 3.3MB · 실전 구간 0.23 ~ 1.84MB · 거절 0). 사람 확인 남은 회차는 첫 실측 때 9회차 14건.
- 변형: set.json 이 있는 폴더는 모두 그림 열쇠가 `pending/…` 라 거절(`IMAGE_PENDING`) — 그림 폴더도 아직 없다. §8 ①.
- 원본 중2 2026-2 의 계획 줄 예: 문항 20 · 문장 244 · 음원 18.36MB · 1203.1초 · 자리표 → 자산 1개 · 실전 구간 20개(0.47 ~ 0.71MB) · 그림 11장.

## 7. 운영에 내는 차례 — DB 먼저 · 코드 나중 · 싣기

1. (원장님 승인 뒤 · 리드) 공유 DB 에 `listening-practice-set-tables.sql` → `listening-practice-tables.sql` 적용. 관례대로 `schema.prisma` 의
   `@@map` 모델과 `prisma/migrations/` 폴더를 같이 만든다(지금은 안 만들었다).
   코드가 먼저 나가도 깨지지는 않는다(표가 없으면 503) — 그래도 관례를 따른다.
2. 코드 배포(main 병합). 표가 비어 있으면 학생 목록은 빈 목록이다(503 아님).
3. 싣기 — main 작업본에서 환경을 실어(`DATABASE_URL` · 기존 듣기 Storage 변수 `ENGLISH_LISTENING_STORAGE_*` 또는 `SUPABASE_*` — 키는 찍지 않는다):
   ```bash
   npx tsx --conditions=react-server scripts/listening-practice/load-practice-sets.mts --set <폴더> --against-db   # 읽기만
   npx tsx --conditions=react-server scripts/listening-practice/load-practice-sets.mts --set <폴더> --apply --owner <사용자 id>
   ```
   변형부터(스위치 불필요 — 그림 열쇠가 정해진 뒤). 원본은 권리 근거 확인 → 운영(Vercel)과 싣는 셸 **둘 다** `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 뒤에.
   사람 확인이 남은 회차(`set.pending.json`)는 싣지 않는다 — 확인을 마쳐 `set.json` 이 된 뒤에 같은 명령으로. 같은 명령을 다시 돌려도 하나다.
4. 확인: 학생 `GET …/practice/sets` 에 세트가 보이고 · 회차 음원 206 · 실전 구간이 `played` 뒤에만 열리는지.

되돌림: 판 표는 지우지 않는다(옛 판이 남는다). 세트를 내리려면 세트 줄을 지우는 대신 스위치(원본) 또는 새 판으로 — 지우는 도구는 만들지 않았다.

## 8. 리드 · 다른 갈래에 (바꾸지 않고 적어 둔 것)

2차 — 리드가 나눴다: ① 도구 갈래(제안대로 정함) · ② ③ 연습 서버 갈래 · ④ 이 보고서 그대로 · ⑤ 이 갈래가 만들었다(§4.1) · ⑥ 화면 갈래 · ⑦ 두 갈래가 합쳐질 때 리드. ⑧ 은 2차에 새로.

1. **변형 그림 열쇠** — 지금 `pending/middle2-2026-2/low/q17-stem.png` 꼴이고 `images/` 폴더가 없다. 싣기는 `pending/` 를 거절한다.
   **정함(리드 → 도구 갈래)**: `listening-variant/{학년 slug}/{해-회}/{low|mid|high}/qNN-….png` · 파일은 그 세트 폴더의 `images/<마지막 이름>`(원본과 같은 관례).
2. **실전 · 연습 줄에 판 번호가 없다** — `english_listening_practice_run` · `_exam` 은 `set_id` 만 적는다. 판이 바뀌면 리포트가 지금 판의 정답으로
   옛 판의 답을 읽는다(문항 ID 가 같으면). 제안: 두 표에 `set_version` 칸 · 서비스가 시작할 때 적기(서비스 · 초안 바꿈이라 손대지 않았다).
   저장소는 옛 판을 읽을 수 있다(`practiceCatalog.version(setId, n)`).
3. **`listening-practice-tables.sql` 에 RLS 가 없다** — 기존 듣기 표 · 이 초안은 RLS 를 켜고 anon · authenticated 를 걷는다. 같은 DO 블록을 넣기를 권한다.
4. **정리 도구** — `scripts/qa/english-listening/retirement/purge-live.mts` 는 목록(manifest)에 적힌 «지운 세트»만 지운다. 운반 세트도
   `deleted_at` 이 있으니 **목록에 넣지 말 것**(넣으면 연습 음원이 함께 지워진다).
5. **교사 미리 듣기** — ✅ 2차에 만들었다(§4.1).
6. **화면 갈래** — 혼자 연습 · 숙제는 `practiceMediaPaths.setAudio(setId, audio.assetId)` 를 `<audio>` 에 걸고 문항 · 문장 구간은 시각으로 고른다.
   실전은 `played` 를 보낸 **뒤** `practiceMediaPaths.examAudio(examId, current)` 를 처음부터 끝까지 튼다(실전 중 회차 음원 전체는 409).
   그림은 `practiceMediaPaths.image(setId, key)`. 교사 «회차» 탭은 `practicePreviewPaths.sets()` · `.set(setId)` · `.audio(setId, assetId)` · `.image(setId, key)`.
7. 원본 세트의 음원 자리표 식(`sha256("d166-original-practice:audio:" + 음원 sha256)`)을 싣기 쪽에 한 번 더 적었다(`originalAudioPlaceholder`) —
   원본 다리(listen-core `originalSet.ts`)가 이 가지에 없어서다. 두 갈래가 합쳐지면 한 함수로 모은다.
8. **(2차 · 화면 갈래 · 리드) «회차» 탭의 «검수 대기 / 만드는 중»** — DB 에는 실린 세트(«준비됨»)만 있다(§4.1). 두 상태를 화면에 보이려면
   작업 폴더의 상태를 DB 에 적는 길(예: 싣기 도구가 «확인 대기» 회차를 세트 없이 상태 줄로만 적기)이 따로 있어야 한다. 이 갈래에서는 만들지 않았다.

## 9. 원장님께 여쭐 것 → 2차에 정해짐(리드 — 원장님 «추천으로 진행» 위임 · 2026-12-11)

1. ✅ **그대로** — 원본 스위치를 끄면 이미 실린 원본도 학생(그리고 교사 미리 듣기)에게서 사라진다. 권리 확인 전 상태를 지킨다.
2. ✅ **확인을 마친 뒤에만 싣는다** — §3.5. `set.pending.json` 은 «확인 대기 N건»으로 계획에 찍고 거절 · `--allow-review` 를 걷었다.
3. ✅ **이 수준으로 충분** — 재생 뒤 문항 길이 + 5초. 연습이지 시험이 아니다. 한계는 feature.md §8.2 에 한 줄로 적었다.
4. ⏳ **들이는 계정(`--owner`)** — DB 적용 때 리드가 원장님께 함께 여쭌다. 음원이 그 계정의 듣기 저장소 쿼터(80GB · 8192개)를 쓴다. 96세트면 약 1.5GB · 96개다.
5. ✅ **교사 미리 듣기 — 필요하다** — §4.1 로 만들었다.

## 10. 한계

- 실전 구간은 시각 창 안에서는 여러 번 받을 수 있다(범위 요청 재시도 때문) — 창이 지나거나 «음성 끝»을 알리면 닫힌다. 내려받아 두기는 못 막는다.
- 실전 중 같은 회차의 **다른 난이도(변형)** 음원은 열린다 — 글이 다른 우리 녹음이라 답을 주지 않는다고 봤다.
- 구간은 문항 구간보다 앞뒤로 4프레임(약 0.1초)씩 길다. 문항 사이는 답 쓰는 쉼이라 이웃 문항의 말이 들 가능성은 낮지만 **재거나 귀로 들어 보지는 않았다**(기계로 본 것은 «구간이 끝까지 풀리고 문항 길이보다 짧지 않다»까지).
- ~~판이 바뀌면 열린 실전 · 연습은 지금 판의 구간 · 그림을 받는다(§8 ②).~~ → §11 에서 닫았다(연 판의 것을 받는다).
- `--apply` 는 시험의 가짜 Storage · PGlite 로만 돌았다 — 운영 Storage · Prisma 로는 안 돌았다(조각 올리기 갈래는 기존 시험이 지키는 함수를 그대로 부른다).

## 11. 연습 서버 검토 고침과 합침(3차 · 2026-12-11 — `chrismathone/listen-feature` 547c73a84)

`git merge chrismathone/listen-feature` — 글자 충돌은 없었다(`feature.md` · 관문 둘 · 관문 시험 둘은 저절로 합쳐졌다). 겹치는 자리를 한 길로 맞춘 것:

| 자리 | 맞춘 것 |
|---|---|
| `catalog.ts` | `PracticeCatalog` 의 선택 자리 `current` · `version`(서버 갈래)을 운영 목록 `StoredPracticeCatalog` 가 채운다 — `StoredPracticeSet` 은 `VersionedPracticeSet` 에 매체 지도를 더한 꼴로 이었다. 머리말을 «운영은 저장소»로 고치고, 아무 데서도 안 쓰는 대역 `unavailablePracticeCatalog` 를 걷었다 |
| 판 번호 `set_version` · `media.ts` | 실전 구간 · 실전 중 그림은 `exam.set_version` 의 판(`setAt`). 회차 음원 · 그림은 지금 판에 없으면 **이 학생이 이 회차에서 연 판 · 실전에 적힌 판**(새 판부터)에서 찾는다(`studentSetWith` — 판 · 실전 표에서 판 번호만 읽는다). 남이 연 옛 판 · 아무도 안 연 옛 판의 자산은 404. 원본 스위치가 꺼지면 판과 상관없이 404. 그 판이 없으면 지금 판(서비스 `setAtVersion` 과 같은 물러섬) |
| 리포트 · 채점 | 서비스는 판 · 실전을 열 때 `currentSet` 의 판 번호를 적고 문항 화면 · 받아쓰기 채점 · 실전 화면 · A4 «다시 들은 문장»을 `setAtVersion` 으로 읽는다 — 운영 목록의 `version()` 이 그 자리를 채운다(`runtime.server.ts` 가 이미 `practiceCatalog` 를 꽂고 있어 줄 바꿈 없이 이어졌다). `media.server.ts` 에 `version` 한 줄 |
| `feature.md` | §0 19항을 «합쳤다»로 · 이 문서 §10 의 판 한계 줄을 닫았다 |
| 기존 시험 | 실전 «다음» 규칙이 바뀌어(답을 안 고르면 마감 전 409 `NOT_YET` — 4차 F3) 음원 시험 하나가 답을 고른 뒤 «다음»을 보내게 고쳤다 |

시험(저장소 PGlite · 실제 싣기 도구 · 실제 연습 서비스): 1 판에서 혼자 연습 판(S3)과 실전(S4)을 연 뒤 싣기 도구로 2 판(음원 · 그림 · 1번 정답 ·
문장 글이 바뀜)을 싣고 — `setAtVersion` 이 저장소의 1 판 · 2 판 문장을 가려 읽음 · 1 판의 정답으로 채점이 맞음 · 1 판 자산은 1 판을 연 학생에게만(다른 학생 404) ·
2 판 자산은 모두 · 실전 구간은 1 판의 것(ETag 의 재생 음원 지문으로 가른다 — 두 판의 음원이 같은 소리 조각이라 바이트로는 못 가른다) · 실전 중 그림은 1 판 ·
실전 밖은 지금 판 · 원본 스위치를 끄면 다 404. 변이 다섯(실전 구간을 지금 판에서 · 옛 판을 안 찾음 · 남이 연 옛 판도 허용 · 실전 중 그림을 지금 판에서 ·
판 번호 무시) 모두 잡힘 — 첫째는 처음에 살아남아 ETag 를 재게 고친 뒤 잡혔다.

## 12. 다른 에이전트 검토 반영(4차 · 2026-12-11 — `store-review.md` · 커밋 6f63a2423)

리드가 나눈 대로 B1 · F1 ~ F4 · S1 ~ S9 를 반영했다(합친 커밋 `78d78daf3` 위).

| # | 지적 | 한 것 |
|---|---|---|
| B1 | 실전 중 «지금 문항의 그림만»이 대문자 setId 로 풀린다 | 들어오는 id(세트 · 자산 · 실전)는 모두 `practiceId`(소문자 한 꼴 — `media.ts`)를 거친다. 경로 나누기(`mediaHttp.ts`)도 같은 함수로 넘긴다. 회차 음원의 «같은 회차» 비교는 DB 값(`stored.set.setId`)으로. 그림 열쇠는 거치지 않는다(판의 열쇠와 글자 그대로 같아야 하고 다르면 404). 시험: 대문자 setId · 자산 id 로 실전 중 그림 · 음원 409 · 주소로도 409 |
| B1 · M1 | 실전 세트의 자산 대조를 시험이 안 지킨다 | 같은 음원 파일을 쓰는 변형 mid 를 실어(자산이 같다) 실전 중에 mid 로 물어도 409 — 대조를 빼면 운다 |
| F1 | 19 · 20 처럼 같은 구간을 쓰는 묶음 | 원장님 결정(한 화면 · 한 번 듣기) 대로 «걸음» 함수 자리 `practiceExamSteps`(`mediaMap.ts` — 같은 자산 · 시작 · 끝인 **이웃** 문항을 한 걸음으로)를 두었다. 싣기 계획에 «같은 구간 묶음(실전 한 걸음): 19 · 20번»을 찍는다. ~~🔴 실전 구간 길(`examAudio`)은 아직 문항 단위다~~ → **§13 에서 걸음 단위로 바꿨다**(자리 함수는 걷고 실전의 `examSteps` 하나로) |
| F2 | 확인 관문이 변형에 닿지 않는다(fail-open) | 닫힌 쪽으로: 원본 · 변형 모두 review.json 이 **있고** `review` 가 빈 배열일 때만. 없으면 `REVIEW_MISSING`, 배열이 아니면 `REVIEW_UNREADABLE`(S6), 쓰기도 `review !== 0` 이면 거절. **리드 추가**: 표지의 `setSha256`(검수한 set.json 파일의 sha256)이 지금 set.json 과 다르면 `REVIEW_STALE`(«낡은 검수 표지 — 검수를 다시 돌리세요») — 변형은 이 칸이 있어야 하고, 원본은 칸이 있을 때만 잰다. 변형의 «검수 끝»(정답 대조 · 구간 흠 0 · 대본 대조 · 그림 열쇠)을 review.json 꼴로 쓰는 것은 변형 도구 갈래의 일 — 싣기는 그 파일만 본다 |
| F3 | 내용 지문이 매체 규칙을 안 담는다 | 지문에 «매체 규칙 판» `PRACTICE_CLIP_RULE`(지금 1 — `mediaMap.ts`)을 넣었다. 자르기 규칙을 바꾸면 이 수를 올린다 → 같은 폴더도 새 판. 판의 `source` 에도 `clipRule` 을 적는다 |
| F4 | 원본 관문이 `kind` 표지 하나 | 변형 계획에서 음원이 원본 폴더(`listening-originals` — 변형 폴더 옆, 아니면 `--originals`)의 어느 MP3 와 **파일 sha256** 이 같거나 **재생 표현 sha256** 이 같으면(꼬리표만 바꾼 복사) `ORIGINAL_AUDIO`. 원본 폴더를 못 찾으면 `ORIGINALS_MISSING`(닫힌 쪽). 크기로 먼저 거른다(같은 크기 · 또는 재생 크기 + 4MB 안의 원본만 읽는다) |
| S1 | 문항 사이 쉼 검사 없음 | 걸음 사이 쉼이 0.3초보다 짧으면 계획에 경고 한 줄(거절은 아님) |
| S2 | 있던 자산을 다시 쓸 때 저장소 객체를 안 본다 | `PracticeAudioStore.checkAsset` — 운영은 기존 신뢰 등록 길과 같은 확인(통째 `storage.check` · 조각 `storageChunkReferences`). 객체가 없으면 판을 쓰기 전에 멈춘다 |
| S3 | 올린 뒤 DB 쓰기 전에 죽으면 고아 객체 | **적고 넘김** — 기존 등록 길과 같은 성질이고 정리 도구가 따로 없다. 무작위 키라 쿼터 밖이다 |
| S4 | 쓰지 않는 색인 | 초안에서 `english_listening_practice_set_version_content_idx` 를 걷었다 |
| S5 | 캐시 상한을 넘는 한 번의 읽기가 목록에서 조용히 빠진다 | `load` 가 이 호출에서 모은 것으로 답한다(캐시에서 다시 읽지 않는다). 시험: 상한 1 로 세 판 목록 |
| S6 | `review` 가 배열이 아니면 0건으로 통과 | F2 와 함께 거절 |
| S7 | CLI 시험 없음 | `listeningPracticeLoadCli.test.ts` — 실제로 띄워 계획 모드(쓰지 않음 · DB 안 엶) · 시험 환경의 `--apply` 거절 · `--owner` 없는 `--apply` 거절(DB 주소는 닿지 않는 값) |
| S8 | 부모 초안에 RLS 없음 | 연습 서버 갈래가 547c73a84 에서 넣었다(합침) |
| S9 | 변이 생존 10 | M1 · M2(창에 문항 길이 — 5.5초 뒤에도 받음) · M5 · M6(구간 길이 ≥ 문항 + 8프레임 — 실측 7,236ms / 여유를 빼면 7,131ms) · M8(꺼진 원본의 `version()`) · M9 · M10(그림만 · 음원만 바뀐 폴더 → 새 판) · M17(재생 지문만 다른 같은 ID 자산) 시험을 넣었다. **M7**(정보 프레임 무시)은 시험 소리에 Xing/Info 프레임이 없어 못 잡는다 · **M14**(구간 디코드 길이 검사)는 여유 프레임 때문에 정상 음원으로는 닿지 않는 그물이다 — 둘은 적고 넘김 |

변이(이 절에서 넣은 것): B1 그림 정규화 · M1 · F2 셋(없음 · 배열 아님 · 쓰기) · F2 낡은 표지 셋(지문 다름 · 변형 지문 없음 · 원본에도 요구) · F4 셋(원본 같음 · 재생 표현 · 폴더 없음) · F3 · S1 · S2 · S5 · F1 — **17개 잡힘**. 회차 음원 쪽 setId 정규화를 빼는 변이 하나는 살았다 — 비교를 DB 값으로 바꿔
같은 뜻이 됐다(자산 id 정규화는 따로 남아 있다).

실제 자료(계획만 · 2026-12-11 오후): 원본 고3 2026-2 · 2025-1 은 «같은 구간 묶음: 19 · 20번»이 찍히고 통과. 변형은 review.json 이 아직 없어 모두 `REVIEW_MISSING` — 변형 도구 갈래가
표지를 쓰기 전에는 싣지 않는다(닫힌 쪽).

변형 전수(62폴더 · 계획만 · 원본 견주기 포함 약 15분): 원본 음원과 같은 변형 **0** · 원본 폴더 못 찾음 0 · `REVIEW_MISSING` 47 · `REVIEW_LEFT` 15(옛 review.json 에 확인 2 ~ 8건) ·
`IMAGE_PENDING` 437줄 · «같은 구간 묶음: 19 · 20번» 20세트. 62개 모두 거절 — 변형 도구 갈래가 `setSha256` 이 든 빈 표지를 쓰고 그림 열쇠를 채운 뒤에 싣는다.

## 13. 실전 구간 · 그림을 걸음 단위로(5차 · 2026-12-11 — listen-feature `cf823ba8c` 합침)

연습 서버 갈래가 실전을 «걸음»으로 바꿨다(feature.md §0 «5차» 20 ~ 35 — 상태 v2 `steps[]` · 사건의 `index` 는 걸음 번호 · 걸음마다 `played` 한 번).
그것을 합치고(충돌은 `runtime.server.ts` 의 import 하나 — 두 쪽을 다 받았다) §0 34 를 했다.

| 자리 | 한 것 |
|---|---|
| 실전 구간 `examAudio` | 주소의 번호는 **걸음 번호**다(실전 사건의 `index` · 응답의 `current` 와 같다). 판정을 걸음의 칸으로 — 지금 걸음이 아니면(또는 없는 걸음) `MOVED_ON` · 걸음의 `playedAt` 전이면 `NOT_PLAYED` · 걸음의 `audioEndedAt` 뒤 · «재생 + **걸음 길이** + 5초» 뒤면 `ALREADY_PLAYED`. 내 주는 구간은 걸음의 첫 물음의 구간 — 묶음의 물음들은 같은 음원 구간이라 같은 바이트 구간이다. 🔴 **묶음의 둘째 물음으로 다시 받는 길이 없다** — 걸음의 재생 기록이 하나고, 옛 문항 번호(둘째 물음 자리)로 물으면 다음 걸음이거나 없는 걸음이라 409 |
| 실전 중 그림 `image` | «지금 문항의 그림만» → **«지금 걸음의 물음들 그림만»**(묶음은 두 물음의 그림 다). 옛 코드는 걸음 번호로 문항을 골라 묶음 뒤 걸음에서 엉뚱한 문항의 그림을 열었을 것이다 |
| 걸음의 정의 | 검토 F1 때 둔 자리 함수 `practiceExamSteps`(`mediaMap.ts`)를 걷고 실전의 `examSteps`(`exam.ts`) 하나를 싣기 계획(«같은 구간 묶음» 줄 · 걸음 사이 쉼 경고)도 쓴다 — 정의가 두 벌이면 언젠가 갈린다 |
| 주소 | `practiceMediaPaths.examAudio(examId, step)` — 주소 꼴 `exams/{id}/items/{번호}/audio` 는 그대로 두었다(관문 허용 목록 · 화면 갈래가 이미 쓴다). `items` 는 옛 이름이고 번호는 걸음 번호다 |

시험(`listeningPracticeMedia.test.ts` «실전 걸음»): 1 · 2번이 한 담화인 변형 세트(걸음 번호 ≠ 문항 번호가 되게)를 실어 — 걸음 0 의 구간은 1번 구간(= 2번 구간) · 옛 문항 번호 1(둘째 물음 자리)은
`MOVED_ON` · 1 · 2번 발문 그림은 보이고 3번 보기는 닫힘 · 첫 물음을 골라도 창은 걸음 길이 하나(7초 + 5초에 받고 1ms 뒤 `ALREADY_PLAYED`) · 다음 걸음은 3번의 구간(ETag) · 3번 그림이 열림 ·
없는 걸음 `MOVED_ON` · 끝난 뒤 `FINISHED`. 변이 여섯(번호를 안 보고 지금 걸음 · 창을 물음 수만큼 · 재생 전에도 · 그림은 첫 물음만 · 그림을 걸음 번호의 문항으로 · 구간을 걸음 번호의 문항으로) — **모두 잡힘**.
처음 짠 시험(2 · 3번 묶음 — 실제 19 · 20 꼴)은 «구간을 걸음 번호의 문항으로»와 «그림은 첫 물음만»을 못 잡았다 — 묶음이 끝에 있으면 걸음 번호와 첫 물음의 문항 번호가 같고,
묶음의 둘째 물음에 그림이 없었다. 그래서 묶음을 앞에 두고 둘째 물음에 그림을 주었다.

## 14. 2차 검토 반영(6차 · 2026-12-11 — `store-review.md` «2차» 2-0 ~ 2-8 · 검토 가지 `chrismathone/listen-store-rev` 9a5b85de3)

1차 지적은 다 닫혔다고 했다. 새 지적 B1 · F2 · S6 을 리드 결정(2-8)대로 고쳤다.

| # | 지적 | 한 것 |
|---|---|---|
| 2B1 | 옛 판으로 연 판 · 숙제가 지금 판의 그림을 본다(채점은 연 판의 정답) | 그림 주소에 판을 싣는다 — `…/sets/{setId}/images/{열쇠}?v={판}`(경로가 아니라 쿼리: 학생 관문의 허용 목록 `sets/{id}/images/**` 를 그대로 둔다). `?v=` 가 없거나 `[1-9]\d{0,5}` 가 아니면 404. 실전 밖에서는 **지금 판 · 이 학생이 연 판**만(판 목록은 `studentSetWith` 와 같은 질의 — 판 · 실전 표의 `set_version`), 그 밖의 판은 404. 실전 중인 회차는 **그 실전의 판만**(다른 판을 물으면 409 `EXAM_OPEN`) — 그 판에서 지금 걸음의 그림만(§13 그대로). 응답에 판 번호: 판 `setVersion` · 실전 `setVersion` · 오늘의 숙제 줄 `setVersion`(연 판이 없으면 null). 그림 `width` · `height` 는 판 응답이 연 판의 것을 이미 실었고, 이제 그림 바이트도 그 판이다(시험: 2판은 같은 열쇠의 그림 가로 40 → 50 — 1판으로 연 판은 응답 40 · PNG 40) |
| 2F1 | 원본 견주기가 «견줄 원본 없음»을 «같지 않음»으로 읽는다 | 변형 폴더의 학년 · 회차(`folderIdentity`)로 **그 회차의 원본 MP3**(`listening-originals/{학년}/{해-회}/audio.mp3`) 하나와 견준다. 없으면 `ORIGINALS_MISSING`(닫힌 쪽) — 원본 폴더째 없음 · 빈 폴더 · 다른 회차 음원과 이 회차 PDF 만 있는 폴더 셋 다. 폴더를 통째 훑던 `mp3FilesUnder` 는 걷었다(다른 회차의 원본과 견주지 않는다). 시험 바탕(`writeVariantFolder`)은 그 회차의 원본 MP3 를 둔다 |
| 2F2 | 검수 표지가 set.json 에만 묶인다 — 검수 뒤에 음원 · 그림을 바꿔도 싣는다 | `review.json` 의 `files`(세트 폴더 기준 POSIX 경로 → 소문자 hex sha256 — 리드가 정한 꼴 · 변형 도구 `8c87ed671` · `f8d9be34f` 가 이미 쓴다). 싣기는 **자기가 읽는 파일마다**(`set.json` · `audio.mp3` · set.json 이 가리키는 `images/{이름}`) 열쇠가 있고 값이 같아야 한다 — 없거나 다르면 `REVIEW_STALE`(어느 파일인지 다섯까지 적는다). 나머지 열쇠(안 쓰는 그림 · 숨김 파일 · manifest.json)는 보지 않는다. 꼴이 아니면(대문자 hex · 배열) `REVIEW_UNREADABLE`. 변형은 `files` 가 있어야 한다. `setSha256` 은 있으면 같이 견준다. **원본의 «audio.mp3»** 는 리드 덧붙임대로 싣기가 읽는 음원 — 폴더 밖 `originalAudioPathFor` 의 `listening-originals/{학년}/{해-회}/audio.mp3` 바이트 |
| 2S1 | «id 한 꼴»이 매체 길에만 있다 | 계약 한 곳에 `practiceId` · `practiceUuidSchema = z.uuid().transform(practiceId)` — 연습 계약의 uuid 12자리가 다 이것을 쓴다(경로 id 의 `id()` 도). 매체 길의 `practiceId` 도 이것을 가져다 쓴다(두 벌 없음) |
| 2S2 | `--owner` 대문자면 운반 세트를 하나 더 짓고 멈춘다 | 세 겹: CLI 가 `--owner` 를 소문자로 · `applyPracticeImportPlan` 이 `practiceId(options.ownerId)` · `practiceCarrierSetId` 가 소문자로 이름을 짓는다 |
| 2S3 | 판 배선의 시험 빈칸 다섯 | R3(v1 실전 중 대문자 setId 로 2판 자산 → 409) · R5(같은 음원 파일을 쓰는 **다른 회차**(중1 원본)로 실전 판 자산을 물어도 409 — 지금 판과 대조하면 운다) · R11(실전으로만 연 판 — 실전이 끝난 뒤 1판 그림 · 음원 200) · R19(열린 2판 실전을 3판이 선 뒤 다시 시작해도 2판 글 · `setVersion` 2) · R20(숙제로 연 3판의 «다시 들은 문장»이 4판이 선 뒤에도 3판 글 — A4 는 오늘 전 숙제 날을 세므로 다음 날 읽는다) |
| 2S4 | 걸음 정의 시험에 «시작만 다르고 끝이 같은 이웃»이 없다 | `examSteps` 시험에 한 줄(121,000 ~ 141,000 은 따로) |
| 2S5 | 매체 규칙 판을 올리라고 말하는 것이 없다 | 지어낸 음원 둘의 구간 바이트와 `PRACTICE_CLIP_RULE` 을 한 기대값 `{ rule: 1, plain: […], info: […] }` 에 — 구간이 바뀌면 같은 줄의 판 숫자가 보인다(주석에 «판도 올린다») |
| 2S6 | 1차 M7(Info 프레임 무시)이 조용하다 | Info 프레임이 든 시험 소리 `tone-info-28s.mp3`(ffmpeg libmp3lame 기본 · 지어낸 사인파 28초 · 28,238바이트 · fixtures README). 1번을 0ms 에 두면 첫 구간이 Info 프레임(182바이트) 바로 뒤에서 시작한다 — 무시하면 0 이라 운다. M14 는 2차 검토도 «받아들인다» |

### 14.1 화면이 바꿀 것 (학생 listen-ui-s · 교사 listen-ui-t — 리드가 전한다)

**그림 주소에 판을 싣는다**: `practiceMediaPaths.image(setId, setVersion, key)` → `…/media/sets/{setId}/images/{열쇠}?v={판}` — 판은 판 응답 · 실전 응답의 `setVersion`(오늘의 숙제 줄 `homeworks[].items[].setVersion` 은 연 판이 있을 때만, 없으면 null), `?v=` 없는 옛 주소는 404.
교사 미리 듣기(§4.1)는 그림 길이 따로라 바뀌지 않는다.

### 14.2 원본의 `files` 예외 — 걷는 줄

지금 `setImport.ts` 의 `else if (files === undefined && plan.origin === "variant")` 가 «원본은 `files` 가 있을 때만»이다. 원본 세트 갈래(listen-core)가 원본 review.json 에 `files` 를 쓰기 시작하면 —
**실제 자료는 이미 24회차 전부 `files` 가 있다**(2026-12-11 읽기만) — 다음 셋을 한 커밋으로 한다: ① 조건에서 `&& plan.origin === "variant"` 를 걷는다 ② 시험 «검수 표지는 싣는 바이트 전부에 묶인다»의
«원본 — files 가 없으면 지금 규칙» 줄을 `REVIEW_STALE` 기대로 바꾼다 ③ `writeOriginalFolder` 의 `stamp` 기본을 참으로. 걷는 때는 리드가 정한다(원본 도구가 모든 판에 쓰는 것이 확정된 뒤).

### 14.3 음원이 CBR 인가 (리드 물음 — 학생 화면 검토 S4 · 2026-12-11 읽기만 · 값 0)

데이터 폴더의 `audio.mp3` 를 프레임 머리로 다 읽었다(쓰기 없음 · 도구는 저장소 밖 스크래치). «CBR» = 소리 프레임의 비트율이 한 가지.

| 묶음 | 수 | 첫 프레임 | 비트율 | 표본율 · 채널 | 길이 |
|---|---|---|---|---|---|
| 원본 2025 · 중1 ~ 중3 2026 | 18 | LAME `Info`(CBR 표지) | 128k × 12 · 192k × 6 — 파일마다 한 가지 | 48 kHz · 스테레오 | 992 ~ 1,438초 (원본 전체) |
| 원본 고1 ~ 고3 2026 | 6 | 표지 없음 | 192k 한 가지 | 44.1 kHz · 스테레오 | 〃 |
| 변형 72판 | 72 | LAME `Info` | 96k 한 가지 | 24 kHz · 모노 | 867 ~ 1,474초 |
| (변형 작업 사본 `round1-speed*` — 싣지 않음) | 3 | LAME `Info` | 96k | 24 kHz · 모노 | — |

**VBR 은 0** — `Xing`(VBR 표지) · `VBRI` 도 0, 비트율이 둘 이상인 파일도 0. 그래서 (가) CBR 로 다시 굽기 · (나) 문장 구간을 바이트 구간으로 — **둘 다 지금은 필요 없다**.
CBR 은 시각 ↔ 바이트가 곧은 비례라 `currentTime` 이 프레임(24 ~ 26ms) 안에서 맞는다(브라우저가 인코더 지연을 다듬는지에 따라 수십 ms 의 **고정** 어긋남은 남을 수 있다 — 쌓이지 않는다 · 재지 않았다).
권고(리드 결정): 가장 싼 것은 **싣기에서 VBR 을 거절**하는 한 줄(소리 프레임 비트율이 둘 이상이면 `AUDIO_VBR`) — 앞으로 들어올 파일이 조용히 VBR 이 되는 것을 막는다. 거절이 나면 그때 (가)를 변형 도구 쪽에 맡기는 편이 (나)보다 싸다((나)는 화면 · 계약 · 혼자 연습 길을 다 바꾼다). → **리드가 받아 넣었다(§15).**

### 14.4 시험 · 변이

- 시험: `listeningPracticeMedia.test.ts`(판이 오른 뒤 — 그림 판 · 크기 · R3 · R5 · R11 · 주소의 `?v=` · 나쁜 `v` 셋) · `listeningPracticeSetImport.test.ts`(2F1 탐침 셋 · 2F2 한 벌 — 리드가 꼭 두라던 두 줄 «안 쓰는 그림 · 숨김 파일이 더 있어도 싣는다» · «가리키는 그림의 열쇠가 없으면 거절» 포함 · 2S2 · 2S5 · 2S6) · `listeningPracticeWireFix.test.ts`(R19 · R20 · 판 번호) · `listeningPracticeExam.test.ts`(2S4) · `listeningPracticeHttp.test.ts`(2S1 — 경로 · 쿼리 · 본문의 대문자 id 가 소문자로 서비스에).
- 변이 15 — **모두 잡힘**: Info 프레임 무시(1차 M7) · 그림이 판을 무시 · 연 판 목록을 안 봄 · 실전 판 견주기 뺌 · 판 응답 판 대신 지금 판 · `?v=` 없으면 1 · 숙제 줄 판 뺌 · 판 응답 판 +1 · 원본 없음을 같지 않음으로 · 다른 회차 원본과 견줌 · `files` 에 있는 열쇠만 견줌 · 변형 `files` 없음 허용 · 들인 사람 소문자 뺌 · 운반 세트 ID 소문자 뺌 · 계약 uuid 소문자 뺌.
  처음에는 소문자 둘이 살았다 — 시험의 `uuid(1)` 이 숫자뿐이라 대문자로 바꿔도 같았다. 글자가 든 id 로 바꿨다.

### 14.5 실제 자료(계획만 · 쓰기 · DB 없음 · 2026-12-11)

- 변형: `review: []` 인 판은 72 가운데 **고2/2026-2/mid 하나** — 새 `files` 견주기 · 그 회차 원본 견주기를 지나 통과(«같은 구간 묶음 19 · 20번»). 나머지 71 은 확인이 남았거나(`REVIEW_LEFT`) 그림 열쇠가 자리표. `files` 가 없는 옛 표지 3.
- 원본(스위치 `on`): `review: []` 인 8회차(고3 2025-1 · 2026-2 · 중1 2025-2 · 2026-2 · 중2 2026-1 · 2026-2 · 중3 2025-2 · 2026-1) 모두 통과 — 원본 세트 갈래가 쓴 `files`(음원은 폴더 밖 원본 음원) 와 지금 바이트가 같다.

## 15. 싣기의 VBR 거절(7차 · 2026-12-11 — 리드 지시 · §14.3 의 권고)

혼자 연습은 회차 음원 전체 안을 `currentTime` 으로 옮겨 문장 구간을 튼다 — VBR 이면 Safari 등에서 문장 경계가 어긋난다. 지금 데이터는 96개 모두 CBR 이지만(§14.3) 앞으로 들어올 파일이 조용히 VBR 이 되지 않게 싣기가 거절한다.

| 자리 | 한 것 |
|---|---|
| 판정 `practiceVariableBitrate`(`mediaMap.ts`) | 엄격한 프레임 읽기(`parseMp3`) 그대로 읽고 — ① 첫 프레임의 머리 표지가 `Xing`(LAME 의 VBR 표지) · `VBRI`(36바이트 자리) 면 VBR ② 소리 프레임(머리 프레임을 뺀)의 비트율이 둘 이상이면 VBR(머리 없는 VBR). `Info`(CBR 표지)는 통과 — 머리 프레임은 태그를 담느라 비트율이 다르므로(시험 소리는 182바이트) 비트율 셈에서 뺀다. 표지 자리는 `parseMp3` 와 같은 셈(MPEG 판 · 채널 · CRC) |
| 싣기 `planPracticeSetFolder` | 음원이 풀린 뒤 원본 · 변형 모두 — VBR 이면 사유 코드 하나 `AUDIO_VBR`(까닭: 어느 표지인지 · 비트율이 몇 가지인지 · «CBR 로 다시 구운 뒤 싣습니다»). 프레임 머리를 못 읽으면 `AUDIO_INVALID`(닫힌 쪽) |

- 시험(RED 먼저 — Xing 줄에서 «거절 없음»으로 빨강 확인): 새 시험 소리 없이 있는 지어낸 사인파 둘로 — Info 머리 · 비트율 하나(`tone-info-28s.mp3`) 통과 · 같은 바이트의 표지만 `Xing` 으로 거절 · 36바이트 자리 `VBRI` 거절 · 머리를 뗀 두 흐름(8k · 64k — `tone-mpeg2.mp3`)을 이은 것 거절(«2가지») · 머리를 뗀 8k 하나 통과 · 원본도 같은 규칙.
- 변이 7 — **모두 잡힘**: Xing 무시 · VBRI 무시 · 비트율 고름 안 봄 · Info 머리 프레임도 비트율에 셈 · Info 도 VBR 로 · 싣기 거절 뺌 · 표지 자리의 CRC 셈 틀림.
- 실제 자료(계획만): 검수 끝 변형 1(고2/2026-2/mid) · 원본 8회차 모두 그대로 통과(전부 CBR — §14.3).

