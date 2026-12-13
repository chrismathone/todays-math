- **[나안 · 좌우 대조](../../../design/mockups/cb-per-student-wire-20261213.html#b/edit)을 권합니다.** 왼쪽에서 반과 학생을 고르면 오른쪽에서 이름·반·QR, 문제, 총 인쇄 쪽수를 한 번에 대조할 수 있습니다.
- **같은 문제는 한 번 발행하고 학생 수만큼 배정합니다.** QR에는 서버가 배정을 찾는 임의 값과 쪽 정보만 넣고, 새 인쇄물 중 미지정 여분에만 기존 이름 판독을 씁니다.
- **검토할 기본값은 같은 문제 · 여분 1부 · 이름 인쇄입니다.** 조사와 시안까지만 진행했습니다. 화면과 기본값을 고르신 뒤 DB부터 적용하는 순서를 제안합니다.

# 개념 백지 학생별 인쇄와 QR 채점 · 화면 구성 네 안

2026-12-13 · D-07 · 기준 소스 `603140ee52` · [네 안 비교하기](../../../design/mockups/cb-per-student-wire-20261213.html) · [추천안 한눈에 보기](cb-per-student-wire-20261213/02-b.png) · [폰 촬영](cb-per-student-wire-20261213/20-phone.png)

파일을 내려받아 브라우저에서 열면 네트워크 없이 작동합니다. 위쪽 두 묶음에서 **구성안**과 **출제 → 학생별 지면 → 촬영·채점 → 채점 기록**을 바꿉니다. 안을 옮겨도 선택은 유지되고, «예시 초기화»로 처음 조건으로 돌아갑니다. 네 안 모두 같은 화면과 규칙을 공유하고 출제할 때의 배치와 이동 순서만 달리했습니다.

반·학생·선생님과 채점 결과는 가상 예시입니다. 문항은 저장소의 초5 «합동과 대칭»과 «약수와 배수» 일부를 사용했습니다. QR에는 예시 표시와 식별용 모의 값, 쪽 번호만 들어갑니다. 실제 발행, 로그인, 저장, 카메라, AI, DB와 연결되지 않습니다.

## 원장님이 고르실 것

| 선택 | 권하는 시작값 | 바꿔 보실 곳과 영향 |
|---|---|---|
| 출제 화면 | **나 · 좌우 대조** | 명단을 한 줄씩 확인하는 일이 잦으면 [라 · 배부표](../../../design/mockups/cb-per-student-wire-20261213.html#d/edit)도 비교해 주세요. |
| 문제 구성 | **같게** | «다르게»는 단원과 난이도별 수를 유지하고 문제를 학생별로 달리 뽑습니다. 겹치는 문항은 있을 수 있습니다. «학생별 지면»에서 두 학생에게 서로 다르게 나온 문항도 함께 봅니다. 직접 고른 문제는 같게 두었습니다. |
| 미지정 여분 | **1부** | ±로 0부부터 조절합니다. 1부에는 학생지의 모든 쪽이 들어갑니다. 문제를 달리 뽑은 경우 여분은 1번 문제 묶음을 씁니다. |
| 이름 칸 | **인쇄** | «빈칸»이면 반과 배정 순서만 인쇄합니다. 학생은 QR로 정해집니다. 미지정 지면에는 «여분»과 이름 쓸 자리를 둡니다. |

**인쇄량 예시**　솔빛반 6명 중 4명, 개념 질문 8개와 ○× 2개, 학생지 2쪽·채점표 1쪽입니다. [같은 문제와 여분 1부](cb-per-student-wire-20261213/10-paper.png)는 4명 × 2쪽 + 여분 2쪽 + 공통 채점표 1쪽으로 **11쪽**입니다. «다르게»는 채점표가 4부라 **14쪽**입니다. [이름 빈칸과 여분 2부](cb-per-student-wire-20261213/11-variants.png)로 바꾸면 **16쪽**입니다. [인쇄 확인](cb-per-student-wire-20261213/12-print.png)에서 배부 순서와 문제 번호를 대조할 수 있습니다. 실제 쪽수는 문항별 조판 결과를 합산해야 합니다.

## 출제 화면 비교

**[가 · 상단 배정](../../../design/mockups/cb-per-student-wire-20261213.html#a/edit)**　기존 날짜·인쇄 범위·저장·기록·인쇄 줄 밑에 반과 학생 줄을 끼웁니다. 왼쪽에 단원과 인쇄 설정, 오른쪽에 형식·문항 수 표와 제목을 둡니다. 익숙한 조작을 유지하고 다섯 형식을 곧바로 비교할 수 있습니다. 학생별 미리보기까지 내려가야 하므로 이름이나 부수를 바꿀 때 위아래 이동이 깁니다. [가안 전체](cb-per-student-wire-20261213/01-a.png)

**[나 · 좌우 대조](../../../design/mockups/cb-per-student-wire-20261213.html#b/edit)**　왼쪽은 반 → 학생 → 단원 → 문항 → 인쇄 설정 순서이고, 오른쪽은 선택한 한 사람의 머리와 지면, 총 쪽수와 인쇄 단추입니다. 교사가 배정한 명단과 학생에게 갈 종이를 한 화면에서 대조할 수 있어 이번 요청에 가장 잘 맞습니다. 난이도별 수를 자주 바꾸려면 문항 설정 창을 다시 열어야 합니다. [나안 전체](cb-per-student-wire-20261213/02-b.png)

**[다 · 단계별 진행](../../../design/mockups/cb-per-student-wire-20261213.html#c/edit/1)**　먼저 명단과 배부 순서를 확인하고, 다음에 문항을 구성한 뒤 마지막에 인쇄합니다. 학생이 없으면 다음 단계가 열리지 않고 이미 정한 값은 위 단계에 남습니다. 누락을 발견하기 쉽지만 미리보기에서 반이나 문항을 바꾸려면 앞 단계로 돌아갑니다. [반·학생](cb-per-student-wire-20261213/03-c-1.png) → [문항 구성](cb-per-student-wire-20261213/04-c-2.png) → [미리보기·인쇄](cb-per-student-wire-20261213/05-c-3.png)

**[라 · 배부표](../../../design/mockups/cb-per-student-wire-20261213.html#d/edit)**　위에 출제 조건을 세 줄로 모으고 아래는 학생별 순서표와 미리보기를 나란히 놓습니다. 각 행의 «보기»로 이름·문제 번호·쪽수와 여분을 차례로 검토하므로 학생마다 문제를 달리할 때 유리합니다. 명단이 길면 아래로 길어지고 세부 인쇄 설정을 보려면 창을 엽니다. [라안 전체](cb-per-student-wire-20261213/06-d.png)

## 공통 흐름

1. [반 고르기](cb-per-student-wire-20261213/07-class.png)에서 반을 바꾸면 이전 학생 선택을 지웁니다. [학생 고르기](cb-per-student-wire-20261213/08-students.png)에서 전원 또는 일부를 고릅니다. 검색으로 숨은 학생의 체크는 유지하고, 취소하면 이전 선택으로 돌아갑니다. 종강 반은 예시에 없습니다.
2. 단원과 [형식·문항 수](cb-per-student-wire-20261213/09-forms.png)를 고릅니다. [학생별 지면](../../../design/mockups/cb-per-student-wire-20261213.html#b/paper)에서 두 학생과 여분의 머리를 비교하고 «미리 볼 학생»을 바꾸거나 쪽을 눌러 확대합니다. «내 시험지에 저장»은 재사용할 출제 조건만 남기는 방향입니다.
3. [배정 QR 촬영](../../../design/mockups/cb-per-student-wire-20261213.html#b/scan/assigned)에서 교사는 이미 연결된 학생을 봅니다. 촬영 단추로 각 쪽을 찍고 [채점하기](cb-per-student-wire-20261213/14-grade.png)를 누르면 답 읽기와 채점이 이어집니다. 이름을 입력하거나 학생을 다시 고르는 단계가 없습니다. [폰 예시](../../../design/mockups/cb-per-student-wire-20261213.html#b/phone)는 같은 과정의 촬영 화면입니다.
4. [여분 · 한 명](../../../design/mockups/cb-per-student-wire-20261213.html#b/scan/spare)에서는 1쪽을 찍으면 최우주 학생에게 이어집니다. [여분 · 동명이인](../../../design/mockups/cb-per-student-wire-20261213.html#b/scan/name)에서 1쪽을 찍으면 [정로아 두 명을 반으로 구별하는 창](cb-per-student-wire-20261213/16-duplicate.png)이 열립니다. [다른 학생 지면](../../../design/mockups/cb-per-student-wire-20261213.html#b/scan/wrong)은 교사가 제출자가 다르다고 표시한 상황입니다. 채점을 멈추고 본인 지면이나 여분으로 다시 시작합니다.
5. [채점 기록](../../../design/mockups/cb-per-student-wire-20261213.html#b/records)은 한 인쇄 묶음으로 좁힌 예시입니다. 배정과 여분 제출, 촬영 중, 미제출, 공개 판정을 구분합니다. «확인 필요»를 고르고 나도윤의 [판정 보기](cb-per-student-wire-20261213/19-verdict.png)를 열면 반 이동과 판정 근거를 확인할 수 있습니다. 총점은 두지 않았습니다.

### 사용한 작업실 기준

수학 작업실의 현행 `:root`에서 남색 옆 메뉴 `#14243D`, 바탕 `#F4F6FA`, 실행 단추 `--learn-accent`(`#3B82F6`)를 가져왔습니다. 옆 메뉴는 240px, 활성 행은 `#304362`입니다. 이전 색상 예시보다 현재 수학 토큰을 우선했습니다. 상단의 시안 비교 줄은 검토용이며 실제 작업실에 추가할 메뉴가 아닙니다. [globals.css 82–109행](../../../../src/app/globals.css#L82-L109) · [Workroom.module.css 139–154행](../../../../src/components/unified/Workroom.module.css#L139-L154) · [Workroom.module.css 215–249행](../../../../src/components/unified/Workroom.module.css#L215-L249) · [CLAUDE.md 64–74행](../../../../CLAUDE.md#L64-L74) · [CLAUDE.md 87–104행](../../../../CLAUDE.md#L87-L104) · [작업실 구현 지도 78–80행](../../../design/workspace-ui-rules-20261008.md#L78-L80)

공용 `WorkspacePageHeader`, `PickerDialog`, `PaperStrip`, 기존 단원·문항 고르기와 문항 수 표, A4 본문·채점표, 인쇄용 글꼴을 파일 안에 포함했습니다. 배정 줄, 이름·반·QR 머리, 인쇄 확인과 촬영·기록은 이번 제안입니다. 쪽 번호와 꼬리말은 비교에 필요한 부분만 나타냈습니다. 긴 목록은 고르기 창에 두고 표에서는 단추로만 이동합니다. [DESIGN.md 32–52행](../../../../DESIGN.md#L32-L52) · [ConceptBlankPreview.tsx 13–44행](../../../../src/components/concept-blank/ConceptBlankPreview.tsx#L13-L44)

## 조사 1. 현재 출제 화면

| 자리 | 지금 하는 일 | 근거 |
|---|---|---|
| 수학 작업실 | «오늘의 개념» 아래 «개념 백지»가 있고 메뉴 권한으로 엽니다. 탭을 떠나면 숨겨 고르기를 유지합니다. 지점·문서 관련 값은 받지만 반과 학생을 고르는 입력은 없습니다. | [UnifiedWorkspace.tsx 348–364행](../../../../src/components/unified/UnifiedWorkspace.tsx#L348-L364) · [UnifiedWorkspace.tsx 2518–2532행](../../../../src/components/unified/UnifiedWorkspace.tsx#L2518-L2532) |
| 머리 줄 | 한국 날짜 기본값, 학생지·채점표·전체, 저장, 채점 기록, 인쇄하기 순서입니다. 처음에는 전체이며 아래 미리보기와 같은 값을 씁니다. 지점 소속이면 실제 저장 문구는 «우리학원 시험지에 저장»이고 시안은 지시서의 «내 시험지에 저장»을 썼습니다. | [ConceptBlankView.tsx 245–266행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L245-L266) · [ConceptBlankView.tsx 578–581행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L578-L581) · [ConceptBlankView.tsx 1074–1149행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L1074-L1149) · [accountAccess.contract.ts 221–223행](../../../../src/contracts/accountAccess.contract.ts#L221-L223) |
| 단원·형식 | 왼쪽 단원 요약을 누르면 학년·대단원·소단원 트리가 열립니다. 오른쪽 A 완전 백지, B 개념 질문과 ○×, C 문장 빈칸과 적용, D 개념 지도, E 그림 보고 쓰기마다 하·중·상 수 또는 직접 고르기를 정합니다. 아래에 제목이 있습니다. | [ConceptBlankUnitPicker.tsx 63–112행](../../../../src/components/concept-blank/ConceptBlankUnitPicker.tsx#L63-L112) · [ConceptBlankFormTable.tsx 57–131행](../../../../src/components/concept-blank/ConceptBlankFormTable.tsx#L57-L131) · [ConceptBlankView.tsx 1219–1247행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L1219-L1247) · [ConceptBlankView.tsx 1372–1452행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L1372-L1452) |
| 만들 지면·미리보기 | 선택을 조합하고 형식별 수·지면 코드를 보여 줍니다. 자동 고르기는 같은 입력이면 고정입니다. 직접 고르기는 문항 목록을 고정하고 글자 코드를 만들지 않습니다. 미리보기는 `PaperStrip`입니다. | [ConceptBlankView.tsx 686–752행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L686-L752) · [ConceptBlankView.tsx 1454–1525행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L1454-L1525) · [compose.ts 21–65행](../../../../src/lib/concept-blank/compose.ts#L21-L65) · [manualPick.ts 152–186행](../../../../src/lib/concept-blank/manualPick.ts#L152-L186) |
| 저장과 인쇄 | 저장은 날짜를 뺀 단원·형식·직접 고른 문항·제목으로 자료의 판을 만듭니다. 기록과 인쇄는 각각 새 탭입니다. 인쇄는 `/concept-blank/print?s=…&view=…&print=1`로 시작합니다. | [ConceptBlankView.tsx 257–267행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L257-L267) · [ConceptBlankView.tsx 944–969행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L944-L969) · [ConceptBlankView.tsx 1029–1033행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L1029-L1033) · [ConceptBlankView.tsx 1123–1149행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L1123-L1149) |

**반영 제안**　학생 명단을 재사용 자료·공유 주소·로컬 초안에 복사하지 않습니다. 자료를 다시 열면 오늘 권한으로 새로 선택합니다. 배정은 «인쇄하기»로 확정할 때 서버에 한 번만 만들고 미리보기와 채점표 단독 출력으로 미제출 기록을 만들지 않습니다.

## 조사 2. 발행 한 번과 QR 한 개의 의미

**같은 발행물의 같은 쪽을 프린터에서 여러 부 찍으면 QR이 같습니다.** 다른 쪽은 쪽 번호가 다릅니다. 출제 화면에서 «인쇄하기»를 새로 누르면 같은 문제라도 새 발행입니다. 같은 요청을 새로고침·재시도하거나 발행 번호로 다시 인쇄하는 경우만 같은 지면으로 돌아갑니다. [26 §13.3 438–449행](../../26-concept-blank.md#L438-L449) · [IssuePrint.tsx 28–46행](../../../../src/components/concept-blank/IssuePrint.tsx#L28-L46) · [issuance.ts 241–266행](../../../../src/lib/concept-blank/scan/issuance.ts#L241-L266) · [인쇄 페이지 36–85행](../../../../src/app/%28main%29/concept-blank/print/page.tsx#L36-L85)

| 구분 | 현재 저장·표시 방식 | 근거 |
|---|---|---|
| 발행 | `IssuePrint`가 `{requestId, selection}`을 `POST /api/concept-blank/scan/issued`로 보냅니다. 교사와 요청 번호가 같으면 재사용하고 같은 번호에 다른 선택은 409입니다. 서버 조판 후 짧은 트랜잭션에서 동시 재시도를 하나로 모읍니다. | [conceptBlankScanIssued.contract.ts 4–10행](../../../../src/contracts/conceptBlankScanIssued.contract.ts#L4-L10) · [issuance.ts 267–319행](../../../../src/lib/concept-blank/scan/issuance.ts#L267-L319) |
| 서버 동결 | `concept_blank_printed_sheet`의 `snapshot`은 당시 은행·질문·판정 목표·답 칸, `layout`은 쪽·표식·QR·답 칸·문항 번호의 실제 위치, `render_artifact`는 쪽별 HTML·CSS와 글꼴 지문입니다. 저장한 산출물의 SHA-256을 확인하고 재인쇄합니다. 브라우저가 좌표를 정하지 않습니다. | [snapshot.ts 55–86행](../../../../src/lib/concept-blank/scan/snapshot.ts#L55-L86) · [snapshot.ts 285–333행](../../../../src/lib/concept-blank/scan/snapshot.ts#L285-L333) · [paperMeasure.ts 5–125행](../../../../src/lib/concept-blank/scan/paperMeasure.ts#L5-L125) · [paper.server.ts 27–119행](../../../../src/lib/concept-blank/scan/paper.server.ts#L27-L119) · [issuance.ts 322–353행](../../../../src/lib/concept-blank/scan/issuance.ts#L322-L353) |
| QR 안 | `/concept-blank/scan?p=<발행 UUID>&page=<쪽>&part=student`입니다. 서비스 출처와 경로·매개변수를 검증합니다. 학생·이름·반·문항·정답·좌표·접근 권한은 들어 있지 않습니다. 미리보기의 글자 지면 코드는 문제 구성을 가리킵니다. | [layout.ts 9–65행](../../../../src/lib/concept-blank/scan/layout.ts#L9-L65) · [conceptBlankScanIssued.contract.ts 146–152행](../../../../src/contracts/conceptBlankScanIssued.contract.ts#L146-L152) · [ConceptBlankView.tsx 745–752행](../../../../src/components/concept-blank/ConceptBlankView.tsx#L745-L752) |
| 종이 위 | 현행 학생지 첫 머리는 학습일과 이름·반 빈칸, 다음 쪽은 간소 머리입니다. 학생지 쪽마다 오른쪽 위에 20mm QR과 모서리에서 5mm 떨어진 3mm 표식 네 개가 있습니다. QR은 오류 정정 M, 여백 네 칸입니다. 교사용 채점표는 QR·표식이 없습니다. | [PaperParts.tsx 155–213행](../../../../src/components/concept-blank/paper/PaperParts.tsx#L155-L213) · [IssuedPaper.tsx 9–74행](../../../../src/components/concept-blank/IssuedPaper.tsx#L9-L74) · [issuedPaper.module.css 4–44행](../../../../src/components/concept-blank/issuedPaper.module.css#L4-L44) · [paper.server.ts 60–82행](../../../../src/lib/concept-blank/scan/paper.server.ts#L60-L82) |

**시점이 다른 기록**　[26 §13.3 438–442행](../../26-concept-blank.md#L438-L442)의 «양쪽에 QR»은 [사진 채점 출고 후속 353–358행](cb-scan-ship.md#L353-L358)과 현재 코드에서 학생지 전용으로 바뀌었습니다. [출고 기록 304–307행](cb-scan-ship.md#L304-L307)의 «같은 고르기 재사용»은 12월 2일의 요청 단위 규칙이 대체했습니다. 현행 발행에 실패하면 안내와 함께 QR 없이 인쇄할 수 있습니다([IssuePrint.tsx 71–96행](../../../../src/components/concept-blank/IssuePrint.tsx#L71-L96)). 새 학생별 인쇄는 실패 시 멈추고 같은 요청으로 재시도해야 합니다. 배정이 빠진 종이를 정상 발행처럼 내보내지 않습니다.

## 조사 3. 학생 연결과 채점 비용

### 지금

- 교사 촬영의 첫 화면은 **1쪽 전체 촬영**입니다. 학생이 정해질 때까지 뒤에 찍은 쪽은 대기합니다. 학생 로그인은 본인에게 고정됩니다. 2쪽 이후로 들어가면 이 발행에 촬영 중인 제출이 하나인지 보고 재개하는 길도 있습니다. [ScanApp.tsx 73–122행](../../../../src/components/concept-blank/scan/ScanApp.tsx#L73-L122) · [ScanApp.tsx 302–365행](../../../../src/components/concept-blank/scan/ScanApp.tsx#L302-L365) · [ScanApp.tsx 486–525행](../../../../src/components/concept-blank/scan/ScanApp.tsx#L486-L525) · [출고 후속 355–360행](cb-scan-ship.md#L355-L360)
- `concept_blank_scan_name_capture`에 아직 미연결인 1쪽을 둡니다. 이름 상태가 `read`이고 유니코드 NFC 정규화와 공백 제거 후 발행·촬영 교사의 현재 `ownerScope` **교집합 전체**에서 한 명일 때만 자동 연결합니다. 학생 하나가 여러 반에 보여도 학생 ID로 한 번 셉니다. 고르기 창의 50명 제한은 유일성 기준에 쓰지 않습니다. [26 §13.6 506–515행](../../26-concept-blank.md#L506-L515) · [issuance.ts 367–416행](../../../../src/lib/concept-blank/scan/issuance.ts#L367-L416) · [issuance.ts 454–488행](../../../../src/lib/concept-blank/scan/issuance.ts#L454-L488) · [name.ts 18–25행](../../../../src/lib/concept-blank/scan/name.ts#L18-L25) · [name.ts 55–86행](../../../../src/lib/concept-blank/scan/name.ts#L55-L86)
- 동명·흐림·빈칸·일치 없음은 교사가 확인합니다. 현행 코드는 비슷한 이름과 명단의 구분 꼬리를 후보 제안에만 씁니다. 직접 선택 후 한 트랜잭션에서 제출에 사진과 판독을 옮깁니다. 학생 확정 전에는 채점·공개하지 않습니다. 교사가 소유 학생을 바꾸는 기존 기능은 공개 전, 작업이 없고 권한과 수정 번호가 맞을 때만 작동합니다. 학생 계정 소유자는 바뀌지 않습니다. [ScanNameCapture.tsx 338–423행](../../../../src/components/concept-blank/scan/ScanNameCapture.tsx#L338-L423) · [nameCapture.ts 197–293행](../../../../src/lib/concept-blank/scan/nameCapture.ts#L197-L293) · [name.ts 87–156행](../../../../src/lib/concept-blank/scan/name.ts#L87-L156)
- **1쪽 이름과 답은 모델 한 번으로 함께 읽습니다.** `written_name`을 따로 반환하고 2쪽 이후에는 버립니다. 이미 읽은 사진의 모든 답 칸이 있으면 건너뜁니다. 일반 제출 경로도 현재 `readScanPageWithName`을 사용합니다. 읽기가 끝나면 `gradeAfterRead`가 채점으로 잇습니다. [read.ts 123–186행](../../../../src/lib/concept-blank/scan/read.ts#L123-L186) · [jobs.ts 259–320행](../../../../src/lib/concept-blank/scan/jobs.ts#L259-L320) · [httpHandlers.ts 317–334행](../../../../src/lib/concept-blank/scan/httpHandlers.ts#L317-L334) · [이름 연결 출고 기록 264–274행](cb-scan-ship.md#L264-L274)

### 배정 QR을 쓰면

| 상황 | 없앨 일 | 남길 일 |
|---|---|---|
| 교사가 배정 QR을 연 경우 | 이름 촬영 임시 행·선판독 대기, 손글씨 이름 요청·저장·후보 검색, 학생 선택·임의 변경 | 로그인·현재 권한 확인 → 배정 학생·반 표시 → 모든 쪽 수동 촬영과 쪽별 QR 대조 → «채점하기» 한 번 → 답 판독·채점·학생 기록 |
| 이름을 인쇄하지 않은 배정지 | 이름을 다시 입력하거나 학생을 추측하는 단계 | 종이의 배정 순서와 서버 배정으로 구별합니다. 좌표와 답 판독은 같습니다. |
| 교사가 미지정 여분 또는 옛 지면을 연 경우 | 추가 이름 전용 사진이나 이미 읽은 1쪽 재호출 | 기존 이름 읽기와 불명·동명 고르기 창을 유지합니다. 학생 계정으로 여는 경우는 기존 본인 인증을 우선합니다. |
| 남의 배정지를 낸 경우 | 이름으로 소유자를 자동 변경하거나 조용히 여분으로 전환하는 처리 | 다른 학생 계정에는 배정 학생 정보를 보여 주기 전에 거절합니다. 교사는 «다른 학생 지면»으로 중단합니다. 본인 지면을 다시 주거나 새 여분을 씁니다. 같은 묶음의 기존 제출은 다시 열며, 다른 문제 묶음이나 기존 제출에 덮어쓰지 않습니다. |

**비용 판단**　이름 관련 지시문과 응답, 후보 대조, 임시 촬영·재시도 부담이 줄 수 있습니다. 현재 이름 전용 모델 호출이 따로 없으므로 **학생당 1회 절감**으로 예산을 잡을 근거가 없습니다. 같은 2쪽이 모두 판독 대상이면 정상 경로의 쪽 판독은 전후 모두 2회입니다. 채점·첨삭, 비용 선예약과 대기열·재시도는 남습니다. 실제 금액은 추후 같은 지면으로 입력·출력 사용량과 재촬영률을 비교합니다. [26 §13.4 461–474행](../../26-concept-blank.md#L461-L474) · [판독 측정 범위 287행](cb-scan-ship.md#L287)

**개인정보 처리 제안**　화면에서만 이름을 숨겨도 원본 사진에는 남습니다. 배정지에는 이름 필드 없는 별도 판독 지시문·응답 규격과 판 번호를 쓰고, 지면을 검증한 뒤 외부 AI용 사본에서 모든 쪽의 이름·반·QR을 같은 크기의 흰 영역으로 가립니다. 여분의 첫 쪽은 이름을 읽을 수 있게 둡니다. 비공개 원본과 판독용 사본을 구분하고, 가릴 영역을 확정할 수 없으면 재촬영합니다. 이는 시안의 제안이며 현재 경로에는 이 가림 처리가 없습니다. 보존·삭제 규칙은 유지합니다(미연결·미사용 사진 7일, 사용 사진 30일). 학생 식별과 권한은 서버 규칙으로 판단합니다. [기존 사진 전송 506–512행](../../26-concept-blank.md#L506-L512) · [보존 기준 287행](cb-scan-ship.md#L287) · [TypeSafe 설계 지침](https://docs.typesafe.ai/concepts/how-to-build-with-system-one)

### 배정 시점과 공개 시점은 별개

공개된 판정을 쓰는 트랜잭션에서 `concept_blank_scan_submission_context`에 제출당 한 번 학생·연결 방식·학교급·지점·에이와 연결과 원본 세대(`epoch`)·그때 반·수강을 저장합니다. 그때 반은 발행 지점과 교사 범위에 드는 현재 반이 하나면 기록하고, 여럿이면 `ambiguous`, 없으면 `none`입니다. 로컬 반은 `local`, 이 표 이전 기록은 `legacy-unknown`입니다. 대표 반이나 지금 반을 소급 기입하지 않습니다. 재채점·교사 수정·반 이동에도 처음 공개 맥락은 유지합니다. [26 §13.7 527–537행](../../26-concept-blank.md#L527-L537) · [submissionContext.ts 42–156행](../../../../src/lib/concept-blank/scan/submissionContext.ts#L42-L156) · [jobs.ts 482–488행](../../../../src/lib/concept-blank/scan/jobs.ts#L482-L488)

기록은 학생별 공개 판정 개수를 보여 주며 «그때 반»과 달라진 «지금 반»을 나눕니다. 현재 목록은 제출 중심입니다. 시안의 «배정·미제출»은 선택한 인쇄 묶음에 한해 **현재 배정 열람 권한을 먼저 확인한 뒤** 제출을 붙이는 제안입니다. 요약만 허용된 교사에게 미제출 명단·사진·답·첨삭 권한을 새로 주지 않습니다. 요약 상세에는 판정과 허용된 확인 사유만 둡니다. 에이와로 보내는 반도 최초 맥락의 단일 반과 같은 원본 세대 조건을 유지합니다. [records.ts 119–201행](../../../../src/lib/concept-blank/scan/records.ts#L119-L201) · [ScanRecordsApp.tsx 42–70행](../../../../src/components/concept-blank/records/ScanRecordsApp.tsx#L42-L70) · [읽기 전용 요약 539–557행](../../26-concept-blank.md#L539-L557) · [managedConceptBlankRecords.ts 69–94행](../../../../src/lib/eywa/managedConceptBlankRecords.ts#L69-L94)

## 조사 4. 에이와 명단과 고를 수 있는 범위

**담당 교사가 바뀐 반이 핵심입니다.** 에이와의 반 담당은 바뀌어도 `class.user_id`는 처음 만든 사람으로 남을 수 있습니다. 일반 수업 메뉴에 보이는 학생을 그대로 개인별 인쇄에 열면 새 담당자가 출력한 종이를 현재 사진 채점에서 받지 못할 수 있습니다. 반대로 처음 만든 사람에게 지금 담당하지 않는 반을 노출할 위험도 있습니다.

| 경로 | 조사한 현재 규칙 | 근거 |
|---|---|---|
| 동기화 | 확인된 계정과 대상 지점의 수학 반을 원본 ID로 연결합니다. 새 반을 만들 때 교사를 소유자로 적고, 이후 담당 배정은 `classMembership`, 학생과 복수 수강은 학생 원본 ID와 `studentEnrollment`로 갱신합니다. 수학 수강이 없을 때 가짜 반을 만들지 않습니다. | [managedRelations.ts 167–205행](../../../../src/lib/eywa/managedRelations.ts#L167-L205) · [managedRelations.ts 220–285행](../../../../src/lib/eywa/managedRelations.ts#L220-L285) · [managedRelations.ts 300–329행](../../../../src/lib/eywa/managedRelations.ts#L300-L329) · [managedRelations.ts 354–415행](../../../../src/lib/eywa/managedRelations.ts#L354-L415) · [managedRelations.ts 465–493행](../../../../src/lib/eywa/managedRelations.ts#L465-L493) |
| 반·학생 일반 조회 | `GET /api/classes`는 기본 `class:read`, `GET /api/students?classId=…`는 `student:read`를 확인합니다. 둘 다 페이지로 나뉩니다. 관리형 계정은 에이와 권한의 유효 기간, 같은 지점, 활성 담당 관계와 권한 판을 봅니다. 지점 관리자 범위와 로컬 반 규칙은 별도로 있습니다. 위임은 읽기만 가능합니다. | [반 조회 107–125행](../../../../src/app/api/classes/route.ts#L107-L125) · [listClasses.ts 28–87행](../../../../src/lib/class/listClasses.ts#L28-L87) · [학생 조회 76–125행](../../../../src/app/api/students/route.ts#L76-L125) · [classAccess.ts 42–117행](../../../../src/lib/classAccess.ts#L42-L117) · [relationPolicy.ts 33–48행](../../../../src/lib/eywa/relationPolicy.ts#L33-L48) · [relationPolicy.ts 82–106행](../../../../src/lib/eywa/relationPolicy.ts#L82-L106) |
| 현재 수강 | 에이와 학생은 대표 반에 의존하지 않습니다. 한국 날짜 기준 시작일 포함, 일반 종료일 포함, 전출 종료일 제외, 종료 처리·퇴원·테스트 학생 제외입니다. 학생 목록의 기본 조회와 현재 채점 후보에는 휴원 학생도 들어갑니다. 로컬 학생은 소속 반 기준입니다. | [classAccess.ts 152–216행](../../../../src/lib/classAccess.ts#L152-L216) · [relationPolicy.ts 59–73행](../../../../src/lib/eywa/relationPolicy.ts#L59-L73) · [issuance.ts 424–452행](../../../../src/lib/concept-blank/scan/issuance.ts#L424-L452) |
| 사진 채점 | 승인·정지·삭제·`conceptBlank` 메뉴를 다시 확인합니다. 일반 교사는 본인 소유이며 지점이 같거나 지점 없는 행, 정규화한 지점 원장·관리자는 같은 지점, 최고관리자는 전체가 소유 범위입니다. 촬영 교사는 발행물과 학생 모두에 권한이 있어야 합니다. 채점용 수강 조회 SQL 자체에는 `classMembership`·반 활성·종강 검사가 없습니다. | [ownerScope.ts 104–117행](../../../../src/lib/ownerScope.ts#L104-L117) · [issuance.ts 73–109행](../../../../src/lib/concept-blank/scan/issuance.ts#L73-L109) · [issuance.ts 171–209행](../../../../src/lib/concept-blank/scan/issuance.ts#L171-L209) · [issuance.ts 424–488행](../../../../src/lib/concept-blank/scan/issuance.ts#L424-L488) |

**첫 배정의 안전한 범위 제안**

- 개념 백지 메뉴, 현재 지점·반 조회와 학생 조회, 학생에게 시험지를 배정할 권한(기존 `test:write` 활용 제안), 현재 채점 가능 범위를 **같은 반·같은 학생에서 모두** 확인합니다. 두 권한 체계가 다르면 인쇄 전에 알려 주고 그 학생을 조용히 빼지 않습니다. 소유자와 담당이 다른 반까지 열려면 발행·촬영·기록에서 쓸 담당 권한 기준을 함께 정해야 합니다.
- 활성 수학 반만 보이고 이미 종강한 반은 제외합니다. 종강 기준을 보완하는 별도 작업은 이 시안에 포함하지 않았습니다. 새 배정에서는 휴원도 제외하는 보수적인 가정입니다. 과거 기록의 열람 범위는 유지합니다. [기존 배정 화면의 명단 규칙 142–176행](../../../../src/lib/commercialWorkbooks/server/policy.ts#L142-L176)
- «전원»은 현재 검색 결과나 첫 페이지보다 넓은 **배정 가능한 전체 명단**입니다. 복수 수강은 선택한 반에 실제 수강이 있는지 확인하고 같은 학생 ID는 한 번만 담습니다. 인쇄 직전 변동이 있으면 명단을 다시 보여 주고 재확인합니다. 조판이 끝난 뒤 저장 트랜잭션 안에서 `assertClassWrite`와 `assertStudentEnrollment`에 해당하는 검사를 반복합니다. [classAccess.ts 391–457행](../../../../src/lib/classAccess.ts#L391-L457)

## 조사 5. 학생별 발행과 DB 초안

**제안 관계**　한 번의 인쇄 → 문제 구성별 발행 지면 → 학생별 배정 또는 미지정 여분 → 실제 제출 → 최초 공개 맥락입니다. 같은 문제를 4명에게 주고 여분 1부를 만들면 인쇄 묶음 1건, 동결 지면 1건, 학생 배정 4행, 여분 1행입니다. 인쇄만 한 시점의 제출과 최초 공개 맥락은 각각 0건입니다.

| 단위 | 저장과 제약 제안 |
|---|---|
| 인쇄 묶음 `concept_blank_print_batch`(신규 가칭) | 교사·지점·선택 반·요청 번호·조건 지문·정렬·학생 수·여분 수·이름 인쇄 여부를 보존합니다. `(교사, 요청 번호)`는 유일하게 두고 동일 요청에 명단이나 설정이 다르면 409로 멈춥니다. 명단은 인증된 POST 본문에서만 받습니다. |
| 발행 `concept_blank_printed_sheet`(기존) | 같은 문제면 1건입니다. 다르게 뽑으면 실제로 선택한 문항·순서·목표가 같은 묶음마다 한 건을 동결합니다. 각각 별도 발행 요청 번호가 있어야 기존 교사·요청 번호 유일 제약과 충돌하지 않습니다. 묶음과 각 발행 번호의 관계를 보존하고 채점표는 문제 구성별 한 부씩 둡니다. |
| `concept_blank_print_assignment`(신규 가칭) | 각 부에 묶음·발행·순서·구분·학생·배정 당시 반/수강·시각·실제 인쇄할 머리와 QR의 동결 자료·지문을 둡니다. 학생 배정만 학생 FK 필수, 여분만 비어 있도록 검사합니다. 묶음별 순서, 묶음별 배정 학생, 불투명한 QR 참조는 각각 유일해야 합니다. 미지정 여분도 한 부에 한 행이며 제출자가 정해져도 최초 배정 사실은 바꾸지 않습니다. |
| 기존 제출과 이름 임시 촬영 | 배정 참조를 선택적으로 더해 옛 행을 그대로 읽습니다. 미지정 여분의 임시 촬영에도 어느 부인지 남깁니다. 제출의 학생 FK는 계속 필수입니다. 배정·발행·묶음·학생의 일치와 여분의 첫 연결을 한 트랜잭션에서 확인합니다. 기존 `(발행, 학생)` 유일성을 유지하고 새 묶음에는 `(묶음, 학생)`과 실제 사용한 배정별 제출도 한 건으로 제한합니다. 여러 문제 묶음이나 여분을 가로지른 중복 제출도 막습니다. |
| 최초 공개와 연결 근거 | `assigned-qr` 같은 연결 방식을 별도로 구분합니다. 촬영 주체는 기존 학생·교사 칸에 보존합니다. 배정지의 손글씨 이름·상태는 비워 두고 «이름 일치»를 꾸미지 않습니다. 공개 시점의 `class_basis`와 배정 당시 반은 독립적으로 둡니다. |

**현행 제약**　발행 표의 스냅숏·좌표·산출물은 각각 1판이며 기존 응답은 엄격합니다. `name_match_method`와 공개 맥락의 `student_link_method`는 네 방식만 허용합니다. 위 초안을 채택하면 **두 DB 검사식, 계약의 열거형, `scanLinkMethod`와 표시·조회 코드**를 같이 준비해야 합니다. 새 표는 기존처럼 행 수준 보안(RLS)을 켜고 브라우저 역할과 공개 접근을 회수합니다. 과거 마이그레이션과 최초 공개 행은 고치지 않습니다.

[발행·제출 표 5–55행](../../../../prisma/migrations/20261125120000_concept_blank_scan/migration.sql#L5-L55) · [서버 전용 권한 268–296행](../../../../prisma/migrations/20261125120000_concept_blank_scan/migration.sql#L268-L296) · [이름 연결 제약 3–25행](../../../../prisma/migrations/20261125190000_concept_blank_scan_names/migration.sql#L3-L25) · [같은 시험지의 중복 제출 차단 1–5행](../../../../prisma/migrations/20261202120000_concept_blank_scan_one_submission/migration.sql#L1-L5) · [최초 공개 맥락 9–49행](../../../../prisma/migrations/20261207120000_concept_blank_scan_submission_context/migration.sql#L9-L49) · [conceptBlankScanName.contract.ts 26–46행](../../../../src/contracts/conceptBlankScanName.contract.ts#L26-L46) · [submissionContext.ts 8–49행](../../../../src/lib/concept-blank/scan/submissionContext.ts#L8-L49) · [submission.ts 182–263행](../../../../src/lib/concept-blank/scan/submission.ts#L182-L263)

### QR·좌표·사진을 함께 바꾸는 방법

1. **주소**　옛 `p` 주소는 유지합니다. 새 학생지의 예는 `/concept-blank/scan?a=<무작위 배정 참조>&page=<쪽>&part=student`입니다. `a`와 `p`는 양자택일이고 중복·변조·혼합 주소는 거절합니다. `a`는 추측하기 어려운 부별 임의 값으로, 이름·반·학생 ID·에이와 ID·답을 싣지 않습니다. 조회용 지문과 재인쇄에 필요한 원본 QR 산출물은 서버에서 보호합니다. 로그와 통계에 주소 원문을 남기지 않습니다.
2. **인증·재개**　로그인·첫 비밀번호 변경 후에도 새 주소를 보존합니다. 주소만으로 학생 정보를 내려주지 않고 서버가 발행·배정·로그인 주체·현재 권한을 대조합니다. 배정지에서는 요청이 보낸 학생 번호를 믿지 않습니다. 2쪽 이후 재개도 같은 배정의 제출만 엽니다. 옛 발행 번호 직접 호출, 이름 촬영, 학생 변경, 사진 교체, 작업 재개·재인쇄에서도 새 지면을 미지정으로 우회할 수 없게 합니다. [navigation.ts 9–45행](../../../../src/lib/concept-blank/scan/navigation.ts#L9-L45) · [studentReturnTo.ts 10–28행](../../../../src/lib/learn/studentReturnTo.ts#L10-L28) · [QR 진입 16–61행](../../../../src/app/%28main%29/concept-blank/scan/page.tsx#L16-L61) · [ScanApp.tsx 84–122행](../../../../src/components/concept-blank/scan/ScanApp.tsx#L84-L122)
3. **동결**　이름·반·QR 영역의 폭과 높이를 고정합니다. 같은 문제면 본문·답 칸·쪽 순서를 공유하고, 학생별로 실제 인쇄될 머리와 QR을 조합한 최종 결과를 서버에서 검증해 보존합니다. 긴 이름·반명·제목과 다음 쪽을 포함해 표식, QR, 문항 번호, 모든 답 칸의 순서와 좌표가 일치할 때만 공통 좌표를 씁니다. 다르면 발행을 멈추거나 별도의 조판과 좌표로 동결합니다. 다른 문제 묶음에 첫 묶음의 좌표를 복사하지 않습니다. 재인쇄는 해당 배정의 저장 결과를 열고 재시험은 새 묶음을 만듭니다. [layout.ts 47–65행](../../../../src/lib/concept-blank/scan/layout.ts#L47-L65) · [conceptBlankScanIssued.contract.ts 42–68행](../../../../src/contracts/conceptBlankScanIssued.contract.ts#L42-L68) · [conceptBlankScanIssued.contract.ts 125–152행](../../../../src/contracts/conceptBlankScanIssued.contract.ts#L125-L152)
4. **사진 맞춤**　현재는 QR을 직접 풀거나 실패 시 네 모서리와 기대 QR의 무늬를 쪽별로 맞댑니다. 네 표식으로 맞춘 지면과 QR의 위치가 허용 오차 2.5mm 안에서 하나로 정해져야 합니다. 새 판은 폰의 안내와 서버 모두 **배정된 부의 실제 QR·쪽**으로 대조합니다. 한 학생의 1쪽과 다른 학생의 2쪽이 같은 좌표라도 합치지 않습니다. 무늬 대조만으로 배정을 확정하지 못하면 다시 찍습니다. 다른 학생들의 QR 목록을 폰에 내려주지 않습니다. [qrMatch.ts 32–55행](../../../../src/lib/concept-blank/scan/qrMatch.ts#L32-L55) · [qrMatch.ts 236–249행](../../../../src/lib/concept-blank/scan/qrMatch.ts#L236-L249) · [qrMatch.ts 305–336행](../../../../src/lib/concept-blank/scan/qrMatch.ts#L305-L336) · [photo.server.ts 232–293행](../../../../src/lib/concept-blank/scan/photo.server.ts#L232-L293) · [registration.ts 257–278행](../../../../src/lib/concept-blank/scan/registration.ts#L257-L278) · [submission.ts 453–471행](../../../../src/lib/concept-blank/scan/submission.ts#L453-L471)
5. **배부와 정정**　프린터의 «여러 부»는 같은 QR을 복사하므로 배정지와 여분을 서비스에서 모두 만들고 프린터 부수는 1로 안내합니다. QR은 어느 학생에게 준 종이인지 알려 줍니다. 실제로 글을 쓴 사람은 교사가 대조해야 합니다. 첫 배포에서는 다른 학생의 종이에 쓴 답을 자동 이전하지 않습니다. 이미 공개된 기록을 옮기는 절차는 별도 결정으로 남깁니다.

## 적용 순서와 되돌림 하한 초안

| 차례 | 적용할 내용 | 되돌림 기준 |
|---|---|---|
| 1. DB 먼저 | 새 마이그레이션으로 묶음·배정·선택 참조·유일 제약·검사식·서버 전용 권한을 준비합니다. 옛 행은 비어 있는 참조를 허용하고 새 값은 아직 쓰지 않습니다. | 기존 판이 새 DB에서 옛 경로를 그대로 처리하는지 확인합니다. 기존 행을 채워 넣거나 지우지 않습니다. |
| 2. 읽기 코드 | 옛 QR과 새 QR, 배정·연결 방식, 로그인 복귀, 권한, 사진 대조, 저장·채점 작업자, 재인쇄, 기록·요약·피드가 새 데이터를 읽고 보호하는 판을 먼저 배포합니다. 새 발행은 닫아 둡니다. 기존 탭의 엄격한 계약에는 새 필드를 내리지 않고 새 요청만 별도 계약을 사용합니다. | 모든 서버와 작업자에서 통과한 **읽기 판의 실제 커밋**을 기록합니다. 이 시안 단계에서는 하한의 커밋을 정할 수 없습니다. |
| 3. 쓰기 코드 | 읽기 판의 운영 성공 후 새 발행을 제한적으로 엽니다. 같은 문제·학생별 배정·여분을 먼저 확인하고 다른 문제 발행은 선택 시 별도 검증합니다. | **배정 한 행 저장 또는 새 QR 한 장 발행 중 먼저 일어난 때부터** 위 읽기 판이 하한입니다. 그 아래 코드로 공유 DB를 열거나 운영을 되돌리지 않습니다. |
| 4. 장애 시 | 새 배정 발행을 우선 끕니다. 기존 QR 인식·재인쇄·기록 읽기는 유지합니다. 대기 중인 이름·판독·채점 작업은 호환 작업자로 처리하거나 명시적으로 취소합니다. | 하한 이상에서만 복구합니다. 배정·동결 산출물·사진·판정·최초 공개 근거를 지우는 역마이그레이션은 하지 않습니다. |

근거는 [26 §13.5 489–503행](../../26-concept-blank.md#L489-L503)의 DB 선행, [이름 작업 되돌림 515행](../../26-concept-blank.md#L515), [기존 탭 응답 호환 575–581행](../../26-concept-blank.md#L575-L581)입니다. 구현 전에는 담당 변경·복수 수강·권한 만료, 촬영 중 반 이동, 같은 학생의 여분 재제출, 동시 요청·재시도, 긴 반명과 이름, 구판과 신판 혼합, 다른 학생 쪽이 섞인 사진, 실제 종이·폰 촬영과 가림 후 판독 품질을 검증해야 합니다.

## 헤드리스 Chrome 검증과 PNG

**20장 모두 넘침 0건 · 겹침 0건**입니다. 로컬 Chrome 158.0.8127.109에서 외부 통신을 끄고 파일을 직접 열었습니다. 교사 화면은 1280 × 960, 폰 촬영 화면은 390 × 844, 기기 배율은 1입니다. 긴 화면은 전체 길이로, 열린 창은 화면에 보이는 높이로 찍었습니다. 안마다 공통 단계로 넘어갈 수 있어 공통 PNG는 나안에서 한 번씩만 찍었습니다.

| 번호 | 화면 | PNG 크기 | 넘침 | 겹침 |
|---|---|---:|---:|---:|
| 01 | [가 · 상단 배정](cb-per-student-wire-20261213/01-a.png) | 1280 × 1899 | 0 | 0 |
| 02 | [나 · 좌우 대조](cb-per-student-wire-20261213/02-b.png) | 1280 × 1088 | 0 | 0 |
| 03 | [다 1 · 반과 학생](cb-per-student-wire-20261213/03-c-1.png) | 1280 × 960 | 0 | 0 |
| 04 | [다 2 · 문항 구성](cb-per-student-wire-20261213/04-c-2.png) | 1280 × 960 | 0 | 0 |
| 05 | [다 3 · 미리보기와 인쇄](cb-per-student-wire-20261213/05-c-3.png) | 1280 × 1300 | 0 | 0 |
| 06 | [라 · 배부표](cb-per-student-wire-20261213/06-d.png) | 1280 × 1202 | 0 | 0 |
| 07 | [반 고르기](cb-per-student-wire-20261213/07-class.png) | 1280 × 960 | 0 | 0 |
| 08 | [학생 고르기](cb-per-student-wire-20261213/08-students.png) | 1280 × 960 | 0 | 0 |
| 09 | [형식과 문항 수](cb-per-student-wire-20261213/09-forms.png) | 1280 × 960 | 0 | 0 |
| 10 | [지면 머리 · 이름 인쇄와 여분](cb-per-student-wire-20261213/10-paper.png) | 1280 × 1497 | 0 | 0 |
| 11 | [다른 문제 · 이름 빈칸과 여분 2부](cb-per-student-wire-20261213/11-variants.png) | 1280 × 1605 | 0 | 0 |
| 12 | [배부 순서와 인쇄 확인](cb-per-student-wire-20261213/12-print.png) | 1280 × 960 | 0 | 0 |
| 13 | [배정 QR로 학생 확인](cb-per-student-wire-20261213/13-assigned.png) | 1280 × 960 | 0 | 0 |
| 14 | [모든 쪽 촬영 뒤 채점](cb-per-student-wire-20261213/14-grade.png) | 1280 × 960 | 0 | 0 |
| 15 | [여분의 첫 쪽 촬영](cb-per-student-wire-20261213/15-spare.png) | 1280 × 960 | 0 | 0 |
| 16 | [동명이인 확인](cb-per-student-wire-20261213/16-duplicate.png) | 1280 × 960 | 0 | 0 |
| 17 | [다른 학생 지면 중단](cb-per-student-wire-20261213/17-mismatch.png) | 1280 × 960 | 0 | 0 |
| 18 | [학생별 채점 기록](cb-per-student-wire-20261213/18-records.png) | 1280 × 960 | 0 | 0 |
| 19 | [읽기 전용 판정 보기](cb-per-student-wire-20261213/19-verdict.png) | 1280 × 960 | 0 | 0 |
| 20 | [폰 · 배정 학생과 촬영 단추](cb-per-student-wire-20261213/20-phone.png) | 390 × 844 | 0 | 0 |

- 글꼴 적재와 배율 계산이 끝난 뒤 문서 가로 폭, 내용의 너비와 높이, 부모 경계를 확인했습니다. 형제 요소·조작 대상·지면의 QR과 표식·답 칸 사이에서 가로와 세로가 각각 1픽셀 넘게 포개진 곳을 셌습니다. 20장 합계로 주요 영역 1,306개와 사각형 12,332쌍을 확인했습니다.
- 고르기 창이 열린 동안은 맨 위 창만 검사하고 스크롤 영역 밖의 숨은 조작 대상은 잘라서 계산했습니다. 공용 지면 띠의 가로 스크롤과 투명 확대 단추, 촬영 안내선, 개념 지도의 연결선은 의도된 표시이므로 겹침 수에서 제외했습니다. 글자 단위의 모든 시각적 충돌을 보증하는 검사는 아닙니다.
- 추가로 320·360·390·768·1024·1161·1280·1440·1920 너비에서 93개 화면 상태를 검사했습니다. 반 전환 후 선택 초기화, 검색과 선택 취소, 전원·일부, 각 형식과 직접 선택, 같은 문제·다른 문제, 학생별·쪽별·여분별 QR 구분, 이름 빈칸, 채점표 단독, 확대·닫기, 촬영·재촬영·동명이인·중복·불일치, 기록 필터 등 조작과 화면 검사 **230개 통과**입니다. 외부 요청·브라우저 오류와 경고는 0건이었습니다.
- 예시 QR은 같은 문제·이름 인쇄와 다른 문제·이름 빈칸 두 조건에서 각각 학생 4명과 여분 2부의 두 쪽씩을 확인했습니다. 24개를 294 × 294픽셀로 그려 `jsQR`로 해독했고 조건마다 12개가 모두 달랐습니다. 내용에는 예시 표시·모의 값·쪽 번호만 있었고 이름과 서비스 주소는 없었습니다. 교사용 채점표에는 QR이 없었습니다.
- 실제 학교·학원 정보나 사진, 운영 DB, 유료 API, 개발 서버를 사용하지 않았습니다. 실물 QR 인식률, 사진 맞춤 오차, 이름 가림의 효과, 채점 정확도, 비용 변화, 운영 권한과 배포는 측정하지 않았습니다. 이 결과는 독립 시안의 화면과 모의 동작에 한정됩니다.

## 결정할 세부

1. 배치는 **나안**으로 진행할까요? 학생별로 다른 문제를 자주 배부한다면 **라안**의 순서표가 편리합니다.
2. 첫 적용은 **같은 문제**로 시작할까요? 다른 문제도 동시에 열면 학생별 문제 묶음과 채점표, 여분에 쓸 문제 묶음을 함께 정해야 합니다.
3. 여분 기본값은 **1부**로 둘까요, **0부**로 두고 필요할 때만 늘릴까요?
4. 배정지는 **반과 이름을 인쇄**할까요, **반과 배정 순서만** 두고 이름은 비울까요? 접수 방식은 두 경우 모두 같은 배정 QR입니다.
