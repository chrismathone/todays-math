# 듣기평가 연습 — 학생 신호 기록 · 분석 (D-166 · listen-signals)

2026-12-11 · 가지 `chrismathone/listen-signals`(연습 서버 5차 `cf823ba8c` 를 합친 위) · 원장님 지시(2026-12-11): 학원의 다른 앱처럼
학생이 듣기평가를 하는 동안 잴 수 있는 것을 모두 재고 분석할 수 있게(타자 속도 · 머뭇거림 · 평균 첫 반응 · 정답률 · 완료율 ·
오답 · 머뭇거림 · 수정 횟수 · 타자 속도를 합친 취약 낱말 순위). 그 앱에는 들어가지 않았고 코드도 보지 않았다 — 결과의 꼴만 맞췄다.

**한 것**: 기록(화면 쪽 기록기 · 훅) · 저장 꼴(계약 · 초안 표) · 계산(순수 함수) · 받는 길(연습 라우터의 학생 경로 표 두 줄 ·
교사 경로 표 세 줄 · 관문).
**안 한 것**: 화면(교사 리포트 · A4 · 학생 통계 — D-07 Wire 대기) · 학생 화면 파일에 꽂기(학생 화면 갈래 — §5 표) ·
🔴 **공유 DB 적용 없음**(초안 SQL 만 — 원장님 승인 · DB 먼저).

**2차(같은 날)**: 연습 서버 갈래의 경로 표 꼴(`0d3ae91d1` 학생 F9 · `df7305119` 교사)을 합쳐 신호 다섯 줄을 그 표로 옮겼다 —
따로 선 라우트 파일 다섯을 걷었다(§6). 원장님 답(§9)을 받아 원 기록을 지우지 않고 쌓는 쪽으로 색인을 맞추고 디스크 크기를
실측했다(§3.3 · §3.4).

---

## 1. 잴 것

시각은 모두 **화면을 연 때부터의 상대 ms**(`performance.now()` — 벽시계가 바뀌어도 흔들리지 않는다)이고, 꾸러미마다 서버가 받은
때와 화면이 보낸 벽시계 시각을 같이 둔다(§2). «사건»은 계약 `src/contracts/listeningPracticeSignals.contract.ts` 의 `type` 이다.
«이탈 제외»는 그 시간 구간이 화면 이탈(가려짐 · 창 초점 잃음)과 겹치면 **값에서 빼고 따로 센다**는 뜻이다(§4.2).

### 1.1 문항(연습 · 숙제 · 실전 공통)

| 잴 것 | 어디서(사건) | 단위 | 문턱 · 비고 |
|---|---|---|---|
| 음성 시작 · 끝 · 멈춤 · 다시 재생 | `play` · `end` · `pause{at}` · `resume{at}` · `stop{at}`(끝나기 전에 끊김) | 횟수 · ms | 끝까지 들음 = `end` |
| 늦게 시작(누름 → 소리) | `play.delay` | ms · 중앙값 | 자동 재생은 `auto: true` |
| 버퍼링 | `stall{ms}` | 횟수 · ms 합 | |
| 재생 실패 | `audioFail{code}` | 횟수 | 미디어 오류 코드 |
| 실제로 들은 시간 | `play` ~ `end`/`stop` 구간의 합 | ms | 판 전체 «실제 청취 시간» |
| 첫 반응 | 소리 끝(`end`) → 첫 `choose` | ms · 중앙값 | 소리 도중에 고르면 **음수 · `early`** 로 따로 센다 · 이탈 제외 |
| 고른 것 전부 | `choose{choice}` | 보기 · 시각 | |
| 답 바꾼 수 | 같은 걸음 안 `choose` 의 보기가 바뀐 수 | 회 | |
| 마지막 고름 → 확정 | 마지막 `choose` → `confirm` | ms · 중앙값 | 이탈 제외 |
| 처음 답 · 마지막 답 · 정답 | `confirm` + 세트의 정답 | | 정답은 **서버가 세트 판에서** 매긴다(화면 값 `confirm.ok` 는 세트를 못 읽을 때만) |

### 1.2 틀린 뒤 다시 듣기

| 잴 것 | 어디서 | 단위 | 비고 |
|---|---|---|---|
| 문장마다 다시 들은 수 · 끝까지 들음 · 끊음 | `play{s}` · `end{s}` · `stop{s}` | 회 | `s` = 문장 번호 |
| 해석 켬 · 끔 | `translation{on}` | 횟수 · 마지막 상태 | |
| 문장마다 머문 시간 | `sentence{s}`(커서가 그 문장으로) 사이, 없으면 문장 재생 사이 | ms | 이탈 구간은 뺀다(표시) |
| 문제로 돌아가기까지 | 다시 듣기 라운드 시작 → `back` | ms | |
| 둘째 답 · 그 반응 | 다음 `question` 걸음의 `choose` · `confirm` | ms | 반응의 기준은 `back`(소리 끝이 아니라 «문제로 돌아온 때») |

### 1.3 실전(19 · 20 묶음 포함)

| 잴 것 | 어디서 | 단위 | 비고 |
|---|---|---|---|
| 걸음 보임 → 음성 시작 | `shown` → `play` | ms | 걸음 = 서버 실전 상태의 `current`(묶음은 한 걸음) |
| 소리 끝 → 고름 | `end` → `choose{choice, item}` | ms | 묶음은 문항마다 따로(`item`) |
| 마감까지 남은 시간 | 소리 끝 + 10초(`EXAM_ANSWER_WINDOW_MS`) − 마지막 고름 | ms · 중앙값 | |
| 잠긴 다음 단추를 누름 | `locked{left}` | 회 · 남은 ms | |
| 저절로 넘어감(안 고름) | `next{by:"auto"}` | 회 | |
| 시간 끝 | `finish{timeUp}` | | |
| 묶음 안 푼 차례 | 묶음 걸음의 `choose.item` 차례 | | 거꾸로 풀었으면 `inOrder: false`(예: 20 → 19) |
| 못 푼 문항 | 본 걸음에서 고름이 없는 문항 | 회 | 안 본 걸음은 세지 않는다 |

### 1.4 받아쓰기(기본형 · 심화형)

| 잴 것 | 어디서 | 단위 | 문턱 · 비고 |
|---|---|---|---|
| 첫 키 반응 | 그 문장 소리 끝 → 첫 `key` | ms | 소리 도중이면 음수 · `early` · 이탈 제외 |
| 키 하나하나 | `key{s, slot, pos, ch, ok, want}` | | 칸 · 글자 · 맞음 · 간격 |
| 틀린 글자 | `key.ok=false` | 수 · 자리 · 무엇→무엇(예 `b→p`) | 바른 글자는 세트에서(없으면 `want`) |
| 수정(지움) | `erase{s, slot, pos}`(Backspace) | 회 | |
| 다시 재생 | 문장 `play{s}`(스페이스 · 단추) | 회 · 시각(문장 시작부터) | |
| 넘김 | `skip{s, via: enter/button}` | | 넘긴 빈칸의 낱말은 «못 씀» |
| Enter 한 번 누르고 멈춤 | `enter{s}` 뒤 넘김이 아닌 입력 | 회 | 두 번째 Enter 가 넘김 |
| 문장 걸린 시간 | `dictStart{s}` → `done{s}`/`skip{s}` | ms | 이탈 제외 |
| 타자 속도 | 맞은 글자 / 분 | 글자/분 | **머뭇거림 뺀 값**(net) · **넣은 값**(gross) 둘 · 글자 3개 미만이면 없음 |
| 머뭇거림 | 키 간격 > **1,500ms** | 수 · ms · 자리 | 다음 입력이 낱말 첫 글자면 «낱말 앞», 아니면 «낱말 안» · 그 낱말 |
| 낱말마다 | 위 값을 빈칸 → 낱말로 모음 | | 낱말 = 연결 부호(`'` `-` `:` …)로 이어진 빈칸들(§4.3) |

### 1.5 판 전체

| 잴 것 | 어디서 | 단위 | 비고 |
|---|---|---|---|
| 시작 · 끝 · 나감(멈춘 자리) | `open` · `leave{via}`의 걸음 · 번호 | | `exit` = 나가기 단추 · `pagehide` = 창 닫음 |
| 화면 이탈 | `hidden` → `visible` | 횟수 · ms 합 | |
| 창 초점 잃음 | `blur` → `focus` | 횟수 · ms 합 | |
| 기기 | `device{w, h, touch, kind}` | 폰 · 태블릿 · PC | 손가락 화면이고 짧은 변 < 600px 면 폰 |
| 입력 수단 | `input{via}` | 손가락 · 마우스 · 펜 · 키보드 · 화면 자판 | 처음 쓸 때 한 번씩 |
| 다시 열기 · 이어 하기 | `open{nav, resume}` | 회 | `nav=reload` = 새로 고침 |
| 망 실패 | `netFail{what, status}` | 회 | 연습 명령 · 신호 · 음원 |
| 실제 청취 시간 | §1.1 | ms | |
| 완료율 | 연 판 중 끝난 판 | % | |

---

## 2. 저장 꼴

**사건** — `{ type, t, …그 사건의 칸 }`. `t` 는 화면을 연 때부터의 상대 ms(0 ~ 7일). 사건 종류 31개는 계약의 판별 합집합이 지킨다.

**꾸러미**(`practiceSignalPacketSchema`, 엄격) — 걸음 하나(또는 그 조각)의 사건 묶음:

```
{ v: 1, packetId, session, seq, step, round, sentT, sentAt, events[1..2000] }
```

- `packetId` — 같은 꾸러미를 두 번 받으면 한 번(다시 보내기 · beacon 이 겹쳐도).
- `session` — 판 화면을 한 번 연 것(새로 고침하면 새 session · 새 `t` 원점). 세션끼리의 차례는 **서버가 받은 때**로 놓는다.
- `seq` — 세션 안 차례. 같은 `seq` 가 둘이면 먼저 받은 것만.
- `step` · `round` — 걸음(`page` · `listen` · `question` · `practice` · `dictation` · `exam`)과 그 번호. 문항 판에는 `exam` 이 없고,
  실전에는 `page` · `exam` 만 받는다.
- `sentT` · `sentAt` — 보낸 때(상대 ms · 벽시계). 계약이 `t` 가 줄지 않음 · `sentT ≥ 마지막 t` 를 지킨다.

**표** `english_listening_practice_signal` — 초안 `prisma/drafts/listening-practice-signal-table.sql`(🔴 미적용 · 연습 표 초안 뒤에 적용).

| 칸 | 뜻 |
|---|---|
| `id` · `student_id` · `owner_id` · `branch_id` | 판의 주인 · 원장 · 지점(판 표에서 옮겨 적음) |
| `run_id` / `exam_id` | 둘 중 정확히 하나(CHECK) |
| `set_id` · `item_id` · `set_version` | 그때의 세트 판(실전은 `item_id` 없음) |
| `run_revision` | 받은 때의 판 번호 — 판이 어디까지 갔을 때 온 꾸러미인가 |
| `packet_id` · `session_id` · `seq` · `step` · `round` | 꾸러미 머리 |
| `packet` jsonb · `bytes` | 꾸러미 전체 · 그 크기(1 ~ 61,440) |
| `sent_at` · `received_at` | 화면이 보낸 때 · 서버가 받은 때 |

- 같은 학생의 같은 `packet_id` 는 하나(UNIQUE · `ON CONFLICT DO NOTHING`).
- 🔴 **지우지 않는다**(원장님 2026-12-11 — «누적해서 계속 쌓아가야함»). 보관 기간 · 지움 작업은 없다.
- 색인: 꾸러미 중복 · 판 id · 실전 id 셋뿐(읽는 길에 없는 색인은 두지 않는다 — 쌓이기만 한다). 학생 · 기간 · 세트는 판 · 실전
  표에서 고른다 — 이 초안이 판 · 실전 표에 **(학생, 시작 시각)** 색인을 하나씩 더한다(§3.3).
- RLS · 권한은 판 표와 같다(켬 · PUBLIC/anon/authenticated 권한 걷음 — 앱 서버만).
- 🔴 **계산한 값은 저장하지 않는다** — 교사가 읽을 때마다 꾸러미에서 다시 계산한다. 문턱 · 무게를 고치면 지난 판도 새 값으로 나온다.

---

## 3. 크기 — 실측

### 3.1 사건 · 꾸러미 크기(UTF-8, 6일째의 9자리 시각으로 잼)

| 사건 | 바이트 |
|---|---|
| `key` 맞음 | 74 |
| `key` 틀림(`want` · 한글 자판 글자) | 88 |
| `erase` | 57 |
| `play`(delay · auto) | 61 |
| `choose`(묶음 `item`) | 88 |
| `device` | 75 |
| 꾸러미 머리 | 200 |

- **보통 문장 하나**(기본형 · 빈칸 셋 · 키 22 · 틀림 2) → 꾸러미 **1,814 B**.
- **최악 학생**(심화형 긴 문장 · 글자 1,200개 · 글자마다 틀림 → 지움 → 맞음 · 사건 3,601개) → 꾸러미 51개 · 가장 큰 것 **5,355 B**
  (나이 문턱 30초가 먼저 끊는다). 아주 빨리 쳐서 30초 안에 사건이 쌓이면 크기 문턱(48 KiB)이 끊는다 — 시험이 3,000 사건을
  쌓아 꾸러미마다 ≤ 48 KiB 임을 본다.
- 이 숫자는 `src/__tests__/unit/listeningPracticeSignalsRecorder.test.ts`(«최악 크기») 와 같은 꼴을 따로 돌려 잰 값이다.

### 3.2 상한과 그 까닭

| 상수(계약 한 곳) | 값 | 까닭 |
|---|---|---|
| `PRACTICE_SIGNAL_PACKET_MAX_BYTES` | 60 KiB | **받는 라우트의 본문 상한이 이 상수 하나다**(교훈 2026-10-21). 떠날 때의 `sendBeacon` 은 브라우저가 64 KiB 까지만 싣는다 — 그 아래 |
| `PRACTICE_SIGNAL_PACKET_SOFT_BYTES` | 48 KiB | 기록기가 걸음 끝을 안 기다리고 먼저 보내는 크기. 사건 하나(≤ 200 B) · 머리(≤ 320 B)를 더해도 상한 아래 |
| `PRACTICE_SIGNAL_MAX_EVENTS` | 2,000 | 가장 작은 사건으로도 바이트 상한 근처 — 사건 수로 서버를 묶는 둘째 줄 |
| `PRACTICE_SIGNAL_MAX_PACKETS` | 1,000 / 판 | 30초마다 하나씩 보내도 8시간 넘게. 정상 판은 수십 개 |
| `PRACTICE_SIGNAL_LATE_MS` | 5분 | 끝난 판의 마지막 꾸러미 · 떠날 때의 beacon |

시험: 상한 + 1 바이트 → 413, 상한 그대로 → 본문을 읽는다(400 = JSON 아님) · 한글은 글자 수가 아니라 바이트로 · `content-length` 만
큰 요청도 413(`listeningPracticeSignalsService.test.ts`).

### 3.3 쌓이는 양 — PGlite 실측(원 기록은 지우지 않는다)

`src/__tests__/unit/listeningPracticeSignalsStorage.test.ts` 가 잰다(`SIGNAL_SIZE_REPORT=1` 이면 찍는다). 보통 문항 판 하나를
화면 기록기로 만들어(듣기 → 틀림 → 문장 다시 듣기 넷 · 해석 · 둘째 답 → 기본형 받아쓰기 세 문장 · 키 66(틀림 6 · 지움 6) · 다시 재생 셋 →
화면 이탈 한 번 → 나가기) 판 여섯에 150벌을 쌓고 `pg_column_size` · `pg_table_size` · `pg_indexes_size` 로 쟀다.

| 보통 문항 판 하나 | 값 |
|---|---|
| 꾸러미 · 사건 | 8개 · 117개(떠날 때 beacon 이 같은 id 로 다시 보낸 7개는 서버가 한 번으로 친다) |
| 꾸러미 글(UTF-8) | 8,040 B — 341 · 249 · 308 · 663 · 269 · **3,348**(받아쓰기 30초치) · **2,575** · 287 |
| jsonb 칸(`pg_column_size`) | 5,299 B — 2 KB 를 넘는 두 꾸러미만 TOAST 가 눌렀다(나머지는 줄 안에 그대로) |
| 표(줄 · TOAST) | 8,410 B |
| 색인(넷 — 기본 키 · 꾸러미 중복 · 판 · 실전) | 1,147 B |
| **디스크 합** | **9,557 B ≈ 9.3 KiB** |

큰 꾸러미(48 KiB 가까이 · 키 1,400개)는 글 49,076 B → 디스크 7,558 B(6.5배 눌림).

쌓이는 양(위 실측 × 쓰임 가정): 학생 100명이 하루 10문항씩 20일 = 판 2만 개 ≈ **월 182 MiB · 해 2.2 GiB**(실전 꾸러미는
따로 — 실전 하나는 걸음마다 한두 꾸러미라 문항 판 몇 개 몫). 지우지 않으므로 이대로 쌓인다 — 운영 DB 의 디스크 몫을 리드가
본다(§10).

**(가) 오래 쌓여도 읽는 길이 색인을 타는가** — 같은 시험이 교사 읽기가 **실제로 보내는 질의 글**을 가로채 `EXPLAIN` 에 넣는다
(`enable_seqscan = off` · `ANALYZE` 뒤):

| 읽기 | 질의 | 타는 색인 |
|---|---|---|
| 학생 · 반 기간 | 판 · 실전 `student_id = ANY … AND started_at` 구간 | **새 (학생, 시작 시각)** 색인 — Index Cond 에 둘 다 |
| 학생 한 회차 | 판 `student_id … AND set_id` | 학생 색인((학생, 세트, 시작 시각) 또는 (학생, 시작 시각)) — 표 전체를 훑지 않는다 |
| 꾸러미 | `run_id = ANY …` · `exam_id = ANY …` | 판 · 실전 색인 |
| 받기의 꾸러미 수 | `count(*) WHERE run_id = …` | 판 색인 |

바꾼 것: 연습 표의 (학생, 세트, 시작 시각) 색인은 세트가 가운데 있어 «세트 없이 지난 30일»을 시작 시각으로 못 좁힌다 — 학생의
판이 쌓일수록 그 학생의 판을 다 훑는다. 그래서 신호 초안이 판 · 실전 표에 (학생, 시작 시각) 색인을 하나씩 더했다. 신호 표의
(학생, 받은 때) 색인은 읽는 길에 없어 뺐다.

### 3.4 오래된 기록을 길게 읽을 때 — 판마다 계산 결과 저장(설계만 · 짓지 않음)

지금은 교사가 읽을 때마다 꾸러미에서 다시 계산하고, 한 번에 읽는 양을 기간 상한(학생 92일 · 반 31일)으로 묶었다. 기간 화면이
«한 학기 · 한 해»를 읽게 되면 아래를 짓는다(원장님 — 기간 화면이 정해지면).

- 표 `english_listening_practice_signal_result`(가칭): `run_id` 또는 `exam_id`(하나) · `student_id` · `set_id` · `set_version` ·
  **`rules_version`** · `packets`(센 꾸러미 수) · `last_received_at` · `result` jsonb(`RunSignals` / `ExamSignals` 그대로) ·
  `computed_at`. 열쇠 = (판 · 실전 id, `rules_version`).
- `rules_version` — `constants.ts` 에 상수 하나(`SIGNAL_RULES_VERSION`)를 두고, 문턱 · 무게 · 계산 함수를 고칠 때 올린다. 판이 다르면
  그 결과는 버리고 다시 계산한다(원 기록이 그대로 있으므로 언제든 다시 낸다 — 원 기록이 정본, 결과는 캐시).
- **끝난 지 5분이 지난 판만** 저장한다 — 그 뒤로는 꾸러미를 받지 않으므로(`SIGNAL_CLOSED`) 결과가 바뀌지 않는다. 덜 끝난 판은
  늘 다시 계산. 꾸러미 수 · 마지막 받은 때가 저장 때와 다르면 버린다(이중 안전).
- 읽기: 기간의 판 목록(§3.3 색인) → 결과가 있으면 그것, 없으면 계산하고 저장(읽으며 채움). 규칙을 올린 날에는 첫 읽기가
  느리다 — 필요하면 밤 작업으로 미리 채운다.
- 학생 요약 · 취약 낱말 · 유형은 결과들에서 바로 낸다(지금과 같은 `summary.ts`) — 저장하지 않는다.
- 세트 정답 고침(연습 갈래 B6 — 정답만 고친 판의 «한 번에 맞힘» 다시 판정)을 신호의 맞음에도 들이게 되면 열쇠에 세트의
  지금 판을 더한다(지금 신호는 판을 연 때의 세트 판으로 맞음을 매긴다 — §4.5).

---

## 4. 계산 정의

`src/lib/english/listening/practice/signals/` — 모두 순수 함수 · 규칙의 수는 `constants.ts` 한 곳.

| 파일 | 하는 일 |
|---|---|
| `timeline.ts` | 꾸러미 → 세션(중복 `seq` 걷기 · 사건 차례 · 이탈 구간) · `measure`(이탈과 겹치면 제외) · 중앙값 |
| `words.ts` | 받아쓰기 지면(빈칸) → 낱말 지도 |
| `dictationSignals.ts` | 받아쓰기 한 문장 · 낱말마다 |
| `runSignals.ts` | 문항 판 하나(듣기 · 문제 · 다시 듣기 · 받아쓰기 · 화면) |
| `examSignals.ts` | 실전 하나(걸음마다 · 묶음 차례) |
| `pageSignals.ts` | 화면 · 음성 |
| `summary.ts` | 학생 기간 지표 · 취약 낱말(학생 · 반) · 취약 유형 |

### 4.1 머뭇거림 문턱 1,500ms

키 간격(앞 입력 → 이 입력)이 **1,500ms 를 넘으면** 머뭇거림이다. 처음 값은 브리프의 값이다. 손으로 치는 학생의 평소 키 간격은
수백 ms 라 1.5초는 평소의 몇 배다 · 글쓰기 과정의 키 기록 연구들은 «쉼» 문턱을 대개 1 ~ 2초로 잡는다 — 🔴 **문헌을 대조하지는 않았다.**
학생 기록이 쌓이면 키 간격 분포(학생마다의 중앙값의 몇 배 같은 적응 문턱)로 다시 정할 것을 권한다(§9 ②). 상수 하나라 바꾸면
지난 판도 새 문턱으로 다시 나온다.

- 간격 사이에 **다시 재생**이 있으면 «다시 들음»이라 머뭇거림 · 속도에서 뺀다(다시 재생은 따로 센다).
- 머뭇거림 자리: 다음 입력이 낱말의 첫 칸 첫 글자면 «낱말 앞»(낱말을 떠올리기), 아니면 «낱말 안»(철자).
- 속도: 앞 간격이 든 맞은 글자만 센다(문장 첫 글자는 원점). «뺀 값» = 문턱 넘는 간격을 빼고 · «넣은 값» = 넣고.
  낱말의 속도는 «낱말 안» 간격만(낱말 사이 넘어가기는 뺀다).

### 4.2 화면 이탈은 빼고 표시한다

이탈 = 가려짐(`hidden` → `visible`) ∪ 창 초점 잃음(`blur` → `focus`). 닫힘 사건이 없으면 그 세션의 마지막 사건까지.
**시간 값(반응 · 확정 · 문장 시간 · 키 간격)이 이탈 구간과 겹치면 그 값을 통째로 뺀다**(이탈 시간만 빼고 남기지 않는다 — 다른 일을
하다 온 학생의 반응은 반응이 아니다). 뺀 수는 `excluded` · `excludedGaps` 로 따로 준다.

### 4.3 취약 낱말 순위 — 무게와 예

한 번 나온 낱말(학생이 그 빈칸을 친 한 번)의 값 = Σ 무게 × 성분(각 0 ~ 1):

| 성분 | 무게 | 정의 | 까닭 |
|---|---|---|---|
| 오답 | 0.40 | 틀린 글자 / 글자 수 · **넘긴 낱말은 1** | 소리를 글자로 못 옮긴 가장 곧은 증거 |
| 머뭇거림 | 0.25 | 낱말 앞 · 안의 머뭇거림 ms / (1.5초 × 4) | 떠올리기 어려웠다 |
| 수정 | 0.15 | 지움 / 글자 수 | 이 화면은 틀린 글자를 지울 때 Backspace 를 쓰므로 오답과 겹친다 → 가볍게 |
| 느림 | 0.20 | 1 − (낱말 속도 / **그 학생** 받아쓰기 속도 중앙값) | 기기 · 자판 솜씨에 흔들려 학생 자신과만 견준다 |

낱말의 차례 값 = 나온 번마다의 값의 합 / (나온 수 + 1). «+1» 은 값 0 인 가짜 한 번이다 — 한 번 크게 틀린 낱말보다 여러 번 틀린
낱말이 앞에 선다.

예) 학생 속도 중앙값 400 글자/분. `backpack`(8글자)을 한 번 — 틀림 1 · 지움 1 · 머뭇거림 3.9초 · 낱말 속도 300.
오답 0.4 × 1/8 = 0.050 · 머뭇거림 0.25 × 3.9/6 = 0.163 · 수정 0.15 × 1/8 = 0.019 · 느림 0.2 × (1 − 300/400) = 0.050 → **0.281**,
차례 값 0.281 / 2 = **0.141**. 넘긴 `yesterday` 한 번 = 0.4 / 2 = **0.200**(앞에 선다). 세 번 나와 매번 0.4 인 낱말 = 1.2 / 4 = **0.300**
> 한 번 0.5 인 낱말 = 0.25.

반: 학생마다의 차례 값을 «+1» 과 함께 평균 — 한 학생이 많이 친 낱말이 반 전체를 덮지 않는다. 몇 명이 그 낱말에서 걸렸는지(`struggled`)를 같이 준다.

### 4.4 🔴 점수가 아니다(23번 문서)

성취 리포트 결정(23번 §2 · §7 — 단일 «성취 지수»를 만들지 않는다)을 따른다. 취약 낱말의 값은 **«무엇을 다시 할지 고르는 차례»** 일 뿐이라
**응답에서 그 값(`priority`)을 걷었다** — 교사 읽기 라우트는 차례(`rank`)와 근거(틀림 · 머뭇거림 · 지움 · 속도 · 만난 수)만 준다.
학생 요약에도 «종합 점수» 칸은 없다(시험이 응답에 `priority` 가 없음을 본다). 🔴 **교사만 본다** — 학생 화면에는 취약 낱말이 없다
(원장님 §9 ③). 학생 경로 표의 신호 줄은 받기(POST) 둘뿐이라 학생이 지표를 읽는 길이 없다.

### 4.5 취약 유형 · 첫 답

유형(문항 유형)마다 첫 답 정답률 · 첫 반응 중앙값 · 다시 들은 수. **첫 답 = 판(문항 판 · 실전 문항) 하나의 처음 확정한 답**이다 —
A4 학생 리포트의 «한 번에 맞힘»(같은 문항을 처음 푼 판)과 세는 단위가 달라 숫자가 다를 수 있다. 정렬: 첫 답 정답률 낮은 차례 ·
같으면 반응이 긴 차례. 맞음은 **판을 연 때의 세트 판**(`set_version`)의 정답으로 매긴다 — 연습 갈래의 «정답만 고친 판» 다시
판정(`0d3ae91d1` B6)은 신호에 들이지 않았다(들일지는 리드 — §3.4 끝).

### 4.6 시간 값은 중앙값 + 표본 수

시간 값은 모두 `{ median, n }` 이다(평균은 한 번 자리를 비운 값에 끌려간다). `n` 이 작으면 화면이 «표본 적음»을 말할 수 있게.

---

## 5. 꽂을 자리(학생 화면 갈래에)

새 파일 둘 — 🔴 학생 화면 파일은 고치지 않았다.

- `src/components/learn/english-listening/practice/signalRecorder.ts` — 순수 기록기(모으기 · 걸음 끝 보내기 · 크기 · 나이 · 한 번 다시 · beacon).
- `src/components/learn/english-listening/practice/usePracticeSignals.ts` — 훅. `usePracticeSignals({ kind: "run" | "exam", id, resume })`
  → `{ begin(step, round), record(event), flush(), exit() }`. 화면 열기 · 기기 · 입력 수단 · 이탈 · 초점 · 떠남은 **훅이 스스로** 적는다.
  영어 울타리 때문에 계약만 import 한다.

보내는 때: 걸음이 바뀔 때 · 48 KiB · 가장 오래된 사건이 30초(다음 사건을 적을 때 봄 — 타이머 없음) · 화면이 가려질 때 · 떠날 때(beacon).
🔴 키 하나마다 네트워크 없음. 실패하면 같은 `packetId` 로 2초 뒤 한 번, 또 실패하면 버리고 다음 꾸러미에 `netFail{what:"signal"}`.
4xx 는 다시 안 보낸다. 떠날 때는 `leave` 가 든 마지막 꾸러미를 먼저(브라우저의 64 KiB 몫이 모자라도 멈춘 자리는 남게).

| 사건 | 부품 · 콜백(listen-ui-s `8b6f12b54` 기준) | 적을 것 |
|---|---|---|
| (훅 붙이기) | `PracticeItemFlow`(판 id) · `PracticeExam`(실전 id) | `usePracticeSignals({kind, id, resume})` — `resume` = 이미 시작한 판을 이어 열었나 |
| `leave{exit}` | `PracticeItemFlow.exit()` · 실전 나가기 | `signals.exit()` |
| 걸음 | 판 `phase` 가 바뀔 때 | `begin("listen",1)` · `begin("question",n)` · `begin("practice",n)` · `begin("dictation",n)` |
| `play` · `end` · `stop` · `audioFail` · `stall` | `segmentPlayer.play()` 의 시작 · `done`(true = 끝 · false = 끊김) · 거절 | 재생기에 관찰 콜백을 하나 열어 부르는 쪽(`listen` · `playSentence` · `PracticeDictation.play` · `PracticeExam.playClip`)이 `s` 를 붙여 적는다. `delay` = 요청 → 첫 `playing` · `stall` = `waiting` → `playing` |
| `netFail{event}` | `PracticeItemFlow.send` · `PracticeExam.send` 실패 | `status`(망 끊김 0) |
| `choose` | 보기 고르기 | `{choice}` · 실전 묶음은 `{choice, item}` |
| `confirm` | `PracticeItemFlow.confirm()` | `{choice}` |
| `sentence` | `PracticeItemFlow.move(to)` | `{s: to}` |
| `translation` | 해석 켜고 끄기 | `{on}` |
| `back` | `PracticeItemFlow.backToQuestion()` | |
| `dictStart` | `PracticeDictation` 의 `cur` 가 바뀌는 효과 | `{s: cur, form}` |
| `key` | `PracticeDictation.letter(ch)` 의 두 갈래 | `{s, slot, pos: filled[slot] ?? 0, ch, ok, want: 틀리면 expected}` |
| `erase` | `onKeyDown` Backspace | `{s, slot, pos}` |
| `enter` | `onKeyDown` Enter(아직 `armed` 아님) | `{s}` |
| `skip` | `skip()` | `{s, via}` — Enter 두 번이면 `enter`, 단추면 `button`(부르는 쪽이 알려 줘야 한다) |
| `done` | `advance()`(넘김이 아닌 채움) | `{s}` |
| `shown` · `next` · `locked` | `PracticeExam` 걸음 보임 · `next()`(student) · `autoNext`(auto) · 잠긴 다음을 누름 | `begin("exam", 걸음)` 먼저 · `locked{left}` = 잠김이 풀리기까지 남은 ms |
| `finish` | 실전 끝(`finishExam`) | `{timeUp}` |

폰 자판의 글자는 `onChange` 로 들어와 `letter()` 를 지나므로 `key` 는 한 자리에서 적으면 된다.

---

## 6. 받는 길 · 관문

| 경로 | 누가 | 하는 일 |
|---|---|---|
| `POST /api/english/learn/listening/practice/runs/{runId}/signals` | 학생(첫 비밀번호 바꾼 · 영어듣기 메뉴) | 문항 판 꾸러미 |
| `POST /api/english/learn/listening/practice/exams/{examId}/signals` | 〃 | 실전 꾸러미 |
| `GET /api/english/listening/practice/students/{studentId}/signals?from&to` | 교사(영어듣기 · 읽기) | 학생 기간 지표 |
| `GET /api/english/listening/practice/students/{studentId}/sets/{setId}/signals` | 〃 | 학생 한 회차 — 판마다 · 실전마다 자세히 |
| `GET /api/english/listening/practice/classes/{classId}/signals?from&to` | 〃 | 반 — 학생마다 · 반 취약 낱말 · 취약 유형 |

- 받기: **판 주인만**(남의 판 · 없는 판 404 — 아무것도 안 넣는다) · 끝난 판(실전은 시간으로 끝난 것도)은 5분까지(넘으면 409 `SIGNAL_CLOSED`) ·
  같은 꾸러미는 `{stored:false, duplicate:true}` · 판마다 1,000개(409 `SIGNAL_FULL`) · 걸음이 판 종류와 안 맞으면 400 ·
  다른 사이트 요청 403 · 서비스 스위치(`ENGLISH_LISTENING_ENABLED`) 꺼지면 404 · 표가 없으면 503. beacon 의 글 형(`text/plain`)도 JSON 으로 읽는다.
- 교사 읽기: 연습 교사 라우트와 같은 범위(`PracticeAccess.teacher` · 반은 `studentsInClassWhere` ∩ `accessibleStudentsWhere`) — 범위 밖은 404.
- 🔴 **따로 선 라우트 파일이 없다**(2차). 다섯 줄은 연습 라우터의 경로 표에 있다 — 학생 `PRACTICE_STUDENT_ROUTES` 에 받기 둘 ·
  교사 `PRACTICE_TEACHER_ROUTES` 에 읽기 셋(`src/lib/english/listening/practice/http.ts`). 줄은 `deps.signals`(=
  `signals/http.ts` 의 `signalHandler`)로 «신호 경로 하나 + 부른 사람»을 넘기고, 손잡이가 없으면 503 이다. 운영 손잡이는
  연습 운영 연결(`practice/runtime.server.ts`)이 신호 운영 연결을 부를 때 늦게 불러 단다(두 파일이 서로를 부르는 고리를 피함).
  본문(상한 60 KiB) · 쿼리 · 권한은 신호 쪽이 본다.
- 관문: 학생 `src/lib/studentRouteAccess.ts`(정확한 경로 둘 · POST 만) · 교사 `src/lib/accountRouteAccess.ts` 의 표
  `LISTENING_PRACTICE_TEACHER_RULES`(GET 셋) · 메뉴 정책은 `/api/english/learn/listening` 아래라 이미 덮는다.
  **손 목록은 없다** — `listeningPracticeRouteAccess.test.ts` 의 전수 시험이 라우트 파일을 파일 시스템에서 세어 두 경로 표를
  펴고 관문에 묻는다(빠진 줄) · 관문이 연 줄이 표에 다 있는지 본다(남는 줄). 학생 받기 한 줄 · 교사 읽기 한 줄을 관문에서
  바꿔 보니 두 쪽 다 울었다(변이 — 되돌림).

---

## 7. 합칠 때 할 일

1. **DB 먼저 · 코드 나중** — `prisma/drafts/listening-practice-tables.sql` 다음에 `listening-practice-signal-table.sql`(신호 표 +
   판 · 실전 표의 (학생, 시작 시각) 색인 둘). 적용할 때 `schema.prisma` · 마이그레이션 파일을 만든다(지금은 초안뿐 — 연습 표와
   같은 방식). 표가 없는 동안 받기 · 읽기는 503 이고, 화면 기록기는 503 을 «다시 보내기 한 번 → 버림»으로 넘긴다(학생 화면은
   멈추지 않는다). 🔴 지움 작업은 만들지 않는다(원장님 — 쌓는다).
2. **세트 목록 배선** — `signals/runtime.server.ts` 는 연습 런타임과 같은 `unavailablePracticeCatalog` 를 쓴다. 연습 쪽에 운영
   세트 목록이 서면 같이 바꾼다. 그 전에는 판이 생기지 않아 읽을 것이 없고(빈 요약 200), 판이 있는데 세트를 못 읽으면 교사 읽기가
   503 이다(연습 교사 라우트와 같다). 받기는 세트를 읽지 않는다. 세트 판이 목록에서 빠진 경우(`setAtVersion` 이 null)에만 정답 ·
   낱말 지도 · 유형 없이 계산한다 — 맞음은 화면 값 `confirm.ok` 로만.
3. **연습 갈래의 파일에 더한 줄**(2차 — 리드 지시로 경로 표 꼴을 따랐다): `practice/http.ts` 의 `PracticeHttpDeps.signals` ·
   `PracticeSignalRoute` · `PracticeSignalHandler` · `toSignals` · 학생 표 두 줄 · 교사 표 세 줄 · 두 갈래의 `signals: deps.signals`,
   `practice/runtime.server.ts` 의 `practiceHttpDeps.signals`, `accountRouteAccess.ts` 의 `LISTENING_PRACTICE_TEACHER_RULES` 세 줄,
   `studentRouteAccess.ts` 의 허용 두 줄 · `studentRouteAccess.test.ts` 의 학생 능력 목록 두 줄(앱 전체 목록 — 늘면 리뷰에 보이라는
   목록이라 남겼다). 연습 갈래가 이 파일들을 또 고치면 신호 줄을 같이 남긴다. catch-all 라우트 파일 둘은 고치지 않았다.
4. **학생 화면에 꽂기** — §5 표. 재생기 관찰 콜백은 `segmentPlayer.ts` 에 열어야 한다(학생 화면 갈래 몫). 받는 주소는 그대로다.
5. **기간 화면이 «한 학기 · 한 해»를 읽게 되면** §3.4 의 판마다 결과 저장을 짓는다.

---

## 8. 시험 · 검사

| 시험 | 수 | 무엇 |
|---|---|---|
| `listeningPracticeSignalsCompute.test.ts` | 20 | 손으로 만든 사건 차례 — 반응 · 답 바꿈 · 확정 · 실제 청취 · 이른 고름(음수) · 이탈 제외 · 다시 듣기 머문 시간 · 낱말 지도 · 받아쓰기(키 · 틀림 `b→p` · 지움 · 머뭇거림 앞/안 · 속도 둘 · 낱말) · 문턱 바꾸기 · 넘김 · Enter 멈춤 · 세션 · 실전 묶음 차례 · 차례 값 · 반 · 유형 |
| `listeningPracticeSignalsRecorder.test.ts` | 11 | 키 200번에 네트워크 0 · 걸음 끝 한 번 · 크기 · 나이 · 한 번 다시(같은 id) · 4xx · beacon 차례 · 최악 크기 |
| `listeningPracticeSignalsService.test.ts` | 14 | PGlite(초안 둘 적용 · Prisma 6 형 흉내) — 주인만 · 중복 · 5분 · 꾸러미 수 · 걸음 · 실전 · 교사 범위 · 기간 · `priority` 없음 · 본문 상한 = 계약 상수 · **연습 라우터의 신호 다섯 줄이 손잡이에 무엇을 넘기나 · 손잡이 없으면 503** |
| `listeningPracticeSignalsStorage.test.ts` | 5 | 교사 읽기의 실제 질의를 `EXPLAIN` — 색인을 타나 · 신호 표 색인 목록 · 보통 판의 디스크 크기 · 큰 꾸러미 TOAST(§3.3) |
| `listeningPracticeRouteAccess.test.ts`(연습 갈래 — 전수) | 8 | 신호 다섯 줄이 경로 표에서 펴져 관문 · 메뉴 관문을 지난다 · 남는 줄 없음 |

신호 시험의 관문 손 목록(`listeningPracticeSignalsRouteAccess.test.ts`)은 걷었다 — 전수 시험이 대신한다.

관련 시험만(`--maxWorkers=2`): 신호 넷 + 연습 시험 전부 + `studentRouteAccess` · `proxyStudentGate` · `accountRouteAccess` ·
`englishFence` · `errorLogRouteCoverage` · `withErrorLog` · `exportPerMenu` — 27파일 447개 통과. `npm run type-check` 통과 ·
바꾼 파일 eslint 경고 0. 전체 시험은 돌리지 않았다.

---

## 9. 원장님께 여쭌 것 · 답(2026-12-11 — 리드가 여쭘)

| | 여쭌 것 | 원장님 답 | 반영 |
|---|---|---|---|
| ① | 화면(교사 리포트 · A4 · 학생 통계) | — | D-07 Wire 때. 뒷단(§6)은 섰다 |
| ② | 머뭇거림 문턱 1.5초 | **그대로 시작** | `constants.ts` `HESITATION_MS` 그대로 · 주석에 확인 |
| ③ | 학생에게 보일까 | **교사만 — 학생 화면에는 없다** | 학생 경로 표에는 받기 둘뿐(§4.4) · 교사 관문 표에 주석 |
| ④ | 원 기록 보관 | 🔴 **지우지 않는다** — «누적해서 계속 쌓아가야함. db를 활용해서. 그래야 학원 데이터가 쌓이지» | 지움 작업 없음 · (가) 색인 — 기간 읽기용 (학생, 시작 시각) 색인 둘을 더하고 안 쓰는 색인 하나를 뺐다 · EXPLAIN 으로 확인 · (나) 디스크 실측 9.3 KiB / 판(§3.3) · (다) 판마다 결과 저장은 설계만(§3.4) |
| ⑤ | 취약 낱말 무게 | **그대로 시작** | `WEAK_WORD_WEIGHTS` 그대로 |
| ⑥ | 교사 읽기 기간 | «기간 설정을 더 디테일하게 생각해 봐야» — 화면 Wire 때 | 기본 30일 · 학생 92일 · 반 31일은 **임시** — `constants.ts` 세 줄에 표시 |

답이 바뀌면 고칠 곳은 상수 한 곳(`src/lib/english/listening/practice/signals/constants.ts`)이다 — 지표를 저장하지 않으므로 지난
판도 새 값으로 다시 나온다.

## 10. 한계

- 실제 학생 기록이 없다 — 문턱 · 무게는 손으로 만든 차례에서, 디스크 크기는 기록기로 만든 «보통 판» 하나를 PGlite 에 쌓아
  쟀다(운영 Postgres 와 같은 저장 꼴이지만 실제 학생의 판은 더 길거나 짧다).
- 지우지 않으므로 디스크가 늘기만 한다 — 학생 100명 · 하루 10문항이면 해 2.2 GiB 남짓(§3.3). 운영 DB 의 디스크 몫은 리드가 본다.
- 실제 청취 시간 · 늦게 시작 · 버퍼링은 화면이 재생기 관찰 콜백을 꽂아야 생긴다(§5).
- 떠날 때 beacon 은 브라우저가 거절할 수 있다(합계 64 KiB) — 마지막 꾸러미를 먼저 보내지만 앞 꾸러미가 빠질 수 있다.
  폰은 가려질 때 먼저 보내 둔다.
- 화면 쪽 `t` 는 늘 앞으로만 가게 눌러 둔다 — 시계가 뒤로 가면 그 사건은 앞 사건과 같은 시각이 된다.
