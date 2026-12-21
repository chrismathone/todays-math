# 교재 지면의 학원 이름을 지점마다 — 구현 계획과 기록 (2026-12-21)

원장님이 D-07 차례를 마치셨다(2026-12-21). 시안은 다시 묻지 않는다.

- Wire: `docs/design/mockups/textbook-academy-name-wire-20261221.html` → **B안**(지점관리의 «교재 표지» 탭)
- Hi-fi: `docs/design/mockups/textbook-academy-name-hifi-20261221.html` → **H3 «자리 조각 — 실제 크기»**(PC · 폰)
- 판 식별 글 `injaewon.textbook.*` 는 바꾸지 않는다(교환 판 · 렌더러 판 · 템플릿 판의 이름이지 지면 글이 아니다).

## 1. 이름이 박힌 자리 — 전수(열한 자리)

`grep -rn "인재원 수학\|INJAEWON" src`(시험 제외)로 다시 셌다. 파일 여섯 · 자리 열한.

| # | 자리 | 파일 · 함수 | 지금 글 | 바꾼 뒤 |
|---|---|---|---|---|
| 1 | 앞표지 맨 위 줄 | `render/blocks/front.ts` `renderCoverHtml` | `INJAEWON MATHEMATICS` | `{영문} MATHEMATICS` · 영문이 없으면 빈 자리표(학교급 글은 오른쪽 그대로) |
| 2 | 앞표지 제목 위 | 같은 함수 | `인재원 수학` | `{한글}` |
| 3 | 앞표지 맨 아래 | 같은 함수 | `<b>INJAEWON</b>` | `<b>{영문}</b>` · 없으면 빈 `<b>` |
| 4 | 정답과 해설 표지(맨 위 · 제목 위 · 맨 아래) | `render/solutions.ts` `renderSolutionsCoverHtml` | 위 셋과 같음 | 위 셋과 같음 |
| 5 | 본문 모든 쪽 머리말 | `render/html.ts` `renderPageHtml` | `인재원 수학` | `{한글}` |
| 6 | 본문 모든 쪽 꼬리말 | 같은 함수 | `INJAEWON◆` | `{영문}◆` · 없으면 마름모만 |
| 7 | 정답과 해설 쪽 머리말 · 꼬리말 | `render/solutions.ts` 쪽 틀 | 5 · 6 과 같음 | 5 · 6 과 같음 |
| 8 | 기억해 쓰기 칸 워터마크(원천 활동) | `render/sourceActivityCss.ts` `.recall-area:after` | `content:'INJAEWON'` | CSS 변수 — 칸 폭에 맞춰 글자를 줄인다(§4) · 없으면 `none` |
| 9 | 기억해 쓰기 칸 워터마크(은행 활동) | `render/blocks/bankActivities.ts` `.tb-bank-watermark` | 글 `INJAEWON` | 같은 CSS 변수(`::before`) · 줄이기 같음 |
| 10 | 책등 · 뒷표지 | `binding/spread.ts` `BRAND` | `인재원 수학` · `INJAEWON MATHEMATICS` · `INJAEWON` | `{한글}` · `{영문} MATHEMATICS` · `{영문}` · 없으면 빈 줄 |
| 11 | «제본소 파일» 창 견본 | `components/textbook/binding/BindingDialog.tsx` `MiniSpine` | `인재원 수학` | 그 판의 `{한글}` |

`render/html.ts` 의 `.replace(/^인재원\s*수학\s*/, "")`(옛 원고 제목 앞을 떼는 정규식)는 지면 글이 아니라 그대로 둔다.

**이름을 읽는 함수는 하나다** — `src/lib/textbook/academy.ts`. 기본값 상수 · 판본에서 읽기 · 지점에서 고르기 · 판본에 적을 꼴 · 워터마크 변수를 이 파일만 안다. 시험이 `src/` 전체(시험 제외)에서 두 글자를 찾아 이 파일 밖에서 나오면 운다(`textbookAcademyName.test.ts`).

## 2. 얼리는 자리 — 판본 설정의 선택 키로 정했다

### 2.1 두 길을 견주었다

| | A. 판본 설정(`textbookConfigSchema`)의 선택 키 `academy` | B. 판본 표(`textbook_edition`)의 새 칸 |
|---|---|---|
| 지면까지 가는 길 | 설정은 이미 렌더 모델(`model.config`) · 교환 JSON · 정답과 해설(`exchange.config`) · 제본소 묶음(`editionStructure` 가 DB 의 설정을 읽는다)으로 흐른다 — 새 배선이 없다 | 판본을 읽는 SELECT 마다 칸을 더하고 교환 JSON 에도 새 자리를 두어야 한다(조판기는 교환 JSON 만 본다) |
| 교환(주고받기) | 설정 안에 실려 같이 나간다 · 가져오면 그대로 들어온다 | 교환 꼴에 새 칸 — 어차피 교환 계약(strict)을 바꾼다 |
| 매니페스트 해시 | `manifestProjection` 이 `config` 를 통째로 넣는다 → 이름이 해시에 묶인다(발행본의 이름을 몰래 바꿀 수 없다) | 투영에 새 칸을 더해야 묶인다 |
| 발행 잠금 | 트리거 `textbook_guard_edition`(`20261209140000_textbook_three_editions`)이 `to_jsonb(NEW) - 'status' - 'retired_at' - 'updated_at'` 로 행 전체를 견준다 → 발행 뒤 설정은 못 바뀐다(저절로 잠긴다) | 행 전체 비교라 새 칸도 잠긴다 |
| 사본(새 판 · 복사본) | `createEdition` 이 원본 설정을 그대로 옮긴다 | INSERT 에 칸을 더해야 한다 |
| 배포 위험 | DB 변경 없음. 옛 배포판(이 키를 모르는 strict 계약)이 키가 든 판본을 읽으면 거절 → **되돌림 하한**이 생긴다 | DB 먼저가 강제된다. 판본을 읽는 곳 전부가 새 칸을 SELECT 하면 DB 가 안 올라간 상태에서 교재 화면 전체가 500 |

**A 를 골랐다.** 까닭: 지면 · 교환 · 해시 · 잠금 · 사본이 이미 설정을 따라 흐르므로 새 배선이 «적는 곳»뿐이다. B 는 이점 없이 읽는 곳을 다 고쳐야 하고, 교환 계약은 어느 쪽이든 바뀐다.

### 2.2 꼴과 «기본값이면 적지 않는다»

```ts
academy?: { name: string; latin: string | null }   // textbookConfigSchema 의 선택 키
```

- **기본값(«인재원 수학» · «INJAEWON»)과 같으면 키를 적지 않는다.** 침산 지점 · 지점 없는 계정의 교재는 지금과 설정 바이트까지 같고, 옛 배포판도 읽는다. 되돌림 하한은 «기본값이 아닌 이름이 든 판본»에만 걸린다.
- 키가 없는 판본(이번 배포 전에 만든 판본 전부)은 «인재원 수학» · «INJAEWON» 으로 그린다 — 옛 판 · 발행한 교재 · 그 제본소 파일이 어긋나지 않는다.
- 렌더러 판(`TEXTBOOK_RENDERER_VERSION`)은 **올리지 않는다.** 키가 없는 판본의 지면은 화소까지 같고(§7 실측), 올리면 진행 중인 발행 예약이 버려진다. 키가 든 판본은 배포 뒤에만 생긴다.

### 2.3 적는 곳 — 서버가 행위자의 지점에서 적는다

| 길 | 파일 | 처리 |
|---|---|---|
| 교재 만들기(빨리 만들기) | `server/quickCreate.ts` `createQuickTextbook` | 지점에서 읽어 적는다 |
| 구성 확인 미리보기 | `server/quickCreate/preview.ts` | 같은 도우미 — 미리보기 지면에도 같은 이름 |
| 새 교재(설정을 화면이 보냄) | `server/books.ts` `createBook` | 화면이 보낸 `academy` 는 버리고 지점에서 다시 적는다 |
| 교환 꾸러미 가져오기 | `server/imports.ts` | 꾸러미의 `academy` 는 해시 검증에만 쓰고, 저장할 설정은 가져오는 사람의 지점에서 다시 적는다(이제 그 학원이 찍는 책이다) |
| 설정 · 목차 저장 | `server/editions.ts` `saveStructure` | 저장된 `academy` 를 지킨다 — 화면이 보낸 값은 무시(초안도 처음 만든 때의 이름 그대로) |
| 새 판 · 복사본 | `server/books.ts` `createEdition` | 원본 판본의 설정을 그대로 옮긴다 → 이름도 원본 것 (**원장님께 여쭐 것 ①**) |
| 강의 QR 블록 갱신 | `server/quickCreate.ts` (같은 트랜잭션의 `UPDATE … "config"`) | 설정을 펼쳐 쓰므로 이름이 따라간다 |

지점에서 고르는 규칙(`branchTextbookAcademy`):

1. 지점이 없는 계정(최고관리자) → «인재원 수학» · «INJAEWON»
2. 지점에 저장한 이름이 있다 → 그 한글 · 영문(영문 칸이 비면 영문 없음)
3. 저장한 이름이 없다 → **지점 이름 · 영문 없음**(«데모 지점» · 새 지점). 지점 이름이 20자를 넘으면 앞 20자(**여쭐 것 ②**)

읽는 SQL 은 `SELECT "name", "textbook_academy_name", "textbook_academy_latin" FROM "branch" WHERE "id" = $1` 하나다(`server/academy.ts`). 행위자의 지점은 `authorizeTextbook` 이 요청마다 다시 읽은 지금의 값이다.

## 3. DB — 만들되 적용하지 않는다

마이그레이션 `prisma/migrations/20261221120000_branch_textbook_academy/migration.sql`

```sql
ALTER TABLE "branch"
  ADD COLUMN "textbook_academy_name"  VARCHAR(20),
  ADD COLUMN "textbook_academy_latin" VARCHAR(16);
-- CHECK: 이름은 앞뒤 공백 없음 · 1~20자 · 제어 문자 없음 / 영문은 ^[A-Z0-9]+( [A-Z0-9]+)*$ · 영문만 있고 이름이 없으면 안 됨
UPDATE "branch" SET "textbook_academy_name" = '인재원 수학', "textbook_academy_latin" = 'INJAEWON'
 WHERE "name" = '인재원 침산' AND "textbook_academy_name" IS NULL AND "textbook_academy_latin" IS NULL
   AND (SELECT count(*) FROM "branch" WHERE "name" = '인재원 침산') = 1;
```

- 칸 둘 다 비어도 된다(NULL = «지점 이름 · 영문 없음»). 판 번호 칸은 두지 않는다 — 저장은 «화면이 받은 값»과 «지금 값»을 Serializable 트랜잭션 안에서 견주는 값 기반 비교(CAS)로 충돌을 가른다.
- `VARCHAR(20)` 은 PostgreSQL 에서 글자(코드 포인트) 수다 — 화면 · 계약의 셈(코드 포인트)과 같다.
- **침산 처음 값을 이름으로 찾는다.** 지점 id 는 환경마다 다르다(운영 · 미리보기 · PGlite). 첫 지점 행 `00000000-0000-4000-8000-000000000101`(마이그레이션 `20260923171000_branch_membership` 의 «기본 지점»)이 운영에서 침산인지는 이 작업에서 운영 DB 에 접속하지 않아 확인할 수 없다. 운영 이름 «인재원 침산»은 기출분석 복사(`src/lib/exam-analysis/copy/run.ts` `TARGET_BRANCH_NAME`)가 이미 운영에 대어 쓴 값이다. 이름은 유일하지 않으므로 «정확히 한 행일 때만» 적는다.
- 위험: 적용 때 이름이 바뀌어 있으면 0행 — 침산 교재가 «인재원 침산» · 영문 없음으로 찍힌다. **적용 직후 확인 쿼리**(아래 §5)로 1행인지 본다. 0행이면 원장님이 «교재 표지» 탭에서 «인재원 수학» · «INJAEWON» 을 적으면 같은 상태가 된다.
- 에이와 연동의 지점 이름 자동 바꾸기(`src/lib/eywa/managedProvisioning.ts`)는 `name` 만 바꾼다 — 새 칸을 건드리지 않는다(시험으로 지킨다).
- Prisma: `Branch.textbookAcademyName String? @map("textbook_academy_name") @db.VarChar(20)` · `textbookAcademyLatin`.

## 4. 워터마크 — 칸 폭에 맞춰 글자를 줄인다

영문 16자 W · M 은 38pt 에서 칸 안쪽 169mm 를 넘는다(시안 맨 아래 검사: W×16 217.4mm · M×16 204.1mm).

- 쪽 `<article>` 의 style 에 변수 셋을 단다(기본값이면 달지 않는다 — 지금 지면과 같은 바이트의 style):
  `--tb-academy-mark`(CSS 문자열 또는 `none`) · `--tb-academy-mark-size` · `--tb-academy-container`
- 칸(`.recall-area` · `.tb-bank-recall-canvas`)은 `container-type:var(--tb-academy-container,normal)` — 기본값이면 지금과 같이 `normal`, 아니면 `inline-size`.
- 크기 = `min(38pt, calc((100cqi - N×5px) / A))` — N 은 글자 수(자간 5px 이 글자마다 붙는다), A 는 Noto Sans KR 700 의 대문자 · 숫자 · 띄어쓰기 advance 합(em). advance 표는 `academy.ts` 에 두고, 시험이 글꼴 파일(`public/textbook/editorial/fonts/NotoSansKR-700.ttf`)의 hmtx 를 읽어 표와 견준다.
- 다른 자리(앞표지 · 머리말 · 꼬리말 · 책등 · 뒷표지)는 시안의 잰 폭대로 상한 안에서 넘치지 않는다 — 실제 Chromium 시험(`textbookAcademyName.integration.test.ts`)으로 고정.

## 5. 배포 차례 — DB 먼저 · 코드 나중

1. **DB**: 마이그레이션 `20261221120000_branch_textbook_academy` 적용(리드 · 원장님 승인 뒤).
   적용 직후 확인: `SELECT "id","name","textbook_academy_name","textbook_academy_latin" FROM "branch" ORDER BY "created_at";` — 침산 한 행에 «인재원 수학» · «INJAEWON».
2. **코드**: 이 가지를 병합 · 배포.

거꾸로 가면: Prisma 가 `branch` 를 select 없이 읽는 곳(지점 관리 · 관리 콘솔 · 세션 갱신)이 새 칸을 SELECT 해 500, 교재 만들기는 `server/academy.ts` 의 SELECT 가 실패해 500. 옛 코드는 새 칸을 모르므로 DB 를 먼저 올려도 아무 일이 없다.

## 6. 되돌림 하한

- **이 가지의 병합 커밋이 하한이다** — 단, 하한은 «기본값이 아닌 이름이 든 판본»이 하나라도 생긴 뒤에만 걸린다. 키가 든 판본을 이 키를 모르는 옛 배포판이 읽으면 `textbookConfigSchema`(strict)가 거절한다(교재 화면 · 조판 · 제본소 파일).
- 판본에 키가 생기는 때: 배포 뒤 침산이 아닌 지점이 교재를 만들거나, 침산이 탭에서 이름을 바꾼 뒤 만들 때. 침산 · 지점 없는 계정이 기본 이름 그대로면 키가 생기지 않는다.
- DB 칸은 되돌림과 무관하다(옛 코드는 칸을 안 읽는다). 칸을 지우는 되돌림은 하지 않는다.

## 7. 시험 목록

| 파일 | 무엇을 |
|---|---|
| `src/__tests__/unit/textbookAcademyName.test.ts` | `academy.ts` — 기본값 · 판본 읽기 · 지점 고르기 · 정규화(NFC · 공백 · 대문자) · 상한(코드 포인트) · 판본에 적을 꼴 · 워터마크 변수 · advance 표 = 글꼴 hmtx · **전수 grep**(두 글자가 `academy.ts` 밖에 없다) · 열한 자리가 새 이름을 그린다 · 영문 없음이면 영문 줄이 빠진다 · 기본값이면 지금 HTML 과 같은 글 |
| `src/__tests__/unit/textbookAcademyName.integration.test.ts` | 실제 Chromium — 20자 한글 · 16자 영문(W · M)에서 자리마다 넘침 0 · 워터마크가 칸 안 |
| `src/__tests__/integration/textbookAcademyFreeze.pglite.test.ts`(PGlite) | 마이그레이션 CHECK · 침산 데이터 줄 · 얼리기(빨리 만들기 · 새 교재 · 가져오기 · 미리보기 · 구조 저장 보존 · 새 판 복사 · 발행 뒤 잠김) |
| `src/__tests__/api/branchTextbookCover.test.ts` | `/api/branch/textbook-cover` — 원장만 · 계약 거절(상한 · 글자) · 글꼴에 없는 글자 · 409 · 감사 |
| `src/__tests__/components/BranchTextbookCover.test.tsx` | 탭 화면 — 셈 빨강 · 저장 막음(글은 그대로) · 대문자 안내 · 영문 비움 안내 · 충돌 |
| 기존 시험 | `textbookV15Editorial` · `textbookBankActivityScaffolds` · `textbookBindingSpread` · `branchOwnerMenus` · `PrintCheck` · `PrintCheckTriage` · `devLauncherRegistry` · 교재 만들기 화면 시험 |

## 8. 원장님께 여쭐 것

1. **새 판 · 복사본의 이름** — 지금은 원본 판본의 이름을 그대로 옮긴다(«만든 교재는 그대로»). 이름을 바꾼 뒤 옛 교재의 새 판을 만들면 옛 이름이 찍힌다. 새 판은 지금 지점 이름으로 바꿀지.
2. **20자를 넘는 지점 이름** — 값을 안 적은 지점은 지점 이름을 쓰는데, 지점 이름은 100자까지다. 지금은 앞 20자만 쓴다.
