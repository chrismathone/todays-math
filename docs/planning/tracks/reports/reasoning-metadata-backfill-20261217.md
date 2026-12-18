# 추론 갈래 문항의 빠진 메타데이터 채우기 — 2026-12-17

원장님 «다른 문항과 모든 것이 같게». 운영 추론 갈래(`reasoning:reasoning-*`) 문항 가운데 `problem_metadata` 가 없는 행을
채택 길이 쓰는 값 그대로 채우는 도구와 그 드라이런. `--apply` 는 리드가 돌린다. 앞 일: 본래 서술형 30행 이전
([native-desc-to-reasoning-20261217.md](native-desc-to-reasoning-20261217.md)).

## 1. 지금 수 (운영 · 읽기 전용 거래 · 2026-12-17 17:40 KST 무렵)

추론 갈래 행 1,628 = 메타데이터 있음 470(채택으로 440 + 30행 이전 30) + **없음 1,158**(30행 이전 뒤에도 그대로).

| 나눔           | 없음 1,158 의 몫                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| 학년           | 중1 372 · 중2 432 · 중3 354 (초4 15행은 이전 30 — 다 있음)                                                     |
| 적재 날짜(KST) | 12-15 1,045(13시 48 · 14시 934 · 15시 37 · 16시 20 · 17시 6) · 12-16 113(00 ~ 16시 — 16시만 7행 중 2행은 있음) |
| 갈래           | 1,588 갈래 가운데 1,142 갈래가 «전부 없음» · 446 갈래가 «전부 있음» · 섞인 갈래 0                              |
| 상태           | 전부 approved · shared · direct_use_allowed · 채택 교사 1명(있음 440 과 같은 사람)                             |

까닭: 채택 길(`storePendingAdoption` → `storeProblemMetadata`)이 메타데이터를 쓰기 시작한 것이 `78d9e6f18`(12-16 16:57)이다 —
생성 결과에 메타데이터가 붙은 것도 같은 커밋. 그 앞의 채택은 문항 행만 넣었다. 12-17 적재 419행은 다 있다.

## 2. 기존 도구는 이 행들을 못 덮는다 → 넓혔다

`scripts/db/enrich-legacy-engine-problem-metadata.ts` 는 ⑴ 바깥 열쇠 `engine-mid:` · `engine-mid-combo:` · `engine-mid-judge:` ·
`engine-elem:` · `engine-native-desc:` 행만 읽고 ⑵ **이미 있는** `existing_bank` 메타데이터에 유형 · 생성 씨앗을 덧붙이기만 한다
(없는 행은 `missingMetadata` 로 세기만). 추론 갈래 행은 바깥 열쇠가 `reasoning:<sha256>` 이고 메타데이터가 아예 없다.

그래서 같은 도구에 `--reasoning` 갈래를 더했다(본문은 새 파일 `scripts/db/enrich-reasoning-problem-metadata.ts` — 채택 길의
`server-only` 코드를 쓰므로 그 갈래에서만 싣는다).

```sh
node --conditions=react-server --import tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts --reasoning      # 드라이런
ALLOW_SHARED_IMPORT=1 … --reasoning --apply --expect-rows 1158 [--backup <실행 기록 파일>]                                      # 리드만
ALLOW_SHARED_IMPORT=1 … --reasoning --revert <실행 기록 파일>
```

### 값은 채택 코드가 낸다 — 도구가 따로 짓지 않는다

행마다 ⑴ 바깥 열쇠(`reasoning:sha256([갈래, 조건])`)에 맞는 사례를 지금 갈래에서 찾고 ⑵ 그 사례가 변형 0 으로 나오는
요청(갈래 하나 · 1문항 · 서술형)으로 `generateExamStudy` 를 다시 돌려 ⑶ 채택 준비 `prepareReasoningAdoption`(검산 · 그림 ·
단원 · 형식 · 메타데이터)을 그대로 지난 값만 쓴다. 다시 만든 행이 DB 행과 **칸마다 바이트까지 같을 때만** 채운다 — 바깥 열쇠 ·
갈래 키 · 유형 · 문항 형식 · 난도 · 본문 · 답 · 채점 기준이 붙은 풀이 · 그림 SVG · 실제 형식 · 형식 지문 · 단원(학년 · 대단원 · 소단원).
그림 행(51)은 저장된 SVG 를 채택 준비의 그림 검사(선분 · 원 · 점 · 직각 · 표기 수)에 그대로 넣는다 — 다시 그리지 않는다.

**방법의 검산** — 메타데이터가 있는 440행을 같은 길로 다시 만들면 249행은 모든 칸이 같고, 191행은
`generation.manifestVersion` **한 칸만** 다르다(씨앗 · 변형 · 갈래 판 · 논리 열쇠 · 내용 지문 · 채점 기준 · 개념 연결까지 같다).

### 한계 하나 — `manifestVersion`

도구가 채우는 값은 **재생 시점 값**이다. 재생에 사용한 갈래 묶음과 현재 등록부에서 계산한 해시다. 메타데이터가 없는
행은 채택 당시 이 필드 값이 남아 있지 않다. 기존 440행에는 각 채택 요청의 갈래 묶음과 당시 등록부에서 계산한 해시가
290가지 있다.

### 적용과 되돌리기

- 기본은 드라이런(`SET TRANSACTION READ ONLY` 를 확인한 거래 — 읽기만). 쓰기는 `ALLOW_SHARED_IMPORT=1`, `--apply` 는 `--expect-rows` 필수.
- 걸림이 하나라도 있으면 `--apply` 는 멈춘다(`REASONING_METADATA_HAS_ISSUES`).
- 한 거래(SERIALIZABLE)에서 문항과 단원을 잠그고 계획과 대조한다. 행 지문에는 단원 ID 와 학년 · 대단원 · 소단원 이름이 모두
  들어간다. 행 지문이 달라지거나, 대상 행에 메타데이터가 생기거나, 계획 밖에 메타데이터 없는 새 행이 생기면
  `REASONING_METADATA_PLAN_STALE` 로 중단한다. `INSERT … RETURNING` 이 돌려준 ID 를 기준으로 추가한 행 수와 문항·메타데이터
  지문을 다시 확인한다.
- **커밋 뒤에만** 해당 ID 와 지문을 실행 기록에 저장한다. 거래가 실패하면 실행 기록이 생기지 않는다. 기본 경로는
  `scripts/import/ledgers/reasoning-problem-metadata-20261217.json` 이며, 파일이 이미 있으면 적용을 중단한다. 기록 쓸 때도
  `wx` 로 새 파일만 만들고 `fsync` 한다. 커밋 뒤 파일 쓰기에 실패하면 오류에 복구 가능한 기록을 함께 출력한다. 커밋 직후
  파일을 만들기 전에 프로세스가 강제 종료되면 기록 발급을 확인할 수 없으므로, 그 상태에서 되돌리기를 실행할 수 없다.
- **문항 행은 한 칸도 안 건드린다** — 메타데이터 표에 넣기만 하므로 무효화 트리거(`invalidate_problem_metadata` ·
  `problem_zz_actual_format_invalidate`)가 울지 않는다.
- `--revert` 는 커밋을 확인한 형식(`reasoning-problem-metadata-committed`)의 실행 기록을 받아, 기록에 있는 ID 의 문항과
  메타데이터 지문이 모두 같을 때만 해당 메타데이터를 지운다. 하나라도 어긋나면 거래를 취소하고 사유와 행 수를 출력한다
  (`REASONING_METADATA_REVERT_REFUSED`). 이전 형식의 백업은 `REASONING_METADATA_BACKUP_KIND` 로 거절한다.

## 3. 드라이런 (운영 · 읽기 전용 · 이 도구 그대로)

```
fill 1158 · done 470 · issues []
byGrade  중1 372 · 중2 432 · 중3 354
byDay    12-15 1045 · 12-16 113
families 1142 · manifests 114
contentDomains  change_relation 424 · data_possibility 103 · number 179 · shape_measure 452
abilityDomains  reasoning 1158
detailKeys      [abilityEvidence,conceptLinks,difficultyBasis,generation,representation,rubric,typeLabel,verification] 1107
                [… 위 + figureKinds] 51
```

표본 한 행(값이 아닌 칸은 생략 — 문항 글 · id · 바깥 열쇠 · 조건 값은 요약에 싣지 않는다):
`provenance engine · contentDomain change_relation · abilityDomain reasoning · typeKey reasoning-m1-lesson-reflect ·
typeLabel «첫 대칭축을 잃어버린 이동 기록» · abilityEvidence reviewed-reasoning-method · conceptLinks m1-04-02-c2/c4/c5(target) ·
representation text · verification [independent-solution, native-rubric] · 채점 5점 · generation {engine exam-study ·
engineVersion exam-study-1 · familyVersion 1-6568706573f9 · origin authored · seed 0 · variant 0 · contentDigest …}`.

`detailKeys` 두 꼴은 메타데이터가 있는 440행의 두 꼴(그림 없음 392 · 그림 48)과 같다.
못 채우는 행: **0** — 1,158행 모두 다시 만든 행과 칸마다 같았다.

## 4. 메타데이터 말고 다른 칸 — 같은 갈래의 기존 행과 견준 표

운영 · 읽기 전용. «없음» = 메타데이터가 없는 1,158 · «있음» = 채택으로 메타데이터가 있는 440 · «이전» = 30행 이전.

| 칸                                                                       | 없음 1,158                                                 | 있음 440                                                      | 이전 30                            | 어긋남                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------- |
| source                                                                   | manual                                                     | manual                                                        | manual                             | 없음                                                |
| problem_type                                                             | 서술형                                                     | 서술형                                                        | 서술형                             | 없음                                                |
| question_type                                                            | 서술형                                                     | 서술형                                                        | 서술형                             | 없음                                                |
| solution_source                                                          | original                                                   | original                                                      | original                           | 없음                                                |
| actual_format                                                            | descriptive                                                | descriptive                                                   | descriptive                        | 없음                                                |
| actual_format_version                                                    | format-v1:0abe8076… 하나                                   | 같은 값                                                       | 같은 값                            | 없음                                                |
| actual_format_digest                                                     | 전부 있음                                                  | 전부 있음                                                     | 전부 있음                          | 없음(1,158 모두 다시 센 지문과 같다 — §3)           |
| review_status · pool · direct_use_allowed                                | approved · shared · true                                   | 같음                                                          | 같음                               | 없음                                                |
| user_id                                                                  | 있음(채택 교사 1명)                                        | 있음(같은 교사)                                               | NULL(엔진 적재)                    | 없음                                                |
| external_id 꼴                                                           | `reasoning:<sha256>`                                       | 같음                                                          | `engine-native-desc:…`             | 이전 30 만 다르다(신분 — 일부러 둠)                 |
| figure_svg / figure_source                                               | 51 있음 · engine / 1,107 NULL                              | 48 · engine / 392 NULL                                        | NULL                               | 없음                                                |
| figure_urls                                                              | 0                                                          | 0                                                             | 0                                  | 없음                                                |
| question_group_key                                                       | NULL                                                       | NULL                                                          | NULL                               | 없음                                                |
| source_material_id · origin_problem_id · exam/school/score · source_file | 없음                                                       | 없음                                                          | 없음                               | 없음                                                |
| problem_code 꼴                                                          | J…-A/B/C/D…-…                                              | 같은 꼴                                                       | E…/J…                              | 없음                                                |
| problem_family 행                                                        | 전부 있음                                                  | 전부 있음                                                     | 전부 있음                          | 없음                                                |
| 해설의 채점 기준                                                         | 전부 있음                                                  | 전부 있음                                                     | 전부 있음                          | 없음                                                |
| 난도                                                                     | 기본 240 · 응용 204 · 심화하 231 · 심화중 235 · 심화상 248 | 응용 1 · 심화하 181 · 심화중 144 · 심화상 114                 | 응용 30                            | 분포만 다르다(갈래가 정한 값 — 다시 만든 값과 같다) |
| **problem_metadata**                                                     | **없음**                                                   | engine · reasoning · 개념 연결 · 채점 기준 · 검산 · 생성 기록 | engine(생성 기록은 legacy-math 꼴) | **이것만 — 도구가 채운다**                          |
| 개념 연결                                                                | 없음(메타데이터 안에 산다)                                 | 440 모두                                                      | 30 모두                            | 메타데이터와 같이 채워진다                          |

## 5. 최초 검증

- 새 시험 `src/__tests__/unit/enrichReasoningProblemMetadata.test.ts` 9개 — PGlite(실제 마이그레이션 사슬 + 트리거) 위.
  고정물은 채택 길 그대로(생성 → 채택 준비 → 채택 저장과 같은 칸, 메타데이터만 뺌)라 «채택이 썼을 메타데이터»가 정답이다.
  드라이런 계획 = 채택의 메타데이터와 바이트까지 같음 · 칸이 다른 행 · 맞는 사례 없음 · 등록부에 없는 갈래는 걸림 · CAS 셋 ·
  적용(문항 행 바이트 그대로 · 다시 돌리면 0) · 백업 한 번 · 되돌리기 · 되돌리기 거절 · 요약에 값 없음 · 명령 줄.
- 변이 여덟이 다 물렸다: CAS 의 새 행 · 행 지문 · 메타데이터 없음 검사 제거, 칸 대조 제거, 되돌리기 거절 제거, 되돌리기의 메타데이터 지문 대조 제거,
  요약에 조건 값 싣기, 걸림 관문 제거.
- 관련 시험 6파일(새 시험 · 옛 엔진 메타데이터 도구 · 역사 메타데이터 채우기 · 30행 이전 · 추론 채택 PGlite · 엔진 정의 SQL)
  35 통과 · 1 건너뜀(`WRITTEN_STOCK_ADOPTION_MANIFEST` 가 있어야 도는 시험 — 원래 건너뛴다) · 실패 0. 타입 검사 0 · ESLint 0.
- §3 드라이런은 백업 꼴을 «지문만»으로 바꾸기 전에 돌렸다 — 계획(다시 만들기 · 대조)은 그 뒤로 안 바뀌었다.

## 6. 독립 검수 지적 반영 — 2026-12-18

- 지연 유일성 제약으로 `INSERT` 이후 커밋을 실패시켜 적용 행과 실행 기록이 함께 남지 않는지 확인했다. 기록을 거래 시작 전에
  쓰는 변이에서는 파일이 생겨 회귀 시험이 실패했다. 변이는 원복했다.
- 학년 · 대단원 · 소단원을 하나씩 바꿔, 단원 ID 가 같아도 각각 적용이 중단되는지 확인했다. 되돌리기 시험은 실행 기록의 ID 와
  지문을 사용해 적용 행만 삭제하는 경우와, 커밋 전 형식의 백업을 거절하는 경우를 확인한다.
- 운영 읽기 전용 드라이런 1회에서 전체 1,766행 중 채울 행 1,158 · 메타데이터 있음 608 · 걸림 0을 확인했다.
  독립 검수 때보다 메타데이터가 있는 행이 15개 늘었다. 채울 행은 중1 372 · 중2 432 · 중3 354로 같았다.
- 변이를 원복한 뒤 관련 시험 2파일 17개와 `npm run type-check`, 변경한 TypeScript 파일의 ESLint를 통과했다.
  드라이런용 임시 환경 파일은 삭제했다.
