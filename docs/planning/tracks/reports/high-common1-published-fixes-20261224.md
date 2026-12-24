# 공통수학1 공개 문항 고침 · 한 문항씩 바꾸는 도구 (2026-12-24)

가지 `chrismathone/bank-high-common1-pubfix-20261224`. 🔴 운영 DB 에는 아무것도 쓰지 않았다(읽기도 안 했다). main 에도 올리지 않았다.
바꾼 문항의 앞뒤 글 전부는 [high-common1-published-fixes-20261224-items.md](high-common1-published-fixes-20261224-items.md) 에 있다(141문항 · 옛/새 외부 ID · 바뀐 줄).

## 1. 결과 한눈에

| | 값 |
|---|---|
| 옛 명부(운영에 공개된 판) | `3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4` — 87묶음 4,350행 |
| 새 명부 | `dde607fabc933df5d59b74f60bfd29b9e65bd6a49ef3641d87e2d670204218f1` — 87묶음 4,350행 |
| 그대로인 행 | 4,209 — 외부 ID · 행 지문(`rowDigest`)까지 같다(`diffManifests` 가 견준다) |
| 바꾼 문항 | 141 (36유형 · 12묶음) — **정답은 141개 모두 그대로**, 발문의 조건값(자리)도 그대로 |
| 새 행 / 옛 행 | 141 / 141 — 새 행은 새 외부 ID, 옛 행은 운영에 남아 출제에서만 빠진다 |
| 표기 전수(4,350문항, `scan.ts`) | 68건(43행) → 58건(37행). «겹친 부호» 4 → 0 · «문자 하나에 괄호» 5 → 0 · «0에서 뺌» 3 → 2. 남은 «0을 더함» 48 · «0의 제곱» 6 · «0에서 뺌» 2 · «소수점» 2 는 풀이가 일부러 보이는 계산 줄이다(앞선 전수에서 하나씩 읽음) |
| 계수 «1x» · «0x» | 0건(고치기 전에도 0) |

### 어떻게 «그대로인 문항은 한 글자도 안 바뀌게» 했나

행 지문에는 유형의 판 번호와 그 묶음 전체의 명부 판이 들어 있어, 유형 하나의 글을 고치면 같은 묶음의 고치지 않은 49행까지 지문이 바뀐다. 그래서

- `src/lib/examStudy/families/high/published.json` — 공개한 870유형의 판 번호와 문항별 글 지문을 얼렸다(`scripts/qa/high-items/adoption/pin.ts` 가 쓴다 · 얼릴 때 명부를 다시 만들어 견준다). 차시를 새로 공개할 때 `pin.ts --add`.
- `family.ts` — 공개한 유형은 얼린 판 번호를 쓰고, 글 지문이 얼린 것과 다른 문항만 `revisions` 로 모은다. `adoptHigh.ts` 는 그 문항의 외부 ID 에 새 글 지문을 더한다 → 새 행. 고치지 않은 문항은 글 · 외부 ID · 지문이 그대로다.
- 고침은 공개 차시 파일(`common1/p01.ts` …)을 건드리지 않고 `families/high/fixes.ts` 의 층으로 `highItemFamilies()` 에만 덧씌운다(확장 판은 같은 풀이 함수를 쓰므로). 조건값 · 정답 · 발문 틀 차례 · 그림이 바뀌면 던진다. 객관식은 고친 오답이 넷이 안 되거나 정답 번호를 지킬 수 없으면 그 문항은 고치지 않는다(`FIX_SKIPS`).
- 확장 판(x1)의 문항은 고치기 전과 글자까지 같다(확장 판 전 유형을 기준 커밋과 견줌).

## 2. 바꾼 문항 — 유형별

| 차시/형식 · 유형 | 수 | 무엇이 틀렸고 무엇을 고쳤나 |
|---|---|---|
| HC10101/서술형 · only-one-multiplier | 2 | 발문 «$kA+-6B$» · «$kA+-9B$» → «$kA-6B$» · «$kA-9B$». 틀 «$kA+@B$» 에 `signed` 를 켰다(음수 자리 앞의 «+»를 지운다 · 양수 문항의 글은 그대로라 바뀌지 않는다). **같은 꼴의 틀을 다른 파일에서 찾아 본 결과**: 공개한 4,350문항 전수에서 «+-» 는 이 두 문항뿐이었다 |
| HC10101/단답형 · total-is-constant | 1 | 해설 «$(a)x^2$» → «$ax^2$» |
| HC10101/서술형 · expressible-parameter | 1 | 채점 기준 대안 «$n=0-m$» → «$n=-m$» |
| HC10102/객관식 · four-linear-pair-sum | 3 | 공개-91: 오답 «$a$가 들지 않은 곱의 합에 $a$를 더한 값» 의 설명이 «$a$를 다른 한 상수항과만 곱했다» 여서 그 값에 이르지 않았다 → «$a$와 다른 상수항의 합을 곱하지 않고 $a$만 더했다». 발문은 같다 |
| HC10103/서술형 · volume-of-cut-cube | 1 | 채점 기준 대안 «$(x)^2$» → «$x^2$» |
| HC10111/서술형 · match-the-three-letter-formula | 1 | «$y^3=(y)^3$, » → «$y^3$은 $y$의 세제곱이고 » |
| HC10201/서술형 · real-pure-never-zero | 5 | 발문이 «$z=0$이 되는 실수 $k$가 없는 **이유**» 를 묻는데 그 이유를 보는 채점 기준이 없었다 → 풀이 넷째 줄을 채점 기준으로(부분 «$z=0$이려면 … 모두 $0$이어야 함을 썼다» · 대안 «두 식을 연립하여 만족하는 $k$가 없음을 보여도 된다» · 오류 «하나만 $0$이 되어도 $z=0$이라고 하였다») |
| HC10201/서술형 · why-real-is-needed | 5 | «항상 옳은 것은 아님을 설명» 하라는데 첫 기준은 $x$ 의 값만 봤다 → 반례인 까닭(수호의 말과 다름)까지 한 기준으로. 부분 «주어진 $y$의 값을 대입하여 $x$의 값을 구하였으나 수호의 말과 다름을 밝히지 않았다» |
| HC10201 의 나머지 «이유» 서술형 | 0 | prove-zero-needs-both-zero · never-pure-imaginary 는 첫 기준이 이미 까닭을 채점한다 — 고치지 않았다 |
| HC10206/서술형 · prove-conjugate-is-root | 5 | 증명하라는데 증명을 보는 기준이 없어 증명 없이 만점이었고, 첫 기준의 부분 점수(«실수 계수라는 조건을 썼다»)가 증명의 일을 다시 셌으며, 대안(«한 근만 대입»)이 «이를 이용하여» 를 따르지 않았다 → 증명 기준 · 적용 기준을 나누고 같은 일을 두 번 세지 않게. 총점 7점 |
| HC10206/객관식 · real-cube-of-imaginary-root | 4 | 모자란 오답을 정답 옆의 수로 채우고 까닭을 «음수인 값만 답으로 보았다» 로 되풀이했다 → 실제 잘못의 값(합의 부호 · 절댓값 합 · 큰 값/작은 값만 · 곱 · $b=a^2/k$ 의 $k$ 실수 · 제곱합 · 세제곱합). 정답 번호는 그대로(①③④⑤). 다섯째 문항은 고칠 것이 없어 그대로 |
| HC10105 · HC10106 (p05 · p06) | 113 | 확장 판 보고서(`high-common1-expand-b-20261223.md` §1 · §3)가 짚은 «공개분의 흠» — 실제 잘못의 값이 아닌 오답 설명 · 차수로 지울 수 있는 보기 · 뒤 차시의 대안 · 답이 맞아도 깎이는 «쓰지 않았다» 오류 · 부분 점수가 «맞게 한 일» 을 적은 것. 확장 판의 `patch` · `wrong` 고침(`x05.ts` · `x06.ts`)을 같은 함수(`more.ts` 의 `amend`)로 공개한 판에 썼다. 객관식 32 · 서술형 81 — 유형별 수는 아래 |

p05 · p06 유형별: HC10105 객관식 dividend-from-quotient 3 · divisor-from-quotient 4 · quadratic-divisors-of-quartic 3 · remainder-by-quadratic 5, 서술형 all-exact-quadratic-divisors 5 · division-and-its-check 2 · height-from-volume 5 · remainder-after-multiplying 5 · remainder-by-product-of-quadratics 5 · repair-of-wrong-divisor 5 · two-divisions-in-a-row 5 · unfinished-division 5 · uniqueness-of-division 5. HC10106 객관식 dividend-from-two-rows 4 · exact-twice-by-the-same-divisor 1 · least-coefficient-by-divisors 3 · quotient-with-missing-terms 4 · read-the-table 5 · unknowns-on-both-sides 4, 서술형 constant-middle-row 5 · larger-remainder 5 · least-value-by-recentering 5 · only-one-recentered-form 5 · same-remainder-for-three-divisors 5 · synthetic-for-scaled-divisor 5 · tables-with-the-same-last-row 5.

### 실제 흠이 아니라서 · 고칠 수 없어서 그대로 둔 것

| 대상 | 까닭 |
|---|---|
| p05 · p06 객관식 17문항(divisor-from-quotient 1 · quadratic-divisors-of-quartic 2 · quotient-with-missing-terms 1 · unknowns-on-both-sides 1 · dividend-from-two-rows 1 · least-coefficient-by-divisors 2 · exact-twice-by-the-same-divisor 4 · integer-value-by-two-divisions 5) | 확장 판의 고침은 확장 판의 조건에서 오답 넷이 남도록 지어졌다. 공개한 조건에서는 실제 잘못의 오답이 넷이 안 되거나, 넷이어도 정답 번호를 지킬 수 없다(번호를 바꾸면 «정답 그대로» 가 깨진다). 문항별 까닭은 `FIX_SKIPS` 가 낸다. 지금 글 그대로 둔다 |
| HC10105 square-values-of-quartic | 짚인 «$n$이 자연수이면 (일차식)은 양수» 는 일차식이 늘 양수(공개한 다섯 문항 모두 $n+1$ 꼴)일 때는 참이다. 공개한 문항에서는 흠이 아니다 |
| HC10105 common-remainder · HC10106 table-for-scaled-divisor | 고침을 써도 공개한 문항의 글이 같다(흠은 확장 판의 조건에서만 났다) |
| HC10206 real-cube-of-imaginary-root 의 «답이 $-m$ 의 되풀이» | 발문의 조건을 바꿔야 고친다 — «조건값 그대로» 를 벗어나 하지 않았다 |
| HC10206 prove-conjugate 의 «답 기준 + 마지막 줄에 $m, n$» | 저장소의 다른 서술형과 같은 관례다(최종 답 기준). 같은 일을 두 번 세는 것은 아니라 두었다 |
| HC10102 확장 판 보고서의 나머지 지적 | 확장 판의 고침에 관한 것이다. 공개분의 지적은 공개-91 하나였다(위에서 고침) |
| HC10103 | 확장 판 보고서에 «공개분의 흠» 목록이 없다(독립 검토 전). `x03.ts` 의 주석이 공개분의 흠 몇 가지(167 · 199 · 255 · 450 · 589 · 620 행 근처)를 적어 두었는데 이번에는 다루지 않았다 — volume-of-cut-cube 의 «$(x)^2$» 만 고쳤다. 다음 차례로 남긴다 |
| 다른 차시의 «채운 오답의 까닭 되풀이» | 같은 꼴(이웃한 수로 채운 오답에 같은 까닭)이 다른 차시에도 있을 수 있다. 이번 범위(지시서의 차시 · 보고서의 공개분 흠) 밖이라 세지 않았다 |

## 3. 한 문항씩 바꾸는 도구

`scripts/qa/high-items/adoption/swap.ts` · `published.ts`, 명령은 `run.ts` 의 `archive` · `swap-*` 다섯. 기존 `withdraw` 는 묶음 전체만 거둔다 — 이 도구는 문항 단위다.

- **차이는 명부끼리 외부 ID 로** 견준다(`diffManifests`). 그대로 · 새 행 · 옛 행으로 나누고, 같은 ID 인데 지문이 다르면 멈춘다. 수나 지문을 코드에 적지 않는다 — 옛 명부는 `scripts/qa/reports/high-common1-items/published/<지문>.json.gz` 에 보관하고(`run.ts archive` · 이번에 `3f0406…` 과 `dde607…` 둘), 지금 명부와 견준다. 명부가 차시를 더해 커지면 새 묶음은 `fresh` 로 따로 알리고 이 도구는 건드리지 않는다(`write` · `release` 의 몫).
- **swap-write** — 새 행만 검수 대기로 넣는다. 옛 행이 옛 지문 그대로 DB 에 있어야 한다. 승인 표(`problem_engine_approval`)가 있으면 **같은 거래에서** 새 행의 승인(새 명부 지문)을 넣는다(`storePendingAdoption` 의 `afterStore`). 승인을 못 넣으면 문항도 들어가지 않는다(시험).
- **swap-release** — 새 행만 묶음마다 한 거래에서 승인(`releaseBatch` 를 새 행만으로).
- **swap-withdraw** — 먼저 **모든 묶음**의 새 행이 DB 에 있고 · 승인됐고 · 교재 자격 식을 지나는지 본다. 하나라도 아니면 아무것도 거두지 않는다. 그 뒤 묶음마다 한 거래에서 그 묶음의 새 행을 다시 잡아 보고, 승인돼 있던 옛 행만 원장에 적은 뒤 검수 대기로 돌린다. **지우지 않는다.**
- **swap-revert** — 묶음마다 한 거래에서 새 행을 검수 대기로 돌리고, 원장에 «거두었다» 고 적힌 옛 행 가운데 지문이 그대로이고 검수 대기인 것만 자격을 다시 본 뒤 승인한다(원장에 없는 행은 되살리지 않는다). 새 행은 지우지 않는다.
- 원장 `swap.ndjson` 은 쓰기 전에 적는다. 끊긴 뒤 다시 돌리면 남은 것만 하고, 두 번 돌려도 결과가 같다.
- 겹침 검사: 해설 · 채점 기준만 고친 새 행은 옛 행과 발문이 같다. **같은 유형의 옛 행**과 같은 발문은 겹침으로 세지 않는다(`store.ts` 의 `Retired` — 다른 유형이면 그대로 겹침). 같은 예외를 제품의 저장 함수에도 넣었다(`storePendingAdoption` 의 충돌 규칙 — 같은 `logicalKey` 의 엔진 행).
- 엔진 문항 목록(`highItemEntries.json`)은 지금 명부 + 옛 행이다(`entries.ts` 의 `withRetired`, 906무리 = 4,350 + 141). 옛 행은 검수 대기라 출제에 안 나가고, 되돌리면 다시 엔진 문항으로 열린다. `OPEN_MANIFESTS` 에 새 지문을 더했다(더하기만).

### 시험지 · 교재에 담긴 옛 문항은 그대로 보이고 인쇄된다(코드로 따라감)

- 시험지 인쇄 `src/app/(main)/tests/[id]/print/page.tsx:25-45` — `testProblems → problem` 을 검수 상태 조건 없이 읽고, 스냅숏이 있으면 스냅숏이 이긴다(`hydrateTestSnapshots`, `src/lib/tests/loadSnapshotAssets.ts:58`).
- 교재는 발행 때 고정한 `textbook_problem_snapshot`(`src/lib/textbook/server/items.ts:239 · 273 · 362`)을 읽는다 — 문항 행의 상태와 상관없다.
- 다시 발행(`src/lib/textbook/server/reissue.ts:125`)은 `problemIneligibleReason` 으로 검수 대기 문항을 막는다 — 거둔 옛 행이 새 교재에 다시 들어가지 않는 것이 맞는 동작이다.
- 거두기는 `review_status` 만 바꾼다. 승인 표의 취소 트리거는 이 칸을 보지 않으므로 옛 행의 승인도 남아 되돌릴 수 있다.

### 시험

`src/__tests__/api/highItemsSwapPglite.test.ts`(PGlite · SQL 형은 모두 명시 변환) — 옛 명부의 세 묶음(내용이 바뀐 행 · 발문이 같은 행 · 서술형 기준)을 공개한 운영에서 시작한다. 옛 행은 고치기 전에 받아 둔 고정본(`published/3f0406….retired-items.json.gz`)에서 넣고 옛 지문과 견주므로 고정본이 운영 글 그대로인지도 본다. 9개:
차이 셈 · 같은 ID 다른 지문은 멈춤 / 같은 유형 옛 행의 겹침 예외(다른 유형이면 겹침) / **틀린 차례**(넣기 전 승인 · 넣기 전 거두기) / 승인 표와 한 거래(승인이 실패하면 문항도 없음) / **끊김**(넣기 · 거두기 둘 다, 다시 돌리면 남은 것만 · 두 번 같음) / **새 행 빠짐 · 미승인**이면 하나도 안 거둠 / **되돌리기**(두 번 같음 · 원장에 없는 행은 안 살림) / 승인 표 모드의 같은 차례 · 옛 승인이 없으면 되살리지 않음. 바꾸는 묶음 밖의 문항 · 메타데이터 · 승인은 지문까지 그대로인지 매번 본다. 전체 확인을 빼는 변이를 넣으면 4개가 운다(확인함).

함께 돌린 것: 관련 단위 시험 16파일 2,200개 · `highItemsAdoptionPglite` · `highItemsReleasePglite` · `engineApprovalSwitchPglite` · `highReasoningAdoptionPglite` 전부 통과, 타입 검사 통과. `highReasoningAdoptionPglite` 의 첫 시험은 기준 커밋에서도 18~19초로 20초 상한에 붙어 있어, 기계가 바쁘면 시간 초과로 떨어진다(이번 고침과 상관없음).

## 4. 운영 차례 (총괄이 한다)

`T="npx tsx --conditions=react-server --env-file=<.env> scripts/qa/high-items/adoption/run.ts"`, `OLD=3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4`, `NEW=dde607fabc933df5d59b74f60bfd29b9e65bd6a49ef3641d87e2d670204218f1`. 다섯 명령에 늘 같은 `--out` 폴더(원장 `swap.ndjson` 이 거기 쌓인다).

1. 이 가지를 병합 · 배포한다. 배포만으로는 운영이 바뀌지 않는다 — 목록에 옛 행이 그대로 있고, 새 행은 아직 DB 에 없다. (승인 표로 출제 중이면 `OPEN_MANIFESTS` 의 `NEW` 가 배포된 뒤에 3번.)
2. `$T swap-check --out <폴더> --old-manifest-sha $OLD` — 읽기만. 새 행 141 은 `missing`, 옛 행 141 은 `approved` 여야 한다. `$T check --out <폴더>` 도 겹침 0 · 형식 판 같음.
3. `ALLOW_SHARED_IMPORT=1 $T swap-write --out <폴더> --old-manifest-sha $OLD --manifest-sha $NEW --apply`
4. `swap-check` — 새 행 `pending` 141. 원하면 새 행을 사람이 읽는다(앞뒤 글은 items 문서).
5. `ALLOW_SHARED_IMPORT=1 $T swap-release --out <폴더> --old-manifest-sha $OLD --manifest-sha $NEW --apply --open-high-common1`
6. `ALLOW_SHARED_IMPORT=1 $T swap-withdraw --out <폴더> --old-manifest-sha $OLD --manifest-sha $NEW --apply`
7. `swap-check`(새 행 `approved` 141 · 옛 행 `pending` 141) · `check` · 범위별 수량 다시 세기(평소 `release` 뒤와 같다).

### 되돌리기

- `ALLOW_SHARED_IMPORT=1 $T swap-revert --out <같은 폴더> --old-manifest-sha $OLD --manifest-sha $NEW --apply` — 옛 행이 다시 승인되고 새 행은 검수 대기. 새 행은 지우지 않는다(이미 시험지에 담겼을 수 있다).
- 코드까지 되돌릴 때는 **DB 먼저(swap-revert) · 코드 나중**. 옛 코드의 목록에는 새 행이 없어, 새 행이 승인된 채로 코드를 먼저 되돌리면 엔진 목록 밖의 승인된 고등 행이 생긴다.
- 6번 전(옛 행을 거두기 전)에 멈추면 운영의 출제는 옛 행 그대로다. 새 행만 승인된 상태(5번 뒤)는 같은 문항의 옛 판과 새 판이 함께 출제될 수 있으니 5 → 6 은 잇달아 한다.

## 5. 하지 않은 것

- 운영 DB 에 쓰기 · 읽기(위 차례는 총괄 몫). main 병합.
- 실물 인쇄 검수 — 지면의 꼴은 바꾸지 않았고 글만 바뀌었다. 바뀐 141문항이 든 시험지를 한 번 뽑아 보면 좋다.
- §2 «그대로 둔 것» 의 항목(특히 HC10103 `x03.ts` 주석의 공개분 흠, 다른 차시의 같은 꼴 전수).
- 확장 판(x1) 명부는 다시 만들지 않았다 — 확장 판 문항이 고치기 전과 글자까지 같음을 견주었다.
