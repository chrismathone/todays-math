# textbook-engine-t2 — 교과서 엔진 1단계 T2: 중1 문자 · 일차식 · 방정식

> 먼저 읽을 것: `CLAUDE.md` 절대 규칙 · `docs/planning/28-textbook-engine.md`(SSOT) ·
> `docs/planning/tracks/reports/textbook-engine-census.md`(0단계 — 특히 §3 후보 표 · §5 의 T1 · 완료 기준) ·
> `.claude/skills/middle-gen/SKILL.md` · `docs/planning/07-coding-convention.md` D-164(문제 지면 표기) ·
> `docs/planning/18-qa-playbook.md` · `20-lessons-learned.md` 의 2026-08-23(«사다리가 오르나») · 2026-08-24(«값이 맞으면 시험이 다 초록이다») · 2026-10-03(«엔진과 같다»와 «같은 문제다»).
> 기계 부하: vitest 는 관련 시험만 `--maxWorkers=3`(커밋 전 관련 묶음 한 번) · 운영 빌드 금지 · 브라우저는 한 번에 하나.

## 범위

0단계 보고서의 **T2 중1 문자 · 일차식 · 방정식** — ⓑ 후보 500행 · 43묶음(보고서 §5 착수점: 계수 벡터 · 대입 · 지정 해 역산을 공용화).
묶음과 행은 `docs/planning/tracks/reports/textbook-engine-census/` 의 데이터에서 읽는다. 교과서 원문은 저장소 밖 `/Volumes/새 볼륨/today-backups/textbook-mid-rows.jsonl`.

## 할 일

1. 묶음마다 **기존 유형의 확장인가, 새 유형 키인가**를 정한다(같은 계산 골격이면 확장 — 유형 키를 함부로 늘리지 않는다). 결정과 까닭을 표로.
2. 중등 엔진(`src/lib/middle/`)에 짓는다 — **TDD**(RED → GREEN):
   - 씨앗이 같으면 결과가 같다 · 씨앗마다 숫자 · 부호 · 분모 · 소문항이 바뀐다.
   - 정답은 생성기와 **다른 길**로 다시 계산하는 시험(유리수 정확 계산 — 부동소수 금지).
   - 0 나누기 · 약분 · 대분수/가분수 · 음수 표기 · 소문항 순서를 지킨다. 답이 지나치게 크거나 흉한 수가 나오지 않게 범위를 둔다.
   - 지면 글은 기존 엔진 문항의 꼴과 D-164 를 따른다. **교과서 문장을 옮기지 않는다**(유형만 본다).
   - 난이도(easy/mid/hard)는 유형 속성 — 보고서의 난이도를 기본으로, 실제 생성물을 보고 고친다.
3. 기존 유형 등록 · 커버리지 도구(`scripts/middle/gen-cli.ts` · `type-census.ts`)에 새 유형이 보이게 한다.
4. **대체 원장**(데이터, 저장소 안): 교과서 문항 id → 대체 유형 키(확장이면 기존 키). 그 유형의 생성물이 그 교과서 문항의 «유사 유형»인지 묶음마다 견본으로 확인한 근거. 확인 못 한 행은 원장에 넣지 않는다.
5. 견본 지면: 새 · 확장 유형마다 씨앗 셋으로 HTML 미리보기(저장소 밖 `/Volumes/새 볼륨/today-backups/textbook-engine-t2-preview/`) — KaTeX 오류 0 · 가로 넘침 0 을 재서 보고서에.
6. 보고서 `docs/planning/tracks/reports/textbook-engine-t2.md`: 묶음별 결정 · 새/확장 유형 목록 · 시험 · 견본 수치 · 원장 행 수 · 못 한 것.

## 지킬 것

- 🔴 **DB · 운영 쓰기 없음 · 적재 · 잠금 없음**(2단계는 리드가 드라이런 뒤 원장님 확인으로 한다).
- 🔴 유료 API 호출 없음.
- 기존 유형의 생성 결과를 바꾸지 않는다(기존 키의 같은 씨앗은 같은 문항 — 이미 적재된 엔진 문항과 어긋나면 안 된다). 확장이 기존 출력을 바꿔야 하면 새 키로 짓는다.
- 지면 꼴이 기존 엔진 문항과 달라지는 유형이 생기면 짓지 말고 보고서에 «시안 필요»로 남긴다(절대 규칙 1).
- 가지 `phase/textbook-engine-t2` 에 뜻 단위로 커밋. main 에 밀지 않는다 · push 하지 않는다 · `._*` 를 올리지 않는다.
- 범위가 커서 한 번에 다 못 하면 묶음 크기순으로 하고, 한 것과 남은 것을 보고서에 정확히 가른다.


## T1 에서 배운 것 — 처음부터 이렇게 한다

- 🔴 **출처**: 새 유형은 RPM 교재 출처로 등록하지 않는다. T1 과 같은 교과서 엔진 전용 출처(`textbook-20261125` 또는 새 판 이름)와 **승인 목록**(`docs/planning/tracks/reports/textbook-engine-t2/approved-types.json` — T1 의 꼴 그대로)을 쓴다. `middleTypeCoverage` · `bankDecideMiddleLoader` 시험이 승인 목록을 읽는다 — T1 목록과 같이 읽히게 넓힌다(T1 키를 지우지 않는다).
- 기존 키(T1 30유형 포함)의 같은 씨앗 출력 불변 — 동결 해시를 다시 잰다.
- T1 의 공용 식 나무(`src/lib/middle/textbookArithmetic.ts`)를 재사용 · 확장한다(문자식 · 계수 벡터를 거기에 얹거나 옆 모듈로).
- 대체 원장(`replacement-ledger.jsonl`)은 T1 과 같은 칸 — 행마다 `id` · `problemCode` · `typeKey` · 근거 · 견본 씨앗. 리드가 이 원장으로 바로 적재 · 잠금을 한다(T1 은 2026-11-29 에 그렇게 했다 — 169문항 적재 · 468행 잠금).
- 보류 행은 `deferred.jsonl` 에 까닭과 함께.
- 커밋 전 관련 시험: `src/__tests__/unit/` 의 middle* · bankDecideMiddleLoader · middleTypeCoverage (`--maxWorkers=3`).
