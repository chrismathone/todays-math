# 오늘의수학 블로그 붙여넣기 (크롬 확장)

시험 총평의 «복사»가 끝나면 네이버 블로그 글쓰기 창을 새 탭으로 열고 **제목과 본문을 붙여넣는 데까지만** 한다.
🔴 «발행»은 누르지 않는다 — 원장님이 확인하고 누른다(원장님 2026-12-13 «글쓰기에서 붙여넣기까지만»).

## 설치(개발자 모드)

1. 크롬 주소창에 `chrome://extensions` 를 연다.
2. 오른쪽 위 «개발자 모드»를 켠다.
3. «압축해제된 확장 프로그램을 로드합니다»를 누르고 이 폴더(`extensions/naver-blog`)를 고른다.
4. 오늘의수학 탭을 새로고침한다(확장은 새로 연 페이지부터 붙는다).

네이버 블로그는 그 크롬에서 로그인돼 있어야 한다. 확장은 네이버 비밀번호를 다루지 않는다.

## 흐름

1. 오늘의수학 총평 «복사» — 지금처럼 클립보드에 들어간다.
2. 확장이 깔려 있으면 같은 내용을 확장에 넘기고(`src/lib/exam-analysis/naverBlogBridge.ts`), 확장이 `GoBlogWrite.naver` 를 새 탭으로 연다.
3. 글쓰기 창이 다 열리면 `paste.js` 가 제목(비어 있을 때만)과 본문을 붙여넣는다.
   - 작성 중이던 글 알림이 뜨면 원장님이 답할 때까지 기다린다(대신 누르지 않는다).
   - 자동으로 못 붙이면 위에 안내가 뜬다 — 클립보드에는 이미 들어 있으니 본문을 누르고 ⌘V.

## 파일

| 파일 | 하는 일 |
|---|---|
| `manifest.json` | 붙는 곳: 오늘의수학(`today.aywa.co.kr` · 개발 `localhost:3000`) · 네이버 블로그 |
| `bridge.js` | 오늘의수학 화면에서 «복사 끝» 메시지를 받아 넘기고 받았다고 답한다 |
| `background.js` | 글쓰기 탭을 열고, 열리면 `paste.js` 를 넣는다 |
| `paste.js` | 스마트에디터 ONE 에 붙여넣기 · 안내 띠 |

약속(메시지 이름 · 판 · 상한)을 바꾸면 `bridge.js` 와 `naverBlogBridge.ts` 를 같이 바꾼다.
네이버가 편집기 짜임을 바꾸면 `paste.js` 의 선택자(`.se-documentTitle` · `.se-component.se-text`)부터 본다.

## 내려받기 파일

원장님들은 총평 띠의 «확장 설치» 창에서 `public/downloads/todays-math-naver-blog.zip` 을 받는다.
이 폴더를 고치면 `npx tsx scripts/extensions/build-naver-blog-zip.mts` 로 zip 을 다시 만들어 같이 커밋한다
(`naverBlogExtensionZip.test.ts` 가 어긋나면 운다).
