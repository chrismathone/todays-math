# 강의 시청 증빙 · 교사 화면 Hi-fi 5안

2026-12-16 · D-07 Hi-fi 검토 · Wire C안 선택 커밋 `1cf621240` · 작업 기준 `c6ef4b3dc`

개발 화면 목록의 **강의 시청 증빙 · 교사 화면 Hi-fi**에서 다섯 안을 비교할 수 있다. 데스크톱은 왼쪽 최근 진도 차시와 오른쪽 반 명단을 유지한다. 390px에서는 현재 차시 옆의 **차시 고르기**가 공용 `PickerDialog`를 열고, 차시를 바꾸면 명단과 필터가 새 차시 기준으로 바뀐다.

## 비교

| 안 | 차시 목록 · 학생 명단 · 펼침 | 장점 | 약점 |
| --- | --- | --- | --- |
| **1 상태 칩** | 최근 진도는 날짜와 제목만 짧게 표시한다. 학생 순서를 유지하고, 완료·기한 밖·일부 시청·기록 없음을 문구가 붙은 배경 칩으로 읽는다. 상세는 시작·마지막·완료·확인량·미확인량·서버 재생 시간·기한 판정을 같은 높이의 값으로 표시한다. | C안에서 익숙해진 위치와 순서를 그대로 써서 명단을 훑기 쉽다. 상태가 많아도 글로 구별된다. | 조치할 학생이 완료자 사이에 섞인다. 미확인량이나 시청 시간을 여러 학생끼리 비교할 때 숫자를 일일이 읽어야 한다. |
| **2 후속 확인 우선** | 차시 목록에 ‘현재 증빙 없음’ 수를 붙인다. 전체 명단은 후속 확인 8명과 완료 4명으로 나누며, 후속 확인에는 기한 밖 완료 1명이 들어간다. 상태 문구 옆 얇은 색 선과 상세의 ‘교사 확인’ 면에 미확인량·기한 판정을 둔다. | 차시를 고르기 전 증빙이 빠진 학생 수를 볼 수 있다. 명단을 열면 교사가 확인할 학생과 그 이유가 먼저 보이며, 폰에서도 같은 순서다. | 반의 원래 명단 순서로 훑는 작업에는 1안이 더 수월하다. 실제 운영에서는 기한 밖 완료도 기본 후속 확인으로 묶을지 선택해야 한다. |
| **3 확인량 비교** | 차시 목록에 현재 판본 완료 수를 붙인다. 영상 길이 대비 확인량과 미확인량을 한 막대의 파랑·황갈색 두 분량으로 비교한다. 나머지 길이는 회색으로 두고, 폰에서 막대를 학생 줄 아래로 펼친다. | 미확인량이 큰 학생을 빠르게 찾아 같은 차시의 여러 학생을 비교할 수 있다. 수치와 범례도 함께 있어 색만 읽을 필요가 없다. | 막대 안의 순서는 분량을 쌓은 순서라서 영상의 어느 위치를 건너뛰었는지는 알 수 없다. |
| **4 영상 구간** | 차시 목록에 영상 길이와 판본을 표시하고, 학생마다 영상 처음부터 끝까지 구간 띠를 같은 폭으로 둔다. 상세에서는 눈금과 미확인 시작·끝을 함께 표시한다. 예시의 최유나 미확인은 **2:12–5:04**다. | 미확인량에 더해 영상의 어느 대목을 다시 볼지 확인할 수 있다. 같은 양이라도 앞·뒤에 분포한 차이를 이해하기 쉽다. | 390px에서 짧은 조각은 구별이 어려워 상세의 시각 범위를 함께 읽어야 한다. 정확한 구간의 제공 권한·정밀도·표시 단위는 제품 연결에서 정할 사항이다. |
| **5 시청 이력** | 차시 목록의 날짜·판본·기한을 늘려 쓰고, 명단에 현재 판본의 시작과 마지막 시청을 나란히 보인다. 상세에서 조현우의 현재 2판과 완료한 이전 1판을 각각 열어 확인할 수 있다. 옛 방식 기록도 별도 면에 표시한다. | 같은 강의를 다시 안내할 때 이전 판본 완료와 현재 판본 시청 증빙 없음의 근거를 바로 볼 수 있다. 교사 문의나 학부모 상담에서 시각을 찾기 쉽다. | 날짜·시각이 한 줄에 많이 들어온다. 반 전체 미확인 분량을 비교할 때는 상세를 열어야 한다. |

**2안 후속 확인 우선을 추천한다.** C안을 고른 목적은 최근 진도 차시에서 교사가 먼저 확인할 학생을 찾는 것이었다. 2안에서는 차시 목록에서 증빙 없음 수를 확인하고, 명단에서 기록 없음 2명·옛 기록만 1명·교체 전 완료 1명과 기한 밖 완료를 함께 찾을 수 있다. 미확인량과 기한 판정은 펼친 학생 바로 아래에서 읽는다. 말칩의 표현, 기본 묶음과 Hi-fi 최종안은 원장님 검토 사항이다.

## 공통 데이터와 동작

- Wire와 같은 가상 반 12명·진도 6차시를 쓴다. 첫 차시는 12월 15일 기록, 현재 2판, 기한 12월 16일 00:00 KST 전이다. 필터 수는 현재 증빙 없음 4명, 기한 안 완료 4명, 미확인 2분 이상 1명이다. 2분은 교사 검토용 표시 기준의 예시다.
- 기한 밖 완료, 일부 시청, 시청 기록 없음, 옛 기록만, 교체 후 다시 보기를 글로 구별한다. 조회일과 기한의 날짜 구분자를 같은 형식으로 맞춰, 12월 16일 19:00 조회에서 자정 기한을 넘긴 미완료가 ‘기한 지남 · 미완료’로 표시되도록 공용 Wire 픽스처를 바로잡았다. 제품 기한 계산은 기존 계획의 기준을 따른다. [시청 증빙 계획](../../lecture-watch-evidence-20261213.md)
- 3안은 구간 위치가 없는 분량 막대다. 4안의 구간 위치는 가상 표본으로 배치했으며, 위치가 있는 모든 행에서 확인 구간 합과 미확인 구간 합이 Wire의 분량과 맞는지 검사했다. 시청 증빙이 없는 현재 판본의 띠는 비워 둔다. 5안에서 이전 판본과 옛 기록은 현재 판본의 완료에 합산하지 않는다.
- 다섯 안 모두 같은 차시 전체 12행을 CSV로 내보낸다. 명단을 거를 때도 버튼 옆에 반 전체 범위가 표시된다. 학생을 고른 뒤 공용 고르기 창과 지면 띠에서 발행 값을 검토하고, 예시 발행으로 고정한 값은 같은 화면에서 재열거나 내려받을 수 있다.

## 개발 화면과 PNG

주소는 `http://127.0.0.1:3216/dev/lecture-watch-teacher-hifi`다. 처음에는 비교 순서대로 1안이 열린다. 아래 PNG는 1280×960, 390×844 뷰포트에서 전체 페이지를 원본 폭으로 캡처한 결과다.

| 안 | 개발 화면 | PC 1280px | 폰 390px |
| --- | --- | --- | --- |
| 1 | [상태 칩](http://127.0.0.1:3216/dev/lecture-watch-teacher-hifi?hifi=1) | [hifi-1-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-1-1280.png) | [hifi-1-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-1-390.png) |
| 2 | [후속 확인 우선](http://127.0.0.1:3216/dev/lecture-watch-teacher-hifi?hifi=2) | [hifi-2-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-2-1280.png) | [hifi-2-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-2-390.png) |
| 3 | [확인량 비교](http://127.0.0.1:3216/dev/lecture-watch-teacher-hifi?hifi=3) | [hifi-3-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-3-1280.png) | [hifi-3-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-3-390.png) |
| 4 | [영상 구간](http://127.0.0.1:3216/dev/lecture-watch-teacher-hifi?hifi=4) | [hifi-4-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-4-1280.png) | [hifi-4-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-4-390.png) |
| 5 | [시청 이력](http://127.0.0.1:3216/dev/lecture-watch-teacher-hifi?hifi=5) | [hifi-5-1280.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-5-1280.png) | [hifi-5-390.png](/Users/bagsoseon/orca/workspaces/todays-math/watch-teacher-wire/docs/planning/tracks/reports/lecture-watch-teacher-hifi-20261216/hifi-5-390.png) |

## 확인 결과

- Vitest `--maxWorkers=2`. Hi-fi 렌더·필터·구간 합·기한 픽스처, 기존 Wire 렌더, 개발 화면 목록, 개발 화면 접근 가드의 4개 파일 45개 통과.
- `npm run type-check` 통과. 개발 서버 시작과 겹친 첫 검사는 Next 생성 경로 타입을 읽는 중 실패했다. 개발 서버를 종료한 뒤 같은 명령으로 통과했다. 변경 TS·TSX의 ESLint 및 Hi-fi 파일의 어포던스 검사 통과.
- 헤드리스 Chromium에서 10개 화면의 응답 200, 페이지 가로 넘침 0px. 캡처 전에 `document.fonts.ready`와 CDP `CSS.getPlatformFontsForNode`로 제목과 설명의 실제 한글 글리프가 **Pretendard Variable**임을 확인했다. 확대 지면 제목 글꼴은 **Noto Serif KR**이었다.
- 두 폭에서 5개 안의 학생 수, 증빙 없음 필터, 미확인 필터, 학생 상세, 차시 변경을 검수했다. 폰에서 고르기 창을 닫은 뒤 여는 단추로 초점이 돌아왔다. 4안에서 반 전체 CSV 12행, 발행 학생 선택·값 고정·지면 확대·재열기를 검수했다. 외부 및 API 요청 시도는 0건이었다.
- 제품 화면·API·DB와 별개인 개발 시안 범위다. 캡처 후 개발 서버를 종료했으며 커밋은 리드에게 남겼다.

근거 [선택된 Wire C안](lecture-watch-teacher-wire-20261216.md) · [작업실 UI 기준](../../../../DESIGN.md) · [오늘 개념 구현](../../../../src/components/unified/ConceptView.tsx) · [디자인 작업 방식](../../05-design-system.md)
