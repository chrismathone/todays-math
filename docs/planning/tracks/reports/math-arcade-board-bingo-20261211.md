# 수학 오락실 C 복습판 뒤집기 검수

빙고 구현 `9a08b0052fc7a6f94814a6cc49d88c1df9c77b84` · 이름 여백과 문구 수정 `dc838353c78e101bacaaf3c41646041e4b314e9c` · 브랜치 `chrismathone/board-bingo`

## 규칙

- 쉬움 3×3, 보통 4×4, 어려움 5×5를 폰과 PC에서 같은 칸 수로 사용한다. 카드가 모자라면 현재 난이도 이하에서 들어가는 가장 큰 정사각형으로 줄인다. 9장 미만이면 클리어 처리 없이 끝 화면을 연다.
- 풀이를 닫으면 가로·세로·양쪽 대각선 가운데 카드가 한 장 이상 있고 모두 뒤집힌 줄을 지운다. 함께 완성한 줄은 각각 세고, 겹친 카드는 한 번만 지운다.
- 남은 카드와 다시 볼 카드는 제 열에서 위아래 순서를 유지하며 내려온다. 씨앗으로 정한 고리 덱에서 다음 카드를 꺼내 낮은 빈자리부터 왼쪽에서 오른쪽으로 채운다. 덱이 모자라면 위쪽을 비워 둔다. 이후 새 줄의 제거 한 차례마다 연쇄 1회를 센다.
- 카드가 모두 사라져야 클리어다. 점수와 연속 정답은 각 카드의 첫 답으로 계산한다. 결과에 지운 카드, 줄 완성, 연쇄와 클리어 상태가 나온다.
- 난이도 설정은 기기에 저장한다. 복습판 기록은 `math-arcade:v2:board:학년::난이도`를 사용한다. 첫 결과 화면에는 내 최고나 지난 판을 표시하지 않는다.

## 고정 씨앗 모의 플레이

씨앗 `20261211`로 첫 줄은 맨 아래에서 왼쪽부터 맞히고, 이후에는 같은 씨앗의 난수로 열 수 있는 칸을 골라 모두 첫 답에 맞혔다. 여섯 판 모두 클리어됐다. 줄 수는 동시 완성을 포함하고, 연쇄는 같은 답을 닫은 뒤 두 번째 제거부터 센 횟수다.

| 학년 | 난이도 | 푼 문제 | 줄 완성 | 연쇄 |
| --- | --- | ---: | ---: | ---: |
| 초5 | 쉬움 3×3 | 30 | 16 | 0 |
| 초5 | 보통 4×4 | 30 | 13 | 1 |
| 초5 | 어려움 5×5 | 30 | 11 | 0 |
| 중1 | 쉬움 3×3 | 40 | 21 | 1 |
| 중1 | 보통 4×4 | 40 | 16 | 1 |
| 중1 | 어려움 5×5 | 40 | 14 | 1 |

## 시험

| 시험 | 검증 범위 |
| --- | --- |
| `mathArcadeBoard.test.ts` | 난이도와 카드 부족, 씨앗 고리 덱, 가로·세로·대각선, 풀이 닫기까지 제거 보류, 동시 줄의 겹침 제거, 열별 중력과 순서, 덱 마지막 한 장의 착지, 빈칸이 있는 줄, 다단 연쇄, 첫 답 기록과 클리어, 순수 전이와 JSON 왕복, 실제 카드 합계 300판 |
| `mathArcadeRecords.test.ts` | 학년·난이도 격리, v1 12칸 기록과의 키 분리, 첫 판 표시 조건, 첫 답 점수 비교 |
| `MathArcadeRounds.test.tsx` | 오락실 공용 준비·입력·효과음 전이 회귀 |
| `devLauncherRegistry.test.ts` | 개발 화면 «수학 오락실» 등록 |

구현 전 새 엔진 시험 14개가 실패하는 것을 확인했다. 덱에서 마지막 한 장을 뽑을 때도 실패 시험을 먼저 추가해 카드가 열의 바닥에 착지하도록 수정했다. 최종 관련 Vitest는 목록을 확인한 4개 파일에 `--maxWorkers=2`를 적용해 91개 모두 통과했다. `npm run type-check`, 변경 TS/TSX ESLint, 변경 파일 Prettier, `npm run lint:affordance`, `git diff --check`가 통과했다.

## Headless Playwright

개발 화면 «수학 오락실»에서 초5 카드로 390×844 폰과 1280×800 PC를 검수했다. 세 크기 모두 풀이가 닫힐 때까지 기다리고, 제거·기존 카드 낙하·새 카드 보충·클리어를 확인했다. 여섯 판 모두 판 위치 변화 0px, 가로 넘침 0px, 판 내부 세로 넘침 0px였다. 문제 영역과 결과 보기 버튼 위치도 유지됐다. 열 수 있는 칸은 포인터였고 빈칸에는 버튼과 포인터가 없었다.

모션 줄이기에서는 제거와 낙하 애니메이션 없이 판이 갱신됐다. 준비 화면 선택 저장, 시연 난이도 바꾸기, 결과 보기로 일찍 끝내기, 설정 다시 열기와 첫 결과의 내 최고 숨김도 확인했다. 여섯 판의 결과 화면에서 마침표 없는 «복습판을 클리어했어요»가 표시됐다.

### 카드 그림 안쪽 이름 영역 재검수

이전 5×5 폰 시작 판에서 카드 전체 상자를 기준으로 판정했다. 안쪽 판을 기준으로 다시 재니 같은 씨앗 `20261211`에서 25개 중 18개가 좌우 여백 2px를 확보하지 못했고, 최대 5.01px가 안쪽 판 경계를 넘어갔다.

수정 뒤 `tile-back.webp` 원본(448×292)의 둥근 모서리 안쪽 직사각형 x=65–383, y=64–228을 화면의 카드 배경 크기로 환산했다. 이름 상자와 실제 글자 범위의 좌우 여백을 각각 재고, 이름 상자의 세로 범위와 줄 수도 확인했다. 초3~중3 이름 230개를 각 판과 화면 조합에 한 번 이상 배치했다. 중복 배치를 포함한 1,766건을 모두 검사했다. 여백은 CSS px다.

| 판 | 화면 | 카드 이름 | 왼쪽 최소 | 오른쪽 최소 | 최대 줄 수 | 기준 위반 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 3×3 | 폰 390×844 | 230 | 2.24px | 2.24px | 3 | 0 |
| 3×3 | PC 1280×800 | 230 | 2.32px | 2.32px | 3 | 0 |
| 4×4 | 폰 390×844 | 230 | 2.16px | 2.16px | 3 | 0 |
| 4×4 | PC 1280×800 | 230 | 2.23px | 2.23px | 3 | 0 |
| 5×5 | 폰 390×844 | 230 | 2.12px | 2.12px | 3 | 0 |
| 5×5 | PC 1280×800 | 230 | 2.18px | 2.18px | 3 | 0 |

5×5 폰의 «크기가 같은 분수»는 9.43px로 두 줄이다. 같은 씨앗의 [초5 시작 판](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-01-board.png)과 [긴 이름이 가장 많이 모인 중2 판](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-longest-names.png)을 다시 찍었다. 두 번째 판은 모든 학년의 고리 시작점을 세 줄 제목 수, 두 줄 제목 수, 공백을 뺀 이름 길이 합 순서로 골랐다. 씨앗 `20261236`에서 세 줄 이름 5개, 두 줄 이름 7개였다. [학년별 안쪽 판 측정값](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/face-coverage.json)

### 카드 이름의 낱말 줄바꿈 재검수

수정 커밋 `bbf9fed610bb08cfa56d2074719a0a901daae4c5`. 기존 5×5 폰의 초5·중2 증거 판에서 각각 7개 이름이 낱말 중간에서 끊기는 것을 확인했다. 같은 두 판을 수정 뒤에도 촬영했다.

카드마다 가장 긴 낱말의 글자 수와 Pretendard 한글 폭 약 0.87em을 사용해 안쪽 판에 들어갈 크기를 계산했다. 현재 화면의 글 크기와 비교해 작은 값을 적용한다. 크기는 CSS 컨테이너 단위로 첫 렌더부터 정하고, 낱말 덩어리가 들어가면 띄어쓰기에서 균형 있게 줄을 바꾼다.

5×5 폰에서 이름에 쓸 수 있는 폭은 약 35px다. 8px에서는 한글 다섯 글자가 약 34.6px로 들어가고, 여섯 글자는 약 41.5px가 필요하다. 여섯 글자를 한 줄에 넣는 데 필요한 약 6.7px까지 줄이면 읽기 어려워 하한을 8px로 정했다. 하한에서도 한 줄 폭을 넘는 낱말만 글자 사이에서 줄을 바꾼다.

브라우저 `Range`로 실제 텍스트의 글자별 상자를 재고, 줄마다 어느 글자가 놓이는지 비교했다. 230개 이름을 조합마다 한 번 이상 배치하고 중복을 포함한 1,766건을 검사했다. 좌우 여유는 기존 그림 안쪽 직사각형에서 잰 CSS px다.

| 판 | 화면 | 카드 이름 | 낱말 안에서 끊긴 이름 | 글 크기 최소 | 최대 줄 수 | 왼쪽 여유 최소 | 오른쪽 여유 최소 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3×3 | 폰 390×844 | 230 | 0 | 12.74px | 3 | 2.24px | 2.24px |
| 3×3 | PC 1280×800 | 230 | 0 | 15.00px | 3 | 2.32px | 2.32px |
| 4×4 | 폰 390×844 | 230 | 0 | 8.96px | 3 | 2.16px | 2.16px |
| 4×4 | PC 1280×800 | 230 | 0 | 12.04px | 3 | 2.23px | 2.23px |
| 5×5 | 폰 390×844 | 230 | 5 | 8.00px | 3 | 2.12px | 2.12px |
| 5×5 | PC 1280×800 | 230 | 0 | 9.24px | 3 | 2.18px | 2.18px |

예외 5개는 5×5 폰의 «이등변삼각형», «꺾은선그래프», «평행사변형의 넓이», «평행사변형의 대각선», «이차방정식의 해»다. 다섯 경우 모두 8px에서 여섯 글자가 3+3으로 나뉘었다. 한 글자만 남는 줄은 없었다.

- [5×5 폰 초5 시작 판 · 씨앗 20261211](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-words-same-seed.png)
- [5×5 폰 중2 긴 이름 판 · 씨앗 20261236](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-words-longest-names.png)
- [학년별 낱말 줄바꿈과 안쪽 판 측정값](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/word-coverage.json)

최종 변경 뒤 관련 Vitest 4개 파일 91개를 `--maxWorkers=2`로 실행해 통과했다. 타입 검사, 변경 파일 ESLint·Prettier, `npm run lint:affordance`, `git diff --check`도 통과했다.

### 10px 하한과 촘촘한 판의 카드 폭 재검수

수정 커밋 `09ca94fefb5992a165b372649884d27cee433ba4`. 폰 4×4·5×5의 판과 트레이 좌우 안쪽 여백을 각각 3px로 조정하고 카드 열 간격을 8px에서 4px로 줄였다. 기존 카드 그림을 CSS `border-image`로 나눠 가장자리와 가운데의 폭을 따로 지정했다. 폰의 장식 테두리는 좌우 각 6px, 5×5 PC에서는 좌우 각 10px다. 번호 동그라미를 가장자리로 옮겼고, 측정한 글자와 번호의 겹침은 0건이었다.

390×844의 5×5에서 카드 누르는 폭은 59.19px에서 66px로, 글이 들어가는 안쪽 폭은 34.93px에서 46px로 늘었다. 가장 긴 낱말이 다섯 글자인 이름 23개는 모두 최소 10.57px로 한 줄에 들어갔다. 10px에서도 한 줄에 들어가지 않는 여섯 글자 낱말만 3+3으로 줄을 바꿨다.

초3~중3 이름 230개를 여섯 판·화면 조합에 한 번 이상 배치했다. 이전과 같은 배치로 중복을 포함해 1,766건을 브라우저 `Range`로 재검사했다. 좌우 여유는 그림의 안쪽 판을 기준으로 잰 CSS px다.

| 판 | 화면 | 이름 | 글 크기 최소 | 낱말 안 끊김 | 최대 줄 수 | 왼쪽 여유 최소 | 오른쪽 여유 최소 | 카드 높이 최소 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3×3 | 폰 390×844 | 230 | 12.74px | 0 | 3 | 2.24px | 2.24px | 132.47px |
| 3×3 | PC 1280×800 | 230 | 15.00px | 0 | 3 | 2.32px | 2.32px | 106.80px |
| 4×4 | 폰 390×844 | 230 | 12.16px | 0 | 3 | 2.00px | 2.00px | 97.34px |
| 4×4 | PC 1280×800 | 230 | 12.04px | 0 | 3 | 2.23px | 2.23px | 78.09px |
| 5×5 | 폰 390×844 | 230 | 10.00px | 5 | 3 | 2.00px | 2.00px | 76.28px |
| 5×5 | PC 1280×800 | 230 | 10.11px | 0 | 3 | 2.00px | 2.00px | 60.88px |

끊김 5건은 모두 5×5 폰에서 나왔다. 이름은 «이등변삼각형», «꺾은선그래프», «평행사변형의 넓이», «평행사변형의 대각선», «이차방정식의 해»다. 5×5 폰·PC는 시작부터 클리어까지 재생하는 동안 판 위치 변화와 세로 넘침이 모두 0px였다. 폰 5×5 카드 높이는 76.28px, PC 5×5는 60.88px였다.

- [5×5 폰 초5 시작 판 · 씨앗 20261211](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-wide-same-seed.png)
- [5×5 폰 중2 긴 이름 판 · 씨앗 20261236](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-wide-longest-names.png)
- [5×5 PC 초5 시작 판 · 씨앗 20261211](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-pc-wide-start.png)
- [카드 이름과 안쪽 폭 측정값](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/wide-board-coverage.json) · [5×5 플레이 중 판 위치 측정값](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/wide-board-round.json)

관련 Vitest 4개 파일 91개를 `--maxWorkers=2`로 실행해 통과했다. 타입 검사, 변경 파일 ESLint·Prettier, `npm run lint:affordance`, `git diff --check`가 통과했다.

### PC 5×5 판과 문제 열 재검수

`origin/main`을 `29317c384`에서 빠른 병합한 뒤 수정했다. 작업 커밋은 `894ad94d1ea6421db74b4900e79feb1bd8eaa8b8`이다. PC 5×5에서 판 열에 더 넓은 폭을 배분하고, 긴 보기는 한 행을 쓰게 했다. 풀이 높이는 실제 내용으로 정한다. 1280×800에서 판 열은 약 482px에서 695px로 늘고 문제 열은 약 578px에서 365px로 줄었다.

#### 1,766회 카드 이름 표 갱신

PC 5×5 행은 같은 카드와 씨앗으로 재측정했다. 나머지 다섯 조합의 값은 시작 화면 전체의 픽셀 차이 0을 확인하고 직전 측정값을 유지했다. 5×5 PC는 세 해상도 각각에서 초3~중3 이름 230개를 350회 렌더링했다. 다섯 글자 낱말은 모두 한 줄이었고 낱말 안 줄바꿈은 없었다.

| 판 | 화면 | 이름 | 글 크기 최소 | 낱말 안 끊김 | 최대 줄 수 | 왼쪽 여유 최소 | 오른쪽 여유 최소 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3×3 | 폰 390×844 | 230 | 12.74px | 0 | 3 | 2.24px | 2.24px |
| 3×3 | PC 1280×800 | 230 | 15.00px | 0 | 3 | 2.32px | 2.32px |
| 4×4 | 폰 390×844 | 230 | 12.16px | 0 | 3 | 2.00px | 2.00px |
| 4×4 | PC 1280×800 | 230 | 12.04px | 0 | 3 | 2.23px | 2.23px |
| 5×5 | 폰 390×844 | 230 | 10.00px | 5 | 3 | 2.00px | 2.00px |
| 5×5 | PC 1280×800 | 230 | 14.81px | 0 | 2 | 2.00px | 2.00px |

#### 크기별 판 검증

| PC 화면 | 판 열 | 문제 열 | 5×5 이름 최소 | 이름 안 끊김 | 판 위치 최대 변화 | 판·문제 열 세로 넘침 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1024×768 | 571px | 365px | 13.00px | 0 | 0px | 0px |
| 1280×800 | 695px | 365px | 14.81px | 0 | 0px | 0px |
| 1440×900 | 695px | 365px | 15.00px | 0 | 0px | 0px |

판 위치는 각 크기에서 시작부터 모든 문제와 클리어까지 재생해, 같은 뷰포트 안에서 시작 판 대비 좌표와 사각형 크기의 변화를 비교했다. 판과 트레이 내부의 세로 넘침도 0px이었다. 시연 페이지 바깥쪽에는 별도 여백이 있으므로 표의 세로 넘침은 판·문제 열과 각 내부 스크롤 영역으로 측정했다.

#### 가장 긴 실제 물음·보기·풀이

초3~중3 카드 230장에 가능한 물음 세 종류를 펼쳐 학년별로 가장 긴 빈칸, ○×, 보기와 풀이를 골랐다. 같은 사례를 합쳐 빈칸 18개와 ○× 14개를 각 해상도에서 열고 일부러 틀려 내 답과 정답이 함께 뜨는 풀이까지 확인했다. 최장 물음은 중3 «근의 공식»의 분모 빈칸이었다. 가장 긴 보기는 같은 카드의 분수 수식, 긴 한글 보기는 중1 «도수»의 «가장 큰 값과 가장 작은 값의 차», 가장 긴 함정 풀이는 중2 «지수법칙»이었다. 판과 문제 열은 문항을 열거나 풀이를 볼 때도 같은 위치를 유지했다.

| PC 화면 | 물음 수 | 가장 긴 물음 높이 | 보기 행 높이 최대 | 풀이 최대 높이 | 물음 가로·세로 넘침 | 보기 가로·세로 넘침 | 풀이 가로·세로 넘침 | 보기 최대 줄 수 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1024×768 | 32 | 111.59px | 56.42px | 139.59px | 0 / 0px | 0 / 0px | 0 / 0px | 1 |
| 1280×800 | 32 | 111.59px | 56.42px | 139.59px | 0 / 0px | 0 / 0px | 0 / 0px | 1 |
| 1440×900 | 32 | 111.59px | 56.42px | 139.59px | 0 / 0px | 0 / 0px | 0 / 0px | 1 |

#### 화면 및 원시 측정값

- [PC 5×5 시작 판](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/5x5-pc-start.png)
- [PC 5×5 가장 긴 물음 · 중3 근의 공식](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/5x5-pc-longest-question.png)
- PC 4×4 비교 [수정 전](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/4x4-pc-before.png) · [수정 후](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/4x4-pc-after.png)
- [폰 세 난이도와 PC 3×3·4×4 픽셀 비교](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/unchanged-pixels.json) · [PC 5×5 카드](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/pc-card-coverage.json) · [물음과 풀이](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/question-layout.json) · [플레이 중 판 위치](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/pc-wide/pc-round-stability.json)

관련 Vitest 4개 파일을 `--maxWorkers=2`로 실행해 91개가 통과했다. 타입 검사, 변경 파일 ESLint·Prettier, `npm run lint:affordance`, `git diff --check`가 통과했다.

### 이전 전체 플레이 화면

| 판 | 기기 | 시작 | 줄 제거 중 | 낙하 중 | 보충 후 | 클리어 |
| --- | --- | --- | --- | --- | --- | --- |
| 3×3 | 폰 | [시작](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-phone-01-board.png) | [제거](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-phone-02-clear.png) | [낙하](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-phone-03-drop.png) | [보충](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-phone-04-refilled.png) | [결과](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-phone-05-cleared.png) |
| 3×3 | PC | [시작](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-pc-01-board.png) | [제거](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-pc-02-clear.png) | [낙하](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-pc-03-drop.png) | [보충](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-pc-04-refilled.png) | [결과](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/3x3-pc-05-cleared.png) |
| 4×4 | 폰 | [시작](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-phone-01-board.png) | [제거](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-phone-02-clear.png) | [낙하](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-phone-03-drop.png) | [보충](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-phone-04-refilled.png) | [결과](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-phone-05-cleared.png) |
| 4×4 | PC | [시작](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-pc-01-board.png) | [제거](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-pc-02-clear.png) | [낙하](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-pc-03-drop.png) | [보충](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-pc-04-refilled.png) | [결과](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/4x4-pc-05-cleared.png) |
| 5×5 | 폰 | [시작](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-01-board.png) | [제거](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-02-clear.png) | [낙하](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-03-drop.png) | [보충](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-04-refilled.png) | [결과](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-phone-05-cleared.png) |
| 5×5 | PC | [시작](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-pc-01-board.png) | [제거](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-pc-02-clear.png) | [낙하](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-pc-03-drop.png) | [보충](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-pc-04-refilled.png) | [결과](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/5x5-pc-05-cleared.png) |

[Playwright 측정값과 모의 플레이](/Volumes/Kingston/todays-math/qa-artifacts/math-arcade-board-bingo/measurements.json)
