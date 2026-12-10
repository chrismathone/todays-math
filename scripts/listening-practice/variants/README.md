# 듣기평가 연습 변형본 만들기 (D-166)

손으로 돌린다. 값이 드는 호출은 `--yes` 가 있을 때만 하고, 없으면 계획(무엇을 몇 번 · 어림 값)만 찍는다.
키는 경로에서 읽기만 한다(작업트리에 옮기지 않고 찍지 않는다) — `lib/paths.ts` 의 `OPENAI_ENV_FILE` · `ELEVENLABS_ENV_FILE`.
원본 · 원고 · 음원 · 전사는 모두 저장소 밖에 둔다.

- 원본(읽기만): `todays-math-data/listening-originals/{학년}/{해-회}/` — `audio.mp3` · `script.pdf` · `answer.pdf` · `question.pdf`
- 만든 것: `todays-math-data/listening-variants/{학년}/{해-회}/` — `low/` · `mid/` · `high/` · `_clip-cache/` · `_original-structure/` · `metrics.json` · `cost.json`

보고서: `docs/planning/tracks/reports/listening-practice-20261210/variants-pilot.md`

원장님 결정(2026-12-11): 엔진 **OpenAI** · 72세트 진행(전체 약 $26 ~ 35) · **시작 신호음만**(우리가 만든 차임 — `lib/chime.ts`).

## 모든 명령이 받는 인자 — 기본값 없음

```
--grade 중1|중2|중3|고1|고2|고3   --round 2025-1|2025-2|2026-1|2026-2   [--level low|mid|high]
```

빠지거나 틀리면 거절한다(«학년 · 회차를 주세요»). 아래 표는 `R="--grade 고1 --round 2025-1"` 로 줄여 쓴다
(zsh 에서는 `${=R}` 로 펼치거나 인자를 그대로 적는다).

## 한 회차를 처음부터 끝까지 (0 → 9)

| 차례 | 명령 | 하는 일 | 통과 기준 | 값 |
|---|---|---|---|---|
| 0 | `measure-original.ts $R --yes` → `measure-original.ts $R --analyze` | 원본을 영어로 받아 적어(whisper-1 · `language=en`) 문항마다 대본을 맞대 원본의 대화 속도를 잰다 → `_original-structure/structure.json` | «대화 구간을 찾은 것» 문항이 10 이상(고3 2025-1: 11 · 중1 2025-1: 16 · 고1 2025-1: 18) | 원본 길이 × $0.006/분 ≈ $0.10 ~ 0.15 |
| 1 | (손으로) `{level}/source.json` 셋 | 원고 — 대본 · 번역 · 발문 · 보기 · 정답 · 근거 · 그림 자리(`pending/`) · 빠르기 · 쉼 | 원고 꼴(`variantSourceSchema`) parse — 2 가 한다 | — |
| 2 | `metrics.ts $R --strict` | 원본과의 4-gram 겹침 · 길이 비 · 정답 분포 · 난이도 사다리 | 종료 코드 0(«기준을 넘은 것 없음»): 같은 번호 4-gram ≤ 10% · 원본 전체 ≤ 15% · 세트 길이 하 70 ~ 80% · 중 90 ~ 110% · 상 120 ~ 130% · 정답 분포 4/4/4/4/4 · 사다리(문장당 낱말 · 교육과정 초등 800 밖 비율) 하 < 중 < 상 | — |
| 3 | `synthesize.ts $R --level L --yes` | 문장 하나씩 합성(`_clip-cache/`) → 맨 앞 시작 신호음 + 이어 붙여 `audio.mp3` · `set.json` · `timeline.json` | `set.json` 이 계약(`listeningPracticeSetSchema`) parse 를 통과해야 써진다(실패면 멈춘다) | 세트당 ≈ $0.15 ~ 0.22 |
| 4 | `qa-clips.ts $R --level L --yes` | 조각마다 전사해 되풀이 · 빠짐 · 멈춤 · 길이 이상을 찾고 같은 글로 다시 녹음(최대 4번) → `retakes.json` | «끝까지 흠 0개»(이름 표기 차이는 따로 센다 — 사람이 듣는다) | ≈ $0.07 ~ 0.09 |
| 5 | `synthesize.ts $R --level L` | 고른 녹음으로 다시 잇는다(캐시만) | 3 과 같다 | — |
| 6 | `check-transcripts.ts $R --level L --yes` | 문항 대화를 학생이 듣는 그대로 전사 → 문항 WER · 수 · 이름 · 발문 CER · 조각으로 돌려줄 흠(`feedback`) | 세트 WER ≤ 1% · 틀리게 들린 **수 0** · 이름은 표기 차이만(사람이 듣는다) · 발문 CER ≤ 10% · `feedback` 0 | ≈ $0.08 ~ 0.09 |
| 7 | 6 에 `feedback` 이 있으면 4 → 5 → 6 을 다시 | 원고가 원인이면(합성기가 늘 같은 꼴로 읽는 글 — 예: «20 for the longer one» → «$20») 원고를 고쳐 2 부터 | `feedback` 0 | 작음 |
| 8 | `metrics.ts $R --strict` · `solve-sheet.ts $R` | 시각이 생긴 뒤의 사다리 · 검토용 풀이지(정답 없음 · 화자는 M · W 만) `{level}/solve-{level}.md` | 2 의 기준 + 대화 속도 원본 대비 하 80 ~ 97% · 중 93 ~ 107% · 상 105 ~ 130% 와 하 < 중 < 상 | — |
| 9 | `cost-report.ts $R --cap 1.5` · `cost-report.ts --all --cap 35` | 캐시에서 든 값을 다시 센다 → `cost.json` · 회차 모두의 합 | 종료 코드 0(상한 안). 넘으면 1 로 끝난다 — 멈추고 리드에게 | — |

- 시범 회차(중2 2026-2)는 한 세트 평균 **$0.36**(처음부터 다시 만들면)이다. 회차 셋(세트 셋)이면 측정까지 **$1.2 ~ 1.4**.
- 8 다음에 다른 읽는 이가 풀이지로 **정답 없이** 풀어 본다(리드가 붙인다).

## 원본마다 다른 짜임 (2026-12-11 · 원본 24회차 전수)

| 짜임 | 어디 | 원고에 쓰는 법 |
|---|---|---|
| 문항 수 | 24회차 모두 20 | `items` 20 |
| 묶음(발문 하나를 두 문항이 나눠 씀 · 문항마다 제 대화) | 19-20(중1 · 중2), 18-19(중3), 16-17 · 18-19(고1) | 앞 문항에 `groupIntroKo` «N번과 N+1번. …» · 뒤 문항은 같은 `stemKo` |
| **한 담화 두 문항** | 【19-20】 고2 · 고3 (8회차) | 19 에 `groupIntroKo` «십구 번과 이십 번. 다음을 듣고, 물음에 답하시오.» + 담화 `lines` · 20 은 `"sharedWith": 19` · `"lines": []` · 문항마다 제 `stemKo`. 음원: 묶음 안내 → 담화(한 번) → 19 발문 → 답 시간 → 20 발문 → 답 시간(고3 2025-1 원본에서 잼). `set.json` 에서 두 문항은 같은 `audio` 구간 · 같은 `sentences` |
| 그림 상황에 알맞은 대화(보기가 소리뿐) | 고1 15 · 고2 9(2025) · 고3 9 · 중2 17(2025) · 중3 6 | `stemImage`(pending) · 보기 글 «첫째 대화» ~ «다섯째 대화» · 번호 읽는 이를 `cast` 에 두고 «Number one.» ~ «Number five.» 를 그 사람 말로, 그 뒤에 짧은 대화 |
| 어색한 대화 고르기(보기가 소리뿐 · 그림 없음) | 중3 10 | 위와 같되 `stemImage` 없이 |
| 상황 설명(할 말 고르기) | 고1 20 · 고3 18 등 | 한 사람의 긴 말 하나 · 보기는 영어 글 |

## 주의

- 🔴 OpenAI `gpt-4o-mini-tts` · `tts-1` 계열은 **2027-01-06 에 닫힌다**(2026-10-01 공지). 그 뒤에는 이 합성 경로가 서지 않는다.
- 시작 신호음은 코드의 수식으로 만든다(외부 소리 없음 · 같은 입력이면 같은 바이트). 사람이 들어 볼 파일: `listening-variants/_shared/start-chime.wav`.
  세트 음원의 맨 앞 1.3초 + 쉼 1.0초 — 모든 문장 시각이 2,300ms 뒤로 간다.
- 고등 원본(31 ~ 35MB)은 전사 API 상한(25MB)을 넘는다 — 0 이 임시 사본(모노 64kbps)을 만들어 보낸다. 원본은 그대로다.
- 원본을 언어를 정하지 않고 받아 적으면 영어 대화가 한국어로 **옮겨진다**(고3) — 0 은 늘 영어로 받아 적는다.
  whisper 는 긴 파일에서 대화 몇 개를 통째로 건너뛰기도 한다 — 찾은 문항만으로 속도를 잰다.
- 합성기는 짧은 말을 되풀이하거나 말 뒤에 쉼 · 말을 덧붙이는 일이 있다 — 4 · 6 을 건너뛰지 않는다.
  조각 전사는 «Hello? … Hello?» 를 하나로 적기도 해서 문항 전사(6)가 따로 있어야 한다.
- `gpt-4o-transcribe` 는 어떤 문항에서 첫 문장만 적고 멈춘다 — 6 은 그때 `gpt-4o-mini-transcribe` 로 한 번 더 적어 나은 쪽을 쓴다.
- 원고(빠르기 · 글)를 바꾸면 그 조각의 `retakes.json` · 문항 전사 기록은 요청 열쇠가 달라 저절로 버려진다.
- `elevenlabs-sample.ts $R --yes` 는 시범의 견줌 기록(중 10 · 13)을 다시 낼 때만 — 엔진은 OpenAI 로 정해졌다.

결정적 부분의 시험: `npx vitest run src/__tests__/unit/listeningPracticeVariants.test.ts --maxWorkers=2`
