# 듣기평가 연습 — 수동 도구 (D-166)

🔴 **리드 · 사람만 실행한다.** `--call`(낱개 도구) · `--yes`(묶음 도구)를 줄 때만 유료 전사 API(OpenAI whisper-1)를 부른다. 시험 · CI 에서는
`common.mts` 가 거절한다. 운영 DB · 저장소에 아무것도 넣지 않는다 — 결과는 저장소 밖 폴더에만 쓴다. 결과에는 원본 대본 · 발문 · 정답이
들어 있어서, `--out` 의 실경로(링크 · `..` 를 푼 것)가 저장소(git 이 아는 모든 작업 트리) 안이거나 원본 폴더
`listening-originals/` 안이면 **도구가 쓰기 전에 거절한다**(`outPath.mts`).

키는 이 워크트리의 `.env` 가 아니라 main 의 `.env`(`/Users/bagsoseon/orca/todays-math/.env`)에서
`OPENAI_API_KEY` 한 줄만 경로로 읽는다(`--env` 로 바꿀 수 있다). 키 값은 찍지 않는다.
필요한 것: `ffmpeg` · `ffprobe` · `pdftotext` · `pdftoppm`(brew).

| 도구 | 하는 일 |
|---|---|
| `transcribe.mts` | 회차 음원 하나를 단어 시각과 함께 전사해 JSON 으로 받아 둔다. `--call` 없으면 길이 · 값 어림만 찍는다. 25MB 를 넘으면 모노 32kbps 사본을 보낸다 |
| `align-round.mts` | 대본 PDF 를 문항별 문장으로 읽고(`nationalScript.ts`) 회차 전체를 한 번에 맞춘다(`sentenceAlign.ts`). `--verify 1,5,9` 면 그 문항의 문장 구간을 잘라 **따로 다시 전사해** 대본과 맞댄다(귀로 듣는 대신). 부르기 전에 호출 수(문장 수) · 길이 · 값 어림을 먼저 찍고, `--call` 이 없으면 자르기까지만 한다 |
| `align-all.mts` | 24회차를 한 번에 — 전사가 없는 회차만 `transcribe.mts --call` 하고 이어 `align-round.mts` 로 `align/{학년-연도-회}.final/` 에 맞춘다. 계획(회차마다 초 · 값 어림 · 합)을 먼저 찍고 합이 `--cap`(기본 $5)을 넘으면 부르지 않는다. `--yes` 가 없으면 계획만 |
| `repair-asr.mts` | 맞춤이 안 된 구간(믿을 문장 사이)만 쉼에서 잘라 **다시 전사해** 그 낱말을 끼우고 `align/{…}.repaired/` 에 다시 맞춘다. 회차 전체 전사가 한국어 안내를 영어로 옮긴 뒤 같은 문장을 되풀이하며 대화를 덮는 것을 고친다(`asrRepair.ts`). 두 번째는 `--from repaired --min-ms 6000 --max-ms 20000`(짧은 조각 — 안내와 대화를 다른 조각으로). 계획 · `--cap`(기본 $2) · `--yes` 는 위와 같다 |
| `translation-input.mts` | 번역할 문장을 회차마다 `ko-input/{…}.json`(열쇠 `문항:문장` — 묶음 지문은 앞 문항 번호로 한 번)으로 낸다. 번역은 `ko/{…}.json`(열쇠 → 우리말) |
| `build-original-sets.mts` | 회차마다 원본 연습 세트(`kind: "original"`)를 만든다 — 맞춤(`.repaired` 가 있으면 그것) · answer.pdf 정답 · question.pdf 보기(`originalPaper.ts`) · 번역을 다리(`originalSet.ts`)로 계약에 옮긴다. 그림 보기 · 표 · 장면 그림은 쪽을 216dpi 로 그려 **잘라 낸다**. 출력은 `listening-original-sets/{학년}/{연도-회}/`(`set.json` — 계약을 못 지나면 `set.invalid.json` · `images/` · `review.json` 사람 확인 목록)과 맨 위 `summary.json`(번호 · 수치만). 유료 호출 없음 |

```bash
R=/Users/bagsoseon/todays-math-data/listening-originals/중2/2026-2
W=/Users/bagsoseon/todays-math-data/listening-practice-work
npx tsx scripts/listening-practice/transcribe.mts --audio $R/audio.mp3 --out $W/asr/중2-2026-2.whisper-1.json --call
npx tsx scripts/listening-practice/align-round.mts --round $R --asr $W/asr/중2-2026-2.whisper-1.json \
  --out $W/align/중2-2026-2 --verify 1,5,9,13,17 --call
```

24회차 묶음:

```bash
npx tsx scripts/listening-practice/align-all.mts            # 계획만 — 값 어림을 보고
npx tsx scripts/listening-practice/align-all.mts --yes
npx tsx scripts/listening-practice/repair-asr.mts --yes
npx tsx scripts/listening-practice/repair-asr.mts --from repaired --min-ms 6000 --max-ms 20000 --yes
npx tsx scripts/listening-practice/translation-input.mts    # → ko-input/ — 번역은 ko/ 에
npx tsx scripts/listening-practice/build-original-sets.mts
```

결과 해석과 첫 실측은 `docs/planning/tracks/reports/listening-practice-20261210/core.md`, 24회차 원본 세트는 같은 폴더의 `original-sets.md`.
