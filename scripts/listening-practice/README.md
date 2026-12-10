# 듣기평가 연습 — 수동 도구 (D-166)

🔴 **리드 · 사람만 실행한다.** `--call` 을 줄 때만 유료 전사 API(OpenAI whisper-1)를 부른다. 시험 · CI 에서는
`common.mts` 가 거절한다. 운영 DB · 저장소에 아무것도 넣지 않는다 — 결과는 저장소 밖 폴더에만 쓴다. 결과에는 원본 대본 · 발문 · 정답이
들어 있어서, `--out` 의 실경로(링크 · `..` 를 푼 것)가 저장소(git 이 아는 모든 작업 트리) 안이거나 원본 폴더
`listening-originals/` 안이면 **도구가 쓰기 전에 거절한다**(`outPath.mts`).

키는 이 워크트리의 `.env` 가 아니라 main 의 `.env`(`/Users/bagsoseon/orca/todays-math/.env`)에서
`OPENAI_API_KEY` 한 줄만 경로로 읽는다(`--env` 로 바꿀 수 있다). 키 값은 찍지 않는다.
필요한 것: `ffmpeg` · `ffprobe` · `pdftotext`(brew).

| 도구 | 하는 일 |
|---|---|
| `transcribe.mts` | 회차 음원 하나를 단어 시각과 함께 전사해 JSON 으로 받아 둔다. `--call` 없으면 길이 · 값 어림만 찍는다. 25MB 를 넘으면 모노 32kbps 사본을 보낸다 |
| `align-round.mts` | 대본 PDF 를 문항별 문장으로 읽고(`nationalScript.ts`) 회차 전체를 한 번에 맞춘다(`sentenceAlign.ts`). `--verify 1,5,9` 면 그 문항의 문장 구간을 잘라 **따로 다시 전사해** 대본과 맞댄다(귀로 듣는 대신). 부르기 전에 호출 수(문장 수) · 길이 · 값 어림을 먼저 찍고, `--call` 이 없으면 자르기까지만 한다 |

```bash
R=/Users/bagsoseon/todays-math-data/listening-originals/중2/2026-2
W=/Users/bagsoseon/todays-math-data/listening-practice-work
npx tsx scripts/listening-practice/transcribe.mts --audio $R/audio.mp3 --out $W/asr/중2-2026-2.whisper-1.json --call
npx tsx scripts/listening-practice/align-round.mts --round $R --asr $W/asr/중2-2026-2.whisper-1.json \
  --out $W/align/중2-2026-2 --verify 1,5,9,13,17 --call
```

결과 해석과 첫 실측은 `docs/planning/tracks/reports/listening-practice-20261210/core.md`.
