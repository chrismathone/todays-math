# External listening material retirement

On 2026-10-06 the external assessment library was removed from the active service and the audited local work folders. Three separately authored sets containing nine questions were preserved byte-for-byte at their existing revisions.

Before disposal, all 193 sources and 3,699 questions were processed into [abstract production patterns](../../src/lib/english/listening/creation/assessment-patterns.json). The [production guide](PATTERN-GUIDE.md) explains six grade blueprints, observed and inferred evidence, question formats, generic topic domains, distractor construction and the limits of timing and difficulty proxies. Official question evidence and previous audio-only reconstructions are counted separately. These are persistent generation references; no model weights were trained.

Verified live disposal removed 193 sets, 213 media records, 386 DB transcripts, 853 Storage reference rows and 1,423 related audit rows. All 1,029 reviewed private Storage objects were absent on readback. All 386 provider transcript responses contained deletion tombstones with no original text, words, utterances, translations or summaries. The three retained authored documents and their revisions matched the pre-retirement checksums.

The reviewed local plan removed 13,030 untracked source and verification files totaling 7,829,015,106 bytes. Every planned file was absent afterward. Public pretrained models, their configuration files, virtual environments and separately authored/TTS samples were protected. Obsolete source-based seek tooling, copied dialogue test fixtures, bundled external catalogs and historical source reports were removed from the current checkout. Another 157 source-based files were removed from the active SRS checkout; its unrelated work and two original maintenance edits were preserved in a source-free patch.

The bank lists owned material, and shared provenance checks block retired external material before pagination, composition, publication, student access and media authorization. Normal uploads default to original material. External catalog links and the normal-bank ASR panel were removed. The canceled feedback feature has no live table or current application implementation.

Retained verification receipts contain aggregate counts only. Private corpus packets, source coverage receipts, scoped deletion manifests and temporary source inspection files are disposable inputs and are removed after verification. Source-dependent reproduction is deliberately unavailable afterward; the aggregate loader, deterministic blueprint builder and synthetic tests operate independently of original material.

This records removal from the current service and audited work folders. Git history and service-managed backup retention are outside this disposal operation.

## 2026-12-10 — D-166: 범위를 좁혀 다시 들인다

원장님 결정(D-166, 2026-12-10)에 따라, 오늘의 영어 «듣기평가 연습»에 쓸 원본을 다시 들인다. 범위는 **2025 · 2026 중1 ~ 고3 전국 영어듣기능력평가(봄 · 가을 24회차)** 뿐이다.

위의 정리(10-06)는 지우지 않는다. 그때 지운 것은 지운 채로 둔다. 그때 지운 까닭은 기록에 없다.

다시 들이는 원본은 두 조건을 모두 채울 때만 은행 · 시험지 구성 · 발행 · 학생 접근 · 음원 권한을 지난다.

- 문서 안에 승인 기록(결정 D-166 · 2026-12-10 · 범위 `national_listening:2025-2026:middle1-high3`)이 있다.
- 출처 칸이 그 범위에 맞는다.

🔴 승인 기록은 **등록 화면이 붙이는 범위 표지이지 인가 절차가 아니다.** 누가 들였는지 · 권리를 확인했는지는 말하지 않는다. 그래서 들이는 길은 서버 스위치 하나로 따로 닫아 둔다.

- `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 열린다. 값이 없거나 다른 값이면 꺼짐이다.
- 꺼져 있으면 등록 화면에 «전국 영어듣기능력평가» 선택지가 없다. 서버도 전국 원본 세트의 만들기 · 고치기 · 발행을 403 으로 거절한다(`src/lib/english/listening/nationalImport.ts` · `runtime/sets.ts`).
- 원장님이 원본의 권리 · 이용 범위를 확인하신 뒤에 켠다. main 에 합쳐져 있어도 켜기 전에는 아무도 들이지 못한다.

그 밖의 것은 지금처럼 막힌다(`src/lib/english/listening/externalSourcePolicy.ts` · `availableListeningDocument`).

- 10-06 에 지운 옛 출처 ID(`ebs-middle-…` · `ebsi-high-…`)
- 모의고사
- EBS 표기
- 승인 기록이 없는 외부 자료

원본 파일은 저장소 밖(`/Users/bagsoseon/todays-math-data/listening-originals/`)에 있다. 운영 DB 에 들이는 일은 리드가 원장님께 여쭌 뒤에 한다. 기록: `docs/planning/tracks/reports/listening-practice-20261210/core.md`.
