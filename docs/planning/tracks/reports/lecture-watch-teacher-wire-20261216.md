# 강의 시청 증빙 · 교사 화면 Wire 5안

2026-12-16 · D-07 Wire 검토 · 개발 화면 목록의 **강의 시청 증빙 · 교사 화면 Wire**

## 교사의 물음

1. 어제 진도 차시 강의를 누가 안 봤나? 기록 없음, 옛 기록만 있음, 교체 전 완료를 구별하고 싶다. **C · E**
2. 기한 안에 끝까지 본 학생은 누구인가? 다음 수업일과 자정 경계도 납득할 수 있어야 한다. **C · D**
3. 미확인량이 많은 학생과 그 차시는 어디인가? **A**에서 여섯 차시를 훑고 **C**에서 해당 차시의 학생을 거른다.
4. 한 학생이 언제 보기 시작했고 마지막으로 언제 봤으며, 어떤 강의가 남았나? **B**
5. 학부모 리포트에 어떤 값을 넣고, 나중에 다시 열면 어떤 값을 보여 주나? **B**에서 학생과 기간을 먼저 잡을 수 있다. 다섯 안에 모두 현재 값 CSV와 학생 한 명의 발행 값 미리보기가 있다.

## 기존 교사 화면에서 본 자리

| 화면 | 현재 구현과 데이터 | 시안의 연결점 |
| --- | --- | --- |
| 오늘 개념 › 이번 주 진도 | 반별 최근·다음 차시와 ‘끝까지 본 학생’을 표시한다. `GET /api/concept`가 소유 범위의 반을 읽고, `loadConceptBoard`는 게시된 최근 진도 차시의 `concept_lecture_view.completedAt`로 완료 인원·대기 명단을 만든다. | **E**는 반 줄을 펼친 자리에 증빙을 붙인다. **A · C**는 이 메뉴 안에 증빙 탭을 제안한다. |
| 오늘 개념 › 전체 강의 현황 › 차시 상세 | `GET /api/concept/units` 및 `GET /api/concept/lectures?unitId=`를 사용한다. 제작·업로드·등록·게시 상태를 보고, 선택한 차시 카드에서 영상 미리보기와 연결 교재 등을 본다. 반의 완주 명단은 이번 주 진도에서 반을 선택한 맥락에 붙는다. | **C**의 명단에 차시 상세에서 건너오는 진입점을 붙일 수 있다. |
| 차시 상세 › 강의 QR | `ConceptLectureQrButton`에서 게시 강의 코드로 주소를 만들고 공용 `PickerDialog`에서 주소 복사 및 SVG·PNG 내려받기를 제공한다. | 반이나 학생 맥락이 없으므로 QR 창은 배포 동선으로 둔다. E는 QR과 시청 증빙이 머무는 자리를 나란히 보여 준다. |
| 반 관리 › 학생 / 진도 계획 | `ProgressPlanSection`은 기존 반별 계획 API를 사용한다. 현재 성취 집계의 강의 항목도 `concept_lecture_view` 투영값을 읽는다. | **B**는 반 관리에서 학생 상세 옆, **D**는 반 진도 계획의 날짜 보기에 붙는 안이다. |

근거 [오늘 개념](../../../../src/components/unified/ConceptView.tsx) · [이번 주 진도](../../../../src/components/unified/ConceptWeek.tsx) · [교사 조회](../../../../src/lib/concept/adminService.ts) · [차시 상세](../../../../src/components/unified/ConceptUnitPanel.tsx) · [QR 창](../../../../src/components/unified/ConceptLectureQrButton.tsx) · [진도 계획](../../../../src/components/class/ProgressPlanSection.tsx) · [성취 집계](../../../../src/lib/achievement/load.ts)

## 다섯 안의 비교

| 안 · 진입점 | 짜임과 장점 | 약점 · 답하기 어려운 물음 | 내보내기·발행 위치 | 제품 구현 범위 |
| --- | --- | --- | --- | --- |
| **A 반 × 차시 격자** · 오늘 개념의 시청 증빙 탭 | 데스크톱에서 학생 12행 × 차시 6열. 셀의 문구로 기한 내·밖, 일부, 미확인, 옛 기록, 영상 교체를 스캔하고 셀을 골라 수치와 시각을 본다. 폰에서는 공용 차시 고르기 창과 한 차시 학생 목록으로 접히며 선택 셀 아래에 상세가 나온다. | 폰에서 차시를 오가야 하므로 여러 차시의 패턴을 한눈에 비교하기 어렵다. 미확인량 상위 순위나 건너뛴 정확한 영상 구간은 이 안에서 답하지 못한다. | 격자 위에서 반 전체 72행 CSV. 같은 자리의 발행 값 미리보기에서 학부모 리포트 학생 선택. | 새 교사 조회 필요. 권한 범위 반·기간 일괄 조회와 반 명단×진도 차시×현재 판본을 채우는 응답이 필요하다. |
| **B 학생별 시청 이력** · 반 관리의 학생 상세 | 반 명단에서 학생 행을 펼치면 6차시가 최근 기록일 순으로 열린다. 같은 학생의 시작·마지막·완료 시각을 확인하기 좋고 화면과 학부모 리포트의 범위가 같다. 폰에서는 이력의 날짜·차시·상태를 줄바꿈해 보여 준다. | 같은 차시에서 반 전체가 어떻게 갈리는지 보려면 학생 12명의 행을 열어야 한다. ‘어제 누가 안 봤나’에 답하기까지 가장 오래 걸린다. | 펼친 학생 이름 아래에서 해당 학생 6차시 CSV 및 발행 값 미리보기. | 새 학생 이력 읽기 필요. 기존 학생 성취 응답은 증빙 판본·시각·미확인량을 공급하지 않는다. 교사 권한의 학생/반/기간 조회가 필요하다. |
| **C 차시별 시청 명단** · 오늘 개념의 시청 증빙 탭 | 최근 진도 차시 목록과 선택 차시의 12명 명단으로 나눈다. 현재 증빙 없음, 기한 내 완료, 미확인 2분 이상을 직접 거른다. 명단에서 기한 밖 완료, 옛 기록만, 교체 후 다시 보기, 기록 없음을 각각 읽는다. 폰은 차시 고르기 아래에 같은 명단과 필터를 둔다. | 학생 한 명을 6차시에 걸쳐 추적하려면 차시를 순회해야 한다. 반 전체 장기 추세와 영상의 실제 건너뜀 위치까지는 보여 주기 어렵다. | 선택한 차시 헤더 아래에서 해당 차시의 전체 12행 CSV 및 학생별 발행 값 미리보기. 화면 필터와 별개로 범위를 명시한다. | 새 반×진도 기록×강의 판본 조회 필요. 반 명단·계획과 현재/이전 판본·옛 행을 한 응답에 연결한다. 기존 차시 조회는 강의 메타데이터와 게시 상태의 진입으로 재사용할 수 있다. |
| **D 진도 계획 달력** · 반 관리의 진도 계획 | 차시를 실제 기록한 날과 그 기한을 두 주 달력에 함께 표시한다. 날짜를 고르면 아래에 해당 차시 명단이 열린다. 수업 계획 우선·실제 진도일 보완·기한 미정이 달력에서 읽힌다. 폰은 주 단위의 날짜순 목록으로 접힌다. | 진도와 기한의 맥락을 읽기 좋지만 특정 학생을 찾으려면 날짜를 먼저 골라야 한다. 학생별 반복 미확인이나 같은 차시를 여러 반에서 비교하는 물음에 약하다. | 선택한 날짜의 진도 기록 패널에서 그 차시의 CSV 및 발행 값 미리보기. | 기존 반 계획 읽기 재사용 및 새 증빙 집계 조회 필요. 실제 진도 ID와 판본을 묶고, 기한의 근거를 서버에서 결정해 내려야 한다. |
| **E 기존 진도 행** · 오늘 개념의 이번 주 진도 | 반 줄에 ‘기존 완주 표시’와 ‘시청 증빙 보기’를 두고 펼친 명단에서 현재 증빙을 읽는다. 기존 차시 상세 자리와 가까워 일상 확인이 가장 빠르다. 폰은 반 줄 아래에 차시 선택과 명단을 쌓는다. | 옛 값과 새 값의 인원이 왜 다른지 설명이 필요하다. 이 픽스처의 기존 배치를 반 한 개로 단순화했다. 한눈에 6차시 비교나 전체 학생 이력으로는 이어지기 어렵다. | 증빙을 펼친 반·차시에서 CSV 및 학생별 발행 값 미리보기. 기존 QR 내려받기와 위치를 분리한다. | 기존 반·최근 진도 조회는 재사용한다. 펼칠 때 권한 확인된 새 증빙 읽기 계약이 필요하다. 현재 보드의 완주 숫자만으로는 제공할 수 없다. |

**추천은 C안이다.** 기본으로 연 어제 차시에서 12명 중 기한 내 완료 4명, 현재 증빙 없음 4명, 미확인 2분 이상 1명을 곧바로 확인한다. 현재 증빙 없음 4명은 기록 없음 2명·옛 기록만 1명·교체 전 완료 1명으로 서로 구별된다. 교사의 일상 질문 세 가지를 같은 진입점에서 해결하며, 390px에서도 데스크톱과 같은 질문에 답할 수 있다. Wire 선택과 후속 Hi-fi 확정은 원장님께 남긴다.

## 픽스처와 발행 검토

- 가상 해솔 초5 A반 12명, 평균과 가능성 6차시, 72개 학생×차시 조합이다. 관측 시점은 2026-12-16 19:00 KST로 고정했다. ‘시작’은 첫 인정 재생, ‘마지막 시청’은 마지막 인정 재생이다. 완료는 현재 판본 확인 진도 95% 이상과 서버 재생 시간 영상 길이의 절반 이상을 모두 충족한 시점이다.
- 12월 15일 진도에는 12월 16일 00:00을 기한으로 넣었다. 이도현 사례는 정확히 00:00 완료여서 기한 밖이다. 12월 7일은 다음 실제 진도일로 보완했고, 12월 16일은 다음 수업일 근거가 없어 기한 미정이다. 기한이 정해진 경우에만 기한 안팎을 판정한다.
- 미확인량은 건너뛴 뒤 아직 확인되지 않은 구간의 길이로 표시한다. 학생은 계속 재생할 수 있다. ‘미확인 많음’ 2분은 시안에서 비교하기 위한 필터 기준이다. 옛 행의 최대 위치·표시 진도율·당시 완료 표시·저장 시각은 상세에 표시하고, 새 증빙 필드와 영상 판본은 빈 값으로 둔다. 2판으로 바뀐 차시의 1판 완료는 상세 이력에만 보인다.
- CSV는 버튼 옆에 적힌 반·학생·차시 범위의 현재 값을 받는다. 빈 수치는 CSV에도 빈 칸이다. 12명 단위 내보내기와 학생 한 명의 학부모 리포트 미리보기를 분리했다. 발행 예시에서는 범위와 학생을 확인하고 **예시 발행 · 값 고정**을 누르면 해당 값으로 보관본을 다시 열거나 내려받을 수 있다. 예시의 보관 수명은 해당 화면이다.
- 제품에서는 발행 시각과 발행자, 반·학생 식별자 및 표시명, 실제 진도 기록 ID·일자, 강의·판본 ID와 길이, 기한과 산출 근거(계획/다음 진도 참조), 시작·마지막·확인량·미확인량·재생 시간·완료·판정, 옛 기록의 출처 표지를 불변 발행본에 함께 저장하는 안을 제안한다. 반 이동·진도 수정·계획 변경·영상 교체·원천 요약 파기 후 재열기도 같은 값이 필요하다. 실발행 저장, 발행본 열기와 재출력, CSV 대상·권한, 발행본 보존·삭제 정책은 원장님 선택 뒤 정할 범위다.

근거 [시청 증빙 계획](../../lecture-watch-evidence-20261213.md) · [현재 판본·호환 투영](../../../../src/lib/learn/watchEvidenceStore.ts) · [디자인 기준](../../../../DESIGN.md) · [작업실 적용표](../../../design/workspace-ui-rules-20261008.md) · [D-07 및 공용 부품 규칙](../../../../CLAUDE.md)

## 개발 화면과 캡처

개발 서버에서 **개발 화면 › 시안 › 강의 시청 증빙 · 교사 화면 Wire**. 캡처에 사용한 주소는 `http://127.0.0.1:3216/dev/lecture-watch-teacher-wire`이고, 운영 빌드에서는 목록에 들어가지 않는다. 아래 파일은 원본 폭의 전체 페이지 PNG다.

| 안 | 개발 화면 | PC 1280px | 폰 390px |
| --- | --- | --- | --- |
| A | [반 × 차시](http://127.0.0.1:3216/dev/lecture-watch-teacher-wire?wire=a) | [a-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/a-1280.png) | [a-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/a-390.png) |
| B | [학생 이력](http://127.0.0.1:3216/dev/lecture-watch-teacher-wire?wire=b) | [b-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/b-1280.png) | [b-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/b-390.png) |
| C | [차시 명단](http://127.0.0.1:3216/dev/lecture-watch-teacher-wire?wire=c) | [c-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/c-1280.png) | [c-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/c-390.png) |
| D | [진도 달력](http://127.0.0.1:3216/dev/lecture-watch-teacher-wire?wire=d) | [d-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/d-1280.png) | [d-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/d-390.png) |
| E | [기존 진도 행](http://127.0.0.1:3216/dev/lecture-watch-teacher-wire?wire=e) | [e-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/e-1280.png) | [e-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-wire-20261216/e-390.png) |

## 확인 결과

- `origin/main`과 작업 시작점은 `ce2b5e06d`로 같았다. 시안은 현재 작업실 색 토큰, 워드마크, 페이지 제목, 작업실 버튼, 아이콘과 공용 `PickerDialog`·`PaperStrip`을 사용한다.
- Vitest `--maxWorkers=2` · 새 렌더, 개발 화면 목록, 개발 화면 접근 가드의 세 파일 37개 통과.
- `npm run type-check` 통과. 변경 TypeScript/TSX 경로 ESLint 통과.
- 헤드리스 Chromium 1280×960 및 390×844 뷰포트에서 A~E 전부 200, 페이지 가로 넘침 0. 각 안의 제목·설명은 캡처 전에 `document.fonts.ready`와 CDP `CSS.getPlatformFontsForNode`를 확인해 실제 한글 글리프가 **Pretendard Variable**로 그려졌음을 확인했다. 확대 지면 제목의 실제 글리프는 **Noto Serif KR**이었다.
- 두 폭에서 C안의 미확인 필터, 학생 상세, 현재 차시 CSV의 12행, 학생 선택·발행 값 고정·지면 확대·재열기를 확인했다. 390px에서 차시 고르기 후 기한 미정 차시도 확인했다. 외부/API 요청을 차단한 새 브라우저 컨텍스트에서 검수했으며, 해당 요청 시도는 0건이었다. 개발 화면 목록은 레지스트리 시험으로 확인했다.
- 개발 서버는 캡처 후 종료했다. 검토 범위는 개발용 시안이다. 제품 연결과 운영 발행 검증은 후속 단계다.
