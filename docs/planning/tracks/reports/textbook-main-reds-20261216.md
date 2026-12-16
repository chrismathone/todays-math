# main 교재 회귀 두 건 · 2026-12-16

작업 트리 `main-reds-1216`의 시작점은 `origin/main`과 같은 `2d7f3733a`다.

## 원인과 수정

- `5d654ea22` 이후 교재 만들기 화면의 전체 스위치가 29개가 되면서 구성 28개를 세던 시험 네 건이 실패했다. 시험의 `componentSwitches()`가 접근성 이름으로 `강의 QR 삽입`을 빼고 나머지를 반환한다. 구성 선택·해제 및 모든 구성이 켜졌다는 단정에 같은 도우미를 쓴다. QR은 초기 `aria-checked=false`를 별도로 확인한다. [수정 전 시험 로그](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/baseline.log)
- 분수 회귀는 독립 임시 작업 트리에서 동일한 시험으로 재현했다. `84781c5b8^` (`c6ef4b3dc`)는 통과했고 `84781c5b8`은 교사용 답에서 최소 줄 간격 −4.86 CSS px로 실패했다. 확인 후 임시 작업 트리를 제거했다. [부모 커밋 로그](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/parent.log), [원인 커밋 로그](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/commit.log)
- KaTeX 0.18.2는 텍스트 크기 분수의 분자·분모에 `mtight`를 붙인다. 교사용 쓰기선 영역에서 분수 획을 제외한 최상위 분자·분모에 이 클래스가 없는 분수는 기존의 높은 답 처리로 보낸다. `\dfrac`와 `\displaystyle\frac`는 제 높이와 줄 간격을 사용한다. 답의 가장 긴 줄 너비만큼 종이색을 깔아 분수 옆 문장도 쓰기선에 걸리지 않게 했다. 텍스트 크기 `\frac`는 7mm 쓰기선에 맞춰 배치한다.

## 시험과 정적 검사

`PATH=/opt/homebrew/bin:$PATH`, `TEXTBOOK_PDF_TEST=1`, Vitest `--maxWorkers=2`를 적용했다. 최종 시험은 환경 파일 로드를 끈 임시 Vitest 설정으로 실행했다. PDF는 설치된 Chrome 159를 헤드리스로 구동해 로컬 합성 원고에서 만들었다.

| 실행                                             | 결과                                                                        |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `TextbookAutoCreatePanel.test.tsx`               | 15건 통과                                                                   |
| `textbookSolutions.integration.test.ts`          | 3건 통과                                                                    |
| `textbookTeacherAnswerLines.integration.test.ts` | 26건 통과. 표시 크기 분수와 문장이 이어지는 표본에서 노출된 쓰기선 교차 0건 |
| `npm run type-check`                             | 통과                                                                        |
| ESLint                                           | 수정한 TypeScript 3개 파일 통과                                             |
| Prettier                                         | 수정한 4개 파일 통과                                                        |
| `git diff --check`                               | 통과                                                                        |

[최종 Vitest 로그](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/tests.log), [타입 검사 로그](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/type-check.log)

## 교사용 PDF 전후와 학생용 바이트 비교

실제 교재 렌더러에서 출력한 A4 PDF 2쪽의 002번 답을 192dpi로 래스터화했다. 같은 답의 연속된 두 분수 줄 간격은 각각 −4.86px에서 +3.28px로 바뀌었다. 수정 후 답 너비 안에서 위 세 쓰기선의 녹색 픽셀은 0개였다. 같은 높이의 오른쪽 선과 답 아래 네 번째 선은 확인했다. [래스터 쓰기선 픽셀](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/rule-pixels.log), [수정 후 좌표와 줄 간격](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/after/geometry.json)

| 교사용 PDF 2쪽 | 전체 PNG 절대 경로                                                                                                     | 답 확대 PNG 절대 경로                                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 수정 전        | `/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/before/teacher-page.png` | `/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/before/teacher-answer-detail.png` |
| 수정 후        | `/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/after/teacher-page.png`  | `/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/after/teacher-answer-detail.png`  |

[수정 전 전체 PNG](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/before/teacher-page.png), [수정 후 전체 PNG](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/after/teacher-page.png), [수정 전 확대 PNG](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/before/teacher-answer-detail.png), [수정 후 확대 PNG](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/after/teacher-answer-detail.png)

학생용 PDF 3쪽은 전후 각각 1,891,839바이트였다. 원본 차이는 Chromium이 기록하는 `/CreationDate`와 `/ModDate`의 시각 숫자 8바이트였고, 그 두 필드를 같은 값으로 맞춘 뒤 전체 바이트가 일치했다. [PDF 바이트 비교 로그](/Users/bagsoseon/orca/workspaces/todays-math/main-reds-1216/.tmp-textbook-main-reds/evidence/pdf-bytes.log)

## 바꾼 파일

- `src/__tests__/components/TextbookAutoCreatePanel.test.tsx`
- `src/lib/textbook/render/blocks/contentCss.ts`
- `src/__tests__/unit/textbookTeacherAnswerLines.integration.test.ts`
- `docs/planning/tracks/reports/textbook-main-reds-20261216.md`
