# 넘김 글 — 공통수학1 경우의 수 확장 (HC10303 조합 · HC10304 조 나누기) (2026-12-24)

이 맥이 느려져 크게 늘리는 일을 다른 맥미니로 옮긴다(총괄 msg_319c7ef8c686). 이 글만 읽고 이어 갈 수 있게 적는다.
가지 `chrismathone/bank-high-common1-expand-l-20261224` · 본 보고서 `high-common1-expand-l-20261224.md`(§12 등록 고침 · §13 통합 후보 표 · §14 채우기 첫 묶음).

## 1. 지금 수와 목표

| 차시 | 공개 | 확장 | 합 | 목표 | 남은 것 |
|---|---:|---:|---:|---:|---:|
| HC10303 조합 | 150 | 300 (첫 판 180 + 채우기 120) | **450** | 750 안팎 | 약 300 (새 유형 30 남짓) |
| HC10304 조 나누기 | 150 | 128 | **278** | 750 안팎 | 약 470 (새 유형 47 남짓 — 채우기를 아직 시작하지 않았다) |

수는 `.probe-l.ts` 의 «합»(공개 + 확장)이다. 경우의 수 단원 전체 3,000 은 다른 차시(HC10301 · HC10302)와 함께 맞춘다.

## 2. 파일

| 파일 | 상태 |
|---|---|
| `src/lib/examStudy/families/high/common1/x303fill.ts` | **끝남** — 새 유형 12 × 10 = 120. 이어 쓸 유형은 이 파일 끝(배열 안)에 더한다 |
| `src/lib/examStudy/families/high/common1/x303.ts` | `extra: firmSpecs([...x303Extra, ...x303Fill])` 한 줄만 바꿨다. 더 고치지 않는다 |
| `x303extra.ts` · `x304extra.ts` · `x303reviewed.ts` · `x304reviewed.ts` | 첫 판(검토 반영 끝). **바꾸지 않는다** — 바꾸면 앞 문항의 고름이 바뀐다 |
| `src/__tests__/unit/highExpansionHC10303Fill.test.ts` | 새 유형마다 따로 쓴 모든 경우 세기(`RECOUNT`) · 조건 빼기 · 갈래 · 정답 자리 · pre |
| `src/__tests__/unit/highExpansionHC10303.test.ts` | 칸 표 `HC10303_CELLS` — 유형을 더하면 고친다 |
| `src/__tests__/unit/highExpansionRegistry.test.ts` | `REPORTED = { HC10303: 300, HC10304: 128 }` — 확장 수가 바뀌면 고친다 |
| 덜 된 유형 | **없다**(wip 없음) |
| HC10304 채우기 파일 | 아직 없다. `x304fill.ts` 를 새로 만들고 `x304.ts` 의 extra 를 같은 꼴로 잇는다 |

## 3. 다음에 할 유형

HC10303 — 칸(난도 × 형식)은 지금 기본 28 · 22 · 20 / 응용 44 · 37 · 22 / 심화하 32 · 34 · 36 / 심화중 26 · 36 · 27 / 심화상 21 · 32 · 33 (객관식 · 단답형 · 서술형). **기본 세 칸 · 응용 서술형 · 심화상 객관식**이 가장 적다.

1. 표나 그림을 읽는 유형(이 차시에 아직 없다) — 예: 동아리별 인원 표에서 조건대로 뽑기, 격자점 · 원 위의 점 그림에서 삼각형 세기(바둑판 길은 금지).
2. 보류한 두 후보(§13.2 #9 판별식 → «차가 3 이상» 고르기, #10 곱이 제곱수). #9 는 공개 `no-two-consecutive-numbers` 와 판단이 같은지 먼저 견준다. #10 은 `divisor-pairs-product-divides` 와 같은 «지수» 판단이라 둘 가운데 하나만.
3. 틀린 풀이 고치기를 다른 판단으로 하나 더(예: «특정한 두 사람이 함께 뽑히지 않는» 경우를 둘 다 빠진 것만 뺀 풀이).
4. 거꾸로 묻기 — ${}_{n}\mathrm{C}_{r}$ 의 조건(합 · 비)으로 $n$ 을 정한 뒤 뽑기. 공개 `combination-equation-for-n` 과 판단이 같지 않게 «정한 뒤 다른 셈» 까지 가야 한다.
5. 실생활 — 메뉴 · 시간표 · 경기 대진에서 조건이 둘 겹치는 뽑기(조 나누기는 HC10304 의 것이므로 쓰지 않는다).

HC10304 — 같은 원칙으로 새 유형 서른 이상. 앞 단원 판단과 함께 쓰는 통합(예: 조의 인원이 이차방정식 · 부등식의 해로 정해짐), 실생활(대진표 · 조 편성), 거꾸로(나누는 방법의 수로 인원 구하기), 틀린 풀이(같은 크기의 조를 $k!$ 로 나누지 않은 풀이), 표 읽기.

## 4. 해 보고 버린 것과 까닭

- 문항이 0 인 새 구조(`second-smallest-fixed` · `every-group-mixed`)는 등록을 막는다(«Invalid finite domain») — 지웠다(§12). count 가 0 이 될 유형은 등록하지 않는다.
- 약수 목록에 서로 나누어지는 수가 있으면 «수만 곱한 발문»(`Taken.scaled`)으로 막혀 다섯만 섰다 — 목록을 서로 나누어지지 않는 수로(반사슬). 22(지수 1 · 1)는 오답 값이 최종 답과 같아 뺐다.
- 발문 틀 둘이 서로의 발문을 읽으면(앞 틀이 더 넓으면) 검산이 엇갈린다 — 틀 하나로 두고 검산이 갈래를 가린다(`pascal-rule-chain-sum`).
- 채우기 유형에 공개 유형의 `same` 열쇠를 같이 달면 채우기가 먼저 열쇠를 잡아 **앞 묶음의 늘린 문항이 빠진다**(club-at-least-one~2 5 → 3 등). 채우기에는 제 열쇠만 달고, 덤프를 바꾸기 전 덤프와 견주어 «빠짐 0» 을 늘 확인한다. 공개 유형과 같은 셈이 되는 수는 `each` 에서 공개 판의 조건을 빼는 쪽으로 막는다(늘린 판의 조건은 고르는 때 정해지므로 못 뺀다).
- 배점을 «천 원» 으로 쓰면 «10천 원» 이 된다 — «점» 으로.
- 통합 후보 32 가운데 22 는 기각(§13.2 표): 앞 차시를 «바꾸기만» 하고 조합의 판단이 공개 유형과 같은 것, 고른 뒤 늘어놓기만 하는 것, 금지 도구(중복조합 · 이항정리 · 바둑판 길)가 드는 것.
- §13.3 의 «유형마다 4 ~ 5» 어림은 틀렸다 — 갈래를 셋 이상 세우면 열 문항이 선다.

## 5. 지켜야 할 총괄 결정

- 유형마다 열 문항까지. 열 문항은 갈래 셋 이상, 수가 달라져 셈의 길이나 경우가 실제로 달라야 한다. 배수 · 부호 · 전치 · 이름 · 소재만 다른 것은 열쇠(`twin` · `same`)로 막는다. `same` 은 차시 전체에 걸리므로 고유한 머리말을 쓰고, 공개 유형과 셈이 같으면 그 유형의 열쇠를 같이 단다.
- 적은 칸부터. 한 유형에 몰지 않는다. 750 에 못 미쳐도 억지로 채우지 않는다. 150문항쯤마다 커밋 · push · reply.
- 새 유형 규칙(msg_6d7e097d1ae1): 채점이 한 방법을 가정하지 않는다(다른 풀이도 만점) · 결정적인 판단이 같은 유형은 하나 · 앞 차시 판단 없이 풀리면 통합이 아니다 · pre 에는 실제로 쓴 앞 차시만.
- 흔한 오류 · 오답 설명 · 다른 풀이 채점 · 쓰이지 않는 조건 · 난도의 기준을 시험으로 확인. 경우의 수는 모든 경우를 세는 검산을 따로 둔다.
- HC10303 금지: 조 나누기 · 같은 것이 있는 순열의 공식 · «여사건» 이라는 말 · 확률 · 이항정리 · 중복조합 · 도형의 방정식 · 바둑판 길. 사람 이름은 A · B · D(C 는 조합 기호와 겹쳐 쓰지 않는다).
- 하지 않는 것: 운영 DB 쓰기 · main push · 채택 명부와 `highItemEntries.json` 커밋 · 유료 API · Codex · 하위 에이전트에게 문항 저작 넘기기. 공용 틀은 고치지 않는다. 확장 판 x1 에만 넣는다. 공개한 글 · 지문 · 판 번호를 바꾸지 않는다.
- 임시 도구 `scripts/qa/high-items/.args-l.ts .basis-l.ts .branch-l.ts .list-l.ts .marks-l.ts .pick-l.ts .probe-l.ts .pub-l.ts .table-l.ts .why-l.ts .zero-l.ts` 는 커밋하지 않는다(이 맥의 스크래치 `/private/tmp/claude-501/s/762357692990/scratchpad/temp-tools/` 로 옮겼다 — 새 맥에서는 `expansion-dump.ts` · `expansion-why.ts` 로 같은 일을 한다).

## 6. 돌릴 검사

```bash
# 차시의 덤프(유형마다 문항 수 · 거절 까닭) — 바꾸기 전 덤프와 견주어 앞 문항이 그대로인지 본다
npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/qa/high-items/expansion-dump.ts HC10303 <출력.txt>
npx tsx --conditions=react-server scripts/qa/high-items/expansion-why.ts HC10303 <유형 열쇠>
# 시험(관련 파일만 · 한 번에 하나)
npx vitest run src/__tests__/unit/highExpansionHC10303Fill.test.ts src/__tests__/unit/highExpansionHC10303.test.ts src/__tests__/unit/highExpansionHC10304.test.ts src/__tests__/unit/highExpansionRegistry.test.ts src/__tests__/unit/highExpansion.test.ts --maxWorkers=2
# 타입 검사(한 번에 하나)
npm run type-check
# 공개 판 재생 — manifestSha 3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4 · 87묶음 · 4,350
npx tsx --conditions=react-server scripts/qa/high-items/adoption/run.ts verify
# 내보내기 길(등록 전체가 서는지)
npx tsx --conditions=react-server scripts/qa/high-items/draft-rows.ts <폴더> HC10303 HC10304 --x1
```

이 맥에서 돌릴 때는 몇 초를 넘는 명령 앞에 `python3 /private/tmp/claude-501/s/659267445752/scratchpad/heavy.py` 를 붙인다(맥 전체에서 둘까지).
