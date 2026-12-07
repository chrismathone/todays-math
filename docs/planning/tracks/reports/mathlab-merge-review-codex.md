# MathLAB 기출분석 통합 검토

기준일 2026-12-04. 원본은 MathLAB main `413aa011`, 대상은 오늘의수학 `5283b9d66`, 결제 허브 코드는 para-x `56c146a` 기준이다. 아래 경로는 별도 표기가 없으면 원본, «대상»은 오늘의수학, «허브»는 para-x다. HEAD를 읽었으며 배포 상태, 실제 로그인, 외부 모델 호출과 DB 접속은 이 검토에서 실행하지 않았다. 운영 숫자는 리드가 2026-12-04 읽기 전용 집계로 전달한 별도 근거다. 배포 SHA와 실제 응답은 이관 전에 기준선으로 채집해야 한다.

**판정.** 수학·영어 기출분석, 교정·총평·블로그, 공개 체험, 과금·원장·학교 관리와 운영 기록을 한 앱·한 DB에서 이어갈 수 있다. 그대로 옮길 수 있는 범위는 순수 계산과 일부 소스 자산이다. 사용자가 체감하는 동작에서 먼저 결정할 것은 **아이디 로그인 24계정(등록 이메일 0), 동료 강사의 시험지 열람·수정, 공개 이미지·구 URL, 신규 화면 승인, Claude 생성 결과의 합격 기준**이다. 결제는 활성 표시 3행과 실제 자동청구 0행을 구분해야 한다. 대상 규칙과 Claude 전환 조건을 적용하면 기존 로그인과 새 생성 결과에 차이가 남는다. 원장은 허용할 변화와 품질 기준을 승인해야 한다. [원본 `src/lib/auth.ts`, `src/lib/api/tenant-scope.ts`, `src/app/api/webhooks/parax/route.ts` · 대상 `CLAUDE.md` 규칙 1·7·8, `src/lib/ownerScope.ts` · 리드 실측]

## 1. 기능 인벤토리와 대조표

등급은 **A** 경로 변경만으로 복사 가능, **B** 어댑터·설정·스키마 수정으로 같은 동작을 목표로 함, **C** 대상 규칙 또는 동일 URL·공개 권한과 충돌해 결정이 필요함, **D** 운영 이관 제외다. 코드의 단위는 페이지·API 파일 각 1개, 나머지는 표에 정의한 전이 단위다. 여러 메서드가 있는 API는 가장 제약이 큰 메서드의 등급을 사용했다. B는 소스 기준 이식 가능성으로 운영 등가성을 입증한 결과가 아니다. 운영 연결을 확인한 적 없는 경로는 «도달 가능»과 «운영 호출 실측 없음»을 함께 표시했다.

### 페이지 16개

SSR 껍데기와 공개 SEO 경로는 아래 지원 코드 표에 따로 포함했다. `src/app/(teacher)/layout.tsx`는 미로그인 및 STUDENT를 로그인으로 보낸다. 업무 메뉴와 관리 메뉴는 `src/components/layout/ExamOnlyTopBar.tsx`가 구분한다.

| 원본 파일 | 등급 | 동작·이관점 |
|---|:---:|---|
| `src/app/(auth)/login/page.tsx` | C | 아이디·비밀번호와 특정 관리자 진입. 루트 충돌·대상 인증 전환 |
| `src/app/(teacher)/admin/demo/page.tsx` | B | 최고관리자 데모 계정 발급·권한·한도·회수 |
| `src/app/(teacher)/admin/evolution/page.tsx` | B | 최고관리자 벤치마크·교정·패턴 지표 |
| `src/app/(teacher)/admin/exam-uploads/page.tsx` | B | 전체 업로드·소유 추적·정리 |
| `src/app/(teacher)/admin/inquiries/page.tsx` | B | 도입 문의 상태·연락처 관리 |
| `src/app/(teacher)/admin/schools/page.tsx` | B | 학교 목록·시험 보유·주변 그룹 편집 |
| `src/app/(teacher)/admin/tenants/page.tsx` | C | 지점 생성·플랜 배정·지점 관리 권한 조정 |
| `src/app/(teacher)/admin/users/page.tsx` | C | 전역 목록·아이디 발급·수정·삭제와 지점 내 계정 관리 조정 |
| `src/app/(teacher)/billing/page.tsx` | B | 현재 플랜·무료 월 한도·구독/변경·기간말 해지 |
| `src/app/(teacher)/entitlements/page.tsx` | B | 잔액·이력·플랜/크레딧 구매, 학생 배정 폐지 안내 |
| `src/app/(teacher)/exam-analysis/admin/page.tsx` | C | 참조 문제·피드백·패턴·사용 이력 및 보정. 변경된 지점 범위 |
| `src/app/(teacher)/exam-analysis/admin/trends/page.tsx` | C | 학교·학년·기간 출제 트렌드·AI 요약. 지점 범위와 집계 승인 |
| `src/app/(teacher)/exam-analysis/page.tsx` | C | 목록·상세·수학/영어 업로드·실측·교정·비교·총평·블로그·문항 추출·영어 학습. 동료 자료 관문과 클릭 행 변경 |
| `src/app/(teacher)/exam-analysis/template-preview/page.tsx` | D | 개발/디자인 비교용. 교사 레이아웃으로 도달 가능해 호출량 확인 뒤 개발 도구로 제한 |
| `src/app/demo/page.tsx` | B | 비회원 공개 무료 체험. 샘플·워터마크·총평/복사·가상 교정과 공개 관문 |
| `src/app/page.tsx` | C | 공개 랜딩·CTA·도입 문의. 루트 충돌과 노출 도메인 결정 |

### API 59개

D의 두 API를 제외한 경로에는 기능 또는 호환 응답이 있다. 화면에서 직접 호출이 확인되지 않은 계약도 운영 요청 로그를 확인한 뒤 처리한다.

| 원본 파일 | 메서드 | 등급 | 동작·이관점 |
|---|---|:---:|---|
| `src/app/api/admin/demo/route.ts` | GET POST PATCH DELETE | B | 데모 계정 CRUD·권한·한도·회수 |
| `src/app/api/admin/evolution/route.ts` | GET | B | 전역 벤치·교정 지표 |
| `src/app/api/admin/exam-uploads/route.ts` | GET DELETE | B | 업로드 대조 및 정리 |
| `src/app/api/admin/schools/route.ts` | GET POST | B | 학교·그룹 조회/수정 |
| `src/app/api/admin/tenants/route.ts` | GET POST PATCH | C | 지점 등록·플랜 배정 정책 |
| `src/app/api/admin/users/route.ts` | GET POST PATCH DELETE | C | 아이디 발급·전역 관리 규약 |
| `src/app/api/auth/[...nextauth]/route.ts` | GET POST | C | Auth.js 핸들러·세션·쿠키·로그인 식별자 충돌 |
| `src/app/api/billing/cancel/route.ts` | POST | B | 허브 기간말 해지·로컬 상태 수렴 |
| `src/app/api/billing/checkout/route.ts` | POST | B | 플랜 검증·서명 체크아웃 URL |
| `src/app/api/billing/route.ts` | GET | B | 플랜·한도·사용량 |
| `src/app/api/entitlements/allocate/route.ts` | POST | B | 폐지된 학생 배정의 410 응답 유지 |
| `src/app/api/entitlements/route.ts` | GET | B | 원장 잔액·만료·기록 |
| `src/app/api/exam-analysis/[id]/analyze-compare/route.ts` | POST | D | 목업 전용 임시 모델 비교. 코드상 운영 가드 없이 교사 호출 가능해 호출량 확인 |
| `src/app/api/exam-analysis/[id]/analyze-extended/route.ts` | POST | C | 확장 에이전트·수학/영어 총평 저장, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/analyze/route.ts` | POST | C | 분석·재시도·재분석·사용량·수정값 복원, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/article-copy/route.ts` | POST | C | 복사 이력, 부모 시험지 권한 |
| `src/app/api/exam-analysis/[id]/chart/[type]/route.ts` | GET | C | 네이버용 무인증 PNG·지연 생성/캐시·버전, 공개 범위 |
| `src/app/api/exam-analysis/[id]/english-study/route.ts` | POST | C | 영어 근거·지문/학습팩 추출 및 재사용, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/extract-to-bank/route.ts` | POST | C | 최고관리자 Claude 전환·승인·문항 변환, 전용 문항 저장소 유지 |
| `src/app/api/exam-analysis/[id]/generate-article/route.ts` | GET POST PUT | C | 블로그 글 NDJSON 생성·불러오기·편집 저장. 화면 V2 단추는 꺼져 있고 API는 도달 가능 |
| `src/app/api/exam-analysis/[id]/generate-metadata/route.ts` | POST | C | 문항 메타 생성·보정, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/generate-v4/route.ts` | POST | C | 수학 V4 총평·메시지·저장, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/questions/[questionNumber]/route.ts` | PATCH | C | 수동 교정·영어 근거 검토·감사 로그, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/results/route.ts` | GET | C | 전체 분석/확장 이력 조회, 화면 호출 미확인, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/route.ts` | GET PATCH DELETE | C | 최신 분석/진행률·실측 교정·삭제/파일 정리, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/section-image/[section]/route.ts` | GET | C | 네이버용 무인증 PNG·지연 생성/저장, 공개 범위 |
| `src/app/api/exam-analysis/[id]/template/route.ts` | GET PUT | C | 시험별 템플릿 읽기·저장, 시험지 권한 |
| `src/app/api/exam-analysis/[id]/upload-section-image/route.ts` | POST | C | 네이버 캡처 업로드·공개 링크, 시험지·공개 범위 |
| `src/app/api/exam-analysis/calibration/recompute/route.ts` | POST | B | 최고관리자 보정 집계 재계산 |
| `src/app/api/exam-analysis/calibration/stats/route.ts` | GET | B | 최고관리자 보정 통계 |
| `src/app/api/exam-analysis/cli-options/route.ts` | GET | D | 개발 CLI 탐색, 운영은 꺼짐 응답만 제공 |
| `src/app/api/exam-analysis/feedback/route.ts` | GET POST | C | 교사 피드백 작성·원장 조회, 지점·시험지 범위 |
| `src/app/api/exam-analysis/learned-patterns/[id]/route.ts` | PATCH DELETE | B | 최고관리자 패턴 수정·삭제 |
| `src/app/api/exam-analysis/learned-patterns/route.ts` | GET POST | C | 원장이 읽는 전역 패턴 및 최고관리자 학습 실행, 서비스 공용 범위 승인 |
| `src/app/api/exam-analysis/nearby-count/route.ts` | GET | C | Pro+ 학교/회차 비교 건수, 후보와 기준 시험지의 범위 통일 |
| `src/app/api/exam-analysis/question-references/[refId]/route.ts` | PATCH DELETE | C | 참조 문항 검수/삭제, 부모 시험지 접근 범위 |
| `src/app/api/exam-analysis/question-references/route.ts` | GET POST | C | 문항 참조·통계·등록과 문항 풀 연결, 지점 범위 |
| `src/app/api/exam-analysis/route.ts` | GET POST | C | 목록·검색·고착 복구·업로드 등록, 지점과 교사 소유 범위 |
| `src/app/api/exam-analysis/signed-upload-urls/route.ts` | POST | C | 10개·MIME·직접 PUT, 원본 URL 공개·귀속 계약 |
| `src/app/api/exam-analysis/teacher-usage/[teacherId]/log/route.ts` | GET | B | 원장 교사별 분석·총평·복사 이력 |
| `src/app/api/exam-analysis/teacher-usage/route.ts` | GET | B | 원장 교사별 사용 현황 |
| `src/app/api/exam-analysis/templates/[templateId]/route.ts` | PATCH DELETE | B | 최고관리자 프롬프트 버전 수정·삭제 |
| `src/app/api/exam-analysis/templates/route.ts` | GET POST | B | 최고관리자 프롬프트 목록·등록 |
| `src/app/api/exam-analysis/trends/insights/route.ts` | POST | C | 원장 Claude 전환·규칙 폴백 유지 |
| `src/app/api/exam-analysis/trends/route.ts` | GET POST | C | 교사 트렌드 조회·원장 트렌드 집계 저장, 지점 전체 읽기 범위 |
| `src/app/api/inquiries/route.ts` | GET POST PATCH | B | 공개 문의 등록·최고관리자 조회/상태 변경 |
| `src/app/api/parax/checkout/route.ts` | GET | B | 원장 HMAC 토큰 발급 후 허브 302 |
| `src/app/api/questions/bulk/route.ts` | POST | C | 교사 일괄 생성/드래프트·자동 태깅, 연결 시험지 권한 |
| `src/app/api/schools/search/route.ts` | GET | B | 교사 학교 검색·접미사 정규화·결과 순서 |
| `src/app/api/users/[id]/route.ts` | PATCH | C | 원장이 소속 사용자 이름 변경. 통합 계정과 이름 변경 파급 범위 |
| `src/app/api/webhooks/parax/route.ts` | POST | B | 공개 서명 웹훅·충전·갱신·해지·중복 처리 |
| `src/app/api/exam-analysis/demo/analyze-extended/route.ts` | POST | A | 공개 데모 총평 연출 또는 재노출, DB·AI 호출 없음 |
| `src/app/api/exam-analysis/demo/questions/[questionNumber]/route.ts` | PATCH | A | 공개 데모 문항 echo 또는 재노출, Zod v3 호환 import |
| `src/app/api/exam-analysis/demo-g1/analyze-extended/route.ts` | POST | A | 공개 데모 총평 연출 또는 재노출, DB·AI 호출 없음 |
| `src/app/api/exam-analysis/demo-g1/questions/[questionNumber]/route.ts` | PATCH | A | 공개 데모 문항 echo 또는 재노출, Zod v3 호환 import |
| `src/app/api/exam-analysis/demo-m2/analyze-extended/route.ts` | POST | A | 공개 데모 총평 연출 또는 재노출, DB·AI 호출 없음 |
| `src/app/api/exam-analysis/demo-m2/questions/[questionNumber]/route.ts` | PATCH | A | 공개 데모 문항 echo 또는 재노출, Zod v3 호환 import |
| `src/app/api/exam-analysis/demo-m3/analyze-extended/route.ts` | POST | A | 공개 데모 총평 연출 또는 재노출, DB·AI 호출 없음 |
| `src/app/api/exam-analysis/demo-m3/questions/[questionNumber]/route.ts` | PATCH | A | 공개 데모 문항 echo 또는 재노출, Zod v3 호환 import |

### 실행·구성 단위 17개

원본의 세부 UI와 에이전트 파일은 기능 단위로 묶었다. A 항목은 DB·공유 세션·외부 런타임이 없는 부분에 한한다.

| 단위 | 등급 | 근거 파일 | 동작·이관점 |
|---|:---:|---|---|
| 공통 계산·코드 데이터 | A | `src/lib/exam-analysis/shared/{points,exam-round,student-answers,question-format,summary-tally}.ts`, `readiness.ts`, `data/{curriculum,english}/`, `data/english-textbooks/*.md`, `src/lib/constants/curriculum.ts` | 수학/영어 회차·배점·답안·판정·교육과정과 교과서 파일. 타입 경계만 맞추고 원래 공식 유지. |
| 총평 규칙·표현 데이터 | A | `src/lib/exam-analysis/{article-anti-patterns,article-archetype,article-modules,article-seo,commentary-layouts,commentary-presets,commentary-themes,naver-capture-sig,section-blocks}.ts`, `blocks/{types,default-template}.ts` | 순수 규칙과 템플릿 데이터. 브라우저/외부 호출은 아래 단위. |
| 공개 체험 샘플 산출물 | A | `src/lib/demo/{demo-exams.json,naver-blocks.ts}`, `public/demo-naver/**`, `public/images/landing/**` | 저장 샘플과 기생성 JPEG/WebP. 경로·샘플·해시 유지. |
| 수학/영어 기본 분석 작업 | C | `src/lib/exam-analysis/{ai-engine,prompt-builder,analysis-progress,cross-validator,mark-detector,reference-collector}.ts`, `{math,english}/prompt-builder.ts`, `prompt-config-*.ts` | 기존 Gemini PDF/이미지 → Claude, 재시도/미완성/마킹·교차검증, 진행 상태, 문항 참조 수집. DB·LLM 어댑터 및 요청 수명 유지. 생성 결과 승인. |
| 확장 분석 작업 | C | `src/lib/exam-analysis/agents/{orchestrator,base-agent,commentary-agent,weakness-agent,learning-agent,prediction-agent,topic-strategy-agent,exam-prep-agent,score-level-plan-agent}.ts` | 수학 총평과 약점→학습→예측 순서, 단원·대비·수준 요원 및 확장 캐시. 호출 및 저장 계약 보존. |
| 영어 전용 처리 | C | `src/lib/exam-analysis/english/{commentary/**,question-evidence*.ts}`, `english-study-extract.ts`, `english-study-pack.ts`, `english-textbooks.ts`, `english-topics.ts` | 영어 총평·근거·검토 보존과 영어 학습팩. 기존 JSON 서명·마이그레이션 의미 유지. |
| 메타/통계/참조 운영 작업 | B | `src/lib/exam-analysis/{calibration,calibration-recompute,nearby-school-data,reference-collector,exam-to-question-mapper}.ts`, `src/lib/utils/school-matcher.ts` | 난이도 보정·교내/주변/연도 비교·낮은 신뢰도 참조·학교 매칭. 정렬·fallback·임계값·권한 적용 위치 고정. |
| 블로그/출력 렌더와 편집 | C | `src/lib/exam-analysis/{article-generator,article-prompt-builders,chart-image-generator,section-image-generator,naver-v3-renderer,naver-v4-renderer,rendering,commentary-copy}.{ts,tsx}`, `src/components/exam-analysis/{Article*,charts/**}`, `src/app/(teacher)/exam-analysis/{v3,v4,english}/**` | 총평 편집/내보내기, NDJSON 글·HTML/클립보드, Satori/Resvg/sharp PNG 및 캡처. 레이아웃·글꼴·캐시·네이버 입력 확인. |
| 파일 및 PDF 처리 | B | `src/lib/supabase.ts`, `src/lib/pdf-extract-engine/{core,ai,hooks,presets}/**`, `src/lib/services/question-tagger.ts`, `src/hooks/useExtractToBank.ts` | 라이브 정규화·추출과 파일 헬퍼 이관. 구 PDF 훅 전체를 운영 필수로 가정하지 않고 호출 그래프로 선별. |
| 플랜·크레딧·토큰 | B | `src/lib/{billing/**,entitlements/service.ts,parax/handoff.ts}`, `src/lib/constants/{billing,parax-products}.ts`, `src/components/providers/SubscriptionProvider.tsx` | 한도·유효기간·차감·가격·HMAC wire 유지. 원본 지점·구매자 식별자를 허브에 유지. |
| 기출 전용 뷰·데모 로직 | B | `src/components/{exam-analysis,admin-table,landing,ui}/**`, `src/app/demo/{DemoClient,DemoUploadForm}.tsx`, `src/app/(teacher)/exam-analysis/{AnalysisDetail,AnalyzingProgress,CommentarySection}.tsx`, `src/lib/demo/{accounts,util}.ts` | 기출 전용 컴포넌트·데모 store/샘플·단계 전환·모바일 동작. 스타일 범위 및 접근 경계 연동. |
| 빌드와 스타일·오류 셸 | B | `package.json`, `package-lock.json`, `next.config.ts`, `vercel.json`, `tsconfig.json`, `postcss.config.mjs`, `src/app/{layout,not-found}.tsx`, `src/app/(teacher)/{layout,error}.tsx`, `src/app/globals.css`, `src/styles/**`, `src/app/icon.svg` | 대상 루트/스타일/빌드에서 제품 범위로 옮긴다. 오류 shell·화면 스크롤·인쇄 유지, root metadata는 대상과 조정. |
| 인증·세션·제품 권한 | C | `src/lib/{auth.ts,api/{auth,errors,helpers,tenant-scope,validation}.ts,db.ts}`, `src/components/providers/SessionProvider.tsx`, `src/hooks/useAuth.ts`, `src/components/layout/ExamOnlyTopBar.tsx` | 대상 세션·최고관리자/소속·메뉴 계산 사용. 구 아이디·기존 쿠키 및 동료 범위 승인 필요. |
| 검색 노출/외부 링크 설정 | B | `src/app/{robots,sitemap}.ts`, `src/lib/constants/{site,navigation}.ts`, `src/app/layout.tsx` | 랜딩·데모 canonical, 사이트 검증 메타, 결제·복사 링크를 배포 주소에 맞춤. 루트 주소 결정은 페이지 등급 반영. |
| 로컬 CLI·xdebug | D | `src/lib/exam-analysis/{cli-llm,cli-kind}.ts`, `src/components/exam-analysis/DevCliPicker.tsx`, `CLAUDE.md §12·xdebug 기록` | Grok·Claude·Codex 로컬 실행은 운영 비활성. 현재 HEAD에 xdebug API 없음. 개발 벤치만 유지. |
| 옛 LMS 산출물·미연결 자산 | D | `README.md`, `docs/DEAD_CODE_ARCHIVE_2026-08.md`, `contracts/{auth,concept,gamification,learning}.contract.ts`, `contracts/types.ts`, `public/{avatars,badges,v3-preview}/**`, `src/lib/pdf-extract-engine.7z`, `landing.html`, `admin-dashboard.html`, `backup-elementary-2026-03-25.json` | 코드의 현재 진입점과 분리. 보고서·스냅샷·옛 계약/학습 자산은 출처 보존용. 런타임에 쓰는 개념 태그와 문항 저장은 유지. |
| 구 야간 큐·지원되지 않는 레거시 View-As | D | `CLAUDE.md 기출 시험지 배치 추출 절`, `prisma/manual-migrations/drop-dead-pattern-taxonomy.sql`, `src/lib/api/auth.ts requireAuthViewAs` | 배치 큐 제거 완료. 학생 _as 헬퍼의 운영 호출 없음. 최고관리자 지점 보기 권한 요구와 구분. |

### 외부 시스템 10개

| 시스템 | 등급 | 근거 파일 | 동작·이관점 |
|---|:---:|---|---|
| Gemini API | C | `src/lib/{services/gemini.ts,exam-analysis/{ai-engine,agents/base-agent,shared/commentary-llm}.ts}`, `src/app/api/exam-analysis/{trends/insights,[id]/extract-to-bank}/route.ts` | 기본 분석·확장·영어/수학 총평·추출·인사이트를 Claude로 대체. 기존 운영 모델·실측 리밋은 대조용. |
| Anthropic API | C | `src/lib/exam-analysis/{article-generator,shared/commentary-llm}.ts` | 기존 글·총평 폴백을 대상의 Claude 설정으로 통합. 모델·문구 바뀜. |
| DeepSeek API | D | `src/lib/exam-analysis/shared/commentary-llm.ts` | 호출 구현과 키는 있으나 체인 Gemini→Anthropic에서 제외. 원본의 미사용 어댑터 종료. |
| Supabase Postgres·Storage 서비스 | B | `prisma/schema.prisma`, `src/lib/{db,supabase}.ts` | 대상 프로젝트 풀러·직결·서버 저장소 어댑터로 전환. 공개 원본과 산출물 정책은 별도 C. |
| para-x/Toss 결제와 웹훅·스케줄 | B | `src/lib/parax/handoff.ts`, `src/app/api/{billing/cancel,webhooks/parax}/route.ts`, `허브 api/{create-order,confirm-payment,issue-billing,cancel-subscription,charge-billing,retry-grants}.js`, `vercel.json` | 공유 허브는 독립 결제 서비스로 유지하고 허브 DB 대상·지급 목적지를 전환. Toss merchant·별도 제품 mathgen 회귀 검증. |
| Web3Forms 문의 메일 | B | `src/components/landing/InquiryModal.tsx`, `src/app/api/inquiries/route.ts` | 브라우저 발송과 DB 등록의 별도 성공/실패·새 도메인 허용 확인. |
| 네이버 블로그·검색·외부 폰트·PDF CDN | B | `src/components/exam-analysis/ArticleEditorModal.tsx`, `src/lib/exam-analysis/chart-image-generator.ts`, `src/lib/exam-analysis/section-image-generator.tsx`, `src/lib/pdf-extract-engine/core/pdf-loader.ts`, `src/app/{layout,robots,sitemap}.*` | chart-image-generator 실제 확장자는 .ts. 네이버 가져오기/링크와 Google Fonts·jsDelivr·unpkg 범위를 양쪽에서 재현. |
| 학교 자료 공급 | B | `scripts/{sync-schools,sync-school-zones,geocode-schools}.ts`, `scripts/geocode-failed-by-keyword.mjs` | NEIS·학구도·카카오 주소/키워드. 요청 처리와 분리된 수동 자료 갱신. |
| Vercel 실행 환경 | B | `vercel.json`, `src/app/api/exam-analysis/[id]/analyze/route.ts`, `대상 vercel.json` | icn1·Node·긴 함수·클라이언트 연결이 끊긴 요청 계속 실행 가정·직접 업로드와 운영 관측 유지. |
| TypeSafe Jev 및 로컬 CLI 외부 도구 | D | `scripts/jev/{benchmark,harness}.ts`, `src/lib/exam-analysis/cli-llm.ts` | 품질 벤치·로컬 실행. 운영 기능의 서비스 호출 아님. |

### 환경변수 32개

원본 코드의 정적 참조 30개와 `.env.example`의 라이브러리 키/폐지 키 2개다. 값은 취급하지 않았다.

| 변수 | 등급 | 파일 | 이관점 |
|---|:---:|---|---|
| `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | B | `.env.example`, `prisma/schema.prisma`, `src/lib/supabase.ts` | 대상 풀러/직결·Storage. 키는 서버 전용. |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | C | `.env.example`, `src/lib/auth.ts`, 대상 `src/lib/auth.ts` | 대상 Auth.js 설정 재사용. 구 호스트와 쿠키 자동 승계 확인 불가. |
| `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` | C | `src/lib/exam-analysis/{ai-engine,shared/commentary-llm}.ts`, 대상 `src/lib/studio-ai/{routing,api}.ts` | 기출 Gemini를 제거하고 대상 서버 Anthropic 키·사용량 적용. 새 AI 품질 검수. |
| `DEEPSEEK_API_KEY` | D | `src/lib/exam-analysis/shared/commentary-llm.ts` | 기출에서는 비활성 체인. 대상의 다른 제품 설정과 무관. |
| `PARAX_SHARED_SECRET`, `HANDOFF_SHARED_SECRET`, `NEXT_PUBLIC_PARAX_CHECKOUT_URL` | B | `src/lib/parax/handoff.ts`, `src/app/api/webhooks/parax/route.ts` | 허브와 연동 계약. 두 시크릿을 용도별 분리. |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` | B | `src/components/exam-analysis/ArticleEditorModal.tsx`, `src/components/landing/InquiryModal.tsx` | 이미지 오리진과 문의 전송 등록. |
| `KAKAO_REST_API_KEY`, `NEIS_API_KEY`, `DISTRICT_ZONE_API_KEY` | B | `scripts/{geocode-schools,sync-schools,sync-school-zones}.ts` | 운영 데이터 갱신 서버 키 운용. 소스 내 fallback 값은 인용하지 않았다. |
| `NODE_ENV`, `VERCEL` | B | `src/lib/exam-analysis/cli-llm.ts` | 대상 런타임의 환경 구분. 운영에서 CLI 금지. |
| `EXAM_ANALYSIS_PROVIDER`, `EXAM_ANALYSIS_CLI`, `HOME`, `USERPROFILE`, `PORT`, `NODE_OPTIONS` | D | `src/lib/exam-analysis/cli-llm.ts`, `scripts/dev.mjs` | 로컬 도구와 구 dev 스크립트. |
| `MATHLAB_QA_BASE_URL`, `MATHLAB_QA_BROWSER`, `VERCEL_ENV`, `PARAX_DIR`, `PARAX_SKIP`, `TYPESAFE_API_KEY` | D | `scripts/parity/`, `scripts/jev/benchmark.ts` | 검증 환경, 제품 운영 키 아님. |
| `CRON_SECRET` | D | `.env.example`, `CLAUDE.md` 배치 추출 절, `vercel.json` | 원본 추출 Cron이 제거됨. 허브의 동명 키는 운영 중인 계약. |

허브 측 설정은 외부 시스템 행에 포함했다. `MATHLAB_GRANT_URL`은 대상 웹훅으로 전환하고 `MATHGEN_GRANT_URL`, `MATHGEN_GRANT_SECRET`, `MATHGEN_HANDOFF_SECRET`의 다른 제품 경로는 회귀 확인한다. 허브의 `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`, `TOSS_API_CLIENT_KEY`/`TOSS_API_SECRET_KEY`, `TOSS_WIDGET_CLIENT_KEY`/`TOSS_WIDGET_SECRET_KEY`, `PARAX_SHARED_SECRET`/`HANDOFF_SHARED_SECRET`, `CRON_SECRET`, `SCREENING_TENANT_ID`, `ALLOW_DEV_IDENTITY`도 설정 검수에 포함한다. `SCREENING_TENANT_ID`는 기존 키 매핑을 유지하고 `ALLOW_DEV_IDENTITY`는 운영에서 비활성 확인. [`허브 .env.example`, `lib/sites.js`, `lib/supabaseAdmin.js`, `api/{create-order,charge-billing,retry-grants}.js`]

### 스크립트·시드·검증·DDL 파일 100개

`scripts/` 88개는 아래 파일명 앞에 `scripts/`를 붙인다. 같은 줄의 모든 파일에 동일 등급이 적용된다. D 파일도 대조 검수에 참고한다.

| 묶음 | 등급 | 수 | 파일 | 처리 |
|---|:---:|---:|---|---|
| 운영 수동 갱신 | B | 5 | `recompute-difficulty-calibration.ts`, `sync-schools.ts`, `sync-school-zones.ts`, `geocode-schools.ts`, `geocode-failed-by-keyword.mjs` | 대상 DB·키로 전환하고 갱신 결과 보존. 키 fallback 제거. |
| 백업·이관 보조 | B | 5 | `backup-common.mjs`, `backup-db.mjs`, `restore-db.mjs`, `setup-backup-schedule.ps1`, `backfill-credit-expiry.ts` | 대상 백업/복구 도구에 통합. 만료 backfill은 대조용으로 사용하며 기존 lot를 재지급하지 않는다. |
| 관리 설정 | B | 2 | `seed-review-tenant.ts`, `set-tenant-plan.mjs` | 심사용 지점·플랜 운영 도구에 대응. 이관한 행에 재실행 금지. |
| 콘텐츠 산출 | B | 6 | `bake-demo-naver-blocks.mjs`, `extract-demo-fixture.mjs`, `generate-commentary-theme-css.ts`, `generate-demo-watermark.mjs`, `generate-english-textbooks.ts`, `assets/demo-watermark.png` | 샘플·캡처·템플릿·교과서 인덱스 생성. 저장 산출물 유지. |
| 로컬 기동·초기화 | D | 4 | `dev.mjs`, `safe-reset.mjs`, `seed-accounts.mjs`, `seed-schools.mjs` | 개발 기동 및 전용 시드·파괴적 초기화. |
| 자료·진단·실험 | D | 8 | `build-payment-path-ppt.py`, `calibration-lab.mjs`, `check-calibration-state.mjs`, `inspect-exam-difficulty.mjs`, `inventory-analyses.mjs`, `measure-difficulty-weighting.mjs`, `pdf_render.py`, `fixtures/english-commentary.ts` | 문서·점검·실험·테스트 입력. |
| 별도 검증 | D | 9 | `verify-cli-llm.ts`, `verify-commentary-signal.mjs`, `verify-completeness.ts`, `verify-credit-expiry-flow.ts`, `verify-difficulty.ts`, `verify-english-commentary-live.ts`, `verify-english-taxonomy.ts`, `verify-parax-subscription-webhook.ts`, `verify-pool-consumption.ts` | DB 쓰기·실호출 검증은 검증 전용 환경에서. |
| Jev 벤치 | D | 10 | `jev/benchmark.ts`, `jev/challenge-fixtures.ts`, `jev/check-harness.ts`, `jev/compare.ts`, `jev/confirmation-fixtures.ts`, `jev/fixtures.ts`, `jev/harness.ts`, `jev/holdout-fixtures.ts`, `jev/pilot-results.json`, `jev/summarize.ts` | TypeSafe 실험·fixture/결과. |
| 대조 스크립트 | D | 39 | `parity/capture.ts`, `parity/check-ability-and-count.ts`, `parity/check-ability-breakdown.ts`, `parity/check-agent-persona.ts`, `parity/check-analysis-progress.ts`, `parity/check-block-render.ts`, `parity/check-capture-sig.ts`, `parity/check-clip-line.ts`, `parity/check-commentary-llm.ts`, `parity/check-commentary-presets.ts`, `parity/check-difficulty-rows.ts`, `parity/check-difficulty-standards.ts`, `parity/check-english-commentary-api.ts`, `parity/check-english-commentary-browser.ts`, `parity/check-english-commentary-db.ts`, `parity/check-english-commentary.ts`, `parity/check-english-evidence-browser.ts`, `parity/check-english-level-strategy.ts`, `parity/check-english-question-evidence.ts`, `parity/check-english-study-pack.ts`, `parity/check-english-topic-strategy.ts`, `parity/check-error-message.ts`, `parity/check-exam-round.ts`, `parity/check-exam-stats.ts`, `parity/check-function-duration.ts`, `parity/check-overall-difficulty.ts`, `parity/check-product-prices.ts`, `parity/check-question-evidence.ts`, `parity/check-question-format.ts`, `parity/check-student-answers.ts`, `parity/check-template-blocks.ts`, `parity/check-theme-contrast.ts`, `parity/check-truncation-and-mime.ts`, `parity/check-type-labels.ts`, `parity/check-unfounded-claims.ts`, `parity/check-unreadable-questions.ts`, `parity/check.ts`, `parity/fixtures-degenerate.ts`, `parity/fixtures.ts` | 화면 캡처·계약/근거/가격·모델/DB/API 비교. |
| 옛 시드 | D | 4 | `prisma/seed.ts`, `prisma/seed-concepts.ts`, `prisma/seed-keywords-blanks.ts`, `prisma/seed-questions.ts` | 초기화·옛 교육 데이터 재생성용. 운영 실행 금지. |
| 기존 E2E | D | 3 | `e2e/login.spec.ts`, `e2e/learning-flow.spec.ts`, `e2e/ranking.spec.ts` | 로그인 입력 일부 참고. 옛 학생 대시보드·과목·랭킹 기대 결과는 폐기. |
| 수동 운영 DDL | B | 4 | `prisma/parax-entitlements.sql`, `prisma/manual-migrations/add-article-copy-event.sql`, `prisma/manual-migrations/add-entitlement-credit-lot.sql`, `prisma/manual-migrations/add-exam-analysis-actor.sql` | 현재 수동 변경을 대상 추가형 migration에 반영. |
| 제거 이력 | D | 1 | `prisma/manual-migrations/drop-dead-pattern-taxonomy.sql` | 삭제·드리프트 근거 보존. 대상에서 실행하지 않는다. |

## 2. 코드 이관 경로

**한 Next 앱, 한 Prisma 데이터소스.** `src/app/(mathlab)/mathlab/**`와 `src/app/api/mathlab/**`는 진입점만 둔다. `src/lib/mathlab/{domain,server}/`, `src/components/mathlab/`, `src/contracts/mathlab/**`, `public/mathlab/`에 제품 코드·계약·자산을 둔다. 호환 경로는 동일 핸들러를 부르는 얇은 라우트나 내부 rewrite다. 원본의 `@/lib`, `@/components`, `@/types`는 대상 이름과 충돌하므로 명시적으로 새 제품 경로로 바꾼다. `@/lib/mathlab/server`의 인증·Prisma·Storage·결제·Claude 어댑터만 공유 인프라에 연결한다. 대상 수학/영어·문제은행·학생 앱에서 제품 내부 import를 금지하고 기출에서도 그 내부로 들어가지 않는다. 작업실 셸은 공개 진입점만 부른다. 동적 import·DB 접근자·테이블 이름 전이 검사와 대상 기존 울타리 검사를 추가한다. [원본 `tsconfig.json`, `src/lib/db.ts` · 대상 `docs/planning/25-english-studio.md` §§1·6, `src/__tests__/unit/englishFence.test.ts`]

| 원본 URL | 대상 충돌 확인 | 이관 제안 |
|---|---|---|
| `/`, `robots.txt`, `sitemap.xml`, favicon | `/`는 대상 `src/app/(main)/page.tsx`, 메타/아이콘은 대상 `src/app/layout.tsx`, `src/app/{favicon.ico,icon.svg}` | `/`는 대상 기본. 기출 랜딩 `/mathlab`. 기존 MathLAB 호스트를 같은 배포에 붙일 수 있으면 제품 호스트의 `/`만 rewrite하고 검색 등록·canonical·검증 메타 확인. |
| `/login`, `/api/auth/[...nextauth]` | 대상 `src/app/(auth)/login/page.tsx`, `src/app/api/auth/[...nextauth]/route.ts` 정확 충돌 | 단일 대상 Auth.js. 제품 진입·callback 체인과 계정 만료 처리. 동시 v4/v5 핸들러 설치 금지. 기존 호스트에서 로그인한 토큰의 이관을 가정하지 않는다. |
| `/exam-analysis`와 하위, `/billing`, `/entitlements` | 같은 페이지 없음. 대상 `/exam`, `/exam/practice`, `/exam-reports/[testId]`는 다른 기능 | `/mathlab/{exam-analysis,billing,entitlements}`에 구현하고 구 경로를 호환 진입으로 유지. 시험지 ID와 query/hash·딥링크 유지. |
| `/admin/{demo,evolution,exam-uploads,inquiries,schools,tenants,users}` | 정확히 같은 페이지는 없으나 대상 `/admin` 네임스페이스, `/admin/users/[id]`, `/admin/branches/**`와 권한 문맥 공유. `/api/admin/users`는 정확히 충돌 | `/mathlab/admin/**`와 `/api/mathlab/admin/**`로 격리. 기존 MathLAB 호스트에만 구 관리자 경로 rewrite. 대상 최고관리자 관문과 명명 공존. |
| `/demo` | 페이지 없음. `/api/studio/demo`는 기존 대상 별도 API. 대상 `src/proxy.ts`는 공개 허용 목록이 필요 | 로그인 없는 `/demo` 및 8개 모의 API를 명시 등록. DB 데모 계정과 구분. |
| `/api/{exam-analysis,billing,entitlements,inquiries,parax,questions/bulk,schools/search,users/[id],webhooks/parax}` | 대상 정적 파일 경로 기준 정확 충돌 없음. `/api/admin/*`와 `/api/auth/*`는 위 예외 | `/api/mathlab/**` 본체와 예약된 구 호환 경로. POST 웹훅과 업로드는 리다이렉트 의존 없이 본문·서명·호출 호스트 보존. 공개 PNG·문의 외에는 서버 관문 적용. |

이전 순서는 다음과 같다. 각 단계에서 대상 기존 앱은 독립적으로 배포 가능하다.

1. 원본 고정 HEAD의 검증 데이터를 확보한다. 오너 결정과 권한 행렬·라우트 계약을 테스트로 먼저 고정한다. 숨겨진 기능 상태로 제품 울타리·계산·샘플·렌더를 올린다. [원본 `scripts/parity/` · 대상 `CLAUDE.md` 규칙 2, `docs/planning/25-english-studio.md` §6]
2. **DB 먼저.** 별도 이름의 테이블과 매핑, 제약·권한만 추가하고 백업 복제에서 검증한다. 앱에는 조회 전용/샘플로 연결하고 기존 대상 사용자에게 기능을 열지 않는다. 대상 Prisma가 읽는 새 열이나 enum을 코드 배포 뒤에 추가하지 않는다. [대상 `docs/planning/{24-tenant-separation,25-english-studio}.md` §§6.1·7]
3. Claude 요청 계약·기출 쓰기·뷰·결제 호환을 기능 잠금 아래 통합한다. 대상 배포 환경에서 기존 앱 회귀, 비용이 없는 리플레이, 허브·Toss 샌드박스, 실제 내보내기를 검증한다. 전환 전 단계는 새 기출 코드/플래그만 되돌리면 된다. [원본 `vercel.json`, `scripts/{verify-parax-subscription-webhook,verify-credit-expiry-flow}.ts`, `scripts/parity/`]
4. 원본 쓰기를 동결하고 아래 절차로 DB·파일·허브를 단일 쓰기 대상으로 넘긴 후 표시한다. 실제 쓰기 시작 뒤에는 데이터 역이관 없이 예전 앱을 쓰기 모드로 열 수 없다. [원본 `src/app/api/{exam-analysis,webhooks/parax}/route.ts` · 허브 `api/{charge-billing,retry-grants}.js`]

## 3. 오늘의수학 Supabase로 데이터 이관

원본 Supabase `kmywyw…`에서 대상 Supabase `jyagux…`로 옮긴다(리드 자료). 원본 `prisma/schema.prisma`는 PascalCase 테이블/카멜 컬럼이다. 대상은 `@map/@@map`과 UUID를 쓴다. 원본 `User`와 대상 `user`는 따옴표를 쓴 Postgres에서 이름이 구별되지만 Prisma 모델명·계정 계약과 이력은 충돌한다. **업무 객체는 기존 ID를 유지하고, 연결되는 공용 Branch/User/Student만 UUID로 매핑**한다. 권고 대상은 기존 DB의 `public.mathlab_*`이며 런타임 표에 RLS를 켜고 브라우저 역할을 차단한다. 허브 표는 외부 서버의 기존 REST 호출을 계속 지원할 수 있도록 이름·서버 접근 권한을 별도로 보존한다. 대상 전역 Prisma 모델은 신규 `Mathlab…`로 정의하고 기존 `Exam`, `ExamQuestion`, `Problem`, `EnglishExam`, `ExamReportDraft`를 덮어쓰지 않는다. [양쪽 `prisma/schema.prisma` · 허브 `supabase-payments.sql` · 대상 `AGENTS.md` 서버 전용 설정 규칙]

과거 자산 이관의 `06-tasks.md`는 원본 보존·선별 이식과 TDD를 규정한다. 이번 요청은 기출 제품 전부를 옮기는 범위다. 해당 문서의 옛 RPM 출제 잠금은 이후 D-26으로 폐지되었으며 기출 원본을 대상 문제은행에 자동 편입하는 근거로 사용하지 않는다. [대상 `docs/planning/06-tasks.md`, `docs/planning/07-coding-convention.md` D-25·D-26]

기본 매핑은 원본 CUID/text PK를 유지하고 원본 외부 연동의 `tenantId/userId`는 별칭으로 유지하는 방식이다. 새 행도 같은 형식으로 발급한다. `mathlab_tenant.branch_id`와 `mathlab_user`의 대응 UUID를 명시하고, 제품 자식 FK는 해당 제품 PK를 참조한다. 대상 branch 소유 판정용으로 `branch_id`가 필요하면 매핑으로 검증한 뒤 추가한다. 기존의 문자열 참조·감사 이력에는 실제 미해결 값을 보존하고, 새 FK를 강제해 과거 행을 유실시키지 않는다. `exam_subject`, `exam_paper_status`, `license_feature`, `inquiry_status`, `question_difficulty`, `question_type`, `role`은 `mathlab_` 접두 enum/매핑으로 원본 값·순서·기본값을 유지한다. 사용하지 않는 enum은 카탈로그·보존 스냅샷 확인 뒤 운영에서 제외한다. JSONB는 SQL NULL, JSON null, 빈 배열/객체, 배열 순서와 숫자, 레거시 키를 보존한다. 원본 ID/스토리지 문자열은 지정된 필드만 변환하고 캐시 base64는 재인코딩하지 않는다. [원본 `prisma/schema.prisma`, `src/lib/exam-analysis/{readiness,english/commentary/migrate}.ts`, `src/lib/entitlements/service.ts`]

### Prisma 24개

모델명은 모두 원본 `prisma/schema.prisma`를 참조한다. 행 수는 2026-12-04 리드 실측이다. 빈 표도 살아 있는 읽기/쓰기 계약이 있으면 스키마를 이관한다.

| 원본 모델 | 행 | 등급 | 대상 | 매핑·검증 |
|---|---:|:---:|---|---|
| `Tenant` | 3 | B | `branch + mathlab_tenant` | slug·logo·settings JSON과 활성 상태·역사 보존, 기존 branch 연결 또는 승인된 새 UUID. 허브에는 CUID 지속. |
| `User` | 24 | C | `user/StudentAccount + mathlab_user` | 연결 UUID, 원본 CUID/seq/username/역할·정지/삭제·프로필·필요 역사 보존. 이메일 0, 대상 로그인 계약 변경. bcrypt 해시 재사용 여부 확인. |
| `TenantSubscription` | 3 | B | `mathlab_tenant_subscription` | tenant FK 고유. pro/active 3, tossBillingKey 모두 NULL. 기간/상태/toss 3필드 보존. 실제 청구를 새로 만들지 않는다. |
| `Concept` | 0 | B | `mathlab_concept` | visualAssets JSON·conceptCode·정렬. 옛 학습 UI는 제외, question-tagger 조회와 Question FK의 빈 스키마는 유지. |
| `Question` | 0 | B | `mathlab_question` | concept/tenant/creator/exam/self-variant, draftOwner/Batch 문자열. choices·diagramSpec JSON, SVG·원문·채점 필드. 대상 Problem과 분리. |
| `Inquiry` | 2 | B | `mathlab_inquiry` | 상태 enum·문의 PII·시간 그대로, 관리자 조회 범위. |
| `School` | 5724 | B | `mathlab_school` | 원본 schoolCode 유니크, 지역·좌표·학구·그룹·검색 정렬. 학교 이름으로 중복 병합하지 않는다. |
| `TenantNearbyGroup` | 0 | B | `mathlab_tenant_nearby_group` | tenant FK 및 schoolId 논리 참조·tenant+school 유니크, 지점 override 우선 규칙. |
| `TenantEntitlement` | 2 | B | `mathlab_tenant_entitlement` | tenant+feature 유니크, balance/totalPurchased 그대로. 현재 유효 잔액은 lot에서 대조. |
| `StudentLicense` | 0 | B | `mathlab_student_license` | tenant FK, userId 논리 참조 및 feature 유니크. 읽기/기존 배정 보존용. 배정 API 410 유지. |
| `EntitlementCreditLot` | 6 | B | `mathlab_entitlement_credit_lot` | tenant FK, userId·주문 ref, granted/remaining·grantedAt/expiresAt 보존. 만료 임박 먼저. |
| `EntitlementLedger` | 19 | B | `mathlab_entitlement_ledger` | tenant FK, userId·feature·delta·금액·시간·refOrderId 유니크/NULL. 구매 6건 150,000원·쿼터 4·소비 9. 원장과 lot 재생성 금지. |
| `ExamPaper` | 26 | B | `mathlab_exam_paper` | 논리 tenant, teacher/student→원본 계정 매핑, school FK, 승인자 논리 ID. examScope·examStats JSON, 상태/다중 fileUrls 및 검증된 경로 변경. 수학 25/영어 1, 전부 완료. |
| `ExamAnalysis` | 26 | B | `mathlab_exam_analysis` | examPaper FK cascade, analyzedBy 매핑. questions/summary/markDetection/crossValidation JSON과 모델/저장 시각 보존. |
| `ExamAnalysisExtension` | 36 | B | `mathlab_exam_analysis_extension` | analysis FK cascade, lastRunBy, analysis+agentType 유니크. result JSON, metadata 19·commentary 16·english-study 1. 새 blog/section 캐시도 같은 계약. |
| `ArticleCopyEvent` | 23 | B | `mathlab_article_copy_event` | 시험지·사용자 FK on delete 동작과 복사 시각, teacher usage 이력 보존. |
| `ExamErrorPattern` | 0 | B | `mathlab_exam_error_pattern` | 패턴 기록 없음. 양 과목 프롬프트 빌더가 읽는 예시·키워드 JSON과 활성 규칙 유지. |
| `ExamPromptTemplate` | 0 | B | `mathlab_exam_prompt_template` | subject/agent/version 유니크, variables JSON, 활성판/작성자 논리 참조. |
| `ExamSchoolTrend` | 0 | B | `mathlab_exam_school_trend` | 기간/학교·지점 집계, trendData/trendSummary/topicFrequency JSON 및 지점 구분. |
| `ExamQuestionReference` | 140 | B | `mathlab_exam_question_reference` | examPaperId·analysisId·questionNumber·reviewedBy 등 논리 참조와 검수 상태, metadata JSON. 삭제된 부모·빈 은행 링크는 실측 후 보존. |
| `ExamFeedback` | 0 | B | `mathlab_exam_feedback` | teacher/tenant/paper/analysis 논리 연결, correction JSON 및 상태 전이. |
| `LearnedPattern` | 0 | B | `mathlab_learned_pattern` | rule JSON·활성/자동 적용·집계 카운트. 관리자 학습, 공용 조회는 코드 정책에서 승인. |
| `MetadataCalibration` | 5 | B | `mathlab_metadata_calibration` | subject+field 유니크, bucketShifts/stats JSON과 샘플 수·보정 시각. |
| `MetadataCorrectionLog` | 2 | B | `mathlab_metadata_correction_log` | 소유/사용자 논리 ID, before/after·AI 원본·문항 번호·시각 유지. 일부러 없는 시험지 FK 추가 금지. |

### 스키마 밖 테이블·Storage

리드 집계의 `public` 총수 **41**과 이름이 전달된 **40**(Prisma 24 + 허브 2 + lab 13 + 이력 1)이 일치하지 않는다. «미식별 1»의 D는 운영 적재 보류다. 카탈로그 전수 대조 이후 포함 여부를 확정한다.

| 단위 | 행·파일 | 등급 | 대상·근거 |
|---|---:|:---:|---|
| `parax_orders` | 6 | B | 같은 이름·제약·RLS. pending 5, paid 1, 모두 기존 Tenant ID 일치. site/order_id/buyer_user_id·가격·청구/지급·재시도 상태 유지. [허브 `supabase-payments.sql`, `supabase-migration-{001,002,003}.sql`, `api/retry-grants.js`] |
| `parax_subscriptions` | 0 | B | 같은 이름·제약·RLS. 자동 청구 경로 보존. [허브 `api/{issue-billing,charge-billing,cancel-subscription}.js`, `lib/subscriptions.js`] |
| `lab_problems` 2197, `lab_concepts` 244, `lab_concept_edges` 177, `lab_worksheet_problems` 32, `lab_graded_items` 25, `lab_submission_items` 13, `lab_worksheets` 5, `lab_submissions` 4, `lab_reports` 2, `lab_students` 1, `lab_mastery_records` 1, `lab_pacing_positions` 1, prescriptions 표 0(물리명 재확인) | 13개 표 | D 각 1 | 리드 확인 `lab/content-foundation` 계통. main `prisma/schema.prisma`·`src/app` 운영 진입에 없다. «DB 포함 전부»는 암호화 스냅샷 또는 대상 접근 제한 `mathlab_archive`에 원형 보존으로 충족. 사용하려면 별도 도입 승인. |
| `_prisma_migrations` | 3 | D | 원본 적용 증적 보존. 대상 적용 이력에 삽입 금지. [원본 `.gitignore`, `prisma/parax-entitlements.sql`] |
| 미식별 `public` 표 | 1개로 추정 | D 잠정 | 이름·소유·행 수 확인. 실제 지급·조회에 쓰이면 재등급. [리드 총수-목록 차이] |
| `auth.users` | 0 | D | Prisma/NextAuth Credentials가 인증 원본. [`src/lib/auth.ts` · 리드 실측] |
| `uploads` 버킷 설정 | 1 버킷 | C | 현재 public. 대상은 원본 보관용 비공개, 게시용 공개를 제안. 기존 공개 유지 여부 승인. [`src/lib/supabase.ts`, `src/app/api/exam-analysis/[id]/upload-section-image/route.ts`] |
| `uploads/exam-analysis/` | 39 / 104.1 MB | C | 바이너리·MIME 유지. 원본 접근 URL과 현재 공개 범위 결정. [`src/lib/supabase.ts`, `src/app/api/exam-analysis/signed-upload-urls/route.ts`] |
| `uploads/naver-sections/` | 187 / 55.2 MB | C | 저장 PNG·파일 키 유지. 네이버에 쓰인 예전 공개 URL의 존속 또는 교체 승인. [`src/app/api/exam-analysis/[id]/upload-section-image/route.ts`, `src/components/exam-analysis/ArticleEditorModal.tsx`] |
| `uploads/question-images/` | 8 / 2.4 MB | B | 바이너리·MIME 보존. 조회·공개 URL 실제 사용을 대조한 뒤 새 버킷 적용. [리드 집계 · `.gitignore`] |

**파일은 별도 복사한다.** 234개/161.7 MB의 key·byte length·SHA-256·MIME·cache-control 전수 비교. `ExamPaper.fileUrls` 23행은 구 프로젝트 절대 URL, 3행은 호스트 없음. 쉼표 구분 멀티파일 순서를 유지하고 호스트 없는 값은 빈 값/로컬 경로 여부와 실물부터 확인한다. `public/uploads/`와 `public/questions/`는 git 제외다. 리드 조회에서 분석/확장 JSON에 Storage URL은 없었다. 신규 `blog-article`/`section-images` JSON 및 외부 게시물은 따로 검사한다. **차트 PNG는** `blog-article.result.chartImages` base64와 지연 GET 렌더가 기본이다. 섹션 이미지는 `section-images` 캐시와 Storage 업로드 두 경로가 있다. `tenant-logos/`는 헬퍼가 존재하고 실측 객체 목록에는 없다. 구 앱 도메인과 달리 구 Supabase 프로젝트 주소가 박힌 외부 링크는 새 프로젝트가 대신 응답할 수 없다. 유입 및 게시본을 측정해 교체·한시 보존을 결정한다. [`src/lib/supabase.ts`, `.gitignore`, `src/app/api/exam-analysis/[id]/{route.ts,chart/[type]/route.ts,section-image/[section]/route.ts,upload-section-image/route.ts}` · 리드 실측] [Supabase 백업](https://supabase.com/docs/guides/platform/backups)

**수동 SQL.** `prisma/parax-entitlements.sql`의 표 3개·인덱스·Toss 열, `prisma/manual-migrations/{add-entitlement-credit-lot,add-exam-analysis-actor,add-article-copy-event}.sql`의 FKs·유니크·인덱스를 대상 신규 migration으로 옮긴다. `drop-dead-pattern-taxonomy.sql`의 `ExamPatternMatchHistory`, `ExamPatternExample`, `ExamExtractSchedule`, `ExamProblemType`, `ExamProblemCategory`, `ExamErrorPattern.problemTypeId`는 카탈로그 대조 대상이다. 대상에서 삭제 명령을 재실행하지 않는다. Lemon Squeezy 잔존 열은 실제 비NULL 여부를 확인한다. 리드 실측상 `public` 뷰·함수·트리거·정책 없음, 허브 두 표는 RLS 활성. 대상 grants/owner·Storage 정책·확장·DB cron/웹훅은 또 확인한다. 대상 기존 스키마에 원본 전체 restore를 하지 않는다. [원본 `prisma/schema.prisma`, `prisma/parax-entitlements.sql`, `prisma/manual-migrations/` · 허브 `supabase-payments.sql`, `supabase-migration-00*.sql`] [Supabase 복원 지침](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

### 계정·지점 역할

지점 이름이나 계정 이름으로 병합하지 않는다. 본인 확인으로 대상 기존 계정과 연결하거나 확인된 이메일로 승인 계정을 개설한다. bcrypt 포맷·비용 호환 확인 후 새 연결의 해시를 보존할 수 있다. 대상 기존 패스워드/eywa 연결을 덮어쓰지 않는다. 원본 이메일 등록 **0/24**, 원장 2·최고관리자 1·강사 21(미삭제 15)이다. 이메일 수집·검증과 한 번의 전환/재로그인이 필요하다. 임의 이메일은 실제 로그인·연락·계정 연결 계약을 바꾼다. 구 로그인 보존이 필수면 원장 예외 승인과 일몰 시점을 별도로 정해야 한다. [원본 `src/lib/auth.ts`, `prisma/schema.prisma` · 대상 `src/lib/auth.ts`, `CLAUDE.md` 규칙 7, `prisma/schema.prisma` · 리드 실측]

| 원본 | 대상 기본안 | 차이·승인 |
|---|---|---|
| `OWNER` | `branchRole=owner`, `isAdmin=true` | 지점과 결제 담당. 일반 원장에 `isSuperAdmin` 부여 금지. |
| `MANAGER` | `branchRole=manager`, `isAdmin=true` | 기출 권한에서 OWNER 전용 결제와 구분. 원본 실측 0. |
| `TEACHER` | `branchRole=teacher`, `isAdmin=false` | 개인 소유가 대상 기본. 동료 시험지 접근을 유지할 제품 범위는 원장 승인. |
| `SUPER_ADMIN` | 실명·직책 확인 뒤 `isSuperAdmin` 승격 또는 기출 한정 관리자 | 대상 전역 권한과 동일 인물인지 승인. 지점 보기의 범위·감사 주체를 서버가 검증. |
| `STUDENT` | 승인된 반의 `Student` 및 필요시 `StudentAccount` | 원본 0. 강사를 학생 예외로 등록하지 않는다. `lab_students`는 별도 보존. |

`csganga` 11개 활성 계정·시험지 20·구매 90,000원, `demo` 4개 계정·시험지 2, `review` 2개 계정·시험지 3·구매 60,000원·잔여 36. 시험지 지점 합은 **25/26**, 계정은 상태 기준을 확인해야 한다. `tenantId=''`/NULL, 누락된 분류를 행별 대조한다. 원본 미소속 `{}`와 교사 지점 전역 범위는 대상에서 그대로 열 수 없다. [원본 `src/lib/{auth.ts,api/tenant-scope.ts,demo/accounts.ts}` · 대상 `src/lib/{auth,ownerScope}.ts`, `docs/planning/{24-tenant-separation,admin-branch-upgrade-20261003}.md` · 리드 실측]

### 결제와 최종 전환

1. `TenantSubscription`은 앱 접근 플랜, `parax_subscriptions`는 실제 자동청구 원장이다. pro/active 3행·빌링키 NULL과 허브 구독 0행을 구분한다. 수동 배정 여부는 기간/감사 기록으로 확인. 전환 전후 동일 Toss 가맹점·상품 ID·고객/주문 키를 유지하고 서명 payload의 원본 CUID를 유지한다. 구매 합계로 lot를 재생성하지 않는다. 건당 1년, 월 포함분 기간말, 만료 임박 먼저, 차감과 월 기본 한도의 기존 동작을 원장 ref로 대조한다. [`src/app/api/{webhooks/parax,admin/tenants}/route.ts`, `src/lib/{billing/guard,entitlements/service,parax/handoff}.ts` · 허브 `lib/{sites,grants,subscriptions}.js`]
2. 대상 DB에 스키마·권한·매핑부터 배포한다. 격리 환경에서 같은 스냅샷 두 번 적재를 검증하고 객체를 사전 복사한다. 전환창의 MathLAB 쓰기·새 주문·청구/콜백·지급 재시도를 한 writer로 조율한다. 열린 세션/분석을 완료시키고 남은 요청의 재시도 기준을 둔다. 원본 운영 변경은 리드/원장과 합의한 앱·허브 전환 절차로 한다. [대상 `docs/planning/06-tasks.md` · 원본 `src/app/api/exam-analysis/[id]/analyze/route.ts` · 허브 `vercel.json`, `api/{retry-grants,charge-billing}.js`]
3. 일관된 스냅샷 및 마지막 변경분 적재 후 표별 count·PK/행·JSON 해시·FK·시퀀스, 파일 SHA-256, 지점별 요금제/lot/원장 합·주문 지급 상태를 맞춘다. 허브 DB·`MATHLAB_GRANT_URL` 전환에 맞춰 raw body 서명, TTL, 성공/실패 응답, 중복 전달을 검증한다. mathgen 주문·grant·재시도도 확인한다. [`src/app/api/webhooks/parax/route.ts`, `prisma/schema.prisma` · 허브 `lib/{sites,grants,supabaseAdmin}.js`, `api/retry-grants.js`]
4. 첫 쓰기 전에는 구 배포로 전환 가능하다. 첫 쓰기 뒤에는 다시 동결하고 대상에만 생긴 변경·차감·주문·객체를 검증된 절차로 반영한 뒤 복구한다. 결제는 이미 성공한 외부 청구를 다시 실행하지 않는다. 서명 실패·중복 지급·구 링크·재시도 대기를 관측한 뒤 원본 배포와 프로젝트 종료를 결정한다. [`src/lib/entitlements/service.ts`, `src/app/api/webhooks/parax/route.ts` · 허브 `api/{confirm-payment,charge-billing,retry-grants}.js`]

**리드 추가 측정.** 행 수·카탈로그 전체와 미식별 표, 제약/시퀀스/정책/확장·jobs, 대상 정규화 이메일 충돌과 본인·소속 매핑, 26번째 시험지 지점·학교·강사·부모 누락, JSON/HTML의 ID와 NULL 분포, 3개 무호스트 파일 및 객체 고아/누락, 공개 게시본 유입·메타/캐시·민감정보 공개 상태, 각 주문 site/grant_delivered/sub_applied·pending 만료, 구독 기간과 키 여부, lot 만료·잔액 합과 원장/주문 ref 중복, 원본 배포 SHA·활성 모델·미호출로 분류한 경로 트래픽. [양쪽 `prisma/schema.prisma` · 원본 `src/lib/{supabase,entitlements/service}.ts`, `prisma/manual-migrations/` · 허브 `supabase-migration-00*.sql`, `api/retry-grants.js`]

## 4. 대상 규칙과 충돌

| 규칙 | 충돌·원장 결정 | 경로 근거 |
|---|---|---|
| 로그인 규칙 7 | **C.** 이메일+비밀번호가 교직원 유일 경로다. 예외는 학생 발급 ID 및 eywa 서명 1회용 기존 계정 연결 두 가지. 구 MathLAB username은 어느 쪽에도 해당하지 않는다. 이메일 전환 또는 한시적 별도 예외, 재로그인 시점 결정. | 대상 `CLAUDE.md` 규칙 7, `src/lib/auth.ts`, `src/lib/eywaSso.ts` · 원본 `src/lib/auth.ts` |
| 디자인 D-07/D-08 | **C.** 기존 화면·문구·블로그/지면을 한 배포에 놓는 것도 새 UI 승인 대상. 승인된 원형을 독립 화면으로 둘지, 대상 작업실 제품 전환 및 기존 화면 요소를 적용할지 결정. `DESIGN.md`와 메뉴 맵 적용 범위 확인. | 대상 `CLAUDE.md` 규칙 1·5, `DESIGN.md`, `docs/design/workspace-ui-rules-20261008.md`, `docs/planning/07-coding-convention.md` D-07/D-08 · 원본 `src/components/{landing,layout,exam-analysis}/` |
| 마우스 D-30 | **C.** 시험지 행 `cursor-pointer`/`hover:bg-*`는 원본에 있다. 실제 같은 동작의 버튼/링크와 키보드 포커스로 옮기되 클릭 범위·시각 표현이 바뀔 수 있다. 원형 묘사와 대상 동작 기준을 확인하고 `npm run lint:affordance`를 통과시킨다. | 원본 `src/components/exam-analysis/ExamPaperList.tsx:218` · 대상 `CLAUDE.md` 규칙 8, `src/lint/check-affordance.mjs` |
| AI 공급자와 키 | **C.** 전환 확정 조건에 따라 Gemini·DeepSeek 경로를 Claude로 교체. 기존 Anthropic도 동일 설정으로 맞춘다. 서버 키만 사용, 분리된 승인된 검증에서만 실호출. 새 생성의 품질·지연·비용 기준은 원장 확정. | 대상 `CLAUDE.md` 규칙 7, `src/lib/ai/claudeModels.ts`, `src/lib/studio-ai/{routing,api}.ts` · 원본 `src/lib/exam-analysis/{ai-engine,shared/commentary-llm}.ts` |
| 모델명 노출 | UI 일반 교사에게 AI만 표시하는 규칙은 이관할 수 있다. 원본은 프롬프트 판만 화면에 쓰지만 상세/결과/목록 API는 `modelVersion`을 내려준다. 구 JSON 형식과 일반 사용자 payload의 모델 비공개가 함께 필요하면 서버용 기록과 공개 프롬프트 판을 분리하고 계약 변경 승인. 비교용 모델 API는 개발 전용. | 원본 `CLAUDE.md` 규칙 0, `src/app/(teacher)/exam-analysis/{math,english}/AnalysisDetail.tsx`, `src/app/api/exam-analysis/{route.ts,[id]/route.ts,[id]/results/route.ts}` · 대상 `src/lib/studio-ai/api.ts`의 오류/출력 처리 |
| 메뉴·소유 범위 | **C.** 교직원 실제 허용은 지점 상한·원장 차단·개인 설정·시범 제한 계산. 숨기기뿐 아니라 직접 URL·API·다운로드까지 적용. 원본 강사의 지점 전체 결과 읽기/수정과 미소속 넓은 필터는 대상 `ownerScope`와 차이. 유효 지점 안 기출 공동 자료라는 승인된 범위를 두거나 개인 소유로 전환. 결제/문의/외부 PNG의 공개 예외를 정확히 등록. | 대상 `src/lib/{accountRouteAccess,ownerScope,auth}.ts`, `src/proxy.ts`, `docs/planning/admin-branch-upgrade-20261003.md` · 원본 `src/lib/{api/tenant-scope.ts,demo/accounts.ts}` |
| DB 먼저 | **B.** 추가형 DDL → 검증 → 코드 → 쓰기 활성화. 이미 쓰는 원본 JSON 판별기 유지. 후속 스키마 항목의 실제 운영 카탈로그와 배포 기준을 리드가 확인. | 대상 `docs/planning/24-tenant-separation.md` §6.1, `25-english-studio.md` §7 · 원본 `prisma/manual-migrations/` |
| 인쇄/산출물과 TDD | **B.** 이관 코드도 계약과 재현 픽스처를 먼저 만든다. 실제 인쇄에 영향이 있는 경우 `/dev/print-check` 등록·실물 출력 완료. PNG/블로그에는 별도로 실제 네이버 편집기·클립보드를 검수한다. | 대상 `CLAUDE.md` 규칙 2·6, `src/app/dev/print-check/items.ts`, `docs/planning/06-tasks.md` · 원본 `scripts/parity/capture.ts`, `src/components/exam-analysis/ArticleEditorModal.tsx` |

## 5. 스택 차이

아래 버전은 두 저장소의 `package.json`/`package-lock.json` 기준이다. 대상의 Next 16 내장 안내도 읽었다. 빌드와 브라우저 실행은 이 검토의 검증 범위 밖이다.

| 차이 | 수정과 동작 영향 |
|---|---|
| Next 15.5.14 → 16.3.8 · React 19.2.4 → 19.2.8 | 동적 `params/searchParams`, `cookies/headers`는 Promise 계약 검사. 원본 주요 라우트는 이미 비동기. 대상은 단일 `proxy.ts`. Next 16 기본 Turbopack에서 원본 webpack `canvas=false`·`serverExternalPackages`를 복사하면 빌드/작동이 다를 수 있다. 저장소 자동 빌드 흐름 아래 Node·네이티브 추적·응답 캐시·직접 업로드·함수 시간·NDJSON 스트림 경계를 확인. [원본 `next.config.ts`, `src/app/api/exam-analysis/[id]/route.ts` · 대상 `src/proxy.ts`, `scripts/deploy/build-next.mjs`, `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md`] |
| NextAuth 4.24.13 계열 → Auth.js 5 beta.32 | `getServerSession(authOptions)`·v4 Credentials/세션 callback과 쿠키, redirect/callback URL을 대상 `auth()`/서버 guard와 재연결. 승인·정지·sessionVersion을 매 요청 적용하면 구 로그인 지속·미소속 결과가 달라진다. [양쪽 `src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`] |
| Zod 3.25 → 4.4.3 | 우선 대상 설치본의 `zod/v3` 호환 import로 원본 파서·오류 `.errors`·선택값·공백/unknown-key 처리 계약을 보존할 수 있다. 4로 전환 시 `issues`, `record`, default/nullable, enum·에러 순서/API 문구를 스냅샷으로 대조. 대상 엄격 계약을 기출 wire에 일괄 적용하면 입력 허용 범위가 달라진다. [원본 `src/app/api/inquiries/route.ts`, `src/lib/exam-analysis/schemas.ts`, `src/lib/api/validation.ts` · 대상 `node_modules/zod/package.json`, `docs/planning/25-english-studio.md` §3] |
| KaTeX 0.16.45 → 0.18.2, Markdown/TipTap | 원본 렌더 패키지와 CDN CSS(0.16.11)도 서로 별도. 전역 KaTeX 두 벌이 섞이면 글리프/수식 줄높이·도형 폭·붙여넣기 차이. 라이브 renderer/preset·react-markdown, Tiptap 3.22대 개별 Color/Highlight/Image/Link/Placeholder/TextAlign/TextStyle/Underline 확장과 대상 3.31대를 호환 검수하고 라이브 편집 JSON·HTML diff. [원본 `src/components/{math/MathRenderer,exam-analysis/ArticleEditor}.tsx`, `src/app/layout.tsx` · 대상 `package.json`] |
| pdfjs-dist 4.10 → 6.2.108 | 브라우저 worker·CMap·페이지 회전·DPR·메서드 시그니처와 PNG/PDF 렌더 검증. PDF 원본을 AI에 직접 전송하는 주 경로와 브라우저 추출 경로의 영향을 분리한다. 원본 PDF 코어/훅의 운영 import 그래프 확인 뒤 사용부만 유지. [원본 `src/lib/pdf-extract-engine/core/{pdf-loader,pdf-renderer}.ts`, `src/lib/exam-analysis/ai-engine.ts`, `src/app/api/exam-analysis/[id]/extract-to-bank/route.ts`] |
| 글꼴, Tailwind v4, 전역 스타일 | 원본 root Google 글꼴·Pretendard 링크, 교사 템플릿 8종(한글 일부 `preload:false`), 렌더 Noto CDN과 캡처 `document.fonts.ready`를 검증. 제품 네임스페이스에 Preflight 영향, `@theme` 토큰, `body` overflow, dark/print 및 `.brand-*` 범위를 제한. 폰트 fallback·line break·이미지 픽셀·클립보드 HTML이 바뀔 수 있다. [원본 `src/app/{layout,globals.css}`, `src/app/(teacher)/layout.tsx`, `src/styles/**`, `src/lib/exam-analysis/{chart-image-generator.ts,section-image-generator.tsx}` · 대상 `src/app/{fonts.ts,globals.css}`, `DESIGN.md`] |
| 패키지·배포 | 대상이 없는 원본 `@supabase/supabase-js`, `zustand`, `framer-motion`, `recharts`, `satori`, `@resvg/resvg-js`, `modern-screenshot`, `lucide-react`는 필요한 버전만 고정하고 기능 비교. `@google/genai`의 Gemini는 제거. `@anthropic-ai/sdk` 부분은 대상 REST 공통 전송/스트림으로 대체할 수 있다. 공유 `sharp` 버전 차이와 Resvg(네이티브 Linux), 글꼴 로딩은 이미지 픽셀·서버리스 번들, Zustand/애니메이션/차트는 화면 상태·차트 인쇄·캡처에 영향. [양쪽 `package.json`, `next.config.ts` · 원본 `src/components/{landing,exam-analysis}/`, `src/lib/exam-analysis/chart-image-generator.ts`] |

## 6. AI 호출 Claude 전환

원장 추가 결정(2026-12-04)은 기출의 Gemini·DeepSeek를 오늘의수학 웹 문제 추출(Studio) 방식의 Claude로 바꾸는 것이다. 기본 `claude-sonnet-5-5`, `심화상` 해설만 `claude-opus-5-5`. 시험 전체가 일부 어려운 문항을 포함한다는 이유로 Opus를 일괄 쓰지 않는다. 읽기/도형 low, 해설 medium, 승인된 초고난이도 해설 high를 출발점으로 한다. **Studio 제품 내부를 직접 import하지 않고**, 이미 있는 공용 모델 상수와 서버 전송 계약을 좁은 공용 모듈로 두거나 같은 형식 어댑터를 둔다. `api.ts`의 현재 image 입력 하나로는 PDF 및 복수 이미지를 보낼 수 없어 제품 입·출력 형태를 확장한다. [대상 `src/lib/ai/claudeModels.ts`, `src/lib/studio-ai/{routing,api}.ts`] [Claude PDF 입력](https://platform.claude.com/docs/en/build-with-claude/pdf-support)

| 호출부 | 등급 | 입력과 현재 동작 | 전환 시 검증할 차이 |
|---|:---:|---|---|
| 기본 분석 `src/lib/exam-analysis/ai-engine.ts`, `shared/exam-model.ts`, `src/app/api/exam-analysis/[id]/analyze/route.ts` | C | PDF/복수 이미지+프롬프트. Gemini Flash JSON 및 temperature 기본 0.1, 파싱/복구와 누락 꼬리 재질의 | 문서/이미지 블록의 MIME·페이지 순서, 분석 JSON 스키마/텍스트 진입, 번호·배점·표/수식·회차·과목·근거가 달라질 수 있다. 재분석 시 기존 교정·영어 검토 보존. |
| 마킹 판독 `src/lib/exam-analysis/mark-detector.ts` | C | PDF/이미지+학생 마킹 프롬프트, 같은 vision wrapper/JSON, 0.05 | 정답/학생표시/미응답이 섞이지 않도록 원문 대조, 검은/빨간 필기·모호한 마킹. |
| 영어 지문/학습팩 `src/lib/exam-analysis/english-study-extract.ts`, `src/app/api/exam-analysis/[id]/english-study/route.ts` | C | PDF/이미지+영어 발문, vision wrapper/JSON, 0.1 | 지문 경계, 출처, 번호·정답·어휘·근거, 기존 결과 재사용 또는 실패 계약. |
| 확장 요원 `src/lib/exam-analysis/agents/{base-agent,orchestrator}.ts` | C | 텍스트 프롬프트, Flash JSON·요원별 temperature·4096 출력 토큰 | 요원별 구조·수식 정규화·순차/병렬·규칙 fallback 유지. 입력의 API 성공과 유효 결과를 구분. |
| 수학·영어 총평 `src/lib/exam-analysis/{shared/commentary-llm,agents/commentary-agent,english/commentary/generate}.ts` | C | 텍스트 system/user. Gemini→구 Claude, JSON/산문, `maxTokens`, 일부 잘림 복구. 영어 한 번 보완, 잘림 실패 | Claude 단일 체인. 한국어 사실/근거, V3·V4 문단, 영어 엄격 validator, 잘림/거절/빈 응답의 기존 실패 및 제한된 보완 구분. 기존 교사 수정은 재생성하지 않는다. |
| 글 NDJSON `src/lib/exam-analysis/article-generator.ts`, `src/app/api/exam-analysis/[id]/generate-article/route.ts` | C | 텍스트. 화면 V2 플래그 꺼짐, 직접 POST는 구 Claude stream(16384, thinking disabled). 토큰 deltas/완료/오류·저장 경로 존재 | REST 스트림에서 기존 NDJSON 이벤트/순서·첫 텍스트·취소 수명·완료 후 한 번 저장을 유지. 원장 결정으로 화면 비활성 유지. |
| 시험지→문항 `src/app/api/exam-analysis/[id]/extract-to-bank/route.ts`, `src/lib/pdf-extract-engine/presets/math-textbook.ts` | C | PDF/이미지+`MATH_EXTRACT_SCHEMA`, Gemini Pro 구조화 JSON | Gemini 대문자 타입·optional·nullable·배열/객체를 Claude 호환 JSON Schema로 번역하고 현행 파서/후처리 동시 적용. `additionalProperties:false`와 제약을 무턱대고 강화하면 이전 허용 결과가 탈락. 문제 본문·선택지·도형·정답/해설·저장 승인 검수. |
| 트렌드 요약 `src/app/api/exam-analysis/trends/insights/route.ts` | C | 텍스트 집계, Flash JSON·0.3, 실패 시 규칙 폴백 | 수치 신뢰·인사이트 형식·폴백 지연 및 사유 기준 유지. |
| 미사용 PDF 직접 추출 `src/lib/pdf-extract-engine/ai/extractor.ts` | D | 페이지 PNG base64+plugin `responseSchema`, 묶음·재시도. 현재 앱 importer 미확인 | 운영 제외. 산하 `extractViaProxy`는 같은 파일의 별도 분기, 사용 흔적 확인 뒤 도입할 때만 schema 변환. |
| 임시 모델 비교 `src/app/api/exam-analysis/[id]/analyze-compare/route.ts` | D | PDF/이미지 Gemini 모델 비교, 저장 없음 | 운영 제외 후보, 실호출량 확인. |
| 도달 확인 안 된 분류/글 helper `src/lib/exam-analysis/{ai-engine,article-generator}.ts` | D | PDF/이미지 `classifyExamPaper` JSON·0.05, 텍스트 `generateExamArticle`(비스트림) | 현재 제품 호출은 각각 미확인. API에 연결된 분석/블로그 stream과 구분. |
| DeepSeek·로컬 검증 `src/lib/exam-analysis/{shared/commentary-llm,cli-llm}.ts`, `scripts/jev/` | D | DeepSeek 텍스트 JSON 구현은 chain 제외. 로컬 CLI와 Jev 벤치는 운영 미사용 | 기출 배포에서 비활성 공급자 제거. 대상 다른 제품 설정은 영향 범위 밖. |

**공통 파라미터·실패 처리.** 대상 Studio REST의 `x-api-key`와 버전, `output_config.effort`를 따르고 Sonnet/Opus 5.5에 구 `temperature`나 Gemini thinking 옵션을 그대로 보내지 않는다. `maxOutputTokens`와 구 Claude `thinking:disabled`를 기계적으로 옮기지 않는다. 입력/출력·캐시 사용량을 수집하고 출력/추론 길이별 실제 한도를 정한다. `output_config.format`의 JSON Schema는 API가 지원하는 제약만 넣고, 범위·교차 필드/업무 규칙과 원래 오류 분기는 서버에서 계속 검증한다. `end_turn`, `max_tokens`, `refusal`/비정상 block을 각각 검증하며, 생각 블록을 사용자 응답으로 섞지 않는다. 수학의 부분 복구 계약과 영어의 잘림 거부 계약을 통일해 버리면 동작이 달라진다. [대상 `src/lib/studio-ai/api.ts`, `src/lib/ai/claudeModels.ts` · 원본 `src/lib/exam-analysis/{ai-engine,shared/commentary-llm,english/commentary/generate}.ts`] [Claude 구조화 출력](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)

**실행 예산.** 원본은 기본 분석 180초 예산, 주요 함수 `maxDuration=300`초, 로컬 CLI 22분 별도다. Studio 기본 110초 timeout을 전체 시험에 그대로 쓰지 않는다. 파일 읽기→모델→누락 보완/후속→저장/응답의 합에 요청 상한을 두고 각 호출에 abort를 전달한다. 장문은 스트림·예약 토큰·보완 1회의 총 시간을 실측하고 p50/p95, 429·timeout·크레딧 소비를 대조한다. 파일이 요청 한도를 넘으면 PDF 분할의 문항 경계·품질부터 검증한 뒤 계약을 정한다. 화면 이탈 시 분석 완료가 기준이다. [원본 `src/lib/exam-analysis/cli-kind.ts`, `src/app/api/exam-analysis/[id]/{analyze,analyze-extended,generate-article}/route.ts` · 대상 `src/lib/studio-ai/api.ts`] [Claude PDF 한도](https://platform.claude.com/docs/en/build-with-claude/pdf-support)

## 7. 동일 동작 검증

1. **기준선 고정.** 실제 서비스 배포 SHA·활성 설정을 확인하고 원본 HEAD를 잠금 파일 기준 기동한다. 원본과 대상 모두 격리된 복제 자료와 동일 시간/타임존, 같은 Chromium 및 폰트, 서명된 테스트 결제 이벤트, 녹화된 모델 응답을 사용한다. 26 시험지·26 분석·36 확장 결과·140 참조·23 복사 이벤트·5 보정·2 교정 로그와 234 객체를 권한에 맞게 익명화한다. 예전 JSON·빈 JSON·수정본·PDF/혼합 이미지·미완성/누락·마킹·서술형·영어 근거를 보충한다. [원본 `prisma/schema.prisma`, `scripts/parity/{fixtures,fixtures-degenerate,check-truncation-and-mime}.ts` · 리드 실측]
2. **학원 운영을 실제 경로로 대조.** A·B 지점, 자기/동료·미소속·원장/팀장/강사/최고관리자, 데모/비회원/학생, 차단 메뉴·정지·삭제·오래된 세션 각각에서 화면, 직접 URL, API, 파일/내보내기를 비교한다. 공개 데모 4종, 문의 제출/저장·상태 변경, 학교 별칭/거리/연도 비교, PDF 10개 경계·MIME, 분석 도중 탭 닫기·재요청, 재분석 후 수동 수정/근거 보존, 접근 거절·오류 응답과 무단 화면 노출 여부를 테스트한다. API 상태·헤더·JSON·정렬·DB 부수효과/외부 호출 수를 비교하고, 허용된 host/UUID/시각만 명시적으로 정규화한다. [원본 `scripts/parity/{check,check-analysis-progress,check-english-commentary-api,check-english-commentary-db,check-english-evidence-browser,check-english-study-pack}.ts` · 대상 `src/lib/{ownerScope,accountRouteAccess}.ts`]
3. **결제·파일을 거래 단위로 확인.** 구매·동일 주문 2회/동시 지급·갱신·기간말 해지·재시도·키 없을 때·월 한도·최초 성공만 차감·실패 후 복구·만료 경계·데모 한도를 양쪽에 적용한다. 응답뿐 아니라 ref별 원장, lot·구독·허브 주문 상태 및 Storage의 업로드/읽기/삭제 권한이 일치해야 한다. 게시 이미지 링크는 로그인 없는 별도 브라우저와 네이버 편집기에서 직접 읽고 복사/붙여넣기 한다. [원본 `scripts/{verify-credit-expiry-flow,verify-pool-consumption,verify-parax-subscription-webhook}.ts`, `scripts/parity/check-product-prices.ts` · 허브 `test/{billing,grants,subscriptions}.test.mjs`]
4. **브라우저·출력.** 화면 너비·탭·편집·키보드·포커스·다크/폰트 준비 상태를 고정해 캡처한다. 같은 픽스처의 V3/V4/영어 템플릿·차트·카피 HTML/PNG 문자·레이아웃·차트 축과 레이더, 프린트 CSS 줄바꿈·지면 넘김을 검수한다. 규칙 때문에 변경하기로 합의한 클릭 표면·로그인·URL 변화 목록은 별도 승인되고 그 외 회귀는 차단한다. [원본 `scripts/parity/{capture,check-block-render,check-capture-sig,check-template-blocks,check-commentary-presets,check-theme-contrast}.ts` · 대상 `CLAUDE.md` 규칙 6·8]
5. **AI 검증은 재생과 새 호출의 두 관문.** 먼저 녹화한 동일 응답을 넣어 검증·계산·저장/이어보기·재분석·패치·복사·오류/폴백이 동일함을 검증한다. 이미 저장된 26 분석과 수동 교정을 임의 재생성하지 않는다. 다음으로 승인된 환경에서 같은 PDF/이미지를 각각 여러 번 처리한다. 등록된 26 분석을 출발점으로 삼고 원본 시험지를 근거로 사람 검토자가 번호/정답/배점/누락/도형·영어 지문/인용 근거의 정답표를 만든다. 25:1 과목 불균형을 보완할 영어·혼합 입력/긴 PDF·실패 픽스처를 별도 추가한다. 기출 총평과 네이버 글은 주장·수치·참조의 검증 통과와 사람의 문구 검수를 함께 기록한다. [원본 `scripts/parity/{check-unreadable-questions,check-question-evidence,check-english-question-evidence,check-unfounded-claims,check-english-commentary,check-commentary-llm,check-overall-difficulty,check-student-answers}.ts`, `scripts/verify-completeness.ts` · 리드 실측]
6. **출시 승인 기준.** 기존 기록, 결정적 계산, 사용자 작업 흐름, 입력/출력 계약과 실패·권한·정산 상태는 승인된 C 항목 외 전수 일치. 새 생성은 출력문 문자 동일성을 약속할 수 없다. 수동 판정 기준에서 중대한 문항 누락·정답/배점 오류·잘못된 근거·타 지점 정보 노출은 0을 권고하고, 비핵심 문구·난이도 허용 범위, 성공률, 지연 p95, 비용 예산과 각 샘플 최소 수를 출시 전에 원장이 승인한다. 차이가 도출된 케이스는 검증 미통과로 두고 작성/보완 지시를 검토하여 다시 시험한다. 운영 결제·사용자 데이터를 쓰면서 검증하지 않는다. [원본 `scripts/parity/{check,check-function-duration,check-unfounded-claims}.ts`, `src/lib/exam-analysis/{readiness,english/commentary/validate}.ts` · 대상 `CLAUDE.md` 규칙 2·7]

### 원장 결정 요청

- 이메일 없는 24계정의 확인·전환 및 구 아이디 한시 예외 여부, 원래 관리자와 결합된 대상 권한의 상한.
- 쓰기까지 포함한 기존 지점 내 공동 접근, 지점/개인 메뉴 기본값, 기존 공개 파일·정확한 링크와 분석 공개 범위 유지 여부.
- 기존 기출 UI·산출물 원형 승인 또는 대상 작업실 디자인 적용 범위, 제품 URL/검색·기출 호스트 별칭 방식.
- Claude 신규 생성의 합격 기준 및 필요한 비용/지연 허용치. 분석·교정/총평 기록 보존과 함께 승인.
- 결제 허브 DB 및 writer 전환 창, 외부 게시 링크와 별도 lab 자료 보존 방식, 재개/폐기 승인 시점.

### 등급 합계

코드 합계는 진입점별·이관 단위별 판정 수다. 기능, 환경변수, 구성 파일, 호출 단위처럼 층이 다른 항목이 같은 사용자 기능을 가리킬 수 있다. AI 호출 표는 해당 호출만 분리해서 판정했다. 데이터는 물리 표 단위와 Storage 논리 단위이며 행 수를 합산하지 않는다.

| 코드·설정 | A | B | C | D | 합계 |
|---|---:|---:|---:|---:|---:|
| 페이지 | 0 | 8 | 7 | 1 | 16 |
| API | 8 | 20 | 29 | 2 | 59 |
| 실행·구성 단위 | 3 | 6 | 5 | 3 | 17 |
| 외부 시스템 | 0 | 6 | 2 | 2 | 10 |
| 스크립트·시드·검증·DDL 파일 | 0 | 22 | 0 | 78 | 100 |
| 원본 환경변수 | 0 | 14 | 4 | 14 | 32 |
| AI 호출 표 | 0 | 0 | 8 | 4 | 12 |
| **코드 합계** | 11 | 76 | 55 | 104 | 246 |

| 데이터 | A | B | C | D | 합계 |
|---|---:|---:|---:|---:|---:|
| Prisma 모델 | 0 | 23 | 1 | 0 | 24 |
| 그 밖의 public 표 17개 | 0 | 2 | 0 | 15 | 17 |
| Supabase Auth | 0 | 0 | 0 | 1 | 1 |
| Storage 버킷 및 객체 접두어 | 0 | 1 | 3 | 0 | 4 |
| **데이터 합계** | 0 | 26 | 4 | 16 | 46 |
