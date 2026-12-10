# 듣기평가 변형본 하 · 중 · 상 — 갈래 2 (D-166)

- 맡은 회차: 중2 2026-1 · 중3 2025-1 · 중3 2025-2 · 중3 2026-1 · 중3 2026-2 · 고1 2025-1.
- 원고 · 음원 · 전사 · 풀이지 · 검산 결과는 저장소 밖(`/Users/bagsoseon/todays-math-data/listening-variants/{학년}/{해-회}/`)에 있다.
- 🔴 이 문서에는 원본 대본 · 발문 글을 옮기지 않는다. 번호 · 유형 · 수치만 적는다. 아래 그림 자리 표의 글은 우리가 새로 쓴 변형본의 것이다.
- 도구는 `chrismathone/listen-var` 의 `16b39b7e4`(학년 · 회차 인자)를 합쳐 썼다. 도구 코드는 고치지 않았다.

## 0. 공통

### 0.1 원고 꼴

- 번호마다 원본과 같은 유형 · 기능으로 대본을 새로 썼다(생성 API 없음).
- 정답 자리는 세트마다 ①~⑤ 4개씩이다. 원본과 같은 자리의 정답은 0이 되게 골랐다(세 세트끼리 같은 번호의 같은 자리도 적게).
- 리드가 정한 꼴:
  - 짧은 대화 다섯을 번호로 부르는 문항은 보기 «첫째 대화»~«다섯째 대화»로 쓴다. 번호 읽는 이는 원본과 같은 성별의 인물이 «Number one.» 을 읽는다. 그림 상황 문항만 발문 그림(pending)을 둔다.
  - 표 문항은 그림으로 만들지 않는다. 보기 글은 표의 한 줄을 « · »로 잇고, 칸 이름은 발문 끝 «(표: …)»에 둔다.
  - 한 담화 두 문항은 `sharedWith`. 이 갈래 회차에는 아직 없다(18 · 19번처럼 묶음 안내만 같은 것은 담화가 따로다).

### 0.2 차례 — 12-11 리드 지시로 바꿈

- 중2 2026-1 은 README 차례대로 합성(3) 뒤 정답 없는 검산을 했다. 검산 반영으로 다시 사서 회차 상한 $1.5 를 $0.082 넘었다(리드가 이 회차만 $1.7 까지 허용).
- 중3 2025-1 부터는 «원고 → metrics → 풀이지(`solve-sheet.ts` 는 source.json 만 읽는다) → 정답 없는 검산 → 고침 → 한 번만 합성» 순서다.

### 0.3 원본 대화 속도 — 원본 세트의 문장 시각으로(중3 회차)

- 중3 2025-1 의 0단계(whisper-1 `language=en`)는 원본의 대화 줄을 많이 빠뜨려 대화 구간을 4문항에서만 찾았다(기준 10). 그때 값 126 wpm.
- 리드 지시: whisper 로 다시 재지 말고 listen-core 가 맞춘 원본 세트(`listening-original-sets/{학년}/{해-회}/set.json` 의 문장 시각)로 잰다. 도구에 갈래를 넣지 않고 일회용 스크립트로.
- 정의(도구의 «대화 구간» = 첫 말 시작 → 마지막 말 끝, 말 사이 쉼 포함)에 맞춘 방법:
  - 원본 세트의 문장은 붙어 있다(문장 끝 = 다음 문장 시작). 그래서 말 사이 쉼이 이미 들어 있다.
  - 문항의 마지막 문장은 뒤 침묵까지 늘어나 있다(예: 한 문장 낱말 1개가 8.3초). 그래서 마지막 문장을 뺀다.
  - 구간 = 첫 문장 시작 → 마지막 문장 시작. 낱말 = 마지막 문장을 뺀 문장들의 낱말(도구의 `englishTokens`).
  - `review.json` 의 long_gap · sentence_unaligned 문항은 뺀다. 초당 1 ~ 4.5 낱말 밖도 뺀다(도구와 같은 거름).
- 값은 `_original-structure/structure.json` 의 `dialogue` 에 썼다(whisper 판은 `structure.whisper.json` 으로 남김). metrics 는 이 값을 읽는다.

| 회차 | 쓴 문항 | 낱말 / 초 | 원본 대화 속도 | (참고) whisper-1 0단계 |
|---|---:|---|---:|---|
| 중2 2026-1 | 20 | 1120 / 592.3 | 113.5 wpm | 12문항 · 104 wpm — 이 회차는 whisper 값으로 통과시켰다 |
| 중3 2025-1 | 18(4 · 16 뺌) | 1256 / 615.4 | 122.5 wpm | 4문항 · 126 wpm(기준 미달) |
| 중3 2025-2 | 20 | 1454 / 698.8 | 124.8 wpm | 돌리지 않음 |
| 중3 2026-1 | 20 | 1487 / 716.3 | 124.6 wpm | 돌리지 않음 |
| 중3 2026-2 | 19(11 뺌) | 1399 / 695.6 | 120.7 wpm | 돌리지 않음 — 원본 세트가 아직 승인 전이라 `set.pending.json` 의 문장 시각으로 쟀다 |

<details><summary>일회용 스크립트 <code>orig-speed.ts</code>(저장소에 넣지 않았다 — 여기 그대로 남긴다)</summary>

```ts
// 원본 세트(listen-core 가 맞춘 문장 시각)로 원본 대화 속도를 잰다 — 갈래 2 일회용(리드 지시 2026-12-11).
// 사용: npx tsx orig-speed.ts <학년> <해-회> [--write]
// 정의(도구의 «대화 구간» = 첫 말 시작 → 마지막 말 끝, 말 사이 쉼 포함)에 맞춘다:
//   문장 끝 = 다음 문장 시작(붙어 있음)이라 말 사이 쉼은 이미 들어 있다. 문항의 마지막 문장은 뒤 침묵까지
//   늘어나 있어 뺀다 → 구간 = 첫 문장 시작 → 마지막 문장 시작, 낱말 = 마지막 문장을 뺀 문장들.
//   review.json 의 long_gap · sentence_unaligned 문항은 뺀다. 초당 1 ~ 4.5 낱말 밖도 뺀다(도구와 같은 거름).
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import path from "node:path";
import { englishTokens } from "/Users/bagsoseon/orca/workspaces/todays-math/listen-prod-2/scripts/listening-practice/variants/lib/textMetrics";
const [grade, round] = process.argv.slice(2);
const write = process.argv.includes("--write");
const DATA = "/Users/bagsoseon/todays-math-data";
const base = path.join(DATA, "listening-original-sets", grade, round);
// 원본 세트가 승인 전이면 set.json 이 없고 set.pending.json 만 있다(중3 2026-2).
const setFile = existsSync(path.join(base, "set.json")) ? "set.json" : "set.pending.json";
console.log(`원본 세트 파일: ${setFile}`);
const set = JSON.parse(readFileSync(path.join(base, setFile), "utf8"));
const review = JSON.parse(readFileSync(path.join(base, "review.json"), "utf8"));
const flagged = new Set<number>(
  [...(review.issues ?? []), ...(review.review ?? [])]
    .filter((r: any) => r.reason === "long_gap" || r.reason === "sentence_unaligned")
    .map((r: any) => r.number),
);
let seconds = 0, words = 0; const used: number[] = []; const rows: any[] = [];
for (const it of set.items) {
  const ss = it.sentences as { en: string; startMs: number; endMs: number }[];
  if (ss.length < 2) { rows.push({ n: it.number, skip: "문장 1개" }); continue; }
  if (flagged.has(it.number)) { rows.push({ n: it.number, skip: "review" }); continue; }
  const sec = (ss[ss.length - 1].startMs - ss[0].startMs) / 1000;
  const w = ss.slice(0, -1).reduce((n, s) => n + englishTokens(s.en).length, 0);
  const ps = w / sec;
  if (ps < 1 || ps > 4.5) { rows.push({ n: it.number, skip: `초당 ${ps.toFixed(2)}` }); continue; }
  seconds += sec; words += w; used.push(it.number);
  rows.push({ n: it.number, sec: +sec.toFixed(2), w, wpm: Math.round(w / (sec / 60)) });
}
const wpm = words / (seconds / 60);
for (const r of rows) console.log(r.skip ? `${r.n}: 뺌(${r.skip})` : `${r.n}: ${r.w}낱말 / ${r.sec}초 = ${r.wpm} wpm`);
console.log(`[${grade} ${round}] 원본 세트 문장 시각 · 쓴 문항 ${used.length}(${used.join(",")}) · ${words}낱말 / ${seconds.toFixed(1)}초 = ${wpm.toFixed(1)} wpm`);
if (write) {
  const dir = path.join(DATA, "listening-variants", grade, round, "_original-structure");
  const file = path.join(dir, "structure.json");
  if (existsSync(file) && !existsSync(path.join(dir, "structure.whisper.json"))) copyFileSync(file, path.join(dir, "structure.whisper.json"));
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  writeFileSync(file, JSON.stringify({ ...prev, round: `${grade} ${round}`, dialogue: { method: "listening-original-sets 문장 시각 · 첫 문장 시작 → 마지막 문장 시작(갈래2 일회용)", wpm, used, seconds: Math.round(seconds * 100) / 100, words } }, null, 2));
  console.log(`썼습니다: ${file}`);
}
```

</details>

## 1. 중2 2026-1

| 항목 | 하 | 중 | 상 |
|---|---|---|---|
| 겹침 최대(같은 번호 / 원본 전체) | 2.6% / 2.6% | 3.4% / 5.1% | 2.6% / 2.6% |
| 길이(원본 1225낱말 대비) | 963 · 78.6% | 1282 · 104.7% | 1581 · 129.1% |
| 빠르기 · 말 사이 쉼 | 0.75 · 1100ms | 0.8 · 1550ms | 0.9 · 1350ms |
| 대화 속도(원본 104 wpm 대비) | 100 wpm · 96.2% | 108 · 104.2% | 129 · 124.2% |
| (참고) 원본 세트 113.5 wpm 대비 | 88% | 95% | 114% |
| 정답 분포 · 원본 같은 자리 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 |
| 세트 WER | 0.1% | 0.2% | 0.3% |
| 틀리게 들린 수 | 0 | 0 | 0 |
| 이름 놓침(표기 차이 — 사람이 들을 것) | 0 | 9번 Sumi(«Sue me») | 19번 Seojun(«Sojun») |
| 정답 없는 풀이 검산 | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 고친 것 → 다시 풀기(round2) | 7 · 9 · 11 · 20 → 4/4 | 5 · 16 → 2/2 | 15 · 20 → 2/2 |
| 그림 자리 | 11 | 11 | 11 |
| 든 값(세트) | $0.318 | $0.364 | $0.376 |

- 0단계: whisper-1 로 대화 구간 12문항 · 원본 104 wpm($0.115).
- 처음 합성(쉼 1100 / 1050 / 850ms)은 대화 속도가 중 113% · 상 135% 로 넘었다. 다시 사지 않고 쉼만 늘렸다(쉼은 이어 붙일 때만 들어가 캐시를 그대로 쓴다).
- 조각 검수(4): 첫 녹음 흠 15 / 12 / 9 → 끝까지 흠 0. 남은 것은 중 9번 «20 percent» 를 받아 적기가 «20%» 로 쓴 표기 차이뿐이다(음원 흠 아님 — 리드가 도구에서 고친다).
- 회차 든 값 **$1.582**(0단계 $0.115 포함). 회차 상한 $1.5 를 넘었다 — 검산 반영 뒤 받아 적기가 음원이 바뀐 세트를 통째로 다시 샀다. 리드 승인으로 $1.7 까지.

### 1.1 정답 없는 풀이 검산에서 고친 것

| 세트 · 번호 | 짚인 흠 | 고친 것 |
|---|---|---|
| 하 7 | 필통에 고양이 그림이 있다는 말이 없어 «동생이 고양이를 좋아한다»가 끊김 | 고양이가 그려진 필통이라고 말하게 |
| 하 9 | 날짜가 «이번 주 금요일»로만 나와 «날짜 언급»이 애매 | «this Friday, May 15th» |
| 하 11 | 발문의 «과학관 견학»이 오답 «미술관»을 듣기 전에 지움 · 같은 화자 연속 | 발문 «다음 주 견학» · 두 줄을 한 줄로 |
| 하 20 · 중 5 | 같은 화자 연속 | 한 줄로 |
| 중 16 | 대본은 «다리미가 꺼졌는지 확인», 보기는 «다리미를 끄려고» | 보기 «다리미가 꺼졌는지 확인하려고» |
| 상 15 | 노트북을 여자가 먼저 권함 — «남자가 부탁한 일»로 약함 | 남자가 «Could I borrow your laptop …?» 로 부탁 |
| 상 20 | 포장을 부탁했는데 정답 글이 포장을 받지 않음 | 정답 «… I'll have it packed for you …» |

- 다시 풀기(round2)에서 8/8 일치 · 애매 0. 남은 가벼운 흠(고치지 않음 — 다시 사면 회차 상한을 넘는다):
  - 하 9: 발문의 «Green Park 소풍»으로 «장소 언급»이 듣기 전에 보인다.
  - 하 11: 발문 «다음 주 견학»이 ① «다음 주 월요일»의 «다음 주»를 알려 준다(요일은 들어야 안다) · 마지막 줄의 «2시에 돌아온다»가 묻지 않은 말이다.
  - 상 15: 편지 부탁을 거둔 뒤 여자가 «다른 도와줄 일이 있냐»고 먼저 묻는 흐름이 조금 억지스럽다.
- 번호별 어휘 사다리: «중 > 상» 0. «하 > 중»은 1 · 7 · 17번(알리기만).

### 1.2 그림 자리 — Codex 가 그릴 것(33자리)

- 세트마다 1번(보기 그림 다섯) · 2번(보기 그림 다섯) · 17번(발문 그림 하나)이다.
- 17번 안내문 그림에는 영어 글자가 들어간다. 받은 뒤 글자를 한 자씩 대조하고, (A) · (B) 자리에 답이 그려지지 않았는지 본다.
- 보기 그림 다섯은 «가르는 것» 말고는 같아야 한다(색 · 화풍 · 구도). 한 번에 다섯 장을 같은 지시로 뽑기를 권한다.

#### 하 1번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 다섯 그림은 날씨 하나씩(비 · 맑음 · 흐림 · 눈 · 바람)으로만 갈린다. 정답 ① 비는 «먹구름 + 빗줄기 + 우산»이 또렷해야 하고, ③ 흐림에는 빗방울이 하나도 없어야 한다. 다섯 장은 같은 화풍 · 같은 크기 · 같은 구도로 한 번에 그린다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-1/low/q01-c1.png` | 비가 내리는 날씨 | A simple flat illustration of rain falling from a dark gray cloud onto an open umbrella, used as a weather icon. No sun, no snow. No text. |
| ② | 300×300 | `pending/middle2-2026-1/low/q01-c2.png` | 해가 쨍쨍한 맑은 날씨 | A simple flat illustration of a bright sun in a clear blue sky with no clouds, used as a weather icon. No text. |
| ③ | 300×300 | `pending/middle2-2026-1/low/q01-c3.png` | 구름이 낀 흐린 날씨 | A simple flat illustration of thick gray clouds covering the sky, used as a weather icon. No sun, no rain drops, no snow. No text. |
| ④ | 300×300 | `pending/middle2-2026-1/low/q01-c4.png` | 눈이 내리는 날씨 | A simple flat illustration of snowflakes falling from a gray cloud onto a small snowman, used as a weather icon. No rain. No text. |
| ⑤ | 300×300 | `pending/middle2-2026-1/low/q01-c5.png` | 바람이 센 날씨 | A simple flat illustration of strong wind: a tree bending and leaves blowing through the air under a pale sky, used as a weather icon. No rain, no snow. No text. |

#### 하 2번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 깃발 다섯 개는 모양(삼각형 · 직사각형)과 그림(별과 하트 · 별만 · 하트만) 두 가지로만 갈린다. 색(연한 파랑 바탕 · 노란 별 · 빨간 하트)과 깃대는 다섯 장 모두 같게 해 색으로 갈리지 않게 한다. 정답 ④ 는 «별 아래 하트»가 또렷해야 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-1/low/q02-c1.png` | 직사각형 깃발, 큰 별 아래에 하트 | A light blue rectangular flag on a short pole, with one big yellow star in the middle and a small red heart under the star. Plain white background, no text. |
| ② | 300×300 | `pending/middle2-2026-1/low/q02-c2.png` | 삼각형 깃발, 큰 별 하나만 | A light blue triangular pennant flag on a short pole, with only one big yellow star in the middle and nothing else. Plain white background, no text. |
| ③ | 300×300 | `pending/middle2-2026-1/low/q02-c3.png` | 삼각형 깃발, 하트 하나만 | A light blue triangular pennant flag on a short pole, with only one small red heart in the middle and nothing else. Plain white background, no text. |
| ④ | 300×300 | `pending/middle2-2026-1/low/q02-c4.png` | 삼각형 깃발, 큰 별 아래에 하트 | A light blue triangular pennant flag on a short pole, with one big yellow star in the middle and a small red heart under the star. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle2-2026-1/low/q02-c5.png` | 직사각형 깃발, 큰 별 하나만 | A light blue rectangular flag on a short pole, with only one big yellow star in the middle and nothing else. Plain white background, no text. |

#### 하 17번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 글이다. 포스터 그림에는 시간(3:30 p.m.)만 적고 (A) 요일 · (B) 장소 자리는 비워야 한다 — 그림에 답이 들어가면 안 된다. 글자는 받은 뒤 한 자씩 대조한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 720×360 | `pending/middle2-2026-1/low/q17-stem.png` | 미술 동아리 모집 포스터 — 모이는 요일 (A), 시간 3:30 p.m., 모이는 곳 (B) | A clean school club poster titled "Art Club: New Members Wanted" with three rows: "Day: (A)", "Time: 3:30 p.m.", "Place: (B)"; (A) and (B) are blank underlined spaces, with a small paintbrush and palette in the corner. English text exactly as given, no other text. |

#### 중 1번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 다섯 그림은 날씨 하나씩(맑음 · 비 · 흐림 · 바람 · 눈)으로만 갈린다. 정답 ④ 바람과 오답 ③ 흐림이 헷갈리지 않게, 바람은 «크게 휜 나무 + 날리는 잎 · 모자 + 바람 줄», 흐림은 «구름 + 움직이지 않는 나무»로 그린다. 다섯 장은 같은 화풍 · 같은 구도로 한 번에.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-1/mid/q01-c1.png` | 해가 쨍쨍한 맑은 날씨 | A simple flat illustration of a bright sun in a clear blue sky with no clouds, used as a weather icon. No text. |
| ② | 300×300 | `pending/middle2-2026-1/mid/q01-c2.png` | 비가 내리는 날씨 | A simple flat illustration of rain falling from a dark gray cloud, with puddles on the ground, used as a weather icon. No wind lines, no snow. No text. |
| ③ | 300×300 | `pending/middle2-2026-1/mid/q01-c3.png` | 구름이 낀 흐린 날씨 | A simple flat illustration of thick gray clouds covering the sky, with a still tree below whose leaves do not move, used as a weather icon. No sun, no rain, no snow. No text. |
| ④ | 300×300 | `pending/middle2-2026-1/mid/q01-c4.png` | 바람이 센 날씨 | A simple flat illustration of strong wind: a tree bending hard to one side, leaves and a hat blowing through the air, with curved wind lines, used as a weather icon. No rain, no snow. No text. |
| ⑤ | 300×300 | `pending/middle2-2026-1/mid/q01-c5.png` | 눈이 내리는 날씨 | A simple flat illustration of snowflakes falling on snowy rooftops, used as a weather icon. No rain. No text. |

#### 중 2번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 배지 다섯 개는 모양(별 · 정사각형 · 동그라미)과 안의 그림(로켓 + 작은 별들 · 로켓 + 달 · 달 + 작은 별들) 두 가지로만 갈린다. 색(남색 바탕 · 흰 로켓 · 노란 별과 달)은 다섯 장 모두 같게. 정답 ② 와 ③ 은 «작은 별들인가 달인가»로, ② 와 ⑤ 는 «로켓이 있나»로 갈리니 그 점이 또렷해야 한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-1/mid/q02-c1.png` | 별 모양 배지, 가운데 로켓과 둘레의 작은 별들 | A star-shaped navy blue pin badge with a white rocket in the middle and a few small yellow stars around it. Plain white background, no text. |
| ② | 300×300 | `pending/middle2-2026-1/mid/q02-c2.png` | 정사각형 배지, 가운데 로켓과 둘레의 작은 별들 | A square navy blue pin badge with a white rocket in the middle and a few small yellow stars around it. Plain white background, no text. |
| ③ | 300×300 | `pending/middle2-2026-1/mid/q02-c3.png` | 정사각형 배지, 로켓과 달 | A square navy blue pin badge with a white rocket in the middle and a yellow crescent moon next to it, no small stars. Plain white background, no text. |
| ④ | 300×300 | `pending/middle2-2026-1/mid/q02-c4.png` | 동그란 배지, 가운데 로켓과 둘레의 작은 별들 | A round navy blue pin badge with a white rocket in the middle and a few small yellow stars around it. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle2-2026-1/mid/q02-c5.png` | 정사각형 배지, 달과 작은 별들(로켓 없음) | A square navy blue pin badge with a yellow crescent moon in the middle and a few small yellow stars around it, no rocket. Plain white background, no text. |

#### 중 17번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 글이다. 안내문 그림에는 제목과 장소(Hangang Park)만 적고 (A) 날짜 · (B) 수업 값 자리는 비워야 한다 — 그림에 답이 들어가면 안 된다. 글자는 받은 뒤 한 자씩 대조한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 720×360 | `pending/middle2-2026-1/mid/q17-stem.png` | 연날리기 축제 안내문 — 날짜 (A), 장소 Hangang Park, 연 만들기 수업 (B) | A cheerful event flyer titled "Spring Kite Festival" with three rows: "Date: (A)", "Place: Hangang Park", "Kite-Making Class: (B)"; (A) and (B) are blank underlined spaces, with a small colorful kite in the corner. English text exactly as given, no other text. |

#### 상 1번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 다섯 그림은 날씨 하나씩(맑음 · 흐림 · 비 · 눈 · 천둥 번개)으로만 갈린다. 정답 ⑤ 와 오답 ③ 비는 «번개가 있나»로만 갈리니, ⑤ 에는 노란 번개 두 줄기가 크게, ③ 에는 번개가 하나도 없어야 한다. 다섯 장은 같은 화풍 · 같은 구도로 한 번에.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-1/high/q01-c1.png` | 해가 쨍쨍한 맑은 날씨 | A simple flat illustration of a bright sun in a clear blue sky with no clouds, used as a weather icon. No text. |
| ② | 300×300 | `pending/middle2-2026-1/high/q01-c2.png` | 구름이 낀 흐린 날씨 | A simple flat illustration of thick gray clouds covering the sky, used as a weather icon. No sun, no rain, no lightning, no snow. No text. |
| ③ | 300×300 | `pending/middle2-2026-1/high/q01-c3.png` | 비가 내리는 날씨 | A simple flat illustration of steady rain falling from a gray cloud onto puddles, used as a weather icon. No lightning bolt anywhere. No text. |
| ④ | 300×300 | `pending/middle2-2026-1/high/q01-c4.png` | 눈이 내리는 날씨 | A simple flat illustration of snowflakes falling on snowy rooftops, used as a weather icon. No rain, no lightning. No text. |
| ⑤ | 300×300 | `pending/middle2-2026-1/high/q01-c5.png` | 천둥 번개가 치는 날씨 | A simple flat illustration of a dark storm cloud at night with two bright yellow lightning bolts and rain falling, used as a weather icon. No text. |

#### 상 2번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 쿠키 다섯 개는 모양(하트 · 별 · 동그라미)과 위의 장식(초콜릿 칩만 · 웃는 얼굴 · 칩 + 스프링클) 두 가지로만 갈린다. 쿠키 색 · 크기 · 각도는 다섯 장 모두 같게. 정답 ① 과 ⑤ 는 «스프링클이 있나»로 갈리니 ⑤ 의 스프링클은 많고 또렷하게, ① 에는 하나도 없게 그린다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle2-2026-1/high/q02-c1.png` | 하트 모양 쿠키, 위에 초콜릿 칩 | A heart-shaped golden butter cookie with several chocolate chips pressed on top, nothing else on it. Plain white background, no text. |
| ② | 300×300 | `pending/middle2-2026-1/high/q02-c2.png` | 별 모양 쿠키, 위에 초콜릿 칩 | A star-shaped golden butter cookie with several chocolate chips pressed on top, nothing else on it. Plain white background, no text. |
| ③ | 300×300 | `pending/middle2-2026-1/high/q02-c3.png` | 하트 모양 쿠키, 위에 아이싱으로 그린 웃는 얼굴 | A heart-shaped golden butter cookie with a smiley face drawn on it in white icing, no chocolate chips. Plain white background, no text. |
| ④ | 300×300 | `pending/middle2-2026-1/high/q02-c4.png` | 동그란 쿠키, 위에 초콜릿 칩 | A round golden butter cookie with several chocolate chips pressed on top, nothing else on it. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle2-2026-1/high/q02-c5.png` | 하트 모양 쿠키, 초콜릿 칩과 알록달록한 스프링클 | A heart-shaped golden butter cookie with several chocolate chips and many tiny colorful sprinkles on top. Plain white background, no text. |

#### 상 17번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 글이다. 안내문 그림에는 제목과 날짜(June 7)만 적고 (A) 출발 시각 · (B) 모이는 곳 자리는 비워야 한다 — 그림에 답이 들어가면 안 된다. 글자는 받은 뒤 한 자씩 대조한다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 720×360 | `pending/middle2-2026-1/high/q17-stem.png` | Moonlight Bike Ride 안내문 — 날짜 June 7, 출발 시각 (A), 모이는 곳 (B) | A neat event flyer titled "Moonlight Bike Ride" with three rows: "Date: June 7", "Start Time: (A)", "Meeting Place: (B)"; (A) and (B) are blank underlined spaces, with a small bicycle and a crescent moon in the corner. English text exactly as given, no other text. |


## 2. 중3 2025-1

| 항목 | 하 | 중 | 상 |
|---|---|---|---|
| 겹침 최대(같은 번호 / 원본 전체) | 5.9% / 5.9% | 4.9% / 4.9% | 3.4% / 3.4% |
| 길이(원본 1521낱말 대비) | 1141 · 75.0% | 1472 · 96.8% | 1865 · 122.6% |
| 빠르기 · 말 사이 쉼 | 0.75 · 800ms | 0.8 · 900ms | 0.9 · 850ms |
| 대화 속도(원본 세트 122.5 wpm 대비) | 106 wpm · 86.8% | 117 · 95.8% | 140 · 114.2% |
| 정답 분포 · 원본 같은 자리 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 |
| 세트 WER | 0.1% | 0.3% | 0.1% |
| 틀리게 들린 수 | 0 | 0 | 0 |
| 이름 · 수 표기 차이(사람이 들을 것) | 17번 Jina(«Gina») · 12번 «500»↔«five hundred» | 15번 Han(«Hahn») · 17번 Sora(«Sara») · 13번 «16th»↔«sixteenth» | 0 |
| 정답 없는 풀이 검산(합성 전) | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 고친 것 → 다시 풀기(round2) | 6 · 8 · 12 · 20 → 4/4 | 13 → 1/1 | 20 → 1/1 |
| 그림 자리 | 6 | 6 | 6 |
| 든 값(세트) | $0.362 | $0.411 | $0.422 |

- 0단계: whisper-1 은 대화 구간 4문항($0.126)이라 기준 미달 — 원본 세트의 문장 시각으로 잰 122.5 wpm(§0.3)을 썼다.
- 차례: 원고 → metrics → 풀이지 → 정답 없는 검산 → 고침 → 다시 풀기 → 한 번만 합성(3 → 4 → 5 → 6). 피드백으로 다시 돈 것은 없다.
- 조각 검수(4): 첫 녹음 흠 17 / 16 / 14 → 끝까지 흠은 위의 수 표기 차이뿐(리드가 도구에서 고친다).
- 번호별 어휘 사다리: «중 > 상» 0 · «하 > 중» 0.
- 회차 든 값 **$1.436**(0단계 $0.126 포함 · 회차 상한 $2).

### 2.1 정답 없는 풀이 검산에서 고친 것(합성 전)

| 세트 · 번호 | 짚인 흠 | 고친 것 |
|---|---|---|
| 하 6 | 셋째 대화 «thank you for your seat» 가 어색하고 고맙다는 말이 권하는 말보다 먼저 | «are you giving me your seat?» → «Please sit down here.» |
| 하 8 | «펭귄은 대부분 남극점 같은 추운 곳에 산다» — 사실과 다름 | «지구 남쪽에 살고 많은 수가 남극처럼 추운 곳에» · 끝줄의 «can't fly» 되풀이도 바꿈(round2) |
| 하 12 | 500 mL 가 셋인데 «these two» | «these two blue ones» |
| 하 20 | 상황 설명이 «share his umbrella» 로 답을 그대로 말함 | «Jiho doesn't want Minsu to get wet.» |
| 중 13 | 오답 날짜에 대본 근거가 없음 | 11일(토 · 붐빔) · 10일(발표회) · 15~17일(수학여행)을 넣어 날짜마다 빠지는 까닭을 줌 |
| 상 20 | 상황 설명이 «suggest working on that part together» 로 답을 알려 줌 · (round2) 오답이 뚜렷이 어긋나 변별이 약함 | «문제를 고치도록 돕고 싶다»로 바꿈 · 오답을 «모두가 봤다»(무안) · «곡을 빼자»(피함) 꼴로 |

### 2.2 그림 자리 — Codex 가 그릴 것(18자리)

- 세트마다 1번(보기 그림 다섯) · 6번(그림 상황 발문 그림 하나)이다. 12번 표는 글 보기라 그림이 없다.
- 6번 발문 그림은 짧은 대화 다섯 가운데 정답 장면 하나만 또렷해야 한다 — 다른 대화의 단서는 그리지 않는다.

#### 하 1번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 케이크 다섯 개는 모양(하트 · 동그라미 · 네모), 위 장식(딸기 · 초콜릿), 초(있음 · 없음) 세 가지로만 갈린다. 크림 색 · 크기 · 각도는 다섯 장 모두 같게. 정답 ② 와 ④ 는 «초가 있나»로만 갈리니 ④ 의 초는 또렷하게, ② 에는 초가 하나도 없게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2025-1/low/q01-c1.png` | 하트 모양 케이크, 위에 딸기 | A heart-shaped white cream cake with fresh strawberries on top and no candles. Plain white background, no text. |
| ② | 300×300 | `pending/middle3-2025-1/low/q01-c2.png` | 동그란 케이크, 위에 딸기, 초 없음 | A round white cream cake with fresh strawberries on top and no candles. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2025-1/low/q01-c3.png` | 동그란 케이크, 위에 초콜릿 | A round white cream cake with chocolate pieces on top and no strawberries, no candles. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2025-1/low/q01-c4.png` | 동그란 케이크, 위에 딸기와 초 | A round white cream cake with fresh strawberries on top and five lit candles. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle3-2025-1/low/q01-c5.png` | 네모난 케이크, 위에 딸기 | A square white cream cake with fresh strawberries on top and no candles. Plain white background, no text. |

#### 하 6번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. 그림 한 장에는 «남학생이 일어나 지팡이를 든 할머니께 자리를 권하는» 장면만 또렷하면 된다. 시계 · 펜 · 정류장 표지 · 음악 같은 다른 대화의 단서는 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2025-1/low/q06-stem.png` | 버스 안에서 남학생이 자리에서 일어나 할머니께 자리를 내어 드리는 그림 | A simple flat illustration inside a city bus: a teenage boy is standing up from his seat and offering it to an elderly woman holding a cane, who is smiling at him. Other passengers sit in the background. No text, no signs with words. |

#### 중 1번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 책장 다섯 개는 칸 수(셋 · 넷), 아래 문(있음 · 없음), 바퀴(있음 · 없음) 세 가지로만 갈린다. 나무 색 · 크기 · 각도는 다섯 장 모두 같게. 정답 ⑤ 와 ③ 은 «바퀴가 있나»로만 갈리니 ③ 의 바퀴는 또렷하게, ⑤ 는 바퀴 없이 다리로 서게. 칸 수는 세기 쉽게 비워 둔다(책을 꽂지 않는다).

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2025-1/mid/q01-c1.png` | 3칸 책장, 아래에 문, 바퀴 없음 | A simple wooden bookshelf with three open shelves and two small cabinet doors at the bottom, standing on plain legs with no wheels. Plain white background, no text. |
| ② | 300×300 | `pending/middle3-2025-1/mid/q01-c2.png` | 4칸 책장, 아래 문 없음, 바퀴 없음 | A simple wooden bookshelf with four open shelves and no cabinet doors, standing on plain legs with no wheels. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2025-1/mid/q01-c3.png` | 4칸 책장, 아래에 문, 바퀴 있음 | A simple wooden bookshelf with four open shelves and two small cabinet doors at the bottom, standing on four small wheels. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2025-1/mid/q01-c4.png` | 3칸 책장, 아래 문 없음, 바퀴 있음 | A simple wooden bookshelf with three open shelves and no cabinet doors, standing on four small wheels. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle3-2025-1/mid/q01-c5.png` | 4칸 책장, 아래에 문, 바퀴 없음 | A simple wooden bookshelf with four open shelves and two small cabinet doors at the bottom, standing on plain legs with no wheels. Plain white background, no text. |

#### 중 6번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. 그림 한 장에 «작은 신발을 든 손님 + 신발 상자를 들고 오는 점원»이 또렷해야 한다. 거울 · 탈의실 · 셔츠 · 영수증처럼 다른 대화의 단서는 그리지 않는다. 가격표 숫자나 글자는 넣지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2025-1/mid/q06-stem.png` | 신발 가게에서 작은 신발을 들고 있는 여자 손님과 신발 상자를 들고 다가오는 남자 점원 그림 | A simple flat illustration inside a shoe store: a woman sits on a bench holding up one sneaker that is clearly too small for her foot, with a slightly troubled face, while a male clerk walks toward her carrying a shoe box. Shelves of shoes in the background. No text, no price tags with numbers. |

#### 상 1번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 배낭 다섯 개는 앞주머니(큰 것 하나 · 작은 것 둘), 옆 물병 주머니(있음 · 없음), 반사 띠(있음 · 없음) 세 가지로만 갈린다. 색 · 각도 · 크기는 다섯 장 모두 같게. 정답 ① 과 ③ 은 «반사 띠»로만 갈리니 ③ 의 은빛 띠는 굵고 또렷하게. 글자 · 머리글자는 어느 그림에도 넣지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2025-1/high/q01-c1.png` | 앞주머니 하나(큼), 양옆 물병 주머니, 반사 띠 없음 | A hiking backpack shown from the front at a slight angle, with one large front pocket and a mesh water-bottle pocket on each side, no reflective strip. Plain white background, no text, no logos. |
| ② | 300×300 | `pending/middle3-2025-1/high/q01-c2.png` | 앞주머니 둘, 양옆 물병 주머니, 반사 띠 없음 | A hiking backpack shown from the front at a slight angle, with two small front pockets stacked one above the other and a mesh water-bottle pocket on each side, no reflective strip. Plain white background, no text, no logos. |
| ③ | 300×300 | `pending/middle3-2025-1/high/q01-c3.png` | 앞주머니 하나(큼), 양옆 물병 주머니, 반사 띠 있음 | A hiking backpack shown from the front at a slight angle, with one large front pocket, a mesh water-bottle pocket on each side, and a bright silver reflective strip across the front. Plain white background, no text, no logos. |
| ④ | 300×300 | `pending/middle3-2025-1/high/q01-c4.png` | 앞주머니 하나(큼), 옆주머니 없음, 반사 띠 없음 | A hiking backpack shown from the front at a slight angle, with one large front pocket and smooth sides with no side pockets, no reflective strip. Plain white background, no text, no logos. |
| ⑤ | 300×300 | `pending/middle3-2025-1/high/q01-c5.png` | 앞주머니 둘, 옆주머니 없음, 반사 띠 있음 | A hiking backpack shown from the front at a slight angle, with two small front pockets stacked one above the other, smooth sides with no side pockets, and a bright silver reflective strip across the front. Plain white background, no text, no logos. |

#### 상 6번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. 그림 한 장에 «열람실에서 휴대전화로 크게 통화하는 남자 + 출입문을 가리키는 여자 + 고개를 든 다른 학생들»이 또렷해야 한다. 휴대전화는 귀에 대고 말하는 모습으로(울리기만 하는 전화가 아니게). 책꽂이 표지 · 창밖 날씨처럼 다른 대화의 단서는 두드러지지 않게. 글자는 넣지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2025-1/high/q06-stem.png` | 도서관 열람실에서 큰 소리로 통화하는 남자에게 여자가 다가가 손으로 출입문 쪽을 가리키는 그림 | A simple flat illustration of a quiet library reading room: a man at a table is talking loudly on his phone with an open mouth, while a woman standing beside him politely points toward the door. Other students at nearby tables are looking up, annoyed, from their books. A sign on the wall shows only a finger-on-lips icon, with no words. No text anywhere. |


## 3. 중3 2025-2

| 항목 | 하 | 중 | 상 |
|---|---|---|---|
| 겹침 최대(같은 번호 / 원본 전체) | 4.5% / 4.5% | 1.5% / 6.3% | 1.1% / 3.2% |
| 길이(원본 1597낱말 대비) | 1241 · 77.7% | 1576 · 98.7% | 1977 · 123.8% |
| 빠르기 · 말 사이 쉼 | 0.85 · 1100ms | 0.85 · 800ms | 0.95 · 900ms |
| 대화 속도(원본 세트 124.8 wpm 대비) | 114 wpm · 91.2% | 128 · 102.4% | 145 · 115.8% |
| 정답 분포 · 원본 같은 자리 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 |
| 세트 WER | 0.6% | 0.4% | 0.2% |
| 틀리게 들린 수 | 0 | 0 | 0 |
| 이름 · 수 표기 차이(사람이 들을 것) | Sora(«Zora») | Jun(«June») · «twelve thirty»↔«12.30» · «percent»↔«%» · 9번 «100»↔«one hundred»(조각) | 0 |
| 발문 CER 10% 넘음(사람이 들을 것) | — | 4번 17.4% — 번호 «사 번» 빠짐 · «탈 배의»→«택배» | 13번 11.5% — «십삼 번»→«6번» · «천체»→«청체» |
| 정답 없는 풀이 검산(합성 전) | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 고친 것 → 다시 풀기 | 3 · 17 · 20 → 3/3 | 2 · 13 → 2/2 · 13 → 1/1(셋째) | 2 · 3 → 2/2 · 3 → 1/1(셋째) |
| 그림 자리 | 6 | 6 | 6 |
| 든 값(세트) | $0.357 | $0.400 | $0.422 |

- 0단계는 돌리지 않았다 — 원본 세트의 문장 시각으로 잰 124.8 wpm(20문항 · 1454낱말 / 698.8초 — §0.3 의 스크립트)을 썼다. 그래서 `cost-report` 합계 줄이 `US$NaN` 으로 찍힌다(whisper 값이 없는 회차 — 도구 쪽 표시). 합성 $0.748 + 전사 $0.528 = **회차 든 값 $1.276**(회차 상한 $2).
- 하 세트는 갈래 3 실측(0.75~0.8 이면 첫 녹음 흠이 몰림)을 따라 0.85 + 쉼 1100ms 로 읽혔다 — 첫 녹음 흠 18/189(9.5%).
- 조각 검수(4): 첫 녹음 흠 18 / 14 / 11 → 끝까지 흠은 중 9번 «100» 표기 차이 하나. 되먹임 0 — 4 → 5 → 6 을 다시 돈 것은 없다.
- 번호별 어휘 사다리: «중 > 상» 0(원고 때 7 · 20번을 고침) · «하 > 중» 7문항(3 · 5 · 8 · 10 · 11 · 14 · 17 — 알리기만).

### 3.1 정답 없는 풀이 검산에서 고친 것(합성 전)

| 세트 · 번호 | 짚인 흠 | 고친 것 |
|---|---|---|
| 하 3 | «Your card with this number» 어색 | «A card with your phone number» |
| 하 17 | 카메라 이야기에서 나무 이야기로 이음말 없이 넘어감 | «Then let's try it now.» 를 앞에 |
| 하 20 | 상황 설명이 «suggest studying together» 로 답을 그대로 말함 · 오답이 동떨어짐 | 상황은 «주말에 시간이 있고 월요일 전에 돕고 싶다»로 · ① 을 «나도 걱정돼»(돕지 않음)로 |
| 세 세트 2번 | 정답이 세 세트 모두 «준비물»(번호 자리만 다름) — 한 학생이 여러 세트를 풀면 짐작됨 | 중은 «한 반 인원»으로(앞치마 대사를 더해 준비물은 나오게), 상은 «장소»로(장소 대사를 준비물 대사로 바꿈) |
| 중 13 | «our school's birthday» 어색 · (round2) 8일에 빠지는 까닭이 없음 | «school's anniversary» · «시험이 8일까지» 한 줄 |
| 상 3 | 남자(Ethan 의 아빠)가 «Lucas 는 괜찮냐»고 물음 — 이름 뒤바뀜 · (round2 · 3) 오답 근거 없음 · 정답 보기만 김 | «Ethan» · 오답을 대본의 낱말(연습 요일 · 교통 · 회비 · 다침)에 기대게 · 다섯 보기 길이를 고르게 |

### 3.2 그림 자리 — Codex 가 그릴 것(18자리)

- 세트마다 1번(보기 그림 다섯) · 6번(그림 상황 발문 그림 하나)이다. 12번 표는 글 보기라 그림이 없다.

#### 하 1번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 컵 다섯 개는 높이(높음 · 낮음), 그림(고양이 · 강아지), 뚜껑(있음 · 없음) 세 가지로만 갈린다. 색 · 각도는 다섯 장 모두 같게. 정답 ② 와 ④ 는 «뚜껑»으로만, ② 와 ③ 은 «고양이 · 강아지»로만 갈리니 동물 얼굴은 귀 모양으로 또렷하게 가른다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2025-2/low/q01-c1.png` | 낮은 컵, 고양이 그림, 뚜껑 없음 | A short, wide white mug with a simple cat face drawn on the side and no lid. Plain white background, no text. |
| ② | 300×300 | `pending/middle3-2025-2/low/q01-c2.png` | 높은 컵, 고양이 그림, 뚜껑 없음 | A tall, narrow white mug with a simple cat face drawn on the side and no lid. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2025-2/low/q01-c3.png` | 높은 컵, 강아지 그림, 뚜껑 없음 | A tall, narrow white mug with a simple dog face drawn on the side and no lid. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2025-2/low/q01-c4.png` | 높은 컵, 고양이 그림, 뚜껑 있음 | A tall, narrow white mug with a simple cat face drawn on the side and a round lid on top. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle3-2025-2/low/q01-c5.png` | 낮은 컵, 강아지 그림, 뚜껑 있음 | A short, wide white mug with a simple dog face drawn on the side and a round lid on top. Plain white background, no text. |

#### 하 6번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. 그림 한 장에 «넘어져 무릎을 잡은 여자아이 + 반창고를 건네는 남자»가 또렷해야 한다. 우산 · 비 · 휴대전화 · 음식처럼 다른 대화의 단서는 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2025-2/low/q06-stem.png` | 공원에서 넘어져 무릎을 다친 여자아이에게 남자가 반창고를 건네는 그림 | A simple flat illustration in a park: a young girl is sitting on the path holding her scraped knee after falling, and a kind man crouches beside her, handing her a bandage. A small bicycle or scooter is not shown. Trees in the background. No text. |

#### 중 1번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 열쇠고리 다섯 개는 동물(곰 · 토끼), 방울(있음 · 없음), 이름표(있음 · 없음) 세 가지로만 갈린다. 색 · 크기 · 각도는 다섯 장 모두 같게. 정답 ③ 과 ④ 는 «이름표»로만 갈리니 이름표는 고리에 매달린 빈 네모 꼬리표로 또렷하게(글자 없음). 곰과 토끼는 귀 모양으로 바로 갈리게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2025-2/mid/q01-c1.png` | 곰 열쇠고리, 방울 없음, 이름표 있음 | A small bear-shaped key ring with a blank name tag hanging from the ring and no bell. Plain white background, no text on the tag. |
| ② | 300×300 | `pending/middle3-2025-2/mid/q01-c2.png` | 토끼 열쇠고리, 방울 있음, 이름표 없음 | A small rabbit-shaped key ring with a tiny round bell hanging from the ring and no name tag. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2025-2/mid/q01-c3.png` | 곰 열쇠고리, 방울 있음, 이름표 없음 | A small bear-shaped key ring with a tiny round bell hanging from the ring and no name tag. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2025-2/mid/q01-c4.png` | 곰 열쇠고리, 방울 있음, 이름표 있음 | A small bear-shaped key ring with both a tiny round bell and a blank name tag hanging from the ring. Plain white background, no text on the tag. |
| ⑤ | 300×300 | `pending/middle3-2025-2/mid/q01-c5.png` | 토끼 열쇠고리, 방울 없음, 이름표 있음 | A small rabbit-shaped key ring with a blank name tag hanging from the ring and no bell. Plain white background, no text on the tag. |

#### 중 6번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. 그림 한 장에 «엘리베이터 문을 손으로 잡아 주는 남자 + 짐을 들고 뛰어오는 여자»가 또렷해야 한다. 의자 · 책 · 영화관처럼 다른 대화의 단서는 그리지 않는다. 층 숫자 등 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2025-2/mid/q06-stem.png` | 엘리베이터 안의 남자가 문을 잡아 주고, 짐을 든 여자가 뛰어오는 그림 | A simple flat illustration of an apartment lobby: a man inside an open elevator is holding the door open with his hand, while a woman carrying two heavy shopping bags hurries toward the elevator. No text, no floor numbers. |

#### 상 1번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 시계 다섯 개는 얼굴 모양(둥금 · 네모), 줄(갈색 가죽 · 은색 금속), 날짜 창(있음 · 없음) 세 가지로만 갈린다. 시곗바늘 시각 · 각도 · 크기는 다섯 장 모두 같게. 정답 ⑤ 와 ① 은 «날짜 창»으로만 갈리니 ① 의 3시 자리 작은 네모 창은 또렷하게(숫자 없이), ⑤ 에는 창이 없게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2025-2/high/q01-c1.png` | 둥근 얼굴, 가죽 줄, 날짜 창 있음 | A men's wristwatch with a round face, a brown leather strap and a small date window at the three o'clock position. Plain white background, no numbers on the date window, no logos. |
| ② | 300×300 | `pending/middle3-2025-2/high/q01-c2.png` | 네모 얼굴, 금속 줄, 날짜 창 없음 | A men's wristwatch with a square face, a silver metal link band and no date window. Plain white background, no logos. |
| ③ | 300×300 | `pending/middle3-2025-2/high/q01-c3.png` | 둥근 얼굴, 금속 줄, 날짜 창 있음 | A men's wristwatch with a round face, a silver metal link band and a small date window at the three o'clock position. Plain white background, no numbers on the date window, no logos. |
| ④ | 300×300 | `pending/middle3-2025-2/high/q01-c4.png` | 네모 얼굴, 가죽 줄, 날짜 창 없음 | A men's wristwatch with a square face, a brown leather strap and no date window. Plain white background, no logos. |
| ⑤ | 300×300 | `pending/middle3-2025-2/high/q01-c5.png` | 둥근 얼굴, 가죽 줄, 날짜 창 없음 | A men's wristwatch with a round face, a brown leather strap and no date window. Plain white background, no logos. |

#### 상 6번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. 그림 한 장에 «분수대 앞 관광객 둘 + 지나가던 남자에게 휴대전화를 건네는 손짓»이 또렷해야 한다. 사람이 많이 붐비는 모습 · 박물관 건물 · 지하철 표지 · 이미 찍은 사진을 보는 모습처럼 다른 대화의 단서는 두드러지지 않게. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2025-2/high/q06-stem.png` | 분수대 앞에서 여자 관광객 둘이 지나가던 남자에게 휴대전화를 건네며 사진을 부탁하는 그림 | A simple flat illustration of a city square with a large fountain: two women tourists with backpacks stand in front of the fountain, and one of them is handing her phone to a passing man and gesturing toward the fountain, asking him to take their photo. No text, no signs. |


## 4. 중3 2026-1

| 항목 | 하 | 중 | 상 |
|---|---|---|---|
| 겹침 최대(같은 번호 / 원본 전체) | 6.0% / 6.0% | 4.8% / 8.1% | 3.3% / 3.3% |
| 길이(원본 1594낱말 대비) | 1174 · 73.7% | 1579 · 99.1% | 2019 · 126.7% |
| 빠르기 · 말 사이 쉼 | 0.85 · 1100ms | 0.85 · 800ms | 0.95 · 900ms |
| 대화 속도(원본 세트 124.6 wpm 대비) | 112 wpm · 89.6% | 131 · 105.2% | 142 · 114.4% |
| 정답 분포 · 원본 같은 자리 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 |
| 세트 WER | 0.3% | 0.2% | 0.2% |
| 틀리게 들린 수 | 0 | 0 | 0 |
| 이름 · 수 표기 차이(사람이 들을 것) | 0 | Jun(«June» — 조각) · 4번 «three thirty»↔«3:30»(세트 전사의 낱말 가르기 — 조각 전사는 1 · 2:30 · 3 · 3:30 그대로) | 0 |
| 발문 CER 10% 넘음 | 14번 20.7% · 15번 11.5% · 20번 13.8% — 세트 전사가 앞머리(«십사 번. 대화를» 등)를 잘랐다. **조각 전사는 셋 다 온전**(«14번. 대화를 듣고 …») | — | — |
| 정답 없는 풀이 검산(합성 전) | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 고친 것 → 다시 풀기 | 10문항 → 10/10 · 14 → 1/1(셋째) | 8문항 → 8/8 · 4 · 13 → 2/2(셋째) | 7문항 → 7/7 · 20 → 1/1(셋째) |
| 그림 자리 | 6 | 6 | 6 |
| 든 값(세트) | $0.329 | $0.391 | $0.447 |

- 원본 대화 속도는 §0.3 의 스크립트로 원본 세트의 문장 시각에서 쟀다(20문항 · 124.6 wpm). `cost-report` 합계는 이 회차도 `US$NaN`(whisper 값이 없는 회차 — 도구 쪽 표시) — 합성 $0.758 + 전사 $0.526 = **회차 든 값 $1.284**(회차 상한 $2).
- 조각 검수(4): 첫 녹음 흠 14 / 16 / 16 → 끝까지 흠 0(중 Jun 이름 표기 차이 하나 따로). 되먹임 0 — 4 → 5 → 6 을 다시 돈 것은 없다.
- 번호별 어휘 사다리: «중 > 상» 0(원고 때 5 · 8 · 10 · 12 · 13 · 19 · 20 일곱 문항을 고침 — 중의 낱말을 낮추고 상의 낱말을 올림 · 11번 길이 거꾸로도 고침) · «하 > 중» 2문항(4 · 8 — 알리기만).
- 2026 달력으로 날짜 · 요일을 맞췄다(4월 4일 토 · 5월 13일 수 · 8월 1 · 8 · 15일 토) — 검산 에이전트도 같은 달력으로 확인했다.

### 4.1 정답 없는 풀이 검산에서 고친 것(합성 전)

짚인 흠과 **세 세트끼리 · 이웃 회차 원본과 겹치는 줄거리**를 블록째 바꿨다.

| 세트 · 번호 | 짚인 흠 | 고친 것 |
|---|---|---|
| 하 3 · 11 | 줄거리가 중 · 상 같은 번호와 겹침 | 보건실 반창고 · 공기 주입기(정답 ③) |
| 하 8 | 날짜와 요일이 2026 달력과 어긋남 | 4월 4일 토요일 |
| 하 13 | 빠지는 날의 까닭이 없음 | 어린이날은 할머니 댁 · 10 · 11일은 캠핑 |
| 하 14 · 15 | 계획 취소가 답을 흐림 · 오답이 동떨어짐 · (round2) «so» 연달아 · 오답 근거 하나뿐 | 피자 만들기 · 수영은 «오늘» · 관련 오답 · (셋째) «하루 종일 자전거?»를 «No» 로 지움 |
| 하 16 | 계산 근거가 흐림 | 머핀 2 × 2 + 우유 1 = $5 |
| 하 17 ~ 19 | 오답이 대화와 무관해 너무 쉬움 · (round2) 정답 보기만 김 | «Sure» 꼴의 오답 · 보기 길이 고르게 |
| 중 4 | 정답 근거 · (round2) 빈 시각을 두 번에 나눠 말함 | 보기 1:00 / 2:00 / 2:30 / 3:00 / 3:30 · 정답 ④ · «4시까지 집에» · 빈 시각을 한 번에 · «Then three» |
| 중 5 · 6 | 심정 · 그림 장면이 다른 세트와 겹침 | 노래 대회 결선 탈락(disappointed ⑤) · 도서관 맨 위 칸과 사다리 |
| 중 8 | 소재가 중3 2026-2 원본의 한 문항과 겹침 | Book Swap Day · 신청 방법이 정답 ③ |
| 중 13 | 이미 고른 날을 다시 꺼냄 · (셋째) 일요일 «아침» 하나로 하루를 뺌 | 공휴일 15일 → 붐빔 · 9일은 하루 종일 수영 연습 · 8일 토요일 |
| 중 17 ~ 19 | 오답이 너무 쉬움 | 오답 · 정답 문장을 바꿈 |
| 상 4 | 시각 논리가 어긋남 | 4:10 버스 · 택시 15분 · 저녁 5:40 |
| 상 7 | 줄거리가 다른 세트와 겹침 | 월요일 팀 회의 진행(정답 ⑤) · 화분은 Jake |
| 상 14 · 17 ~ 19 | 오답이 대본에 기대지 않음 | 대본의 낱말에 기댄 오답 · «Sure» 꼴의 오답 |
| 상 20 | 상황 설명이 답을 드러냄 · 보기 길이 · (round2) 오늘 왔다는 말이 없음 · (셋째) «내일 아침»의 근거 · 오답이 동떨어짐 | 덜 드러내고 보기 길이를 고르게 · «오늘 저녁에도 늘처럼 왔다» · «아침마다 출근길에 빵집 앞을 지나간다» · ② 를 «다음 금요일에 오세요»(한 주를 기다리게 함)로 |

- 다시 풀기: round2(25문항) 25/25 · 애매 0 → 가벼운 흠 여섯 고침 → 셋째(4문항) 4/4 · 애매 0 → 남은 가벼운 흠 셋(중 4 말 잇기 · 중 13 까닭 · 상 20 근거와 오답)을 다듬었다 — **이 마지막 다듬기는 다시 풀리지 않았다**(답이 바뀌는 고침이 아님).

### 4.2 그림 자리 — Codex 가 그릴 것(18자리)

- 세트마다 1번(보기 그림 다섯) · 6번(그림 상황 발문 그림 하나)이다. 12번 표는 글 보기라 그림이 없다.

#### 하 1번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 필통 다섯 개는 모양(둥근 통 · 네모 상자), 그림(곰 · 토끼), 여닫는 것(지퍼 · 단추) 세 가지로만 갈린다. 색 · 크기 · 놓인 각도는 다섯 장 모두 같게. 곰과 토끼 얼굴은 귀 모양으로 또렷이 갈리게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2026-1/low/q01-c1.png` | 둥근 필통, 곰 그림, 지퍼 | A round, tube-shaped pencil case with a simple bear face printed on the side and a zipper along the top. Plain white background, no text. |
| ② | 300×300 | `pending/middle3-2026-1/low/q01-c2.png` | 네모난 필통, 곰 그림, 지퍼 | A square, box-shaped pencil case with a simple bear face printed on the front and a zipper along the top. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2026-1/low/q01-c3.png` | 네모난 필통, 토끼 그림, 지퍼 | A square, box-shaped pencil case with a simple rabbit face printed on the front and a zipper along the top. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2026-1/low/q01-c4.png` | 네모난 필통, 곰 그림, 단추 | A square, box-shaped pencil case with a simple bear face printed on the front and a flap closed with one round button. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle3-2026-1/low/q01-c5.png` | 둥근 필통, 토끼 그림, 단추 | A round, tube-shaped pencil case with a simple rabbit face printed on the side and a flap closed with one round button. Plain white background, no text. |

#### 하 6번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «빈 물컵을 들어 보이는 손님 + 물병을 든 종업원»이 또렷해야 한다. 탁자에는 음식이 이미 놓여 있어 주문 장면(넷째)과 갈리게. 메뉴판 · 시계 · 화장실 표지는 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2026-1/low/q06-stem.png` | 식당 탁자에 앉은 여자가 빈 물컵을 들어 보이며, 물병을 든 남자 종업원에게 물을 더 달라고 하는 그림 | A simple flat illustration inside a family restaurant: a woman sitting at a table is holding up her empty water glass toward a male waiter who is walking by with a water pitcher in his hand. Plates of food are on the table. No text, no menus. |

#### 중 1번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 스탠드 다섯 개는 고정(둥근 받침대 · 집게), 목(곧은 막대 · 주름진 휘는 목), 색(흰색 · 검은색) 세 가지로만 갈린다. 갓 모양 · 크기 · 놓인 각도는 다섯 장 모두 같게. 휘는 목은 주름 무늬로, 곧은 목은 매끈한 막대로 또렷이.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2026-1/mid/q01-c1.png` | 받침대, 곧은 목, 흰색 | A white desk lamp standing on a round base, with a straight, stiff neck and a small cone-shaped shade. Plain white background, no text. |
| ② | 300×300 | `pending/middle3-2026-1/mid/q01-c2.png` | 집게, 휘는 목, 검은색 | A black reading lamp with a clamp clip at the bottom instead of a base, a bendable gooseneck and a small cone-shaped shade. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2026-1/mid/q01-c3.png` | 받침대, 휘는 목, 흰색 | A white desk lamp standing on a round base, with a bendable gooseneck and a small cone-shaped shade. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2026-1/mid/q01-c4.png` | 집게, 휘는 목, 흰색 | A white reading lamp with a clamp clip at the bottom instead of a base, a bendable gooseneck and a small cone-shaped shade. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle3-2026-1/mid/q01-c5.png` | 집게, 곧은 목, 흰색 | A white reading lamp with a clamp clip at the bottom instead of a base, a straight, stiff neck and a small cone-shaped shade. Plain white background, no text. |

#### 중 6번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «발끝을 들어도 맨 위 칸에 손이 닿지 않는 아이 + 작은 사다리를 들고 오는 사서»가 또렷해야 한다. 휴대전화 · 화장실 표지 · 대출대는 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2026-1/mid/q06-stem.png` | 도서관에서 키 작은 남자아이가 맨 위 칸의 책에 손을 뻗고, 여자 사서가 작은 사다리를 들고 다가오는 그림 | A simple flat illustration inside a library: a short boy on tiptoe is reaching up toward a book on the top shelf but cannot reach it, and a female librarian is walking toward him carrying a small step ladder. No text, no phones, no signs. |

#### 상 1번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 운동화 다섯 짝은 목 높이(발목 위 · 발목 아래), 여미는 것(신발 끈 · 찍찍이 두 줄), 옆 무늬(작은 별 · 없음) 세 가지로만 갈린다. 색 · 크기 · 놓인 방향(옆모습)은 다섯 장 모두 같게. 정답 ③ 과 ⑤ 는 별 무늬로만 갈리니 별은 또렷하게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2026-1/high/q01-c1.png` | 발목이 높은 운동화, 찍찍이 끈, 옆에 별 무늬 | A child's high-top sneaker that covers the ankle, fastened with two hook-and-loop straps, with a few small stars printed on the side. Plain white background, no text, no logos. |
| ② | 300×300 | `pending/middle3-2026-1/high/q01-c2.png` | 발목이 낮은 운동화, 끈, 무늬 없음 | A child's low-top sneaker below the ankle, fastened with shoelaces, plain sides with no pattern. Plain white background, no text, no logos. |
| ③ | 300×300 | `pending/middle3-2026-1/high/q01-c3.png` | 발목이 낮은 운동화, 찍찍이 끈, 무늬 없음 | A child's low-top sneaker below the ankle, fastened with two hook-and-loop straps, plain sides with no pattern. Plain white background, no text, no logos. |
| ④ | 300×300 | `pending/middle3-2026-1/high/q01-c4.png` | 발목이 높은 운동화, 끈, 무늬 없음 | A child's high-top sneaker that covers the ankle, fastened with shoelaces, plain sides with no pattern. Plain white background, no text, no logos. |
| ⑤ | 300×300 | `pending/middle3-2026-1/high/q01-c5.png` | 발목이 낮은 운동화, 찍찍이 끈, 옆에 별 무늬 | A child's low-top sneaker below the ankle, fastened with two hook-and-loop straps, with a few small stars printed on the side. Plain white background, no text, no logos. |

#### 상 6번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «부표 줄 밖까지 나간 사람 + 호루라기를 물고 돌아오라고 손짓하는 안전요원 + 높아지는 파도»가 또렷해야 한다. 맨발로 모래를 걷는 사람 · 선크림 · 파라솔 · 대여점은 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2026-1/high/q06-stem.png` | 바닷가에서 남자 안전요원이 호루라기를 물고, 부표 줄 밖까지 헤엄쳐 나간 여자에게 손짓으로 돌아오라고 하는 그림 | A simple flat illustration of a beach: a male lifeguard standing at the water's edge with a whistle in his mouth is waving his arm toward a woman swimmer who has gone beyond a line of floating buoys, where the waves are getting high. No text, no parasols, no sunscreen bottles. |



## 5. 중3 2026-2

| 항목 | 하 | 중 | 상 |
|---|---|---|---|
| 겹침 최대(같은 번호 / 원본 전체) | 5.1% / 5.1% | 3.9% / 4.8% | 3.3% / 3.6% |
| 길이(원본 1600낱말 대비) | 1206 · 75.4% | 1579 · 98.7% | 2027 · 126.7% |
| 빠르기 · 말 사이 쉼 | 0.85 · 1100ms | 0.85 · 800ms | 0.95 · 900ms |
| 대화 속도(원본 세트 120.7 wpm 대비) | 113 wpm · 94.0% | 127 · 104.9% | 144 · 119.2% |
| 정답 분포 · 원본 같은 자리 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 |
| 세트 WER | 0.1% | 0.2% | 0.2% |
| 틀리게 들린 수 | 0 | 0 | 0 |
| 이름 · 수 표기 차이(사람이 들을 것) | 1번 Jina → «Gina» | Yerin → «Yeren» | Lena → «Lina» · 16번 «10 percent» ↔ «10%» |
| 발문 CER 10% 넘음 | 없음(가장 큰 값 0.4%) | 없음(1.7%) | 없음(0.4%) |
| 정답 없는 풀이 검산(합성 전) | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 고친 것 → 다시 풀기 | 8문항 → 8/8 · 4 · 7 → 2/2(셋째) | 7문항 → 7/7 · 14 · 19 → 2/2(셋째) | 7문항 → 7/7 · 3 · 6 · 13 · 14 → 4/4(셋째) |
| 그림 자리 | 6 | 6 | 6 |
| 든 값(세트) | $0.355 | $0.409 | $0.459 |

- 원본 대화 속도: 원본 세트가 아직 승인 전이라 `set.json` 이 없다. 그래서 `set.pending.json` 의 문장 시각으로 쟀다(§0.3 — 19문항 · 11번은 원본 review 의 long_gap 이라 뺌 · 120.7 wpm). 0단계 whisper 는 돌리지 않았다.
- 든 값: 합성 $0.784(녹음 602개 · 50.7분) + 전사 $0.548 = **회차 든 값 $1.332**(회차 상한 $2 — 도구 고침의 cost-report 로 다시 센 값. 처음에 손으로 센 $1.340 은 전사 값을 모델과 상관없이 분당 $0.006 으로 어림한 것이다. 도구 고침 뒤 더 든 값은 §7).
  - `cost-report` 의 전사 줄은 «1297번 · $0.769» 로 찍힌다. 이 가운데 524개는 04:38 ~ 04:39 에 생긴 캐시 열쇠 옮김 사본(`key: pcm1` · `migratedFrom`)이다. 글 · 길이가 옛 파일과 똑같아 새 호출이 아니다. 사본을 빼면 773번 · $0.548 이다(고친 cost-report 도 사본을 값 0 으로 센다 — §7). 합계 줄은 이 회차도 `US$NaN`(whisper 값이 없는 회차 — 도구 쪽 표시)이다.
  - 같은 사본이 앞 회차 넷(중2 2026-1 · 중3 2025-1 · 2025-2 · 2026-1)의 `clip-transcripts` 에도 04:34 ~ 04:38 에 생겼다. 지금 `cost-report` 를 다시 돌리면 그 회차들의 전사 값도 부풀어 찍힌다. 위 §1 ~ §4 의 든 값은 사본이 생기기 전에 잰 값이다.
- 조각 검수(4): 첫 녹음 흠 25 / 22 / 19 → 끝까지 흠은 상 16번 «10 percent» ↔ «10%» 하나(표기 차이). 되먹임 0 — 4 → 5 → 6 을 다시 돈 것은 없다.
- 번호별 어휘 사다리: «중 > 상» 0 · «하 > 중» 4문항(2 · 10 · 11 · 15 — 알리기만). 원고 때 길이가 거꾸로였던 중 6 · 14 · 18 은 낱말을 더하거나 덜어 맞췄다.
- 6번 «번호 읽는 이 M 바로 뒤에 M 이 말함»은 검산 에이전트가 세 번 짚었다. 합성 도구가 같은 role 의 둘째 인물에게 다른 목소리를 준다(`lib/voices.ts` `assignVoices`). 그래서 번호 읽는 이와 화자의 목소리는 갈린다 — 해당 없음.

### 5.1 정답 없는 풀이 검산에서 고친 것(합성 전)

짚인 흠과 **세 세트끼리 겹치는 줄거리**를 블록째 바꿨다.

| 세트 · 번호 | 짚인 흠 | 고친 것 |
|---|---|---|
| 하 1 | «plain» 이 그림까지 없는 민무늬로도 읽힘 · (round2) «the dog» 이 어색 | «I don't like stripes» · «the dog one» |
| 하 4 | 줄거리가 중 같은 번호와 겹침 · (round2) 남자가 답을 그대로 말함 · 대본에 없는 시각 오답 · (셋째) 두 시간 이용이 이미 찬 시각과 겹쳐 보임 | 방문 예약 · 남동생 축구 응원으로 바꿈 · «The other times are already taken» |
| 하 6 · 중 6 · 상 6 | 정답 대화만 남자가 먼저 말해 말 순서가 단서 | 정답 대화도 여자가 먼저 말하게(중은 «Bless you» 로 시작) |
| 하 7 | 오답 넷이 대본에 안 나옴 · 대사가 답을 그대로 말함 · 발문의 손위 단서 없음 · (round2 · 셋째) 어색한 표현 | 방 청소 · 숙제 · 개 밥이 대본에 나오게 · 발문은 «Mina» · «take my photo with it» · «club ID card» |
| 하 8 | «also» 가 연달아 나옴 | 문장을 고쳐 씀 |
| 하 14 | 소재가 중 같은 번호와 겹침 | 사촌 결혼식 |
| 하 17 | 정답만 김 · 오답이 대화와 무관 · 줄거리가 중 같은 번호와 겹침 | 입원한 친구 · 보기 길이 고르게 |
| 하 19 · 중 3 · 18 · 20 · 상 15 · 19 | 정답 보기가 가장 김 | 보기 길이 고르게(중 3 은 첫 말이 답을 그대로 말하지 않게도) · (round2) 중 20 은 상황 설명의 낱말을 정답이 되풀이하지 않게 |
| 중 13 | 수요일이 안 되는 까닭이 어색 · (round2) 어색한 낱말 · 마지막 말이 답을 말함 | 다리 X-ray 검사 날 · 마지막 말 바꿈 |
| 중 14 | 정답이 대사를 그대로 옮기고 가장 김 · 소재가 하 같은 번호와 겹침 · (round2) 첫 말이 답을 말함 | 보기를 고쳐 씀 · 답을 늦게 드러냄 · 줄 정리 |
| 중 19 | 정답만 김 · 뼈대가 상 같은 번호와 겹침 · (round2) 오답이 동떨어짐 | 치수가 잘못 온 물건 · 사과 · 교환을 다루는 오답 |
| 상 3 | 직원이 목적을 대신 말함 · 정답만 김 · 뼈대가 하 같은 번호와 겹침 | 휠체어 대여 문의 · 직원이 먼저 제안하지 않음 · (round2) 보기 길이 |
| 상 4 | 직원이 답을 말해 계산이 필요 없음 | «the tour in between» — 계산해야 답이 나오게 |
| 상 13 | 대사가 답을 그대로 말함 · 주말을 따지지 않음 · (round2) 발문이 «전화하는 날»로도 읽힘 | 주말은 값이 두 배 · «that leaves just one day» · 발문 «두 사람이 이사할 요일» |
| 상 14 | 정답이 대사를 그대로 옮기고 가장 김 · (round2) «limping» 이 과함 · (셋째) «all day» 와 시각이 어긋남 | 보기를 고쳐 씀 · «exhausted» · «for hours» |

- 다시 풀기: round2(22문항) 22/22 · 애매 0 → 셋째(8문항) 8/8 · 애매 0.
- 다시 풀리지 않은 다듬기: round2 뒤 하 1 · 중 20(낱말만), 셋째 뒤 하 4 · 하 7 · 상 6 · 상 14(답이 바뀌는 고침이 아님). 상 6 은 그림(가방을 여는 손님)과 맞게 «짐을 빼야 한다»로 끝맺었다.

### 5.2 그림 자리 — Codex 가 그릴 것(18자리)

- 세트마다 1번(보기 그림 다섯) · 6번(그림 상황 발문 그림 하나)이다. 표 문항(색연필 세트 고르기)은 글 보기라 그림이 없다.

#### 하 1번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 티셔츠 다섯 장은 무늬(가로 줄무늬 · 없음), 그림(강아지 · 고양이 얼굴), 소매(반팔 · 긴팔) 세 가지로만 갈린다. 색 · 크기 · 놓인 모양은 다섯 장 모두 같게. 강아지와 고양이 얼굴은 귀 모양으로 또렷이 갈리게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2026-2/low/q01-c1.png` | 줄무늬, 강아지 그림, 반팔 | A child's short-sleeved T-shirt with horizontal stripes and a simple dog face printed on the front. Plain white background, no text. |
| ② | 300×300 | `pending/middle3-2026-2/low/q01-c2.png` | 무늬 없음, 강아지 그림, 반팔 | A plain child's short-sleeved T-shirt with no stripes and a simple dog face printed on the front. Plain white background, no text. |
| ③ | 300×300 | `pending/middle3-2026-2/low/q01-c3.png` | 무늬 없음, 고양이 그림, 반팔 | A plain child's short-sleeved T-shirt with no stripes and a simple cat face printed on the front. Plain white background, no text. |
| ④ | 300×300 | `pending/middle3-2026-2/low/q01-c4.png` | 무늬 없음, 강아지 그림, 긴팔 | A plain child's long-sleeved T-shirt with no stripes and a simple dog face printed on the front. Plain white background, no text. |
| ⑤ | 300×300 | `pending/middle3-2026-2/low/q01-c5.png` | 줄무늬, 고양이 그림, 긴팔 | A child's long-sleeved T-shirt with horizontal stripes and a simple cat face printed on the front. Plain white background, no text. |

#### 하 6번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «문을 잡아 주는 여자 + 큰 상자 둘을 들고 들어가는 남자»가 또렷해야 한다. 시계 · 신발 · 옷걸이 · 우산 · 비는 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2026-2/low/q06-stem.png` | 가게 문 앞에서 여자가 문을 잡아 주고, 큰 상자 두 개를 든 남자가 들어가는 그림 | A simple flat illustration of a shop entrance: a woman is holding the glass door open, and a man carrying two big cardboard boxes is walking through the door and smiling at her. No text, no signs, no shoes on display. |

#### 중 1번 — 정답 ③

- 맞는 그림과 틀린 그림을 가르는 것: 케이크 다섯 개는 모양(둥긂 · 네모), 위 과일(딸기 · 블루베리), 옆면의 크림 꽃 장식(있음 · 없음) 세 가지로만 갈린다. 크기 · 색 · 놓인 각도는 다섯 장 모두 같게. 촛불 · 글자판은 그리지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2026-2/mid/q01-c1.png` | 둥근 케이크, 딸기, 크림 꽃 장식 있음 | A round cake with fresh strawberries on top and small piped cream flowers around the sides. Plain white background, no text, no candles. |
| ② | 300×300 | `pending/middle3-2026-2/mid/q01-c2.png` | 네모난 케이크, 블루베리, 크림 꽃 장식 없음 | A square cake with fresh blueberries on top and plain smooth sides with no decorations. Plain white background, no text, no candles. |
| ③ | 300×300 | `pending/middle3-2026-2/mid/q01-c3.png` | 네모난 케이크, 딸기, 크림 꽃 장식 없음 | A square cake with fresh strawberries on top and plain smooth sides with no decorations. Plain white background, no text, no candles. |
| ④ | 300×300 | `pending/middle3-2026-2/mid/q01-c4.png` | 둥근 케이크, 딸기, 크림 꽃 장식 없음 | A round cake with fresh strawberries on top and plain smooth sides with no decorations. Plain white background, no text, no candles. |
| ⑤ | 300×300 | `pending/middle3-2026-2/mid/q01-c5.png` | 네모난 케이크, 딸기, 크림 꽃 장식 있음 | A square cake with fresh strawberries on top and small piped cream flowers around the sides. Plain white background, no text, no candles. |

#### 중 6번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «재채기하는 남학생 + 휴지를 건네는 옆자리 여학생»이 또렷해야 한다. 지우개 · 열린 창문 · 시계 · 공책 숙제는 두드러지지 않게. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2026-2/mid/q06-stem.png` | 교실에서 남학생이 재채기를 하고, 옆자리 여학생이 휴지를 건네는 그림 | A simple flat illustration of a classroom: a boy sitting at his desk is sneezing into his elbow, and the girl at the next desk is handing him a tissue from a small tissue pack. No text, no clock, no open windows. |

#### 상 1번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 선글라스 다섯 개는 렌즈 모양(둥긂 · 네모), 테(얇은 금속 · 두꺼운 검은 플라스틱), 렌즈(어두운 색 · 빛을 비추는 거울)로만 갈린다. 크기 · 다리 모양 · 보는 각도(정면)는 다섯 장 모두 같게. 정답 ① 과 ④ 는 렌즈 색으로만 갈리니 거울 렌즈의 반사는 또렷하게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/middle3-2026-2/high/q01-c1.png` | 둥근 렌즈, 얇은 금속테, 어두운 렌즈 | A pair of sunglasses with round lenses, a thin metal frame and plain dark tinted lenses, seen from the front. Plain white background, no text, no logos. |
| ② | 300×300 | `pending/middle3-2026-2/high/q01-c2.png` | 네모난 렌즈, 얇은 금속테, 어두운 렌즈 | A pair of sunglasses with square lenses, a thin metal frame and plain dark tinted lenses, seen from the front. Plain white background, no text, no logos. |
| ③ | 300×300 | `pending/middle3-2026-2/high/q01-c3.png` | 둥근 렌즈, 두꺼운 플라스틱테, 어두운 렌즈 | A pair of sunglasses with round lenses, a thick black plastic frame and plain dark tinted lenses, seen from the front. Plain white background, no text, no logos. |
| ④ | 300×300 | `pending/middle3-2026-2/high/q01-c4.png` | 둥근 렌즈, 얇은 금속테, 거울 렌즈 | A pair of sunglasses with round lenses, a thin metal frame and shiny mirrored lenses that reflect light, seen from the front. Plain white background, no text, no logos. |
| ⑤ | 300×300 | `pending/middle3-2026-2/high/q01-c5.png` | 네모난 렌즈, 두꺼운 플라스틱테, 거울 렌즈 | A pair of sunglasses with square lenses, a thick black plastic frame and shiny mirrored lenses that reflect light, seen from the front. Plain white background, no text, no logos. |

#### 상 6번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «저울 위 여행 가방 + 빨간 경고등 + 저울을 가리키는 직원 + 가방을 여는 손님»이 또렷해야 한다. 숫자 · 글자 · 탑승구 표지 · 비행기 안 짐칸 · 은행은 그리지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/middle3-2026-2/high/q06-stem.png` | 공항 탑승 수속대에서 저울 위 여행 가방에 빨간 경고등이 켜져 있고, 남자 직원이 저울을 가리키며, 여자 손님이 곤란한 얼굴로 가방을 여는 그림 | A simple flat illustration of an airport check-in counter: a large suitcase sits on the baggage scale and a small red warning light is on, a male airline staff member behind the counter points at the scale, and a woman passenger with a worried face is unzipping her suitcase beside a small carry-on bag. No text, no numbers, no airplanes in the cabin. |


## 6. 고1 2025-1

| 항목 | 하 | 중 | 상 |
|---|---|---|---|
| 겹침 최대(같은 번호 / 원본 전체) | 4.9% / 8.2% | 3.9% / 5.7% | 2.7% / 3.1% |
| 길이(원본 1774낱말 대비) | 1398 · 78.8% | 1739 · 98.0% | 2271 · 128.0% |
| 빠르기 · 말 사이 쉼 | 0.85 · 1100ms | 0.85 · 800ms | 0.95 · 900ms |
| 대화 속도(원본 127.8 wpm 대비) | 122 wpm · 95.8% | 128 · 100.3% | 148 · 116.0% |
| 정답 분포 · 원본 같은 자리 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 | 4/4/4/4/4 · 0 |
| 세트 WER(도구 고침 뒤 마지막 값) | 0.7% | 0.2% | 0.4% |
| 틀리게 들린 수 | 0 | 0 | 0 |
| 이름 · 수 표기 차이(사람이 들을 것) | 6번 Sena → «Sina» · 20번 Mina → «Nina» | 5번 Jaemin → «Jamin» · 16번 Taeho → «Tejo» | 5번 Steven → «Stephen» · 주문 번호 «4-7-2-1» ↔ «4721» · 7번 «10 percent» ↔ «10%» · 18번 «12th» ↔ «twelfth» · 20번 Sophia → «Sofia» · 4번 Jun → «June» |
| 발문 CER 10% 넘음 | 12번 11.5% — 세트 전사가 앞머리 «십이 번»을 잘랐다. 조각 전사는 그 자리를 «CD번»으로 받아 적었다(사람이 들을 곳) | 없음 | 없음 |
| 정답 없는 풀이 검산(합성 전) | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 고친 것 → 다시 풀기 | 10문항 → 10/10 · 2 · 20 → 2/2(셋째) | 6문항 → 6/6 · 3 · 5 · 10 · 20 → 4/4(셋째) | 6문항 → 6/6 · 5 · 15 → 2/2(셋째) |
| 합성 뒤 마지막 풀이(60문항 · §7) | 20/20 · 애매 0 | 20/20 · 애매 0 | 20/20 · 애매 0 |
| 그림 자리 | 6 | 6 | 6 |
| 든 값(세트) | $0.374 | $0.452 | $0.482 |

- 원본 대화 속도: 0단계 whisper 가 이미 있었다(02:30 ~ 02:41 · whisper-1 ×2 · $0.263 — 이 갈래가 산 것이 아니다). 그 값(18문항 · 127.8 wpm)을 그대로 썼다.
- 든 값: `cost-report` 합계 **$1.769**(회차 상한 $2)다. 이 가운데 이 갈래가 산 것은 합성 $0.863 + 전사 $0.644 = **$1.507** 이고, 나머지 $0.263 은 원본 짜임 재기다.
  - 도구 고침 전에 이미 산 값은 $1.456(합성 $0.859 + 전사 $0.597)이다.
  - 도구 고침 뒤에 조각 다시 녹음과 바뀐 문항 전사로 $0.050 이 더 들었다(§7).
- 조각 검수(4): 첫 녹음 흠 23 / 23 / 20 → 끝까지 흠은 상의 둘뿐이고 둘 다 표기 차이다.
  - 상 7번 «10 percent» ↔ «10%»
  - 상 18번 «12th» ↔ «twelfth» — 다섯 번 받아 적은 글이 다 원고와 같다.
  - 도구 고침 뒤 `--strict` 는 하 · 중이 통과했고, 상은 이 18번 하나로 못 넘는다(§7).
- 번호별 어휘 사다리: «중 > 상» 0 · «하 > 중» 4문항(3 · 5 · 6 · 12 — 알리기만). 같은 화자 연속 0.
- 15번 «번호 읽는 이 M 바로 뒤에 M»: 번호 읽는 이(man)와 화자(boy)의 목소리가 갈린다(하 · 중 cedar / echo · 상 cedar / onyx) — 해당 없음.

### 6.1 정답 없는 풀이 검산에서 고친 것(합성 전)

짚인 흠과 **세 세트끼리 겹치는 줄거리**를 블록째 바꿨다.

| 세트 · 번호 | 짚인 흠 | 고친 것 |
|---|---|---|
| 하 2 | 휴대전화 오답이 대본에 없음 · (round2) 잊는 까닭의 앞뒤가 흐림 | 휴대전화를 잊는 까닭으로 넣음 · «I keep looking at my phone, and then I forget what to do» |
| 하 3 | 오답 시각이 대본에 없음 | 과학관에서 나와야 하는 시각 · 피아노 수업 시각을 넣음 |
| 하 5 | 줄거리가 상 같은 번호(배달 조건 바꾸기)와 겹침 | 식당에 케이크를 가져가도 되는지 묻는 전화 |
| 하 7 · 중 7 | 세 세트 모두 «10% 할인» · 중 · 상의 짜임이 거의 같음 | 하는 3달러 쿠폰 · 중은 회원 5달러 할인 |
| 하 12 | 상 같은 번호와 «밤 행사 · 요금 오답»이 겹침 · 11번과 연달아 입장료 | 주말 장터 안내 · 비 오는 날이 틀린 보기 |
| 하 14 | 오답이 대본에 안 나와 너무 쉬움 | 꽃 색 · 벌의 몸을 대본에 넣음 |
| 하 18 · 19 · 중 18 | 정답만 김 · «animal doctor» 가 어색 | 보기 길이 고르게 · «the vet» |
| 하 20 · 중 20 · 상 20 | 상황 설명이 답을 거의 그대로 말함 · 세 세트 모두 «how about ~ing» 꼴 · (round2 · 셋째) 정답만 김 · 상황 설명과 정답이 같은 말 | 상황 설명을 덜 드러내게 · 정답 꼴을 세트마다 다르게 · 보기 길이 고르게 |
| 중 3 | 자기 일정을 두 번 잊음 · (round2) ⑤ 3:00 이 대본에 없음 · (셋째) 1시를 먼저 제안함 | 3시를 제안했다가 가게 닫는 시각으로 마다함 · «I just remembered» |
| 중 5 | «next Friday» 로 옮긴 날과 앞뒤가 안 맞음 · (round2) 대사가 답을 말함 · (셋째) 매주 수업과 옮긴 날의 관계가 흐림 | «this Friday» · 다음 주 화요일에 보충 · 보기 «수업을 다음 주로 옮기려고» |
| 중 10 | 바퀴 조건이 거르는 보기가 없음 · (round2) 가격 조건이 놀고 «말씀하신 100달러»의 근거가 없음 | 표를 다시 짬 — 높이 → 팔걸이 → 바퀴 → 예산 100달러가 한 줄씩 거름 · 첫 말에 예산 |
| 상 5 | 정답 보기만 김 · (round2) 목적이 바로 드러남 · (셋째) «a whole week» 가 날짜와 어긋남 | 보기 길이 고르게 · «something could be done about the date» · «five days» |
| 상 12 | 틀린 보기가 «무료 ↔ 10달러»로 바로 드러남 | 어른 · 어린이 요금으로 갈라 «어른 5달러»가 틀린 보기 |
| 상 15 | 정답 대화가 그림 속 행동을 그대로 말함 · (round2) «step four» 가 «Number four» 와 겹침 | «Keep it straight while I figure out this part» · 그림 설명은 «설명서를 살피는» 여자 |
| 상 17 | 정답의 단서가 대화에 없음 | 결정이 안 생기는 까닭을 «병을 한 시간마다 들어 봄»으로 — 정답 «병을 자주 드는 것이 문제» |

- 다시 풀기: round2(22문항) 22/22 · 애매 0 → 셋째(8문항) 8/8 · 애매 0 → 남은 가벼운 흠(하 20 · 중 3 · 중 5 · 상 5 · 상 15)을 다듬고 **합성 뒤 60문항을 마지막으로 다시 풀었다**(§7 — 60/60 · 애매 0).
- 15번 «번호 읽는 이 M 바로 뒤에 M»: 번호 읽는 이(man)와 화자(boy · 상은 다른 목소리)의 목소리가 갈린다 — 하 · 중 cedar / echo · 상 cedar / onyx.

### 6.2 그림 자리 — Codex 가 그릴 것(18자리)

- 세트마다 1번(보기 그림 다섯) · 15번(그림 상황 발문 그림 하나)이다. 10번 표는 글 보기라 그림이 없다.

#### 하 1번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 물병 다섯 개는 뚜껑(빨대 뚜껑 · 돌려 여는 뚜껑), 옆 손잡이(있음 · 없음), 별 그림(있음 · 없음) 세 가지로만 갈린다. 크기 · 모양 · 색 · 각도는 다섯 장 모두 같게. 정답 ② 와 ④ 는 별 그림으로만 갈리니 별은 또렷하게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/high1-2025-1/low/q01-c1.png` | 빨대 뚜껑, 손잡이 있음, 별 그림 | A plastic water bottle with a flip-up straw lid, a small carrying handle on the side, and a few small stars printed on it. Plain white background, no text, no logos. |
| ② | 300×300 | `pending/high1-2025-1/low/q01-c2.png` | 빨대 뚜껑, 손잡이 없음, 그림 없음 | A plastic water bottle with a flip-up straw lid, no handle, and plain sides with no pictures. Plain white background, no text, no logos. |
| ③ | 300×300 | `pending/high1-2025-1/low/q01-c3.png` | 돌려 여는 뚜껑, 손잡이 없음, 그림 없음 | A plastic water bottle with a simple screw cap, no handle, and plain sides with no pictures. Plain white background, no text, no logos. |
| ④ | 300×300 | `pending/high1-2025-1/low/q01-c4.png` | 빨대 뚜껑, 손잡이 없음, 별 그림 | A plastic water bottle with a flip-up straw lid, no handle, and a few small stars printed on it. Plain white background, no text, no logos. |
| ⑤ | 300×300 | `pending/high1-2025-1/low/q01-c5.png` | 돌려 여는 뚜껑, 손잡이 있음, 그림 없음 | A plastic water bottle with a simple screw cap, a small carrying handle on the side, and plain sides with no pictures. Plain white background, no text, no logos. |

#### 하 15번 — 정답 ①

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «휴대전화로 크게 통화하는 남학생 + 입에 손가락을 댄 여자 사서»가 또렷해야 한다. 책을 건네거나 빈자리를 가리키는 모습은 그리지 않는다. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/high1-2025-1/low/q15-stem.png` | 도서관에서 남학생이 휴대전화로 크게 통화하고, 여자 사서가 입에 손가락을 대고 조용히 하라고 하는 그림 | A simple flat illustration of a quiet library: a boy standing between bookshelves is talking loudly on his phone, and a woman librarian nearby is holding a finger to her lips to ask him to be quiet. Other students are reading at tables. No text, no signs with words. |

#### 중 1번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 손목시계 다섯 개는 판 모양(둥긂 · 네모), 줄(가죽 · 금속), 판의 숫자(1 ~ 12 숫자 · 숫자 없이 짧은 선) 세 가지로만 갈린다. 크기 · 바늘 · 색 · 각도(정면)는 다섯 장 모두 같게. 정답 ④ 와 ⑤ 는 숫자로만 갈리니 숫자는 또렷하게. 상표 글자는 넣지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/high1-2025-1/mid/q01-c1.png` | 둥근 판, 가죽 줄, 숫자 있음 | A wristwatch with a round face, a leather strap and numbers 1 to 12 on the dial, seen from the front. Plain white background, no brand names, no other text. |
| ② | 300×300 | `pending/high1-2025-1/mid/q01-c2.png` | 네모난 판, 금속 줄, 숫자 있음 | A wristwatch with a square face, a metal link band and numbers 1 to 12 on the dial, seen from the front. Plain white background, no brand names, no other text. |
| ③ | 300×300 | `pending/high1-2025-1/mid/q01-c3.png` | 둥근 판, 금속 줄, 숫자 없음 | A wristwatch with a round face, a metal link band and simple short lines instead of numbers on the dial, seen from the front. Plain white background, no text. |
| ④ | 300×300 | `pending/high1-2025-1/mid/q01-c4.png` | 네모난 판, 가죽 줄, 숫자 없음 | A wristwatch with a square face, a leather strap and simple short lines instead of numbers on the dial, seen from the front. Plain white background, no text. |
| ⑤ | 300×300 | `pending/high1-2025-1/mid/q01-c5.png` | 네모난 판, 가죽 줄, 숫자 있음 | A wristwatch with a square face, a leather strap and numbers 1 to 12 on the dial, seen from the front. Plain white background, no brand names, no other text. |

#### 중 15번 — 정답 ⑤

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «자리에서 일어나 손으로 자리를 가리키는 남학생 + 지팡이를 짚은 할머니»가 또렷해야 한다. 하차 단추를 누르는 손 · 우산 · 요금 단말기 · 노선 번호는 두드러지지 않게. 글자 없는 그림으로.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/high1-2025-1/mid/q15-stem.png` | 버스 안에서 앉아 있던 남학생이 일어나며 지팡이를 짚은 할머니에게 자리를 권하는 그림 | A simple flat illustration inside a city bus: a high school boy is standing up from his seat and gesturing politely toward it, offering it to an elderly woman holding a walking cane. Other passengers are holding the straps. No text, no route numbers. |

#### 상 1번 — 정답 ②

- 맞는 그림과 틀린 그림을 가르는 것: 러그 다섯 장은 모양(둥긂 · 네모), 무늬(줄무늬 · 체크무늬), 가장자리 술 장식(있음 · 없음)으로만 갈린다. 색 · 크기 · 보는 각도(위에서 본 모습)는 다섯 장 모두 같게. 정답 ② 와 ⑤ 는 술 장식으로만 갈리니 술은 또렷하게.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| ① | 300×300 | `pending/high1-2025-1/high/q01-c1.png` | 둥근 러그, 줄무늬, 가장자리 술 장식 있음 | A round rug with a striped pattern and short fringe tassels around the edge, seen from above. Plain white background, no text. |
| ② | 300×300 | `pending/high1-2025-1/high/q01-c2.png` | 네모난 러그, 체크무늬, 술 장식 없음 | A rectangular rug with a checked pattern and clean plain edges with no fringe, seen from above. Plain white background, no text. |
| ③ | 300×300 | `pending/high1-2025-1/high/q01-c3.png` | 네모난 러그, 줄무늬, 술 장식 없음 | A rectangular rug with a striped pattern and clean plain edges with no fringe, seen from above. Plain white background, no text. |
| ④ | 300×300 | `pending/high1-2025-1/high/q01-c4.png` | 둥근 러그, 체크무늬, 술 장식 없음 | A round rug with a checked pattern and clean plain edges with no fringe, seen from above. Plain white background, no text. |
| ⑤ | 300×300 | `pending/high1-2025-1/high/q01-c5.png` | 네모난 러그, 체크무늬, 술 장식 있음 | A rectangular rug with a checked pattern and short fringe tassels on the two short ends, seen from above. Plain white background, no text. |

#### 상 15번 — 정답 ④

- 맞는 그림과 틀린 그림을 가르는 것: 보기는 소리(짧은 대화 다섯)다. «텐트 기둥을 두 손으로 잡은 남자 + 설명서를 읽으며 가리키는 여자 + 반쯤 세운 텐트»가 또렷해야 한다. 모닥불 · 장작 · 침낭 · 낚싯대 · 호수 · 벌레 퇴치제는 그리지 않는다. 설명서에 글자를 넣지 않는다.

| 자리 | 크기(px) | 열쇠 | 그림 내용 | Codex 지시문(영어) |
|---|---|---|---|---|
| 발문 | 640×400 | `pending/high1-2025-1/high/q15-stem.png` | 캠핑장에서 남자가 텐트 기둥을 잡고 서 있고, 여자가 설명서를 들여다보며 살피는 그림 | A simple flat illustration of a campsite: a man is holding a tall tent pole upright with both hands while a half-built tent lies on the grass, and a woman beside him is reading an instruction sheet and pointing at it. Trees in the background. No campfire, no fishing rods, no text on the sheet. |


## 7. 도구 고침 뒤(리드 지시 msg_60f74e088bc4 · msg_5b0762f556aa · msg_213a1eb47541)

### 7.1 받은 시점

- 05:04 — 고1 2025-1 의 세트 전사 검사(6)를 옛 도구로 끝낸 뒤 `chrismathone/listen-var-fix` 를 합쳤다(ca0086535 · ea7da1e44 — 전사 열쇠 PCM · 예산 문 · 검수 끝 표지 · cost-report 사본 값 0). 하던 명령 중간에는 합치지 않았다.
- 05:20 — 전사 열쇠 옮김(`--apply`)이 끝난 뒤 한 번 더 합쳤다(8c87ed671 · f8d9be34f — 표지의 `files` 칸).
- 도구 시험 `listeningPracticeVariantsTools.test.ts`(`--maxWorkers=2`): 50/50 → 54/54.

### 7.2 전사 열쇠 옮김(값 0)

| 회차 | 문항 전사 옮김 · 이미 | 조각 전사 옮김 · 이미 | 맞댄 상관 최소 |
|---|---|---|---:|
| 중2 2026-1 | 0 · 126 | 0 · 534 | 0.985 |
| 중3 2025-1 | 0 · 125 | 0 · 635 | 0.981 |
| 중3 2025-2 | 0 · 125 | 0 · 636 | 0.982 |
| 중3 2026-1 | 0 · 123 | 0 · 632 | 0.984 |
| 중3 2026-2 | **127** · 0 | **121** · 524 | 0.977 |
| 고1 2025-1 | **127** · 0 | **671** · 0 | 0.983 |

- 앞 넷은 이 갈래가 받기 전에 이미 옮겨져 있었다(04:34 ~ 04:39 의 사본 — §5 에 적은 것). 옮긴 것은 이 갈래가 옛 도구로 받아 둔 두 회차뿐이다.
- 중2 2026-1 의 «지금 소리와 다름(그대로)» 문항 전사 145 · 조각 14 는 시범 때 버린 옛 판의 것이다.
- 여섯 회차 모두 `cost-report.ts $R` 로 `cost.json` 을 새 셈으로 다시 썼다. 앞 네 회차의 값은 §1 ~ §4 와 같다(중3 2025-2 만 반올림 $0.001 차이).

### 7.3 새 도구로 다시 한 것

1. **전사 검사(`--yes` 없이)** 18판 — 받아 둔 전사로 모두 됐다(값 0).
2. **조각 검수 `qa-clips --yes --strict`** 18판 — 16판 통과.
   - 새 도구는 이름을 알려 주고 받아 적기 · 다시 고르기를 하는데, 그 몫으로 6판에서 $0.016 이 들었다.
   - 못 넘은 둘은 숫자 표기 거짓 경보다.
     - 중3 2026-1 중 q4-l2: 원고 «two thirty, three, and three thirty» ↔ 전사 «2:30, 3, and 3:30». 도구가 «33 → 3» 으로 센다.
     - 고1 2025-1 상 q18-l3: 원고 «The 12th» ↔ 전사 «The twelfth». 도구가 «빠짐 1» 로 센다.
   - 두 곳 모두 받아 적은 글은 온전하다. 리드 지시대로 원고는 비틀지 않았다.
3. **다시 이어 붙이기** — 조각 검수가 `retakes.json` 을 새 꼴로 다시 쓰며 몇 조각의 녹음을 다시 골랐다. 그래서 16판의 음원 바이트가 바뀌었다(중3 2025-1 하 · 중3 2025-2 중만 그대로).
4. **바뀐 문항만 다시 전사(`check-transcripts --yes`)** — 16판 · 문항 1 ~ 5개씩 · ≈ $0.146.
5. **`metrics --strict`** 여섯 회차 모두 통과(속도는 바뀐 음원으로 다시 쟀다 — 모두 기준 안).
6. **합성 뒤 마지막 정답 없이 풀기** — 다섯 회차는 마지막 다듬기(답이 바뀌지 않는 고침)가 마지막 풀이보다 뒤였다.
   - 옛 풀이 파일에 지금 풀이지의 지문을 찍으면, 다듬기 전에 푼 것을 지금 글로 푼 것으로 적게 된다. 그래서 찍지 않았다.
   - 대신 회차마다 새 에이전트가 지금 풀이지 세 개만 읽고 60문항을 다시 풀었다.
   - 결과: **300/300 일치 · 애매 0**. 그 파일만 `solve-sheet.ts $R --stamp` 했다.

   | 회차 | 마지막 풀이 파일 |
   |---|---|
   | 중3 2025-1 | `round3.json` |
   | 중3 2025-2 · 2026-1 · 2026-2 · 고1 2025-1 | `round4.json` |

   - 중2 2026-1 은 원고가 마지막 풀이(round2)보다 앞서 다시 풀지 않았다.
   - 이 풀이에서 짚인 흠은 답과 상관없는 표현 몇 곳뿐이다(중3 2025-1 중 2 · 상 13 의 날짜와 요일 — 대본에 연도가 없음 · 중3 2026-1 상 9 단수 · 복수 · 중3 2026-2 하 18 · 하 20 표현). 고치지 않았다 — 고치면 다시 합성해야 한다.
7. **고1 2025-1 하 5번 인물 라벨** «피자 가게 직원» → «식당 직원»(검산 반영 때 식당 문항으로 바뀐 것을 놓쳤다). `source.json` 에만 있는 칸이라 세트 · 음원 · 풀이지는 그대로다.

도구 고침 뒤 더 든 값은 **≈ $0.166** 이다.

| 회차 | 더 든 값 |
|---|---:|
| 중2 2026-1 | $0.013 |
| 중3 2025-1 | $0.016 |
| 중3 2025-2 | $0.018 |
| 중3 2026-1 | $0.038 |
| 중3 2026-2 | $0.031 |
| 고1 2025-1 | $0.050 |

### 7.4 검수 끝 표지 — 18판을 새 꼴(`setSha256` · `files`)로 썼다

모든 판에서 지금 `set.json` · `audio.mp3` 의 sha256 과 맞는다(18/18). **끝 0판** — 그림이 아직 없어 모두 «그림 대기 6»(중2 2026-1 은 11)이다.

| 남은 까닭 | 판 |
|---|---|
| 그림만 | 중2 2026-1 상 · 중3 2025-1 하 · 상 · 중3 2026-2 하 · 중 — 5판 |
| 그림 + 문항 전사 기준 밖(아래 표기 차이) | 11판 |
| 그림 + 문항 전사 기준 밖 + 조각 남은 흠(위 숫자 표기 거짓 경보) | 중3 2026-1 중 · 고1 2025-1 상 — 2판 |

- «다시 풀이 대기»는 0이다(§7.3 의 6).
- «문항 전사 기준 밖»은 모두 이름 · 숫자를 받아 적은 꼴의 차이다. 새 도구도 이것들을 표기 차이로 거르지 못한다 — 사람이 들을 곳이다.

| 회차 · 판 · 번호 | 원고 → 전사 |
|---|---|
| 중2 2026-1 하 19 · 중 9 | Junho → «Juho» · Sumi → «me» |
| 중3 2025-1 중 17 · 중3 2025-2 하 19 | Sora → «sure» |
| 중3 2025-2 중 2 | «twelve thirty» ↔ «12.30» |
| 중3 2025-2 상 19 | Jiyu → «woo» · Ms → «Miss» |
| 중3 2026-1 하 17 · 중 4 · 상 3 | Mina → «Jimena» · «three thirty» ↔ «3:30» · Ms → «Miss» |
| 중3 2026-2 상 1 | Lena → «Wina» |
| 고1 2025-1 하 6 · 하 20 · 중 16 | Sena → «Sina» · Mina → «Nina» · Taeho → «Tejo» |
| 고1 2025-1 상 5 | Steven → «Stephen» · «4-7-2-1» ↔ «4721» |

- 발문 CER 10% 넘음: 중2 2026-1 중 1 · 중3 2025-1 중 4 · 중3 2025-2 중 4 · 상 13 · 중3 2026-1 하 14 · 15 · 20 · 고1 2025-1 하 12.
  - 모두 세트 전사가 발문 앞머리(«○번.»)를 자르거나 바꿔 적은 것이다.
  - 조각 전사로는 온전하다. 다만 고1 하 12 는 «십이 번»을 «CD번»으로 받아 적어, 사람이 들어 볼 곳이다.

### 7.5 갈래 2 든 값 — 고친 cost-report 의 셈

| 회차 | 합계 | 이 갈래가 산 것 |
|---|---:|---:|
| 중2 2026-1 | $1.595 | $1.595 |
| 중3 2025-1 | $1.452 | $1.452 |
| 중3 2025-2 | $1.295 | $1.295 |
| 중3 2026-1 | $1.322 | $1.322 |
| 중3 2026-2 | $1.363 | $1.363 |
| 고1 2025-1 | $1.769 | $1.507(원본 짜임 재기 $0.263 은 이미 있던 것) |
| **합** | **$8.796** | **$8.533** |

- 회차 상한 $2 · 갈래 상한 $10 안이다.
- 429 · insufficient_quota 는 한 번도 나지 않았다.
