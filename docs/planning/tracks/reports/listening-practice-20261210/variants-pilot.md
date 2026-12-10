# 듣기평가 연습 변형본 하·중·상 시범 — 중2 2026년 2회 (D-166)

2026-12-10 · Claude(오르카 작업자 `task_a63cb3124dfa`) · 가지 `chrismathone/listen-var`

> 이 문서에는 원본의 대본·문제 글을 싣지 않는다. 번호·유형·수치만 싣는다.
> 변형본 원고·음원·전사는 저장소 밖에 있다(§2).

## 1. 요약

- 원본(중2 2026년 2회, 2026-09-02 시행) 한 회차로 변형 세트 셋(하·중·상)을 만들었다. 세트마다 20문항이다.
  - 번호마다 원본과 같은 유형·기능이다. 발문은 원본의 발문 꼴을 따른다.
  - 대본은 Claude 가 새로 썼다(생성 API 없음).
  - 세 세트 모두 계약 `listeningPracticeSetSchema` parse 를 통과했다. D-166 승인 기록이 붙어 있다.
- 원본과의 영어 4-gram 겹침은 아래와 같다(§4).

  | 세트 | 같은 번호 최대 | 원본 전체에 견준 최대 |
  |---|---:|---:|
  | 하 | 6.1% | 6.7% |
  | 중 | 3.9% | 3.9% |
  | 상 | 6.9% | 6.9% |

  - 기준은 같은 번호 10%, 원본 전체 15%다. 넘은 문항은 없다.
- 난이도 사다리(§5): 어휘·문장 길이·말 속도가 하 < 중 < 상으로 오른다.

  | 세트 | 길이(원본 대비) | 대화 구간 속도(wpm) | 원본 대비 |
  |---|---:|---:|---:|
  | 하 | 75.6% | 98 | 88% |
  | 중 | 97.8% | 112 | 101% |
  | 상 | 128.7% | 132 | 119% |

  - 원본의 대화 구간 속도는 111 wpm 이다.
- 정답 분포는 세 세트 모두 ①~⑤ 4/4/4/4/4 다. 원본과 같은 자리의 정답은 하 0 · 중 1 · 상 0 이다.
- 음원은 OpenAI `gpt-4o-mini-tts-2025-12-15` 로 문장 하나씩 합성해 이어 붙였다. 문장마다 `startMs/endMs` 가 정확하다.
  - 첫 녹음에 흠(되풀이 · 빠짐 · 말 뒤 덧붙음 · 길이 이상)이 하 21 · 중 9 · 상 12 조각 있었다. 모두 다시 녹음해 기계 검사로는 0이다.
  - 학생이 듣는 그대로 다시 받아 적은 세트 WER 는 아래와 같다.

    | 세트 | 세트 WER | 수 · 이름 놓침 |
    |---|---:|---|
    | 하 | 0.3% | 1곳(이름 표기) |
    | 중 | 0.25% | 1곳(이름 표기) |
    | 상 | 0.2% | 2곳(이름 · «Ms.» 표기) |
- 값(§9): 이번 시범 전체에 실제로 든 값은 **약 US$3.01** 이다(상한 $10).
  - 한 세트를 처음부터 다시 만드는 값은 **약 $0.32~0.40** 이다. **72세트 어림은 약 $26** 이다.
- ElevenLabs 견줌(같은 두 문항, §8): 받아 적기 정확도는 OpenAI 와 같았다.
  - 같은 빠르기 값에서 약 18% 빨리 읽었다.
- 🔴 **OpenAI 의 이 합성 모델은 2027-01-06 에 닫힌다.** 72세트를 그 전에 다 만들지, 다른 엔진으로 옮길지 정해야 한다(§11 첫 물음).
- 그림 자리 33개(세트마다 11)는 계약에 `pending/` 열쇠만 넣었다.
  - Codex 지시문과 «맞는 그림 / 틀린 그림을 가르는 것»은 §10 에 있다. SVG · CSS · 이모지 그림은 하나도 없다.

## 2. 산출물

저장소 밖의 뿌리는 `/Users/bagsoseon/todays-math-data/listening-variants/중2/2026-2/` 다.

| 무엇 | 하 | 중 | 상 |
|---|---|---|---|
| 세트 JSON(계약 parse · D-166) | `low/set.json` | `mid/set.json` | `high/set.json` |
| 음원(세트 하나에 MP3 하나) | `low/audio.mp3` (17.2분) | `mid/audio.mp3` (18.4분) | `high/audio.mp3` (19.7분) |
| 문항 · 문장 구간 | `low/timeline.json` | `mid/timeline.json` | `high/timeline.json` |
| 원고(대본 · 번역 · 근거 · 그림 지시) | `low/source.json` | `mid/source.json` | `high/source.json` |
| 풀이지(정답 없음) | `low/solve-low.md` | `mid/solve-mid.md` | `high/solve-high.md` |
| 문항 전사 검사 | `low/transcript-check.json` | `mid/transcript-check.json` | `high/transcript-check.json` |
| 조각 검수 · 다시 녹음 | `low/clip-qa.json` · `retakes.json` | `mid/…` | `high/…` |

함께 둔 것:

- 견줌 음원은 `compare/` 에 있다(§8).
- 사다리 수치는 `metrics.json`, 든 값은 `cost.json` 에 있다.
- 원본 음원 짜임은 `_original-structure/` 에 있다.
- 합성 조각 캐시는 `_clip-cache/`(2,164파일 · 225MB)다.
- 첫 빠르기로 만든 판은 `{level}/round1-speed*/` 에 보관해 두었다.

저장소에 들어간 것:

- 도구는 `scripts/listening-practice/variants/` 에 있다. 차례는 README 에 있다.
- 결정적 부분의 시험은 `src/__tests__/unit/listeningPracticeVariants.test.ts` 다(37개).
- 원본 파일은 읽기만 했다. 옮기거나 고치지 않았다. 계약 파일도 고치지 않았다.

## 3. 번호별 유형 비교

- 유형 값은 계약의 `type` 이다. 세 세트 모두 원본과 같다(도구가 확인한다).
- «기능»은 그 번호가 묻는 것이다. 원본의 발문 글이 아니다.
- 낱말 수는 대본(영어) 기준이다.

| 번호 | 유형(원본 = 변형) | 기능 | 원본 정답 | 하 정답 | 중 정답 | 상 정답 | 하 낱말 | 중 낱말 | 상 낱말 |
|---:|---|---|:-:|:-:|:-:|:-:|---:|---:|---:|
| 1 | visual | 일기 예보 독백 — 여러 도시 가운데 한 도시의 날씨 그림 고르기 | ② | ③ | ⑤ | ④ | 50 | 57 | 79 |
| 2 | visual | 물건 사기 대화 — 모양 × 그림 두 조건으로 살 물건 그림 고르기 | ④ | ① | ③ | ⑤ | 53 | 74 | 84 |
| 3 | emotion | 여자의 심정 — 영어 형용사 보기 | ② | ⑤ | ① | ③ | 48 | 64 | 83 |
| 4 | detail | 남자가 지난 주말에 한 일 | ⑤ | ② | ④ | ① | 48 | 61 | 81 |
| 5 | location | 두 사람이 대화하는 장소 | ① | ④ | ② | ③ | 51 | 69 | 83 |
| 6 | purpose | 여자의 마지막 말의 의도 — 한 낱말 보기 | ① | ③ | ⑤ | ② | 50 | 60 | 79 |
| 7 | detail | 남자가 가져올 물건 | ④ | ① | ② | ⑤ | 46 | 66 | 83 |
| 8 | detail | 여자가 대화 직후에 할 일 | ④ | ⑤ | ③ | ① | 44 | 57 | 82 |
| 9 | detail | 어떤 대상에 대해 언급하지 않은 것(부정 고르기) | ⑤ | ② | ① | ④ | 42 | 57 | 77 |
| 10 | gist | 남자가 하는 말(독백 안내)의 내용 | ② | ④ | ⑤ | ③ | 44 | 58 | 80 |
| 11 | detail | 행사 안내와 맞지 않는 것(부정 고르기) | ③ | ① | ④ | ② | 46 | 63 | 89 |
| 12 | purpose | 여자가 전화를 건 목적 | ③ | ⑤ | ① | ④ | 42 | 61 | 82 |
| 13 | number | 남자가 받을 거스름돈 계산 | ④ | ② | ③ | ⑤ | 52 | 54 | 75 |
| 14 | relationship | 두 사람의 관계 | ⑤ | ③ | ② | ① | 47 | 63 | 77 |
| 15 | detail | 남자가 여자에게 부탁한 일 | ① | ④ | ⑤ | ② | 45 | 62 | 85 |
| 16 | detail | 여자가 어떤 일을 한(못 한) 이유 | ③ | ② | ④ | ⑤ | 48 | 63 | 79 |
| 17 | visual | 안내문 · 표의 빈칸 (A), (B) 채우기 — 그림(발문) + 짝지은 글 보기 | ④ | ① | ③ | ② | 46 | 61 | 80 |
| 18 | inference | 남자가 한 말(영어 표현)이 의미하는 바 | ⑤ | ③ | ② | ④ | 51 | 61 | 78 |
| 19 | reply | 마지막 말 뒤에 올 응답 — 영어 보기 | ③ | ⑤ | ④ | ① | 44 | 53 | 74 |
| 20 | reply | 마지막 말 뒤에 올 응답 — 영어 보기 | ① | ④ | ① | ③ | 47 | 57 | 77 |

정답이 하나뿐인지는 이렇게 확인했다.

- 문항마다 정답 근거와 오답이 틀린 까닭을 `source.json` 에 적었다.
- 정답이 아닌 보기는 대본에서 부정되거나 언급되지 않게 썼다.
- **다른 읽는 이가 정답을 모르고 푸는 검산은 아직 하지 않았다.** 정답 없는 풀이지 `solve-*.md` 를 그 용도로 두었다(§11).

## 4. 원본과의 겹침(영어 4-gram)

재는 법:

- 낱말을 소문자로 바꾸고 부호를 뺀 뒤 4-gram 을 세었다.
- «변형 문항의 4-gram 가운데 원본에도 있는 것의 비율»을 같은 번호끼리, 그리고 원본 대본 전체에 견줘 쟀다.

기준은 미리 정했다.

- 같은 번호 ≤ 10%, 원본 전체 ≤ 15% 다.
- 세트 길이 비는 하 70~80% · 중 90~110% · 상 120~130% 다.

| 번호 | 하 같은 번호 | 하 원본 전체 | 중 같은 번호 | 중 원본 전체 | 상 같은 번호 | 상 원본 전체 |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 0.0% | 0.0% | 1.9% | 1.9% | 0.0% | 0.0% |
| 2 | 0.0% | 4.0% | 0.0% | 0.0% | 0.0% | 1.2% |
| 3 | 0.0% | 0.0% | 3.3% | 3.3% | 0.0% | 1.2% |
| 4 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 5 | 0.0% | 0.0% | 3.0% | 3.0% | 0.0% | 0.0% |
| 6 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 7 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 8 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 9 | 0.0% | 2.6% | 0.0% | 0.0% | 0.0% | 0.0% |
| 10 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 11 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 12 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 13 | 6.1% | 6.1% | 3.9% | 3.9% | 6.9% | 6.9% |
| 14 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 15 | 0.0% | 4.8% | 0.0% | 0.0% | 0.0% | 0.0% |
| 16 | 0.0% | 6.7% | 0.0% | 1.7% | 0.0% | 1.3% |
| 17 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 18 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| 19 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 1.4% |
| 20 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

- 겹친 4-gram 은 종류로 하 11 · 중 8 · 상 9 개다.
  - 모두 일상 상투어다(값을 묻고 거스름돈을 주는 말, «~하고 싶다», «잘했다», «무엇부터 할까» 꼴).
  - 줄거리나 특정 표현을 옮긴 것은 없다.
- 가장 높은 13번(거스름돈 계산)은 가게 계산 장면이라 상투어가 몰렸다.

## 5. 난이도 사다리

### 5.1 정한 것

원본을 중의 기준으로 두었다.

| | 하 | 중 | 상 |
|---|---|---|---|
| 어휘 | 한 학년 낮게(초등 800 안 위주) | 원본과 같게 | 한 학년 높게 |
| 길이 | 원본의 70~80% | 원본과 같게 | 원본의 120~130% |
| 빠르기 | 조금 느리게 | 원본과 같게 | 원본보다 조금 빠르게 |
| 단서 | 바로 말한다 | 원본 수준 | 돌려 말한다(바꿔 말하기 · 계산 한 단계 더 · 마음을 바꾸기) |
| 오답 | 약하다(대본에 한 번 스칠 뿐) | 원본 수준 | 끌린다(대본에 나왔다가 부정 · 취소된다) |
| 합성 빠르기 값 `speed` | 0.75 | 0.8 | 0.9 |
| 말 사이 쉼 | 1,100ms | 1,050ms | 850ms |

### 5.2 잰 것(결정적 · `metrics.ts`)

어휘 기준:

- 첫째 기준은 2022 개정 교육과정 기본 어휘다(`*` 초등 800 · `**` 중고 공통 1,200 · 표지 없음은 고등 선택).
- 둘째 기준은 NGSL 1.2 다. 둘 다 저장소 밖에 있다.
- 이름 · 수 · 단위는 세지 않았다.

| 세트 | 낱말(합) | 문항당 낱말 | 문장당 낱말 | 교육과정 초등 800 밖 | 교육과정 중고 공통까지 밖 | NGSL 1000위 밖 | NGSL 2000위 밖 | 8글자 이상 | 말소리 속도(wpm) | 대화 구간 속도(wpm) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 원본 | 1249 | 62.5 | 5.12 | 10.0% | 3.2% | 10.7% | 5.0% | 3.6% | — | 111 |
| 하 | 944 | 47.2 | 4.45 | 7.6% | 2.7% | 10.8% | 6.1% | 3.3% | 127 | 98 |
| 중 | 1221 | 61.0 | 5.11 | 10.1% | 3.8% | 12.0% | 5.9% | 3.6% | 141 | 112 |
| 상 | 1607 | 80.3 | 6.25 | 14.0% | 4.6% | 13.3% | 7.3% | 5.8% | 158 | 132 |

- 대화 구간 속도는 «대화 첫 낱말 ~ 끝 낱말» 동안의 낱말 수다(말 사이 쉼 포함).
  - 원본은 whisper 낱말 시각으로, 우리 것은 합성 시각으로 쟀다.
  - 원본 대비 하 88.1%(기준 80~97%) · 중 100.7%(93~107%) · 상 119.1%(105~130%)다.
- 말소리 속도는 쉼을 뺀 말 동안의 속도다. 원본은 반주 때문에 쉼을 깨끗이 가를 수 없어 비웠다.
- 하의 «NGSL 2000위 밖»(6.1%)이 원본(5.0%)보다 높다.
  - 쉬운 장면 낱말(cap · snowman · umbrella 같은 것)이 NGSL 빈도로는 낮게 잡힌 탓이다.
  - 교육과정 기준으로는 하가 가장 낮다. 그래서 교육과정 목록을 첫째 기준으로 두었다(§11).
- 단서의 직접성과 오답의 끌림은 설계로 썼다. 숫자로 재지는 않았다. 정답을 모르는 풀이 검산이 이것을 잰다(§11).

### 5.3 빠르기를 한 번 다시 맞췄다

첫 판은 너무 빨랐다.

- 합성 빠르기 값을 하 0.9 · 중 1.0 · 상 1.08 로 두었다.
- 대화 구간 속도가 130 / 154 / 178 wpm 이었다. 원본 111 wpm 보다 중이 39% 빨랐다.
- 그래서 원본 대화 구간 속도를 재는 자를 만들었다. 값을 위 표처럼 낮춰 모두 다시 합성했다.
- 첫 판은 `round1-speed*/` 에 보관했다.

이 모델은 `speed` 1.0 에서 쉼 없이 약 175 wpm 으로 읽는다. 대략 «175 × speed» 다.

## 6. 음원의 짜임 — 원본을 재서 따랐다

원본 음원(20.1분)을 whisper-1 낱말 시각으로 재 짜임을 따랐다.

| | 원본 | 하 | 중 | 상 |
|---|---:|---:|---:|---:|
| 전체 길이 | 20.1분 | 17.2분 | 18.4분 | 19.7분 |
| 시작 ~ 1번 발문 | 67.7초 | 17.8초 | 18.3초 | 18.2초 |
| 번호 발문 길이(중앙값) | 6.7초 | 7.4초 | 7.3초 | 7.3초 |
| 발문 끝 → 대화 시작 | 1.0초 | 1.0초 | 1.0초 | 1.0초 |
| 대화 끝 → 다음 번호(답 쓰는 쉼, 중앙값) | 13.1초 | 13.0초 | 13.0초 | 13.0초 |
| 대화를 들려주는 횟수 | 한 번 | 한 번 | 한 번 | 한 번 |
| 19~20번 묶음 안내 | 있음 | 있음 | 있음 | 있음 |
| 끝 안내 | 26.4초 | 6.2초 | 6.2초 | 6.2초 |

- 원본의 시작 67.7초와 끝 26.4초에는 방송 인사 · 신호 음악이 들어 있다.
  - 우리 음원은 짧은 한국어 시작 · 끝 안내만 두었다. 반주 · 신호음은 없다(§11).
  - 시작 · 끝 안내 문구는 우리 말로 새로 썼다. 처음 쓴 문구가 원본 방송 문장과 겹쳐서 고쳐 다시 녹음했다(저장소 겹침 검사로 찾았다).
- 목소리는 세트 안에서 인물마다 고정이다.

  | 인물 | 목소리 | 겹칠 때 바꿀 목소리 |
  |---|---|---|
  | 남자 | `cedar` | `onyx` |
  | 여자 | `marin` | `coral` |
  | 소년 | `echo` | `verse` |
  | 소녀 | `nova` | `shimmer` |
  | 한국어 안내 | `sage` | — |

  - 한국어 안내는 한국어 지시문과 함께, 빠르기 1.0 으로 읽힌다.
  - 이번 세 세트에서는 바꿀 목소리를 쓸 일이 없었다. 한 문항 안에 같은 갈래 인물 둘이 나온 적이 없다.
- 번호는 한자어로 읽힌다. 첫 판은 «13번»을 «열세 번»으로 읽었다. 그래서 안내 글에 «십삼 번»처럼 한글로 적어 넘긴다.
- 계약의 문항 `audio` 는 발문 시작부터 대화 끝까지다. 문장마다 `startMs/endMs` 는 합성 조각의 실제 자리다(앞뒤 침묵을 잘라 낸 뒤).

## 7. 합성 검수와 받아 적기 비교

### 7.1 조각(문장 하나) 검수 — `qa-clips.ts`

이 합성기에는 버릇이 있다.

- 짧은 말을 한 번 더 한다(«Thank you. Thank you.»).
- 말 뒤에 쉬었다가 말을 덧붙인다.
- 다음 사람의 첫말을 끝에 붙이기도 한다.
- 드물게 글을 다 읽지 않는다.

그래서 조각마다 이렇게 했다.

- 받아 적어 원고와 견주었다.
- 조각 안의 긴 멈춤을 쟀다.
- 글 길이에 견준 녹음 길이가 세트 중앙값의 0.6~1.7배 밖이면 흠으로 쳤다.
- 흠이 있으면 같은 요청으로 다시 녹음했다(조각마다 최대 4번). 가장 나은 녹음을 골랐다.

| 세트 | 조각 | 첫 녹음에 흠 | 다시 녹음을 고른 것 | 끝까지 흠 | 이름 표기 차이만 남은 것 |
|---|---:|---:|---:|---:|---|
| 하 | 165 | 21 | 21 | 0 | 0 |
| 중 | 171 | 9 | 7 | 0 | 2 (6번 Jihun → «Jihan», 12번 Han → «Hahn») |
| 상 | 183 | 12 | 11 | 0 | 1 (6번 Taeho → «Tejo») |

- 첫 녹음 흠의 갈래는 아래와 같다(한 조각에 여럿일 수 있다).

  | 세트 | 조각 안 긴 멈춤 | 길이 이상 | 수 · 이름 놓침 | 낱말 더함 · 빠짐 |
  |---|---:|---:|---:|---:|
  | 하 | 9 | 14 | 5 | 5 |
  | 중 | 6 | 5 | 3 | 2 |
  | 상 | 8 | 4 | 4 | 0 |

- «이름 표기 차이»는 판정이 이렇다.
  - 그냥 받아 적으면 다르게 적힌다.
  - «이 대화의 이름: …»을 알려 주고 받아 적으면 맞게 적힌다.
  - 그래서 소리 문제가 아니라 표기 문제로 보았다. 사람 청취로 확인할 차례다(§11).
- 길이 검사는 나중에 더했다. 조각 전사가 «같은 말 두 번»을 한 번으로 적어 넘긴 것을 문항 전사에서 찾은 뒤다(하 2번 6문장).
  - 더한 뒤 첫 녹음 흠이 하 17 → 21 · 중 8 → 9 · 상 11 → 12 로 늘었다. 모두 다시 녹음했다.
- 빠르기 값별 첫 녹음 흠 비율은 아래와 같다.

  | 빠르기 값 | 흠 비율 |
  |---:|---:|
  | 0.75 | 21/165 |
  | 0.8 | 9/171 |
  | 0.9 | 12/183 |
  | (첫 판) 0.9 | 23/165 |
  | (첫 판) 1.0 | 9/171 |
  | (첫 판) 1.08 | 14/183 |

  - 첫 판에는 길이 검사가 없었다. 그래서 바로 견주기는 어렵다.
  - 느리게 할수록 흠이 줄지는 않는다. 하 세트는 짧은 말이 많아 되풀이 · 멈춤이 잦았다.

### 7.2 문항 받아 적기 — `check-transcripts.ts`

- 이어 붙인 `audio.mp3` 에서 문항마다 대화 구간을 잘라 `gpt-4o-transcribe` 로 받아 적었다(영어).
- 발문 · 묶음 안내는 한국어로 받아 적어 글자 오류율(CER)을 쟀다.
- 원고 낱말의 30% 넘게 빠지면 `gpt-4o-mini-transcribe` 로 한 번 더 적어 나은 쪽을 쓴다.
  - `gpt-4o-transcribe` 가 몇 문항에서 첫 문장만 적고 멈췄기 때문이다.
  - 음원은 멀쩡했다. 다른 두 모델은 끝까지 적었다.
- 문항 전사가 짚은 흠은 해당 조각으로 돌려보낸다. 다시 녹음 → 다시 잇기 → 다시 검사를 흠이 0일 때까지 돌렸다. 세 세트 모두 마지막 판에서 돌려보낸 흠이 0 이다.

| 세트 | 세트 WER | 수 · 이름 놓침 | 발문 CER | 다른 모델로 다시 적은 문항 | 남은 차이(문항 · 내용) |
|---|---:|---|---:|---|---|
| 하 | 0.32% | 1 — 19번 이름 Jun ↔ «June»(표기) | 0.4% | — | 10번 «teachers'» ↔ «teacher's»(부호 표기) · 13번 «1 dollar» ↔ «dollars» 한 낱말 · 19번 이름 표기 |
| 중 | 0.25% | 1 — 12번 이름 Han ↔ «Hahn»(표기) | 1.0% | 5, 20 | 2번 관사 한 낱말 a ↔ the · 10번 부호 표기 · 12번 이름 표기 |
| 상 | 0.19% | 2 — 5번 이름 Junseo ↔ «Junsu» · 6번 «Ms.» ↔ «Miss»(표기) | 1.6% | — | 15번 부호 표기 |

WER 정규화:

- 대소문자 · 부호를 지웠다.
- 수는 낱말로 바꿨다.
- 붙여 쓴 합성어(light bulb ↔ lightbulb)와 이름 로마자 변이(Jisoo ↔ Jisu 꼴)는 같게 보았다.

수 · 이름 놓침:

- 원고의 수 · 요일 · 달 · 고유명사가 받아 적기에 없으면 셌다.
- 수 · 요일 · 시각 · 값은 세 세트 모두 하나도 놓치지 않았다.

받아 적기는 돌릴 때마다 조금 다르다.

- 시작 안내를 고쳐 모든 문항 구간이 몇 초 밀렸다. 그래서 다시 받아 적었다.
- 세트 WER 가 하 0.1% → 0.3% · 상 0.25% → 0.19% 로 움직였다.
- 앞 판에서 다르게 적힌 상 1번 gray/grey · 20번 the/this 는 이번에는 맞게 적혔다.
- «다른 모델로 다시 적은 문항»도 매번 바뀐다. 음원의 흠이 아니라 받아 적는 쪽의 흔들림이다.

사람이 들어 볼 곳:

- 하 13번 «1 dollar», 중 2번 관사다. 앞 판에서는 상 20번 한 낱말도 있었다.
- 정답을 가르는 낱말은 아니다. 하지만 합성기가 잘못 읽었는지 받아 적기가 틀렸는지는 들어 봐야 안다.

## 8. OpenAI 와 ElevenLabs 견줌 — 같은 두 문항

같은 원고(중 10번 독백 · 중 13번 대화, 13문장 609자)를 ElevenLabs `eleven_multilingual_v2` 로 합성했다.

- 목소리는 기본 목소리 가운데 미국 억양으로 골랐다(남 «Adam», 여 «Bella»).
- 빠르기 값은 세트와 같은 0.8 이다.
- 말 사이 쉼과 이어 붙이는 법도 같다.
- 받아 적기 검사도 같다(멈추면 다른 모델로).

| 문항 | OpenAI 길이 | OpenAI WER | ElevenLabs 길이 | ElevenLabs WER |
|---|---:|---:|---:|---:|
| 중 10번 | 29.9초 | 1.7% | 24.6초 | 1.7% |
| 중 13번 | 31.8초 | 0.0% | 25.8초 | 0.0% |

- 받아 적기 정확도는 같다. 두 엔진 모두 10번에서 같은 부호 표기 한 곳이 다르다.
- ElevenLabs 는 같은 빠르기 값에서 약 18% 빨리 읽는다. 옮긴다면 빠르기 값을 다시 맞춰야 한다.
- 소리의 자연스러움은 기계로 재지 않았다. 원장님 청취로 고를 일이다.
- 들어 볼 파일은 `compare/` 에 있다.

  | 엔진 | 10번 | 13번 |
  |---|---|---|
  | OpenAI | `openai-q10.mp3` | `openai-q13.mp3` |
  | ElevenLabs | `elevenlabs-q10.mp3` | `elevenlabs-q13.mp3` |

  - OpenAI 파일은 세트 음원에서 같은 대화 구간을 잘라 낸 것이다.
  - 결과는 `compare/compare.json` 에 있다.
- ElevenLabs 키는 at-lec 의 `.env.local` 에서 경로로 읽기만 했다. at-lec 의 다른 것은 건드리지 않았다.

## 9. 값과 시간

### 9.1 이번 시범에 든 값

`cost-report.ts` 가 받아 둔 것에서 다시 센다. 어림 단가로 계산했다.

| 무엇 | 양 | 값 |
|---|---|---:|
| OpenAI 합성 | 녹음 1,086개 · 80.5분(첫 판 · 다시 녹음 · 시험 녹음 포함) | US$1.25 |
| 받아 적기(조각 · 문항 · 한국어 안내) | 1,677번 · 245분 | US$1.46 |
| 원본 짜임 재기(whisper-1 두 번) | 40분 | US$0.24 |
| ElevenLabs 견줌 | 609자(+ 받아 적기 $0.01) | US$0.06 |
| **합계** | | **US$3.01** |

- 상한 $10 안이다.
- 받아 적기 634번은 응답에 길이가 남지 않은 첫 판이다. 받아 적은 글 길이로 길이를 어림했다.

### 9.2 한 세트 · 72세트 어림

마지막 판을 처음부터 다시 만드는 값이다. 합성 + 다시 녹음 + 조각 받아 적기 + 문항 받아 적기를 더했다.

| 세트 | 음원 | 조각 | 다시 산 녹음(고르지 않은 것 포함) | 합성 | 조각 받아 적기 | 문항 받아 적기 | 한 세트 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 하 | 17.2분 | 165 | 23 | $0.178 | $0.072 | $0.074 | **$0.32** |
| 중 | 18.4분 | 171 | 16 | $0.196 | $0.078 | $0.085 | **$0.36** |
| 상 | 19.7분 | 183 | 19 | $0.221 | $0.088 | $0.089 | **$0.40** |

- 한 세트 평균은 $0.36 이다. **72세트는 약 $26** 이다.
  - 이번처럼 빠르기를 한 번 다시 맞추는 회차가 섞이면 30% 쯤 더 든다.
  - 넉넉히 잡으면 **$30~35** 다.
- ElevenLabs 로 합성하면 합성만 세트당 약 $0.46(하) · $0.58(중) · $0.75(상)다.
  - 안내 글 포함, $0.08/1천 자 어림이다. 요금제에 따라 다르다.
  - 72세트는 합성만 약 $43 에 다시 녹음 · 받아 적기 값이 더해진다.

### 9.3 시간

기계 시간(합성 → 조각 검수 → 잇기 → 문항 받아 적기 → 되돌림 고리)은 아래와 같다.

| 세트 | 첫 고리 | 길이 검사를 더한 둘째 고리 | 합 |
|---|---:|---:|---:|
| 하 | 109초 | 28초 | 2분 17초 |
| 중 | 114초 | 20초 | 2분 14초 |
| 상 | 129초 | 30초 | 2분 39초 |

시작 · 끝 안내 문구를 고친 뒤 셋째 고리를 한 번 더 돌렸다(하 31초 · 중 33초 · 상 34초). 이것은 위 합에 넣지 않았다.

- 72세트를 차례로 돌리면 기계 시간은 약 3시간이다.
  - 받아 둔 녹음은 다시 사지 않는다. 그래서 다시 돌리는 값은 0에 가깝다.
- 원고 쓰기와 도구 만들기는 이 세션(21:03~22:15, 약 1시간 10분) 안에서 했다. 원고 쓰기만 따로 재지는 않았다.
  - 회차가 늘어도 도구는 그대로 쓴다.
  - 남는 시간은 «원고 쓰기 + 사람의 청취 · 풀이 검산»이다.

## 10. 그림 자리 — Codex 가 그릴 것 (12-11 14시)

- 세트마다 1번(보기 그림 다섯) · 2번(보기 그림 다섯) · 17번(발문 그림 하나)이다. 모두 33자리다.
- 계약의 그림 칸에는 `pending/middle2-2026-2/{level}/…png` 열쇠 · 크기 · 대체 글(alt)만 넣었다.
- 🔴 SVG · CSS · 이모지 그림은 만들지 않았다.
- 17번 신청서 그림에는 영어 글자가 들어간다. 그림 모델이 철자를 틀리게 그릴 수 있다.
  - 받은 뒤 글자를 한 자씩 대조해야 한다.
  - (A) · (B) 자리에 답이 그려지지 않았는지도 본다.
- 보기 그림 다섯은 «가르는 것» 말고는 같아야 한다(색 · 화풍 · 구도). 한 번에 다섯 장을 같은 지시로 뽑기를 권한다.

#### 하 1번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 다섯 그림은 날씨 하나씩(맑음 · 흐림 · 눈 · 비 · 바람)으로만 갈린다. 정답 ③은 눈 — 흐린 구름만 있는 ②와 헷갈리지 않게 눈송이 · 눈사람이 분명해야 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-2/low/q01-c1.png` | 해가 쨍쨍한 맑은 날씨 | A simple flat illustration of a bright sun in a clear blue sky, for a weather icon in a school listening test. No text. |
| ② | 300×300 | `pending/middle2-2026-2/low/q01-c2.png` | 구름이 낀 흐린 날씨 | A simple flat illustration of thick gray clouds covering the sky, with no sun, no rain and no snow. No text. |
| ③ | 300×300 | `pending/middle2-2026-2/low/q01-c3.png` | 눈이 내리는 날씨 | A simple flat illustration of snow falling from a gray cloud onto a small snowman. No text. |
| ④ | 300×300 | `pending/middle2-2026-2/low/q01-c4.png` | 비가 내리는 날씨 | A simple flat illustration of rain falling from a dark cloud onto an open umbrella. No text. |
| ⑤ | 300×300 | `pending/middle2-2026-2/low/q01-c5.png` | 바람이 센 날씨 | A simple flat illustration of strong wind: a tree bending and leaves blowing in the air, no rain and no snow. No text. |

#### 하 2번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 모자 다섯 개는 무늬(별 · 줄 · 없음)와 앞의 그림(고양이 · 새) 두 가지로 갈린다. 정답 ①은 별무늬 + 고양이. 색은 다섯 개 모두 같게 해 색으로 갈리지 않게 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-2/low/q02-c1.png` | 별무늬 모자, 앞에 고양이 그림 | A baseball cap covered with small star patterns, with a small cat face patch on the front. Plain white background, no text. |
| ② | 300×300 | `pending/middle2-2026-2/low/q02-c2.png` | 별무늬 모자, 앞에 새 그림 | A baseball cap covered with small star patterns, with a small bird patch on the front. Plain white background, no text. |
| ③ | 300×300 | `pending/middle2-2026-2/low/q02-c3.png` | 줄무늬 모자, 앞에 고양이 그림 | A baseball cap with horizontal stripes, with a small cat face patch on the front. Plain white background, no text. |
| ④ | 300×300 | `pending/middle2-2026-2/low/q02-c4.png` | 줄무늬 모자, 앞에 새 그림 | A baseball cap with horizontal stripes, with a small bird patch on the front. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle2-2026-2/low/q02-c5.png` | 무늬 없는 모자, 앞에 고양이 그림 | A plain baseball cap with no pattern, with a small cat face patch on the front. Plain white background, no text. |

#### 하 17번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 글이다. 그림(신청서)에는 이름 · 시간만 적혀 있고 (A) 요일 · (B) 준비물 자리는 비어 있어야 한다 — 그림에 답이 들어가면 안 된다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 720×360 | `pending/middle2-2026-2/low/q17-stem.png` | Blue Wave 수영 강습 신청서 — 이름 Leo Kim, 요일 (A), 시간 4:00 p.m., 준비물 (B) | A clean registration form card titled "Blue Wave Swimming Class" with four rows: "Name: Leo Kim", "Day: (A)", "Time: 4:00 p.m.", "Bring: (B)"; (A) and (B) are blank underlined spaces, with a small wave icon in the corner. English text exactly as given, no other text. |

#### 중 1번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 다섯 그림은 날씨 하나씩(맑음 · 흐림 · 비 · 눈 · 안개)으로만 갈린다. 정답 ⑤ 안개는 흐림 ②와 헷갈리지 않게 «땅 가까이 깔린 흰 안개 + 흐릿한 전조등»이 보여야 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-2/mid/q01-c1.png` | 해가 쨍쨍한 맑은 날씨 | A simple flat illustration of a bright sun in a clear blue sky, used as a weather icon. No text. |
| ② | 300×300 | `pending/middle2-2026-2/mid/q01-c2.png` | 구름이 많이 낀 흐린 날씨 | A simple flat illustration of several gray clouds covering the sky, no sun, no rain. No text. |
| ③ | 300×300 | `pending/middle2-2026-2/mid/q01-c3.png` | 비가 내리는 날씨 | A simple flat illustration of heavy rain falling from a dark cloud, with puddles on the ground. No text. |
| ④ | 300×300 | `pending/middle2-2026-2/mid/q01-c4.png` | 눈이 내리는 날씨 | A simple flat illustration of snowflakes falling on snowy rooftops. No text. |
| ⑤ | 300×300 | `pending/middle2-2026-2/mid/q01-c5.png` | 짙은 안개가 낀 날씨 | A simple flat illustration of thick white fog over a road, with car headlights barely visible through the fog. No text. |

#### 중 2번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 필통 다섯 개는 모양(네모 · 둥근 통)과 그림(로켓 · 공룡 · 없음)으로 갈린다. 정답 ③은 둥근 통 + 로켓. 색은 다섯 개 모두 같게 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-2/mid/q02-c1.png` | 네모난 필통, 로켓 그림 | A rectangular box-shaped pencil case with a rocket printed on the front. Plain white background, no text. |
| ② | 300×300 | `pending/middle2-2026-2/mid/q02-c2.png` | 네모난 필통, 공룡 그림 | A rectangular box-shaped pencil case with a dinosaur printed on the front. Plain white background, no text. |
| ③ | 300×300 | `pending/middle2-2026-2/mid/q02-c3.png` | 둥근 통 모양 필통, 로켓 그림 | A round tube-shaped zipper pencil case with a rocket printed on the side. Plain white background, no text. |
| ④ | 300×300 | `pending/middle2-2026-2/mid/q02-c4.png` | 둥근 통 모양 필통, 공룡 그림 | A round tube-shaped zipper pencil case with a dinosaur printed on the side. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle2-2026-2/mid/q02-c5.png` | 둥근 통 모양 필통, 그림 없음 | A plain round tube-shaped zipper pencil case with no picture on it. Plain white background, no text. |

#### 중 17번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 글이다. 신청서 그림에는 이름 · 시간만 적고 (A) 요일 · (B) 방 번호 자리는 비워야 한다 — 그림에 답이 들어가면 안 된다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 720×360 | `pending/middle2-2026-2/mid/q17-stem.png` | Sunny Hill Library 독서 동아리 신청서 — 이름 Ethan Moon, 요일 (A), 시간 4:30 p.m., 모이는 곳 (B) | A neat sign-up form titled "Sunny Hill Library Book Club" with four rows: "Name: Ethan Moon", "Day: (A)", "Time: 4:30 p.m.", "Meeting Room: (B)"; (A) and (B) are blank underlined spaces, with a small stack of books in the corner. English text exactly as given, no other text. |

#### 상 1번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 다섯 그림은 날씨 하나씩(맑음 · 흐림 · 소나기 · 많은 눈 · 바닷가 강풍)으로만 갈린다. 정답 ④ 눈과 오답 ② 흐림은 둘 다 회색 구름이 있으니 ④에는 굵은 눈송이와 눈 덮인 길이 분명해야 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-2/high/q01-c1.png` | 해가 쨍쨍한 맑은 날씨 | A simple flat illustration of a bright sun in a clear blue sky, used as a weather icon. No text. |
| ② | 300×300 | `pending/middle2-2026-2/high/q01-c2.png` | 회색 구름이 덮인 흐린 날씨 | A simple flat illustration of a sky fully covered with gray clouds, no sun, no rain, no snow. No text. |
| ③ | 300×300 | `pending/middle2-2026-2/high/q01-c3.png` | 소나기가 내리는 날씨 | A simple flat illustration of a rain shower falling from a dark cloud onto an umbrella. No text. |
| ④ | 300×300 | `pending/middle2-2026-2/high/q01-c4.png` | 눈이 많이 내리는 날씨 | A simple flat illustration of heavy snow falling from gray clouds onto a snow-covered road. No text. |
| ⑤ | 300×300 | `pending/middle2-2026-2/high/q01-c5.png` | 바닷가에 바람이 센 날씨 | A simple flat illustration of strong wind at the seaside: big waves and a bending palm tree, no rain. No text. |

#### 상 2번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 케이크 다섯 개는 모양(둥근 · 네모) · 장식(초콜릿과 호두 · 딸기) · 숫자 70 초(있음 · 없음) 세 가지로 갈린다. 정답 ⑤는 둥근 + 초콜릿 + 70 초, 가장 헷갈리는 ④는 초만 없다 — 초가 한눈에 보여야 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-2/high/q02-c1.png` | 네모난 케이크, 딸기 장식 | A square cake topped with fresh strawberries, no candles. Plain white background, no text. |
| ② | 300×300 | `pending/middle2-2026-2/high/q02-c2.png` | 네모난 케이크, 초콜릿 장식과 숫자 70 초 | A square cake covered with chocolate and walnuts on the side, with a candle shaped like the number 70 on top. Plain white background, no other text. |
| ③ | 300×300 | `pending/middle2-2026-2/high/q02-c3.png` | 둥근 케이크, 딸기 장식과 숫자 70 초 | A round cake topped with fresh strawberries, with a candle shaped like the number 70 on top. Plain white background, no other text. |
| ④ | 300×300 | `pending/middle2-2026-2/high/q02-c4.png` | 둥근 케이크, 초콜릿 장식, 초 없음 | A round cake covered with chocolate and walnuts on the side, with no candles. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle2-2026-2/high/q02-c5.png` | 둥근 케이크, 초콜릿 장식과 숫자 70 초 | A round cake covered with chocolate and walnuts on the side, with a candle shaped like the number 70 on top. Plain white background, no other text. |

#### 상 17번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 글이다. 신청서 그림에는 시간 · 인원만 적고 (A) 날짜 · (B) 합계 요금 자리는 비워야 한다 — 그림에 답이 들어가면 안 된다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 720×380 | `pending/middle2-2026-2/high/q17-stem.png` | City Art Center 도자기 체험 신청서 — 날짜 (A), 시간 10:00 a.m., 인원 3명, 합계 요금 (B) | A clean registration form titled "City Art Center Pottery Workshop" with four rows: "Date: (A)", "Time: 10:00 a.m.", "Number of People: 3", "Total Fee: (B)"; (A) and (B) are blank underlined spaces, with a small clay vase drawing in the corner. English text exactly as given, no other text. |

## 11. 원장님께 여쭐 것

1. **OpenAI 합성 모델 종료(2027-01-06) — 남은 27일.** 이 모델이 닫히면 한 문장을 고칠 때도 같은 목소리로 다시 합성할 수 없다(세트 안 목소리가 섞인다). 받아 적기 검사 모델(`gpt-4o-transcribe` 계열)도 2027-02-26 에 닫힌다. 어느 쪽으로 할까요?

   | 안 | 내용 | 값 |
   |---|---|---|
   | 가 | 72세트를 1월 6일 전에 다 만든다 | 약 $26~35 |
   | 나 | ElevenLabs 로 옮긴다 | 정확도 같음 · 합성 약 $43 + α · 빠르기 다시 맞춤 |
   | 다 | OpenAI 후속(Realtime 계열)을 새로 재 본다 | — |

2. **72세트 값.** 이번 시범 상한은 $10 이었다. 72세트는 약 $26(넉넉히 $35)이 든다. 진행해도 될까요?
3. **신호음 · 배경 음악.** 원본에는 시작 신호 음악과 깔리는 반주가 있다. 변형본은 목소리만 있다. 넣을까요? 넣는다면 저작권 없는 음원을 따로 정해야 한다.
4. **목소리와 빠르기.** 아래를 들어 보시고 바꿀 것이 있으면 알려 주세요.
   - 목소리 배정: 남 cedar · 여 marin · 소년 echo · 소녀 nova · 안내 sage
   - 빠르기 사다리: 원본 대비 하 88% · 중 101% · 상 119%
5. **어휘 기준.** 사다리의 첫째 기준을 2022 개정 교육과정 기본 어휘(초등 800 · 중고 공통 1,200)로, 둘째를 NGSL 로 두었다. 이대로 둘까요?
6. **사람 청취가 필요한 곳.**
   - 이름 표기: 하 19번 Jun · 중 6번 Jihun · 중 12번 Han · 상 5번 Junseo · 상 6번 Taeho
   - 한 낱말: 하 13번 «1 dollar»(거스름돈 계산 문항이라 꼭) · 중 2번 관사
   - 기계가 못 재는 억양 · 감정: 3번 심정 · 6번 의도 · 18번 함축
   - 이름이 계속 흔들리면 받아 적기 쉬운 이름으로 바꿀까요(예: Taeho → Minho)?
7. **정답이 하나뿐인지 — 정답을 모르는 풀이 검산.**
   - 정답 없는 풀이지 `solve-{low,mid,high}.md` 를 다른 읽는 이(Gemini 또는 원장님)가 풀어 정답과 견주는 검산이 남았다.
   - 이것이 «하는 쉽고 상은 어렵다»(단서 · 오답의 사다리)도 잰다. 누가 할까요?
8. **그림 속 영어 글자.** 17번 신청서처럼 글이 든 그림을 Codex 가 그리면 철자가 틀릴 수 있다. 그대로 그리게 하고 대조할까요, 글이 없는 틀만 그리게 할까요?

## 12. 다시 돌리는 법 · 시험

- 차례: `scripts/listening-practice/variants/README.md`
  - 값이 드는 단계는 `--yes` 가 없으면 계획만 찍는다.
  - 키는 경로에서 읽기만 한다. 작업트리에 옮기지 않고 찍지 않는다.
- 시험: `npx vitest run src/__tests__/unit/listeningPracticeVariants.test.ts --maxWorkers=2` — 37개 통과
  - 합성한 자료만 쓴다(원본 글 없음).
  - 다루는 것: 겹침 · WER · 이름 표기 · 합성어 · 문장별 흠 되돌림 · 조각 판정(멈춤 · 길이) · 한자어 번호 · 시간축 · 계약 parse · 정답 분포 · 목소리 배정 · 어휘 등급
- 계약 시험 `listeningPracticeContract.test.ts` 24개도 함께 통과했다.
- 도구와 시험 파일은 프로젝트 tsconfig 로 타입 검사를 통과했다.
