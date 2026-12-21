# 교재 책등 · 제본소용 표지 펼침 — 구현 계획 (2026-12-21)

원장님 결정: Wire **E안**(발행 뒤 «제본소 파일» 창) · Hi-fi **H1 확정판**
(`docs/design/mockups/textbook-spine-hifi-20261221.html#H1F`). 다시 조판하지 않고 표지 펼침만 새로 그린다.
거래 제본소는 없다 — 사양표 없이 기본값으로 짓고, 값은 코드 한 곳(`src/lib/textbook/binding/spec.ts`)에 모은다.
표지 종이 · 코팅은 고르지 않는다(미색 · 백색 모조지 + 유광 코팅 — 0.5mm 여유 안).

## 1. 무엇을 내보내나 — 판마다 «제본소 묶음»(ZIP 하나)

| 파일 | 만드는 법 |
|------|-----------|
| `body.pdf` 본문 | 발행한 PDF(`textbook_artifact` 의 `student-pdf` · `teacher-pdf` · `solutions-pdf`)를 DB 에서 4MB 창으로 읽어 **pdf-lib** 로 첫 쪽(앞표지)만 빼고 나머지 쪽을 그대로 옮긴다(`copyPages`). 지면 · 글꼴 · 그림은 손대지 않는다. 표지가 «별도»(`coverMode: "separate"`)인 학생용 · 교사용은 첫 쪽이 표지가 아니므로 그대로 옮긴다. 정답과 해설은 늘 첫 쪽이 표지(`solutions.ts` 표지). |
| `cover-spread.pdf` 표지 펼침 | 한 쪽짜리 PDF — 폭 210 + 책등 + 210 + 6, 높이 297 + 6(mm). 뒷표지 · 책등 · 앞표지를 HTML 한 장으로 짓고 기존 조판기(서버 Chromium · `launchExportBrowser` · 자원 가로채기 `trustedPage` · 글꼴 확인 `loadReady`)로 찍는다. 앞표지는 지금 표지 함수(`renderCoverHtml` · 정답과 해설 표지)를 그대로 부른다. 찍은 뒤 pdf-lib 로 **PDF 안의 글꼴 이름**을 읽어 Noto Sans KR 가 실렸는지 본다 — 없으면 실패로 돌려준다(교훈 2026-10-18 «HTML 시험은 초록인데 PDF 는 글꼴 0»). |

- 새 패키지 없음: `pdf-lib` 1.17.1 · `fflate` 0.8.3(ZIP) · `puppeteer-core` 이미 있다.
- 응답은 4MB 조각으로 흘려보낸다(기존 `serveDownloadBytes` 와 같은 까닭 — 본문 PDF 는 40MB 를 넘는다).
- 재단 표시(크롭 마크)는 넣지 않는다 — 재단 여백 3mm 만. 제본소가 요구하면 `spec.ts` 에 한 줄로 더한다.

## 2. 판별 실제 쪽수는 어디서

발행 확정(`publish/finalize.ts` `insertArtifact`)이 판마다 `textbook_artifact.page_count` 를 적는다(PDF 를 다시 열어 센 값).
새 라우트 `GET /api/textbook/editions/{id}/binding` 이 `loadArtifacts` 로 그 값을 읽어 판마다 `{ 쪽수, 표지가 첫 쪽인가 }` 를 낸다.
본문 쪽수 = page_count − (표지가 첫 쪽이면 1). 장수 = ⌈본문 ÷ 2⌉.
책등(mm) = 장수 × 한 장 두께(80g 0.10 · 90g 0.11 · 100g 0.12) + 0.5 → 0.1mm 로 반올림. 5mm 미만이면 글자 없음, 4mm 미만이면 «무선 제본이 되는지 제본소에 확인» 한 줄.
옛 두 판 발행(`answer-pdf`)의 «기존 답지»는 대상이 아니다 — 학생용 · 교사용 · 정답과 해설 셋만.

## 3. 설정은 어디에 두나 — 1차는 DB 에 두지 않는다 (DB 변경 없음)

- 교재 설정 `textbook_edition.config` 의 계약은 `z.strictObject` 다(`textbookExchange.contract.ts:196`). 여기에 키를 더하면
  **옛 배포판이 그 교재를 읽다 거절한다** — 되돌림이 막힌다. 게다가 발행본은 잠겨 있고 설정은 매니페스트 해시에 든다. 쓰지 않는다.
- 다른 JSON 칸은 없다(교재 표의 JSONB 는 `config` · `outline` 뿐). 새 칸 · 새 표는 «DB 먼저 · 코드 나중»과 원장님 승인이 필요하다 — 만들지 않았다.
- 그래서 **1차는 이 브라우저에만 기억한다**(`localStorage` · 판본마다 열쇠 `textbook-binding:v1:{판본 id}`). 읽을 때 계약(`textbookBinding.contract.ts`)으로
  걸러 모르는 값 · 깨진 값은 버리고 기본값으로 연다. 다른 컴퓨터에서는 기본값으로 시작한다.
  서버에 남기려면(지점 공유 · 기기 사이) 판본 옆 새 표 하나가 필요하다 — 원장님께 여쭐 것.
- 내려받기 요청은 설정을 주소에 실어 보낸다(base64url JSON, 서버가 같은 계약으로 검증 — 연락처 40자 · 소개 80자 상한).

## 4. 코드 자리

| 자리 | 내용 |
|------|------|
| `src/lib/textbook/binding/spec.ts` | 제본소 사양 상수 하나(한 장 두께 · 여유 0.5 · 재단 여백 3 · 글자 최소 5 · 확인 4 · 안쪽 1mm) |
| `src/lib/textbook/binding/geometry.ts` | 본문 쪽수 · 장수 · 책등 · 펼침 치수 |
| `src/lib/textbook/binding/verticalText.ts` | 세운 글 묶음 규칙(1자 칸 · 2~3자 줄인 칸 · 4자 이상 눕힘 · 빈칸 0.3em) — 미리보기와 PDF 가 같은 함수 |
| `src/lib/textbook/binding/spread.ts` | 책등 꼴 넷 · 뒷표지 항목 · 펼침 HTML · CSS(화면 · 서버 공용, `"server-only"` 아님) |
| `src/lib/textbook/binding/bundle.server.ts` | 본문 PDF(표지 뺌) · 표지 펼침 PDF · 글꼴 확인 · ZIP |
| `src/contracts/textbookBinding.contract.ts` | 설정 · 판 정보 계약, 판별 기본값(정답과 해설 책등 꺼짐) |
| `src/app/api/textbook/editions/[editionId]/binding/route.ts` · `…/binding/bundle/route.ts` | 판 정보 · 묶음 내려받기 |
| `src/components/textbook/binding/BindingDialog.tsx` | H1 확정판 창(공용 `PickerDialog` 넓은 창) — 발행 뒤 내려받기 줄 두 곳 옆 «제본소 파일» |
| `src/app/dev/textbook-binding/page.dev.tsx` | 서버 없이 창을 띄우는 개발 화면(개발 빌드만) |

## 5. 운영 스위치 · 차례

- 스위치 **`TEXTBOOK_SPINE`** — 기존 교사별 스위치(`teacherFeatureEnabled`: `on` · `off` · 교사 id 목록)와 같은 꼴. 기본 꺼짐.
  꺼져 있으면 판 정보 라우트가 `{ enabled: false }` 를 내고 화면은 단추를 그리지 않는다. 묶음 라우트는 404.
- DB 변경 없음 → 배포 차례 제약 없음. 새 라우트는 읽기만 한다(발행본 · 산출물을 바꾸지 않는다).
- 실물 검수: `/dev/print-check` 의 `textbook-binding-spread-20261221`(대기) — 표지 펼침을 실제 크기로 뽑아 책등 폭 · 재단 여백 · 접는 자리 글자를 본다.

## 6. 남는 것 · 여쭐 것

- 설정을 서버에 남길지(기기 사이 · 지점 공유) — 남기면 새 표 하나(DB 먼저).
- 교사용 표시: 제목 뒤 «· 교사용»(원장님 결정)이 들어가므로, 판 색 띠의 글은 권 코드만 · 학원 이름 위 꼴의 벽돌색 띠는 글 없이 색만으로 했다(«교사용»이 두 번 찍히지 않게).
- 제본소가 생기면 `spec.ts` 만 고친다(한 장 두께 ㎛ · 여유 · 재단 여백 · 재단 표시).
