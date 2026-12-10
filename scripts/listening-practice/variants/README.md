# 듣기평가 연습 변형본 만들기 (D-166)

손으로 돌린다. 값이 드는 호출은 `--yes` 가 있을 때만 하고, 없으면 계획(무엇을 몇 번 · 어림 값 · 예산 판정)만 찍는다.
키는 경로에서 읽기만 한다(작업트리에 옮기지 않고 찍지 않는다) — `lib/paths.ts` 의 `OPENAI_ENV_FILE` · `ELEVENLABS_ENV_FILE`.
원본 · 원고 · 음원 · 전사는 모두 저장소 밖에 둔다.

- 원본(읽기만): `todays-math-data/listening-originals/{학년}/{해-회}/` — `audio.mp3` · `script.pdf` · `answer.pdf` · `question.pdf`
- 원본 연습 세트(listen-core 가 맞춘 것 · 읽기만): `todays-math-data/listening-original-sets/{학년}/{해-회}/` — `set.json`(확인 대기면 `set.pending.json`) · `review.json`
- 만든 것: `todays-math-data/listening-variants/{학년}/{해-회}/` — `low/` · `mid/` · `high/` · `_clip-cache/` · `_original-structure/` · `metrics.json` · `cost.json`
- 함께 쓰는 것: `listening-variants/_shared/` — `budget.json`(예산 상한) · `budget-overrides.jsonl` · `retry-ledger.jsonl` · `start-chime.wav`

보고서: `docs/planning/tracks/reports/listening-practice-20261210/variants-pilot.md` · 도구 검토 `variants-tool-review.md` · 고침 `variants-tool-fix.md`

원장님 결정(2026-12-11): 엔진 **OpenAI** · 72세트 진행 · **시작 신호음만**(우리가 만든 차임 — `lib/chime.ts`) · OpenAI 월 $100 크레딧 안에서.

## 모든 명령이 받는 인자 — 기본값 없음

```
--grade 중1|중2|중3|고1|고2|고3   --round 2025-1|2025-2|2026-1|2026-2   [--level low|mid|high]
```

빠지거나 틀리면 거절한다(«학년 · 회차를 주세요»). 같은 인자를 두 번 주거나 값 없이 주어도 거절한다.
**시범 회차(중2 2026-2)는 `--pilot` 을 같이 줘야 돈다** — 다른 회차를 고치다 시범을 덮지 않게.
아래 표는 `R="--grade 고1 --round 2025-1"` 로 줄여 쓴다(zsh 에서는 `${=R}` 로 펼치거나 인자를 그대로 적는다).

## 예산 문 — 값이 드는 명령 넷(3 · 4 · 6 · 0의 whisper 길)

`synthesize` · `qa-clips` · `check-transcripts` · `measure-original --whisper` 는 사기 **전에** 판정을 찍는다:
«이 회차 지금까지 든 값 + 이번 계획 어림 > 회차 상한» 이거나 «전체 든 값 + 이번 계획 어림 > 전체 상한» 이면 `--yes` 를 줘도
**아무것도 사지 않고 멈춘다**. 상한은 한 곳 `_shared/budget.json`(`roundCapUsd` 2.0 · `totalCapUsd` 50 — 시범 개발비 포함)에서 읽는다.

- 그 한 번만 상한을 바꾸려면 `--round-cap 3` · `--total-cap 60`.
- 넘는 줄 알고 사려면 `--over-cap-ok "<까닭>"`(까닭 글이 없으면 거절) — `_shared/budget-overrides.jsonl` 에 남는다. 리드에게 먼저 묻는다.
- 든 값은 캐시 · 장부에서 센 공식 어림이다(`lib/cost.ts` — 실제 청구와 다를 수 있다). 다시 함 · 시간 초과로 들었을지 모르는 값은
  `_shared/retry-ledger.jsonl` 에 쌓여 그 회차에 더해진다.

## 한 회차를 처음부터 끝까지 (0 → 9)

🔴 **정답 없는 풀이 검산은 합성 전에 원고로 한다(2b)** — 검산이 원고를 고치면 그 문장을 다시 사야 한다. 고친 뒤 **한 번만** 합성한다.

| 차례 | 명령 | 하는 일 | 통과 기준(`--strict` 면 종료 코드) | 값 |
|---|---|---|---|---|
| 0 | `measure-original.ts $R --strict` | 원본 연습 세트의 문장 시각으로 원본 대화 속도 · 쉼을 잰다(확인 목록에 걸린 문항은 뺀다) → `_original-structure/structure.json` 의 `dialogue` | 속도에 쓴 문항 10 이상(24회차 모두 17 ~ 20) | 0 |
| 0′ | (원본 세트가 없을 때만) `measure-original.ts $R --whisper --yes` → `--analyze --strict` | 원본을 영어로 받아 적어(whisper-1 · `language=en`) 대본과 맞댄다. 받아 둔 전사가 있으면 사지 않는다(`--force` 로만) | 같음 | 원본 길이 × $0.006/분 ≈ $0.10 ~ 0.15 |
| 1 | (손으로) `{level}/source.json` 셋 | 원고 — 대본 · 번역 · 발문 · 보기 · 정답 · 근거 · 그림 자리(`pending/`) · 빠르기 · 쉼 | 원고 꼴(`variantSourceSchema`) parse — 2 가 한다 | — |
| 2 | `metrics.ts $R --strict --before-synthesis` | 원본과의 4-gram 겹침 · 길이 비 · 정답 분포 · 난이도 사다리(속도 기준은 뺀다) | 기준을 넘은 것 0 · **잴 것이 없는 기준 0**(세 단계 원고가 다 있어야 한다): 같은 번호 4-gram ≤ 10% · 원본 전체 ≤ 15% · 세트 길이 하 70 ~ 80% · 중 90 ~ 110% · 상 120 ~ 130% · 정답 분포 4/4/4/4/4 · 사다리(문장당 낱말 · 교육과정 초등 800 밖 비율) 하 < 중 < 상 | — |
| 2b | `solve-sheet.ts $R` → 다른 읽는 이가 **정답 없이** 풀기 → 풀이를 `blind-solve/{판}.json`(다시 푼 것은 `roundN.json`)에 적은 뒤 **`solve-sheet.ts $R --stamp <그 파일 이름>`** | 검토용 풀이지(정답 없음 · 화자는 M · W 만) `{level}/solve-{level}.md` 와 곁 파일 `solve-{level}.sheet.json`(만든 시각 · 풀이지 sha256 · 문항별 지문 — 글이 그대로면 둘 다 다시 쓰지 않는다). 고칠 것이 나오면 원고를 고치고 2 부터 — 풀이지를 다시 만들고 바뀐 문항만 다시 푼다. 찍기는 **풀이를 적은 바로 뒤에** 돌린다 — 곁 파일의 문항 지문(풀이자가 본 풀이지의 것)을 풀이 항목에 `sheet` 로 적는다. 다음이면 아무것도 안 쓰고 멈춘다: ① 풀이지가 풀이 파일보다 새것(풀이 뒤에 풀이지가 바뀜) ② 항목에 이미 다른 `sheet` ③ 곁 파일이 없거나 · 풀이 파일보다 앞서 만든 것이 아니거나 · 디스크 풀이지와 다름. 🔴 **옛 풀이 파일(지문 없음 — 곁 파일이 생기기 전에 푼 것)에는 찍지 않는다** — 그 풀이는 시각 규칙 그대로 가른다(원고가 마지막 풀이보다 새것이면 «다시 풀이 대기»). 다시 풀어야 지문이 생긴다. 검수 끝 표지는 지문이 있는 풀이를 내용으로 가른다(그 문항 풀이지가 바뀌었으면 «다시 풀이 대기»). ⚠️ 풀이자가 푸는 사이에 풀이지를 다시 만들면 시각으로는 못 가른다 — 푸는 동안 그 판의 원고 · 풀이지를 건드리지 않는다 | 모든 문항이 원고의 정답 하나로 풀린다 · 찍기 성공 | — |
| 3 | `synthesize.ts $R --level L` → `--yes` | 문장 하나씩 합성(`_clip-cache/`) → 맨 앞 시작 신호음 + 이어 붙여 `audio.mp3` · `set.json` · `timeline.json` | `set.json` 이 계약 parse 를 통과해야 셋 다 써진다(실패면 옛 파일 그대로) | 세트당 ≈ $0.15 ~ 0.22 |
| 4 | `qa-clips.ts $R --level L` → `--yes [--strict]` | 조각마다 전사해 되풀이 · 빠짐 · 멈춤 · 길이 이상을 찾고 같은 글로 다시 녹음(`--max-takes` 0 ~ 4, 기본 4) → `retakes.json`. 흠이 «이름이 다르게 들림» 하나뿐이면 다시 녹음 전에 이름을 알려 주고 한 번 더 받아 적는다 | 끝까지 흠 0개(이름 표기 차이는 따로 센다 — 사람이 듣는다) | ≈ $0.07 ~ 0.09 |
| 5 | `synthesize.ts $R --level L` | 고른 녹음으로 다시 잇는다(캐시만 — 계획이 0 이라 `--yes` 없이도 잇는다) | 3 과 같다 | — |
| 6 | `check-transcripts.ts $R --level L` → `--yes [--strict]` | 문항 대화를 학생이 듣는 그대로 전사 → 문항 WER · 수 · 이름 · 발문 CER(한 담화 두 문항의 뒤 문항 발문까지) · 조각으로 돌려줄 흠(`feedback`) | 세트 WER ≤ 1% · 틀리게 들린 **수 · 이름 0**(이름 표기 차이 · 숫자 표기 차이는 따로) · 발문 CER ≤ 10% · `feedback` 0 | ≈ $0.08 ~ 0.09 |
| 7 | 6 에 `feedback` 이 있으면 4 → 5 → 6 을 다시 | 소리가 바뀐 문항만 다시 산다(전사 열쇠가 소리다). 원고가 원인이면(합성기가 늘 같은 꼴로 읽는 글 — 예: «20 for the longer one» → «$20») 원고를 고쳐 2 부터 | `feedback` 0 | 작음 |
| 8 | `metrics.ts $R --strict` | 시각이 생긴 뒤의 사다리 | 2 의 기준 + 대화 속도 원본 대비 하 80 ~ 97% · 중 93 ~ 107% · 상 105 ~ 130% 와 하 < 중 < 상 · 원본 속도 · 단계마다 속도가 다 있어야 한다 | — |
| 9 | `cost-report.ts $R --cap 2` · `cost-report.ts --all --cap 50` → **`review-set.ts $R --write`** | 캐시 · 장부에서 든 값을 다시 센다 → `cost.json` · 회차 모두의 합. 끝에 판 폴더마다 «검수 끝» 표지 `review.json`(`review: []` 이면 끝 · 남으면 항목마다 까닭 — 풀이 정답 · 다시 풀이 대기 · 다시 합성 대기 · 조각 검사 남은 흠 · 문항 전사 검사 · 그림 대기 N). 표지에는 그때 **싣는 바이트 전부의 지문** `files`(세트 폴더 기준 경로 → sha256 — `set.json` · `audio.mp3` · `images/` 아래 전부 — 숨김 파일 `.DS_Store` 등은 뺀다)가 적힌다. 세트 저장소는 끝난 판만, 그리고 지금 바이트가 `files` 와 하나도 다르지 않은 판만 싣는다 — 🔴 **다시 합성한 뒤 · 그림을 붙인 뒤 표지를 다시 쓰지 않으면 싣기가 `REVIEW_STALE` 로 거절한다.** 판정하는 동안 그 바이트가 바뀌면(다른 프로세스가 쓰는 중) 그 판은 쓰지 않고 건너뛴다(종료 코드 1 — 끝난 뒤 다시). `setSha256`(set.json 만)은 옛 읽기용 | 상한 안(종료 코드 0) · `review: []`. 이름 표기 차이는 `humanListen` 에 남는다(막지 않음) | — |
| 10 | (그림이 온 뒤 — «그림 받기» 절) `record-image.ts --from 목록.json` → `attach-images.ts $R` → `review-set.ts $R --write` | 세트 폴더 `images/` 에 그림이 다 있고 `images/manifest.json` 의 설명 지문이 지금 원고와 다 같으면 `set.json` 의 자리 열쇠(`pending/…`)를 정식 열쇠 `listening-variant/{학년 slug}/{해-회}/{판}/qNN-stem.png` · `qNN-cK.png` 로. 하나라도 없으면 «빈 그림 N», 짝이 어긋나면 «그림이 원고와 어긋남 N»만 찍고 안 바꾼다. 붙인 뒤 표지를 다시 쓴다 — 안 쓰면 `REVIEW_STALE`(그림 · `set.json` 의 지문이 바뀌었다) | 빈 그림 0 · `review: []` | — |

- 🔴 **한 회차의 단계는 차례로 돌린다** — 같은 회차의 두 단계(하 · 중)를 동시에 돌리면 `_clip-cache` 를 같이 쓴다(안내 · 발문 조각은 단계끼리 같은 글).
- 시범 회차(중2 2026-2)는 한 세트 평균 **$0.36**(처음부터 다시 만들면)이다. 회차 셋(세트 셋)이면 측정까지 **$1.2 ~ 1.4**.
- 그림을 받는 차례는 아래 «그림 받기 — 설명과 짝 짓기» 절을 따른다.
  다시 합성(`synthesize`)해도 그림이 다 와 있고 짝이 맞으면 정식 열쇠로 쓴다.

## 그림 받기 — 설명과 짝 짓기(2026-12-11 · 2차 검토 2F2)

그림 파일 이름은 자리(`qNN-stem` · `qNN-cK`)에서 정한다. 그래서 그림이 온 뒤에 원고의 보기 차례를 바꾸거나(정답 분포 맞추기) 그림 설명을 고치면, 다른 그림이 그 자리에 소리 없이 붙을 수 있다. 이것을 막으려고 그림마다 «어떤 설명으로 그렸나»를 `{판}/images/manifest.json`(파일 이름 → 설명 지문 `briefSha256`)에 적고, 붙이기는 지금 원고의 설명 지문과 다 같을 때만 한다.

1. **목록:** `attach-images.ts --list-pending --json [--grade … --round … [--level …]] --out 목록.json`
   - 줄마다 세트 · 열쇠 · 파일 자리(`file`) · 크기 · alt · 그림 설명(`brief` = `draw`) · **`briefSha256`**(`draw` · `alt` 의 지문) · 까닭 `status` · 문항 문맥(우리 원고의 발문)이 든다. 원본 글은 싣지 않는다.
   - `status`: `missing` 파일 없음 · `unrecorded` 파일은 있으나 manifest 에 안 적힘 · `brief_changed` 그린 뒤 원고의 설명(보기 차례 포함)이 바뀜 — 뒤의 둘은 다시 그리거나(설명이 바뀜) 다시 적는다(같은 설명으로 그린 것이 확실할 때만).
2. **그리기:** 리드가 그 목록으로 Codex 에 그림을 맡긴다. 한 줄 = 그림 한 장.
3. **두기 · 적기:** 받은 파일을 그 줄의 `file` 자리(`{판}/images/qNN-….png`)에 두고, 그 줄의 `briefSha256` 을 manifest 에 적는다.
   - 한 장: `record-image.ts --grade 고1 --round 2025-1 --level low --file q01-c2.png --brief <briefSha256>`
   - 목록째: `record-image.ts --from 목록.json` — 줄마다 `file` 자리에 그림이 와 있는 칸만 적는다(없는 칸은 센다). 목록을 뽑은 뒤 원고를 고쳤으면 적되 «지금 원고와 다른 설명»이라 알린다 — 그 그림은 붙지 않는다.
   - 🔴 지문은 **그림을 맡길 때 받은 목록의 값**을 적는다. 그린 뒤에 목록을 새로 뽑아 그 값을 적으면 짝 검사가 뜻을 잃는다.
4. **붙이기:** `attach-images.ts $R` — 그림이 다 있고 짝이 다 맞으면 정식 열쇠로. 어긋나면 «그림이 원고와 어긋남 N»만 찍고 안 바꾼다(그 칸은 1 의 목록에 다시 나온다).
5. **표지:** `review-set.ts $R --write` — 붙인 뒤 표지를 다시 쓴다(안 쓰면 `REVIEW_STALE`).

`manifest.json` 은 숨김 파일이 아니라 표지의 `files` 에 든다. 세트 저장소는 읽는 파일(`set.json` · `audio.mp3` · 세트가 가리키는 그림)마다 대조하므로 이 파일 · 안 쓰는 그림이 더 있어도 싣기에는 상관없다.

## 전사 캐시 — 열쇠는 소리다(2026-12-11)

조각 전사(`clip-transcripts/`)와 문항 전사(`transcripts/`)의 열쇠는 «보낼 소리의 표본(PCM) + 모델 + 언어(+ 알려 준 글)»다
(`lib/transcriptUnits.ts` · 파일 안 `"key": "pcm1"`). MP3 는 보낼 때만 만든다. 그래서 문장 하나를 고치면 그 문항만 다시 사고,
뒤 문항이 밀려도 · ffmpeg 판이 바뀌어도 받아 둔 전사를 쓴다. 문항 전사 단위의 소리는 세트 음원의 같은 자리와 표본까지 같다.

옛 열쇠(MP3 바이트)로 받아 둔 전사는 한 번 옮긴다 — `migrate-transcript-keys.ts`(계획) → `--apply`. 같은 소리일 때만 새 이름의
사본을 쓰고(`migratedFrom` — 값 셈에서 빠진다), 옛 파일은 그대로 둔다. 여러 번 돌려도 같다.
🔴 **옛 열쇠 파일은 지우지 않는다** — 산 값은 옛 파일 쪽에 셈해져 있다. 옛 파일이 없어진 사본은 셈이 그 사본을 산 것으로 센다
(값이 사라지지 않게 — 2차 검토 2S3). 그래도 «정리»는 하지 않는다.

## 원본마다 다른 짜임 (2026-12-11 · 원본 24회차 전수)

| 짜임 | 어디 | 원고에 쓰는 법 |
|---|---|---|
| 문항 수 | 24회차 모두 20 | `items` 20 |
| 묶음(발문 하나를 두 문항이 나눠 씀 · 문항마다 제 대화) | 19-20(중1 · 중2), 18-19(중3), 16-17 · 18-19(고1) | 앞 문항에 `groupIntroKo` «19번과 20번. …»(숫자로 — 읽기는 도구가 한글 수로 바꾼다) · 뒤 문항은 같은 `stemKo`. 묶음 크기는 `groupSize`(기본 2 — 셋이면 `3`) |
| **한 담화 두 문항** | 【19-20】 고2 · 고3 (8회차) | 19 에 `groupIntroKo` «19번과 20번. 다음을 듣고, 물음에 답하시오.» + 담화 `lines` · 20 은 `"sharedWith": 19` · `"lines": []` · 문항마다 제 `stemKo`. 음원: 묶음 안내 → 담화(한 번) → 19 발문 → 답 시간 → 20 발문 → 답 시간(고3 2025-1 원본에서 잼). `set.json` 에서 두 문항은 같은 `audio` 구간 · 같은 `sentences` |
| 그림 상황에 알맞은 대화(보기가 소리뿐) | 고1 15 · 고2 9(2025) · 고3 9 · 중2 17(2025) · 중3 6 | `stemImage`(pending) · 보기 글 «첫째 대화» ~ «다섯째 대화» · 번호 읽는 이를 `cast` 에 두고 «Number one.» ~ «Number five.» 를 그 사람 말로, 그 뒤에 짧은 대화 |
| 어색한 대화 고르기(보기가 소리뿐 · 그림 없음) | 중3 10 | 위와 같되 `stemImage` 없이 |
| 상황 설명(할 말 고르기) | 고1 20 · 고3 18 등 | 한 사람의 긴 말 하나 · 보기는 영어 글 |

## 주의

- 🔴 OpenAI `gpt-4o-mini-tts` · `tts-1` 계열은 **2027-01-06 에 닫힌다**(2026-10-01 공지). 그 뒤에는 이 합성 경로가 서지 않는다.
- 시작 신호음은 코드의 수식으로 만든다(외부 소리 없음 · 같은 입력이면 같은 바이트). 사람이 들어 볼 파일: `listening-variants/_shared/start-chime.wav`.
  세트 음원의 맨 앞 1.3초 + 쉼 1.0초 — 모든 문장 시각이 2,300ms 뒤로 간다.
- 원본 세트의 문장은 대개 붙어 있다(문장 끝 = 다음 문장 시작) — 속도는 «첫 문장 시작 → 마지막 문장 시작 · 마지막 문장 낱말 뺌»으로 잰다
  (whisper 판과 같은 정의). 쉼(말 사이 틈 · 대화 사이)은 참고값이다.
- 고등 원본(31 ~ 35MB)은 전사 API 상한(25MB)을 넘는다 — whisper 길(0′)이 임시 사본(모노 64kbps)을 만들어 보낸다. 원본은 그대로다.
  원본을 언어를 정하지 않고 받아 적으면 영어 대화가 한국어로 **옮겨진다**(고3) — 0′ 은 늘 영어로 받아 적는다.
- 합성기는 짧은 말을 되풀이하거나 말 뒤에 쉼 · 말을 덧붙이는 일이 있다 — 4 · 6 을 건너뛰지 않는다.
  조각 전사는 «Hello? … Hello?» 를 하나로 적기도 해서 문항 전사(6)가 따로 있어야 한다.
- `gpt-4o-transcribe` 는 어떤 문항에서 첫 문장만 적고 멈춘다 — 6 은 그때 `gpt-4o-mini-transcribe` 로 한 번 더 적어 나은 쪽을 쓴다.
- 숫자는 견주기 전에 한 꼴로 맞춘다(«20%» = «twenty percent» · «$300» = «three hundred dollars» · «二十番» = «이십 번»).
  이름은 원고 이름의 다른 로마자 철자(«Yujin» ≈ «Eugene» · «Jina» ≈ «Gina»)를 흠으로 세지 않고 «표기 차이»로 따로 센다.
- 원고(빠르기 · 글)를 바꾸면 그 조각의 `retakes.json` 은 요청 열쇠가 달라 저절로 버려진다.
- `elevenlabs-sample.ts $R --pilot --yes` 는 시범의 견줌 기록(중 10 · 13)을 다시 낼 때만 — 엔진은 OpenAI 로 정해졌다.

결정적 부분의 시험: `npx vitest run src/__tests__/unit/listeningPracticeVariants.test.ts src/__tests__/unit/listeningPracticeVariantsTools.test.ts --maxWorkers=2`
