# 에이와 개념 백지 채점 기록 피드

전송 계약 `schemaVersion: 1` · 2026-12-07

## 요청과 응답

| 요청 | 200 응답 |
| --- | --- |
| `GET /api/integrations/eywa/v2/concept-blank-records?bindingId={uuid}&from={date}&to={date}` | `{schemaVersion,bindingId,from,to,days:[{date,count,sha256}]}` |
| `GET /api/integrations/eywa/v2/concept-blank-records/{date}?bindingId={uuid}` | `{schemaVersion,bindingId,date,count,sha256,rows:[…]}` |

날짜는 `YYYY-MM-DD`이며 양 끝을 포함해 최대 120일이다. 날짜 열쇠는 제출의 `created_at`을 `Asia/Seoul`에서 본 날이다. 공개일과 정정일이 달라도 같은 날짜의 기록을 교체한다. 목록은 오름차순이며 검증된 범위 안의 모든 날짜를 싣는다. 그날 내보낼 제출이 없으면 `count: 0`이고 일별 응답은 `rows: []`다. `count`는 제출 수다. 두 응답 모두 `Cache-Control: no-store`를 보낸다.

시험 결과 피드와 같은 에이와 v2 `webhook` 서명을 쓴다. `x-eywa-binding`, `x-eywa-key-id`, `x-eywa-timestamp`, `x-eywa-nonce`, `x-eywa-signature`를 보낸다. 서명 대상은 GET, 실제 경로와 질의 문자열, 바인딩, 키 ID, 타임스탬프, nonce, 빈 본문의 SHA-256이다. 질의의 `bindingId`는 서명과 일치해야 한다. 서명 방식은 [기존 v2 공용 계약](../../../../src/lib/eywa/sync-contract.ts)을 따른다.

## 전송 행

제출 한 건마다 행 하나를 보낸다. 발행 지점과 학생의 현재 지점이 활성 바인딩의 대상 지점에 속해야 한다. 학생은 그 바인딩의 현재 외부 학생 ID를 가져야 한다. 최초 공개 때 기록한 맥락(`context_basis=recorded`)의 학생, 바인딩, 외부 학생 ID도 일치해야 한다. 지금 또는 최초 공개 때 테스트 학생인 제출은 제외한다. `graded`와 `teacher-corrected` 상태만 포함한다. 맥락이 없는 제출과 `legacy-unknown`은 제외한다.

| 열 | 값 |
| --- | --- |
| `submissionId` | 저장된 제출 UUID. 피드의 제출 교체 키 |
| `sourceStudentId` | 일치가 확인된 에이와 학생 UUID |
| `sourceClassId` | 최초 공개 때 저장된 에이와 반 UUID 또는 `null`. `classBasis=single`이며 당시 바인딩과 원천 epoch가 현재 값과 일치할 때만 UUID를 보낸다. |
| `classBasis` | `single`, `local`, `ambiguous`, `none` 중 최초 공개 때 기록된 값. 당시 반 ID가 전송되지 않아도 이 값은 보존된다. |
| `submittedAt` | 제출 시각 |
| `firstPublishedAt` | 최초 공개 시각(`submission.graded_at`) |
| `sheetCode` | 발행본의 지면 코드 또는 `null`. 직접 고른 지면 등 발행 때 코드가 없으면 `null`이다. |
| `targets` | 제출과 목표 ID가 같은 판정 중 가장 큰 `sequence`의 결과. 한 문항에 여러 목표가 들어갈 수 있다. |

| 목표 열 | 값 |
| --- | --- |
| `targetId`, `page`, `questionNumber` | 지면의 목표 ID, 쪽 번호, 인쇄된 문항 번호 |
| `form` | `recall`(A), `term`(B), `cloze`(C), `map`(D), `figure`(E) |
| `targetKind` | `concept`, `ox`, `cloze`, `apply`, `example`, `figure` |
| `section`, `conceptId` | 검증된 분류의 소단원 열쇠와 개념 ID. 해당 값이 없으면 각각 `null`. |
| `classificationBasis` | 발행본 분류는 `frozen`, 현재 은행에서 옛 지면과 대응이 확인된 분류는 `legacy-bank`, 미확인은 `unconfirmed` |
| `level`, `levelBasis` | `하`, `중`, `상` 또는 `null`. 발행본 목표의 난이도(`frozen`), 직접 선택에서 형식·종류·원천 ID와 확인 가능한 소단원이 맞는 난이도(`picked`), E형 문항에 저장된 그림 난이도(`frozen`) 순으로 확인한다. 값이 없으면 `unknown`이다. |
| `label`, `origin` | 판정은 `correct`, `partial`, `incorrect`, `review`. 출처는 `rule`, `model`, `teacher`. |
| `sequence`, `gradedAt` | 판정 차례와 해당 판정 행의 생성 시각 |
| `reviewCause` | `[{code,slotNumbers:[…]}]`. `review` 이외의 판정은 빈 배열. |

학생·반 이름, 자유 입력 제목, 사유 원문, 답, 첨삭, 모델명·모델 응답, 사진 주소는 이 계약의 전송 대상에서 제외한다.

### 확인 필요 코드

| 코드 | 의미 |
| --- | --- |
| `read-uncertain` | 읽은 글의 확실성이 낮음 |
| `read-unreadable` | 글을 읽을 수 없음 |
| `marked-unsure` | 최신 직접 입력에서 확인하기 어려움으로 남김 |
| `no-read` | 그 칸의 읽기 기록 없음 |
| `no-model-row` | 자동 채점에서 해당 목표의 판정이 빠짐 |
| `manual` | 규칙상 교사 확인 필요 |
| `model` | 모델이 확인 필요로 판정 |
| `teacher` | 교사가 확인 필요로 판정 |

교사 판정에는 `teacher` 한 항목을 쓴다. 그 외에는 직접 입력과 판독에서 나온 칸별 사유를 먼저 쓴다. 해당 사유가 없으면 `no-model-row`, `manual`, `model` 중 판정의 사유 한 항목을 쓴다. 다만 발행 지면이 교사 확인으로 정한 목표(A 자유 서술 · 옛 뜻 · 예 지도 · 목표에 적힌 교사 확인 사유)는 칸별 사유가 있어도 맨 앞에 `manual` 한 항목을 둔다(2026-12-07 «?» 이유 저장 — 전에는 칸별 사유가 이 사유를 가렸다). `no-model-row` 는 채점 때 적은 값(`model_row_missing`)으로 가르고, 그 칸이 생기기 전 판정만 판정 글로 가른다. 같은 코드는 한 항목에 묶으며 목표의 저장된 칸 순서에서 그 코드가 처음 나오는 순으로 배열한다. `slotNumbers`에는 전체 지면의 저장된 쪽·칸 순서를 1부터 센 확인 번호가 오름차순으로 들어간다. 목표 전체의 사유에는 그 목표에 연결된 모든 칸을 넣는다.

## SHA-256

UTF-8로 인코딩한 공백 없는 `JSON.stringify({schemaVersion,bindingId,date,rows})`의 SHA-256을 소문자 16진수 64자로 보낸다. 해시 입력에 `count`, `sha256` 키는 들어가지 않는다. 빈 날도 `rows:[]`와 그날의 바인딩·날짜가 들어간다.

- 맨 바깥 키는 `schemaVersion,bindingId,date,rows` 순이다.
- 행과 목표의 키는 위 표의 순서다. 한 칸에 묶인 여러 키는 왼쪽부터 쓴다. `reviewCause` 항목은 `code,slotNumbers` 순이다.
- 행은 `submissionId` 오름차순이다. 목표는 `page`, `questionNumber`의 수치 오름차순 뒤 `targetId` 문자열 오름차순이다. 문자열 비교는 JavaScript 기본 UTF-16 코드 단위 순서다.
- 모든 시각은 UTC 밀리초 ISO 8601(`YYYY-MM-DDTHH:mm:ss.sssZ`)이다. 값이 없는 칸은 JSON `null`로 쓴다. 키는 생략하지 않는다.

## 수신 측 교체 절차

1. 바인딩과 기간을 넣어 날짜별 목록을 읽는다. 처음 받는 날과 지문이나 개수가 달라진 날은 일별 응답을 읽는다. 0건으로 바뀐 날도 포함한다.
2. 일별 응답의 계약 판, 바인딩, 날짜, 개수, 지문을 목록과 대조한다. 행의 개수도 `count`와 일치해야 한다. 하나라도 일치하지 않으면 해당 범위의 목록부터 다시 읽는다.
3. 모두 일치하면 바인딩·날짜의 이전 행 전체를 원자적으로 교체한다. 0건이면 그날 저장된 행을 비운다. 같은 응답을 다시 적용해도 결과는 같다.
4. 이전 날짜의 교사 정정과 마지막 행 제외도 반영하도록 보존 기간 전체를 최대 120일 단위로 나눠 재대사한다. HTTP 오류나 불완전한 응답이 오면 기존 자료를 유지하고 요청을 다시 시도한다.

## 오류

실패 본문은 `{error:{code}}`이며 가능할 때 `x-error-log-id`가 함께 온다.

| 상태 | 코드 | 상황 |
| --- | --- | --- |
| 409 | `invalid_date`, `invalid_window` | 날짜 누락·형식 오류·역순·범위 초과 |
| 409 | `binding_mismatch`, `target_origin_mismatch` | 질의 또는 서명받은 연결의 범위 불일치 |
| 409 | `binding_inactive` | 바인딩이 꺼졌거나 철회·만료됐거나 조회 시점에 유효성을 확인할 수 없음 |
| 409 | `invalid_or_conflicting_request` | 서명 실패 또는 계약·저장소 오류 |
| 503 | `source_unavailable` | 만료된 연결을 원천에서 다시 확인하지 못함 |

서버의 엄격한 응답 스키마는 [eywaConceptBlankRecords.contract.ts](../../../../src/contracts/eywaConceptBlankRecords.contract.ts)에 있다.
