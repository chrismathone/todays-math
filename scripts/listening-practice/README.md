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
| `seal-translations.mts` | 번역 칸마다 번역할 때의 영어 sha256 을 붙인다(`{ "ko", "enSha256" }`). 다리는 영어가 다르면 그 번역을 쓰지 않고 `translation_stale` 로 낸다. **번역을 받은 바로 뒤에** 돌린다. 바꾸기 전 파일은 `ko/{…}.unsealed.json`. 유료 호출 없음 |
| `relocate-flagged.mts` | 사람 확인 문장(긴 틈 · review · unaligned)의 앞뒤 닻 사이에서 말소리 구간만 다시 전사해, 지금 맞춤 기준으로 맞으면 그 자리로 옮긴다(`originalRelocate.ts`). 결과는 고침 파일 `overrides/{…}.json` 의 `sentences`(`by: "relocate-flagged"`) · 기록 `relocate/{…}.json`. 받은 전사는 `asr/{…}.relocate.json` 에 두고 다시 부르지 않는다. 계획 · `--cap`(기본 $0.5) · `--yes` 는 위와 같다 — **부를 구간이 0 이 될 때까지** 다시 돌린다(옮긴 뒤 새로 드러난 문장이 새 구간을 바랄 수 있다) |
| `build-original-sets.mts` | 회차마다 원본 연습 세트(`kind: "original"`)를 만든다 — 맞춤(`.repaired` 가 있으면 그것) · 고침(`overrides/`) · answer.pdf 정답 · question.pdf 보기(`originalPaper.ts`) · 번역을 다리(`originalSet.ts`)로 계약에 옮긴다. 그림 보기 · 표 · 장면 그림은 쪽을 216dpi 로 그려 **잘라 낸다**. 출력은 `listening-original-sets/{학년}/{연도-회}/`(확인 목록이 빌 때만 `set.json` — 확인 대기는 `set.pending.json`, 계약 실패는 `set.invalid.json` · `images/` · `review.json` 사람 확인 목록 · 고침으로 닫힌 것)과 맨 위 `summary.json`(번호 · 수치만). 회차 폴더는 통째로 다시 쓴다 — 사람 고침은 폴더 밖 `overrides/` 에. 유료 호출 없음 |
| `count-orphan-chunks.mts` | 세트의 문항 음원 안에서 어느 문장에도 들지 않는 큰 소리 덩이(`originalEdges.ts` `orphanChunks`)와 그 꼴(말소리 · 신호음 · 잡음 — `originalSound.ts`)을 번호 · 시각 · 잰 값만 찍는다. 재는 자 · 아무것도 쓰지 않는다(말소리 꼴은 `build-original-sets.mts` 가 확인 목록 `orphan_speech` 로 낸다). 유료 호출 없음 |

```bash
R=/Users/bagsoseon/todays-math-data/listening-originals/중2/2026-2
W=/Users/bagsoseon/todays-math-data/listening-practice-work
npx tsx scripts/listening-practice/transcribe.mts --audio $R/audio.mp3 --out $W/asr/중2-2026-2.whisper-1.json --call
npx tsx scripts/listening-practice/align-round.mts --round $R --asr $W/asr/중2-2026-2.whisper-1.json \
  --out $W/align/중2-2026-2 --verify 1,5,9,13,17 --call
```

24회차 묶음(2026-12-11 의 세트를 만든 차례 그대로):

```bash
W=/Users/bagsoseon/todays-math-data/listening-practice-work
npx tsx scripts/listening-practice/align-all.mts            # 계획만 — 값 어림을 보고
npx tsx scripts/listening-practice/align-all.mts --yes
npx tsx scripts/listening-practice/repair-asr.mts --yes     # 1차 — 30 ~ 90초 조각
# 🔴 `--from repaired` 는 `.repaired` 를 제자리에서 덮는다 — 고치기 전에 그 회의 결과를 떠 둔다.
mkdir -p $W/pass1 && cp -R $W/align/*.repaired $W/asr/*.whisper-1.repaired.json $W/pass1/
npx tsx scripts/listening-practice/repair-asr.mts --from repaired --min-ms 6000 --max-ms 20000 --yes   # 2차
mkdir -p $W/pass2 && cp -R $W/align/*.repaired $W/asr/*.whisper-1.repaired.json $W/pass2/
npx tsx scripts/listening-practice/repair-asr.mts --from repaired --min-ms 2000 --max-ms 8000 --yes    # 3차
# 3차에서 aligned 가 준 회차(2026-12-11: 중3 2025-1 · 2026-2)는 2차 결과로 되돌린다 — 회차마다:
#   S=중3-2025-1; rm -rf $W/align/$S.repaired && cp -R $W/pass2/$S.repaired $W/align/ && cp $W/pass2/$S.whisper-1.repaired.json $W/asr/
# 다시 전사 조각 머리 낱말을 처음 전사 시각으로(유료 호출 없음 · 바뀐 회차의 맞춤을 다시 만든다 · 2026-12-11 3차 검토 3F1)
npx tsx scripts/listening-practice/restore-piece-edges.mts            # 계획만 — 회차마다 되돌릴 낱말 수
npx tsx scripts/listening-practice/restore-piece-edges.mts --write
npx tsx scripts/listening-practice/translation-input.mts    # → ko-input/ — 번역은 ko/ 에
npx tsx scripts/listening-practice/seal-translations.mts    # 번역을 받은 바로 뒤 — 영어 sha256 을 붙인다
npx tsx scripts/listening-practice/relocate-flagged.mts     # 계획만 — 부를 구간 · 값 어림
npx tsx scripts/listening-practice/relocate-flagged.mts --yes   # 계획의 부를 구간이 0 이 될 때까지 되풀이
npx tsx scripts/listening-practice/build-original-sets.mts
npx tsx scripts/listening-practice/count-orphan-chunks.mts   # 재는 자 — 문항 음원 안 «문장 밖 덩이»와 그 꼴(쓰지 않음 · 6차 검토 6S3 · 리드 결정)
```

고침 파일 `{work}/overrides/{학년-연도-회}.json` — 사람이 귀로 듣고 고친 것과 `relocate-flagged.mts` 가 옮긴 것이 같이 든다.
다리는 영어(발문) sha256 이 같은 것만 먹고, 먹은 문장의 확인 까닭은 `review.json` 의 `closed`(고침으로 닫힘)로 옮긴다.
sha256 이 다르면(대본 읽기가 바뀌면) 먹지 않고 `override_unmatched` 로 운다. 도구는 다시 돌 때 `by: "relocate-flagged"` 줄만
새로 쓰고 사람이 쓴 줄은 그대로 둔다.

```json
{
 "round": "중1/2025-1",
 "sentences": [
  { "number": 15, "index": 9, "enSha256": "<그 문장 영어의 sha256>", "startMs": 715290, "endMs": 716200,
    "speaker": "M", "by": "<고친 사람>", "at": "2026-12-11", "note": "귀로 들음" }
 ],
 "stems": [
  { "number": 13, "stemSha256": "<대본 발문(«시오.» 까지)의 sha256>", "stemKo": "<고친 발문>", "by": "<고친 사람>", "at": "2026-12-11" }
 ]
}
```

시각 · 화자는 준 것만 바뀐다. 묶음 지문(19 – 20)은 앞 문항 번호로 적으면 두 문항 모두에 먹는다. 도구가 쓴 줄에는 새 전사의
첫 · 끝 낱말 시각(`firstWordMs` · `lastWordMs`)이 더 실린다 — 다리가 문항 가장자리를 자를 때 쓴다. 시각을 바꾼 고침에 이 칸이
없으면(사람 고침) 그 문장은 자르지 않고 가드도 보지 않는다(귀로 정한 자리다).

문항 가장자리(2026-12-11 · 원장님 «문장 다시 듣기에 문장 밖 소리») — 맞춤(`align-round.mts`)은 문장마다 첫 · 끝 낱말 자체의
전사 시각을 같이 낸다. `build-original-sets.mts` 는 회차 음원의 쉼(0.2초 · −35dB)을 읽어 문항 첫 문장의 시작 · 끝 문장의
끝을 그 소리에 맞춰 자른다(`originalEdges.ts` — 문항 음원 구간은 그대로). 이 칸이 없던 맞춤 결과는 `align-round.mts` 를
같은 전사로 다시 돌리면 된다(유료 호출 없음 · 시각은 바이트까지 같고 칸만 는다). 옮기기 고침의 낱말 시각은
`relocate-flagged.mts` 를 다시 돌리면 받아 둔 전사로 채운다(계획의 부를 구간 0 이면 `--yes` 없이 쓴다).

```bash
O=/Users/bagsoseon/todays-math-data/listening-originals
W=/Users/bagsoseon/todays-math-data/listening-practice-work
# 맞춤에 낱말 시각 칸 채우기 — 회차마다(.repaired 가 있으면 그 전사 · 없으면 회차 전체 전사)
npx tsx scripts/listening-practice/align-round.mts --round $O/중1/2025-1 \
  --asr $W/asr/중1-2025-1.whisper-1.repaired.json --out $W/align/중1-2025-1.repaired
npx tsx scripts/listening-practice/relocate-flagged.mts     # 부를 구간 0 → 고침 줄에 낱말 시각
npx tsx scripts/listening-practice/build-original-sets.mts
```

맞춤 코드(`sentenceAlign.ts`)를 바꾸면 24회차를 모두 다시 맞춘다 — 도구들은 `.repaired` 를 먼저 읽으므로, 다시 전사가 있는
회차는 그 전사로 `.repaired` 를, 없는 회차(중2 2026-2)는 처음 전사로 `.final` 을 다시 만든다(유료 호출 없음).

```bash
for g in 중1 중2 중3 고1 고2 고3; do for r in 2025-1 2025-2 2026-1 2026-2; do
  s=$g-$r
  if [ -f $W/asr/$s.whisper-1.repaired.json ]; then a=$W/asr/$s.whisper-1.repaired.json; k=repaired
  else a=$W/asr/$s.whisper-1.json; k=final; fi
  npx tsx scripts/listening-practice/align-round.mts --round $O/$g/$r --asr $a --out $W/align/$s.$k
done; done
```

확인 목록의 까닭(`review.json` 의 `review`) — 4차까지의 것에 더해 3차 검토(2026-12-11)로 다섯이, 4차 검토로 둘이 늘었다. 하나라도
있으면 `set.pending.json` 으로 낸다. 문항 머리는 파형(쉼)으로 정한다 — 안내 덩이 끝에 찍힌 첫 낱말 · 짧은 덩이에 늦게 찍힌 첫 낱말을
가려 고친다(`originalEdges.ts` `headOnset` · 고침 이름 `head_prompt` · `head_late` · `audio_head`).

| 까닭 | 뜻 |
|---|---|
| `word_gap` | 한 문장 안 이웃 짝 전사 낱말 사이가 3초 넘게 벌어졌다 — 짝 하나가 엉뚱한 자리에 붙었다(시각을 고친 문장은 빼고) |
| `span_quiet` | 문장 구간의 85% 넘게가 쉼이다 — 문장 다시 듣기가 쉼만 튼다. 몫이 낮아도 구간 안 소리가 0.3초 아래이고 구간 가장자리가 소리 덩이를 자르면 운다(한 낱말 문장 · 4차 검토 4S1) |
| `edge_start_sound` | 문항 머리를 파형으로 고친 뒤에도 문항 첫 문장 시작이 쉼 없는 소리 안이다(4차 검토 4F1 — 시각을 고친 문장 · 가장자리 가드가 이미 운 문장은 빼고) |
| `audio_start_sound` | 문항 음원 시작이 쉼 없는 소리 안이고 첫 문장 시작과 다르다(4차 검토 4F1) |
| `audio_korean` | 문항 음원 안에 한글 전사 낱말이 있다 — 한국어 번호 · 발문 읽기가 문항 음원에 들었다 |
| `audio_overlap` | 문항 음원이 다른 문항(묶음 지문 짝은 빼고)과 겹친다 — 사람 고침이 낼 수 있다 |
| `choice_order` | 그림 보기 k 의 그림 이름이 `-c{k+1}.png` 가 아니다 — 도구 줄에서 보기 차례가 뒤집혔다 |

`review.json` 의 `files` — 싣기가 세트 폴더에서 읽는 파일의 지문(열쇠는 세트 폴더 기준 POSIX 상대 경로, 값은 소문자 hex
sha256 · `review.json` 자신은 빼고). 열쇠 `audio.mp3` 의 뜻은 «이 세트를 실을 때 싣기가 읽는 음원»이다 — 원본 세트는 음원을
복사하지 않으므로 `listening-originals/{학년}/{해-회}/audio.mp3` 의 지문이다(리드 결정 2026-12-11). 세트를 쓸 때마다 새로 쓴다.
`setSha256` 은 세트 파일(`setFile`) 글의 sha256 이다.

결과 해석과 첫 실측은 `docs/planning/tracks/reports/listening-practice-20261210/core.md`, 24회차 원본 세트는 같은 폴더의 `original-sets.md`.

### 시각을 바꾸지 않은 청취 확인

`overrides/{학년-연도-회}.json`의 선택 배열 `heard`는 음원 검토 경고 하나를 직접 듣고 현재 값으로 확인했을 때만 쓴다.
`review.json`의 해당 경고에서 `number`, `reason`, `startMs`와 존재하는 `endMs`, `index`를 그대로 옮긴다.
`audioSha256`은 원본 음원의 지문이며 경고에 `en`이 있으면 `enSha256`도 붙인다. `by`, `at`, `note`에는 검토자와 날짜, 들은 근거를 적는다.
일치하면 세트 내용을 바꾸지 않고 `closed`에 남긴다. 달라지거나 경고가 사라지면 `override_unmatched`로 다시 확인한다.
`relocate-flagged.mts`도 이 배열을 보존한다.
