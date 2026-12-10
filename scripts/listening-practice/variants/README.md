# 듣기평가 연습 변형본 만들기 (D-166)

손으로 돌린다. 값이 드는 호출은 `--yes` 가 있을 때만 하고, 없으면 계획(무엇을 몇 번 · 어림 값)만 찍는다.
키는 경로에서 읽기만 한다(작업트리에 옮기지 않고 찍지 않는다) — `lib/paths.ts` 의 `OPENAI_ENV_FILE` · `ELEVENLABS_ENV_FILE`.
원본 · 원고 · 음원 · 전사는 모두 저장소 밖(`todays-math-data/listening-variants/…`)에 둔다.

보고서: `docs/planning/tracks/reports/listening-practice-20261210/variants-pilot.md`

## 차례 (한 회차 · 세트 하나)

| 차례 | 명령 | 하는 일 | 값 |
|---|---|---|---|
| 0 | `measure-original.ts [--yes] [--analyze]` | 원본 음원 짜임(안내 · 발문 · 쉼)을 whisper 낱말 시각으로 잰다 — 회차마다 한 번 | 원본 길이 × $0.006/분 |
| 1 | (손으로) `{level}/source.json` | 원고 — 대본 · 번역 · 발문 · 보기 · 정답 · 근거 · 그림 자리(`pending/`) · 빠르기 · 쉼 | — |
| 2 | `metrics.ts [--strict]` | 원본과의 4-gram 겹침 · 길이 비 · 정답 분포 · 난이도 사다리(어휘 · 문장 길이 · 말 속도) | — |
| 3 | `synthesize.ts --level L --yes` | 문장 하나씩 합성(`_clip-cache/`) → 이어 붙여 `audio.mp3` · `set.json`(계약 parse) · `timeline.json` | 세트당 ≈ $0.15~0.18 |
| 4 | `qa-clips.ts --level L --yes` | 조각마다 전사해 되풀이 · 빠짐 · 멈춤 · 길이 이상을 찾고 같은 글로 다시 녹음(최대 4번) → `retakes.json` | ≈ $0.07~0.09 |
| 5 | `synthesize.ts --level L` | 고른 녹음으로 다시 잇는다(캐시만 — 값 없음) | — |
| 6 | `check-transcripts.ts --level L --yes` | 문항 대화를 학생이 듣는 그대로 전사 → 문항 WER · 수 · 이름 · 발문 CER · 조각으로 돌려줄 흠(`feedback`) | ≈ $0.07~0.09 |
| 7 | 6 에 `feedback` 이 있으면 4 → 5 → 6 을 다시 | | 작음 |
| 8 | `solve-sheet.ts` | 검토용 풀이지(정답 없음 · 화자는 M · W 만) `{level}/solve-{level}.md` | — |
| 9 | `cost-report.ts` | 캐시에서 든 값을 다시 센다 → `cost.json` | — |
| (견줌) | `elevenlabs-sample.ts --yes` | 같은 두 문항을 ElevenLabs 로 — `compare/` | ≈ $0.05 |

결정적 부분의 시험: `npx vitest run src/__tests__/unit/listeningPracticeVariants.test.ts --maxWorkers=2`

## 주의

- 🔴 OpenAI `gpt-4o-mini-tts` · `tts-1` 계열은 **2027-01-06 에 닫힌다**(2026-10-01 공지). 그 뒤에는 이 합성 경로가 서지 않는다.
- 합성기는 짧은 말을 되풀이하거나 말 뒤에 쉼 · 말을 덧붙이는 일이 있다 — 4 · 6 을 건너뛰지 않는다.
  조각 전사는 «Hello? … Hello?» 를 하나로 적기도 해서 문항 전사(6)가 따로 있어야 한다.
- `gpt-4o-transcribe` 는 어떤 문항에서 첫 문장만 적고 멈춘다 — 6 은 그때 `gpt-4o-mini-transcribe` 로 한 번 더 적어 나은 쪽을 쓴다.
- 원고(빠르기 · 글)를 바꾸면 그 조각의 `retakes.json` · 문항 전사 기록은 요청 열쇠가 달라 저절로 버려진다.
