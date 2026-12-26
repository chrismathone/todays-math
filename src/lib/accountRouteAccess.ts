import {
  canOutputFrom,
  englishExtractOpenFor,
  englishExtractUsable,
  normalizeWorkspaceMenus,
  type AccountAccess,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import { canUseExamStudy } from "./examStudyAccess";
import {
  examAnalysisAllowed,
  isExamAnalysisApiPath,
} from "./exam-analysis/gate";
import {
  ontologyReadRoute,
  ontologyOperationRoute,
  ontologyPublisherRoute,
} from "./math-ontology/access/readPolicy";
import {
  isListeningDemoViewer,
  LISTENING_DEMO_DEV_PAGES,
} from "./listeningDemoViewer";
import {
  READING_TEACHER_BASE,
  READING_TEACHER_ROUTES,
} from "./readingTaskRoutes";
import { compileRoutePattern } from "./routeAccess";

/** 오늘 영어 «문제 추출»의 API 셋 — ② 쪽 잘라내기 · ③ 읽기 · ③ 해설 */
export const isEnglishExtractApiPath = (path: string) =>
  path === "/api/english/extract/page" ||
  path === "/api/english/extract/read" ||
  path === "/api/english/extract/solution";

const under = (path: string, base: string) =>
  path === base || path.startsWith(`${base}/`);

/** Established admin SRS operations also work when workspace menus are disabled. */
export function srsTeacherManagementRoute(method: string, path: string) {
  return (
    ontologyReadRoute(method, path) ||
    ontologyOperationRoute(method, path) ||
    (method === "GET" && path === "/api/math-srs/course") ||
    (["GET", "POST"].includes(method) &&
      /^\/api\/students\/[^/]+\/math-srs\/insight$/.test(path)) ||
    (["GET", "POST"].includes(method) &&
      /^\/api\/students\/[^/]+\/math-srs\/course$/.test(path)) ||
    (method === "GET" &&
      /^\/api\/students\/[^/]+\/math-srs\/explorers$/.test(path)) ||
    // «오늘의 기억» 새 앱의 교사 현황(2026-10-06) — 읽기 둘, 그리고 학생 하나의 하루 분량 저장(2026-10-17 · PUT).
    (method === "GET" && srsFadingTeacherPath(path)) ||
    (method === "PUT" &&
      /^\/api\/students\/[^/]+\/math-srs\/fading$/.test(path))
  );
}

/** «오늘의 기억» 새 앱의 교사 현황 끝점 — 반 현황과 학생 하나, 그리고 학습실 검사표와 학생 하나의 학습실 기록(읽기뿐). */
function srsFadingTeacherPath(path: string) {
  return (
    path === "/api/math-srs/fading" ||
    path === "/api/math-srs/arcade" ||
    /^\/api\/students\/[^/]+\/math-srs\/arcade$/.test(path) ||
    /^\/api\/students\/[^/]+\/math-srs\/fading$/.test(path)
  );
}

/**
 * 수학 학습실 과제의 교사 API(2026-12-23) — 반 목록 · 과제 목록과 내기 · 거두기. 이 넷만 연다(뿌리 아래 다른 길은 닫힘).
 */
export function isMathStudyTeacherApiPath(method: string, path: string) {
  return (
    ((method === "GET" || method === "HEAD") &&
      (path === "/api/math-study/classes" ||
        path === "/api/math-study/homeworks")) ||
    (method === "POST" &&
      (path === "/api/math-study/homeworks" ||
        /^\/api\/math-study\/homeworks\/[^/]+\/cancel$/.test(path)))
  );
}

/** 듣기평가 연습(D-166) 교사 API 의 뿌리 */
export const LISTENING_PRACTICE_TEACHER_BASE =
  "/api/english/listening/practice";
/**
 * 듣기평가 연습 교사 경로 — 숙제 · 검사표 · 학생 리포트(A4) · 학생 회차 리포트. 영어듣기 메뉴가 켜진 계정에만 연다.
 * 🔴 이 뿌리 아래는 **이 표만** 본다(없으면 닫힘). 라우터는 `practice/http.ts` 의 `PRACTICE_TEACHER_ROUTES` 로 나눈다 —
 * 둘은 `listeningPracticeRouteAccess.test.ts` 가 짝짓는다(교사 라우트 파일을 파일 시스템에서 세어 라우터 표를 펴고 이 관문에
 * 묻고 · 이 표의 줄이 라우터 표에 다 있는지 본다). 경로를 더하거나 바꾸면 두 표를 같이 고친다.
 * 방법은 라우터가 받는 그대로다(읽기에 HEAD 를 따로 열지 않는다 — 라우터가 HEAD 를 404 로 돌린다). 다른 라우트 파일이 받는
 * 경로(미리 듣기 · 신호 읽기 — 합칠 때)도 이 표에 쓴다 — 그 파일이 HEAD 를 내보내면 HEAD 줄도.
 */
export const LISTENING_PRACTICE_TEACHER_RULES: readonly {
  method: "GET" | "HEAD" | "POST" | "PUT";
  /**
   * 뿌리 뒤의 경로 — `{id}` · `{date}` 는 빈칸이 아닌 한 조각(값은 라우터가 거른다 — uuid · 학원 날짜) · 끝의 `/**` 는 그 아래 전부
   * (`compileRoutePattern` 과 같은 문법 — `{date}` 는 `{id}` 로 바꿔 컴파일한다)
   */
  path: string;
}[] = [
  { method: "GET", path: "homeworks" },
  { method: "POST", path: "homeworks" },
  { method: "GET", path: "homeworks/{id}" },
  { method: "POST", path: "homeworks/{id}/cancel" },
  { method: "GET", path: "homeworks/{id}/students/{id}/days/{date}" },
  { method: "PUT", path: "students/{id}/report-note" },
  // 과제 틀(원장님 2026-12-22)
  { method: "GET", path: "templates" },
  { method: "POST", path: "templates" },
  { method: "PUT", path: "templates/{id}" },
  { method: "POST", path: "templates/{id}/delete" },
  { method: "GET", path: "homeworks/{id}/plan" },
  { method: "GET", path: "homeworks/{id}/check" },
  { method: "GET", path: "students/{id}/report" },
  { method: "GET", path: "students/{id}/sets/{id}/report" },
  // 교사 미리 듣기(«회차» 탭) — 세트 목록 · 세트(대본) · 회차 음원 · 그림. 읽기만(`preview/[...path]` 가 GET · HEAD 를 받는다)
  ...(["GET", "HEAD"] as const).flatMap((method) =>
    [
      "preview/sets",
      "preview/sets/{id}",
      "preview/sets/{id}/audio/{id}",
      "preview/sets/{id}/images/**",
      // 직접 만든 듣기
      "preview/own",
      "preview/own/{id}",
      "preview/own/{id}/audio/{id}",
      "preview/own/{id}/images/**",
      // 만든 자료의 지금 모습(발행 전이어도)
      "preview/made/{id}",
      "preview/made/{id}/audio/{id}",
      "preview/made/{id}/images/**",
    ].map((path) => ({ method, path })),
  ),
  // 학습 신호 지표(listen-signals) — 학생 기간 · 학생 한 회차 · 반. 읽기만 · 🔴 교사만(학생 화면에는 없다 — 원장님 2026-12-11)
  { method: "GET", path: "students/{id}/signals" },
  { method: "GET", path: "students/{id}/sets/{id}/signals" },
  { method: "GET", path: "classes/{id}/signals" },
];
const LISTENING_PRACTICE_TEACHER_COMPILED =
  LISTENING_PRACTICE_TEACHER_RULES.map((rule) => ({
    method: rule.method,
    re: compileRoutePattern(
      `${LISTENING_PRACTICE_TEACHER_BASE}/${rule.path.replaceAll("{date}", "{id}")}`,
    ),
  }));
const listeningPracticeTeacherRule = (method: string, path: string) =>
  LISTENING_PRACTICE_TEACHER_COMPILED.some(
    (rule) => rule.method === method && rule.re.test(path),
  );

const READING_TEACHER_COMPILED = READING_TEACHER_ROUTES.map((rule) => ({
  method: rule.method as string,
  re: compileRoutePattern(`${READING_TEACHER_BASE}/${rule.path}`),
}));
const readingTeacherRule = (method: string, path: string) =>
  READING_TEACHER_COMPILED.some(
    (rule) => rule.method === method && rule.re.test(path),
  );

/** 공통 목록 읽기와 각 메뉴의 전용 쓰기를 구분한다. 알 수 없는 영어 경로는 거절한다. */
export function englishRouteAllowed(
  menus: readonly WorkspaceMenu[],
  method: string,
  path: string,
): boolean {
  const allowed = normalizeWorkspaceMenus(menus);
  const school = allowed.includes("english-school");
  const maker = allowed.includes("english-maker");
  const library = allowed.includes("english-library");
  const listening = allowed.includes("english-listening");
  const bank = allowed.includes("english-bank");
  const listeningMaterial = listening || bank;
  const read = method === "GET" || method === "HEAD";
  if (path === "/api/english/questions") return library && read;
  // «오늘 수업»의 진행 중인 과제 — 과제마다의 메뉴는 라우트가 다시 가른다
  if (path === "/api/english/home") return school && read;
  // 영어 문항 찾기 · 메타데이터 고치기 — 지문 문항과 듣기 문항을 가르는 것은 라우트다(`english/items/http.ts`)
  if (path === "/api/english/items")
    return (library || maker || listening) && read;
  if (/^\/api\/english\/items\/[^/]+$/.test(path))
    return (library || maker || listening) && (read || method === "PATCH");
  if (path === "/api/english/questions/scopes") return library && read;
  if (
    path === "/api/english/questions/candidates" ||
    path === "/api/english/questions/compose"
  )
    return library && method === "POST";
  if (path === "/api/english/questions/resolve")
    return library && method === "POST";
  // 지문 문항 은행으로 엮는 시험지 — 같은 화면이라 같은 메뉴다
  if (path === "/api/english/questions/bank/scopes") return library && read;
  if (
    /^\/api\/english\/questions\/bank\/(candidates|compose|resolve)$/.test(path)
  )
    return library && method === "POST";
  if (path === "/api/english/passages")
    return bank && (read || method === "POST");
  if (path === "/api/english/passages/import") return bank && method === "POST";
  if (/^\/api\/english\/passages\/[^/]+$/.test(path))
    return bank && (read || method === "PATCH" || method === "DELETE");
  if (/^\/api\/english\/passages\/[^/]+\/rights$/.test(path))
    return bank && method === "POST";
  if (/^\/api\/english\/passages\/[^/]+\/prepare$/.test(path))
    return bank && maker && method === "POST";
  if (/^\/api\/english\/passages\/[^/]+\/sets$/.test(path)) return bank && read;
  if (
    path === "/api/english/listening/bank" ||
    path === "/api/english/listening/references"
  )
    return bank && read;
  if (path === "/api/english/listening/compose")
    return bank && method === "POST";
  if (/^\/api\/english\/listening\/sets\/[^/]+\/compose-source$/.test(path))
    return bank && method === "GET";
  if (/^\/api\/english\/listening\/sets\/[^/]+\/source-transcripts$/.test(path))
    return bank && method === "GET";
  if (/^\/english\/listening\/sets\/[^/]+\/draft-print$/.test(path))
    return listeningMaterial && read;
  if (/^\/english\/listening\/sets\/[^/]+\/print$/.test(path))
    return listening && read;
  if (path === "/api/english/listening/sets")
    return listeningMaterial && (read || method === "POST");
  if (/^\/api\/english\/listening\/sets\/[^/]+$/.test(path))
    return (
      listeningMaterial && (read || method === "PATCH" || method === "DELETE")
    );
  if (/^\/api\/english\/listening\/sets\/[^/]+\/(publish|ready)$/.test(path))
    return listening && method === "POST";
  if (/^\/api\/english\/listening\/sets\/[^/]+\/(review|media)$/.test(path))
    return listeningMaterial && method === "POST";
  if (/^\/api\/english\/listening\/sets\/[^/]+\/media\/[^/]+$/.test(path))
    return listeningMaterial && read;
  if (
    /^\/api\/english\/listening\/sets\/[^/]+\/media\/[^/]+\/(chunks|complete)$/.test(
      path,
    )
  )
    return listeningMaterial && method === "POST";
  // AI 로 듣기 만들기 — 만들기(문제 제작)와 듣기 자료 둘 다 있어야 한다. 음성은 문장마다 돈이 든다.
  if (
    path === "/api/english/listening/generate" ||
    path === "/api/english/listening/generate/speech"
  )
    return method === "POST" && maker && listening;
  if (path === "/api/english/listening/classes") return listening && read;
  if (path === "/api/english/listening/assignments")
    return listening && (read || method === "POST");
  if (/^\/api\/english\/listening\/assignments\/[^/]+$/.test(path))
    return listening && read;
  if (
    /^\/api\/english\/listening\/assignments\/[^/]+\/(targets|cancel|release|broadcast|retry)$/.test(
      path,
    )
  )
    return listening && method === "POST";
  // 듣기평가 연습 — 교사의 «학생 화면»(원장님 2026-12-22). 학생 기록을 적지 않는 미리 보기 · 읽기만 · 영어듣기 메뉴
  if (path === "/english/listening/practice/student") return listening && read;
  // 듣기평가 연습(D-166) — 이 뿌리 아래는 표 하나(`LISTENING_PRACTICE_TEACHER_RULES`)만 본다 · 영어듣기 메뉴
  if (under(path, LISTENING_PRACTICE_TEACHER_BASE))
    return listening && listeningPracticeTeacherRule(method, path);
  // 지문 과제(2026-12-23) — 이 뿌리 아래는 경로 표 하나(`readingTaskRoutes.ts`)만 본다. 세트를 가진 메뉴(문제 보관함)의 일이다
  if (under(path, READING_TEACHER_BASE))
    return library && readingTeacherRule(method, path);
  // 과제를 낼 때 학생의 영어 메뉴 — 두 과제(지문 · 듣기)의 화면이 같이 본다. 여는 권한은 라우트가 따로 본다
  if (path === "/api/english/student-menus")
    return (library || listening) && (read || method === "POST");
  if (/^\/english\/sets\/[^/]+\/print$/.test(path)) return read && library;
  if (path === "/api/english/generate") return method === "POST" && maker;
  if (path === "/api/english/exams")
    return read ? school || maker || library : method === "POST" && school;
  if (/^\/api\/english\/exams\/[^/]+$/.test(path))
    return (method === "PATCH" || method === "DELETE") && school;
  if (/^\/api\/english\/exams\/[^/]+\/materials$/.test(path))
    return read ? school || maker : method === "POST" && school;
  // 사진 자료에서 글 읽기(D-158) — 자료를 올리는 쪽(학교별 내신 대비)의 일이다. 사진이 외부 모델로 나간다
  if (/^\/api\/english\/materials\/[^/]+\/read$/.test(path))
    return method === "POST" && school;
  if (/^\/api\/english\/materials\/[^/]+$/.test(path))
    return read ? school || maker : method === "DELETE" && school;
  if (/^\/api\/english\/exams\/[^/]+\/sets$/.test(path))
    return read ? school || maker || library : method === "POST" && maker;
  if (/^\/api\/english\/sets\/[^/]+$/.test(path))
    return (read || method === "PUT" || method === "DELETE") && library;
  // 오늘 영어 «문제 추출»(2026-12-07) — 수학 «문제 추출»과 같은 메뉴(`studio`)로 연다. 영어 메뉴 값을 따로 두지 않는다.
  // 쪽 그림 · 조각 그림이 외부 모델로 나간다(수학과 같다). 라우트도 이 함수로 다시 본다(`english/extract/handler.server.ts`).
  if (isEnglishExtractApiPath(path))
    return method === "POST" && allowed.includes("studio");
  return false;
}
export function accountRouteAllowed(
  account: AccountAccess,
  method: string,
  path: string,
): boolean {
  if (
    !["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"].includes(
      method,
    )
  )
    return false;
  if (
    under(path, "/api/auth") ||
    path === "/login" ||
    path === "/signup" ||
    path === "/approval-pending" ||
    under(path, "/api/account") ||
    // eywa 연결 확인 화면(D-139 ⑹) — SSO 가 승인 대기 계정도 들이므로 연결도 승인 전에 연다. 연결 API 는 위 줄
    path === "/account/eywa-link" ||
    path === "/account/eywa-managed" ||
    // 브라우저 오류 보고 — 승인 전·메뉴가 없는 계정의 화면 오류도 와야 한다(오류 기록 2026-09-22). 받는 쪽이 양을 묶는다
    (method === "POST" && path === "/api/logs/client")
  )
    return true;
  if (account.approvalStatus !== "approved") return false;
  if (path === "/admin/eywa-sync" || path === "/api/admin/eywa-sync")
    return account.isAdmin;
  if (under(path, "/admin") || under(path, "/api/admin"))
    return account.isSuperAdmin === true;
  if (under(path, "/branch")) return account.isAdmin;
  if (under(path, "/api/branch")) return account.isAdmin;
  if (
    account.isSuperAdmin === true &&
    (under(path, "/dev") || under(path, "/api/dev"))
  )
    return true;
  const any = (...menus: WorkspaceMenu[]) =>
    menus.some((menu) => account.menus.includes(menu));
  // dev 빌드의 작업실 AI 는 구독 CLI 다리로 간다(`studio-ai/endpoints.ts`) — 운영의 `/api/studio/ai` 와 같은 기능이라
  // 같은 메뉴로 연다. 이 한 경로 · development 빌드만. 운영은 라우트가 404, loopback 밖은 403(`dev/unified/ai/guard.ts`).
  if (process.env.NODE_ENV === "development" && path === "/api/dev/unified/ai")
    return any("studio");
  // 듣기평가 연습 시연 계정(`LISTENING_DEMO_VIEWER_IDS` · 원장님 2026-12-14) — 그 두 화면과 그 아래 원장 preview 길만, 읽기만.
  // 화면 · 길 안의 문(`devPageVisible` 의 `listeningDemo`)이 한 번 더 본다. 이 줄이 없어 운영에서 «개발 화면»의 두 줄을
  // 눌러도 첫 화면으로 돌아갔다(2026-12-22).
  if (
    (method === "GET" || method === "HEAD") &&
    account.role !== "reviewer" &&
    LISTENING_DEMO_DEV_PAGES.some((page) => under(path, page)) &&
    isListeningDemoViewer(account.id)
  )
    return true;
  if (under(path, "/dev") || under(path, "/api/dev")) return false;
  if (path === "/" || path === "/studio") return true; // The shell filters its hash-based panels separately.
  if (
    under(path, "/api/textbook") ||
    under(path, "/textbook") ||
    under(path, "/q")
  )
    return any("textbook");
  // «연산대장»은 2026-10-16 부터 제 메뉴다 — «시험지 만들기»(bank)에 딸리지 않는다.
  if (path === "/api/arithmetic/v2/packs")
    return (
      (account.isSuperAdmin || any("arithmetic")) &&
      (method === "GET" || method === "HEAD")
    );
  if (
    path === "/api/arithmetic/catalog" ||
    path === "/api/arithmetic/v2/catalog"
  )
    return any("arithmetic") && (method === "GET" || method === "HEAD");
  if (
    path === "/api/arithmetic/generate" ||
    path === "/api/arithmetic/v2/generate" ||
    path === "/api/arithmetic/regenerate" ||
    path === "/api/arithmetic/v2/regenerate"
  )
    return any("arithmetic") && method === "POST";
  // 전용 제작 메뉴의 문서 종류는 처리기에서 다시 검사한다. 원본 파일 경로는 열지 않는다.
  // 영어 «내 시험지»(2026-12-08)도 — 영어 작업 · ④ 시험지가 같은 자료 길에 산다(처리기가 영어 종류만 열어 준다).
  if (
    (canOutputFrom(account.menus, "arithmetic") ||
      canOutputFrom(account.menus, "conceptBlank") ||
      any("english-library")) &&
    ((path === "/api/library/documents" && ["GET", "HEAD"].includes(method)) ||
      (/^\/api\/library\/documents\/[^/]+$/.test(path) &&
        ["GET", "HEAD", "PUT", "POST", "PATCH", "DELETE"].includes(method)))
  )
    return true;
  // 영어 «문제 추출»만 쓰는 계정(수학 메뉴 없음) — 그 화면이 쓰는 공용 길만: 추출 셋 · PDF 읽기 · 자료 저장.
  // 수학 자료 종류는 처리기가 메뉴로 다시 가른다(`privateDocumentKinds`).
  if (
    englishExtractUsable(account) &&
    ((method === "POST" && isEnglishExtractApiPath(path)) ||
      under(path, "/api/library") ||
      // 그림 다시 그리기 · 고치기 — 영어도 수학의 이 길을 쓴다. 다른 작업은 라우트가 막는다(`figuresOnly`)
      path === "/api/studio/ai" ||
      under(path, "/api/studio/pdf-worker") ||
      under(path, "/api/studio/pdf-assets"))
  )
    return true;
  if (under(path, "/api/library"))
    return (["library", "studio", "bank"] as const).some((source) =>
      canOutputFrom(account.menus, source),
    );
  if (
    under(path, "/api/studio/ai") ||
    // 문제 추출 시연 녹화본(2026-11-11) — 시연 계정 · 시연 PDF 인지는 라우트가 본다.
    under(path, "/api/studio/demo") ||
    under(path, "/api/studio/pdf-worker") ||
    under(path, "/api/studio/pdf-assets")
  )
    return any("studio");
  if (path === "/api/studio/overview") return any("home", "teaching");
  // «오늘 수업»의 하루 시간표 — 반 · 학생 이름이 실려 두 메뉴가 다 있어야 한다
  if (path === "/api/home/lessons")
    return (
      (method === "GET" || method === "HEAD") && any("home") && any("teaching")
    );
  // 사용 표시(읽기 전용)는 시험지 만들기와 연산대장이 같이 쓴다 — 문제은행을 끈 지점의 연산대장도 연다(2026-11-11).
  if (path === "/api/studio/problems/labels") return any("bank", "arithmetic");
  // SRS teacher management: explorer summaries stay read-only; class routes use teaching below.
  if (
    path === "/api/math-ontology" ||
    path.startsWith("/api/math-ontology/") ||
    /^\/api\/students\/[^/]+\/math-ontology(?:\/|$)/.test(path)
  )
    return (
      (ontologyReadRoute(method, path) ||
        ontologyOperationRoute(method, path)) &&
      (ontologyPublisherRoute(path)
        ? account.isSuperAdmin === true
        : account.isSuperAdmin === true || any("srs"))
    );
  if (
    /^\/api\/students\/[^/]+\/math-srs\/insight$/.test(path) ||
    path === "/api/math-srs/course" ||
    /^\/api\/students\/[^/]+\/math-srs\/course$/.test(path) ||
    /^\/api\/students\/[^/]+\/math-srs\/explorers$/.test(path) ||
    srsFadingTeacherPath(path)
  )
    return (
      srsTeacherManagementRoute(method, path) &&
      (account.isSuperAdmin === true || any("srs"))
    );
  if (
    under(path, "/api/problems/reasoning") ||
    under(path, "/api/problems/choice-stock")
  )
    return (
      (path === "/api/problems/reasoning/adopt" ||
        path === "/api/problems/choice-stock/adopt") &&
      method === "POST" &&
      account.role === "director" &&
      any("bank")
    );
  if (
    under(path, "/api/problems/transform") ||
    path === "/api/problems/generate"
  )
    return any("bank") && any("studio");
  if (
    under(path, "/api/studio/teaching") ||
    [
      "/classes",
      "/api/classes",
      "/api/students",
      "/api/progress",
      "/api/scores",
      "/api/eywa-sync",
      // 시중교재 정답·과제·채점·오답노트는 수업 관리의 별도 도메인이다.
      "/api/commercial-workbooks",
    ].some((base) => under(path, base))
  )
    return any("teaching");
  if (
    [
      "/api/studio/problems",
      // 시험지 만들기의 «이름 붙인 출제 조건»(W5) — 그 화면의 메뉴를 따른다.
      "/api/studio/exam-conditions",
      "/api/problems",
      "/problems",
      "/review",
      "/api/review",
    ].some((base) => under(path, base))
  )
    return any("bank");
  if (under(path, "/exam/practice") || under(path, "/api/exam/practice"))
    return canUseExamStudy(account.menus);
  if (
    [
      "/tests",
      "/exam",
      "/api/tests",
      "/api/basket",
      "/api/exam",
      // 월말평가 M1 «반에 내기»(2026-10-17) — «내 시험지»(출력 메뉴)에서 낸다.
      "/api/exam-publications",
      "/api/exam-reports",
      "/exam-reports",
      "/api/predictions",
    ].some((base) => under(path, base))
  )
    return canOutputFrom(account.menus);
  // 공용 양식은 출력 단계가 있는 메뉴에서 함께 쓴다.
  if (under(path, "/api/studio/print-presets"))
    return canOutputFrom(account.menus);
  if (under(path, "/api/exports"))
    return (
      method === "POST" &&
      ["/api/exports/pdf", "/api/exports/hwpx"].includes(path) &&
      (canOutputFrom(account.menus) || any("english-library"))
    );
  // 오늘의 개념(D-124) — 읽기는 메뉴가 켜진 계정, 쓰기는 라우트가 isAdmin 을 따로 막는다.
  if (under(path, "/api/concept")) return any("concept");
  if (path === "/api/metrics") return any("home");
  if (path === "/api/units") return any("bank", "studio", "teaching");
  // 오늘의 영어(D-148) — 자료·세트·생성 API 와 크롬 없는 인쇄 페이지(`/english/sets/{id}/print`) 둘 다.
  // `/api` 밖 경로는 아래에서 기본 통과라, 인쇄 페이지를 여기 적지 않으면 메뉴를 끈 계정도 연다.
  // 오늘 영어 «문제 추출»은 열기 전(`ENGLISH_EXTRACT_OPEN`)에는 최고관리자만 — 메뉴 값이 수학과 같은 studio 라 메뉴로 못 가른다
  if (isEnglishExtractApiPath(path) && !englishExtractOpenFor(account))
    return false;
  if (under(path, "/api/english") || under(path, "/english"))
    return englishRouteAllowed(account.menus, method, path);
  if (path === "/api/concept-blank/bank")
    return (method === "GET" || method === "HEAD") && any("conceptBlank");
  if (path === "/api/math-srs/fading/preview")
    return (method === "GET" || method === "HEAD") && any("srs");
  // 수학 학습실 과제(2026-12-23) — «오늘의 기억 · SRS» 메뉴의 교사가 반 · 학생에게 낸다. 라우트가 반 · 학생 범위를 다시 본다.
  if (isMathStudyTeacherApiPath(method, path)) return any("srs");
  // 개념 백지 — 발행·사진 채점도 기존 메뉴를 따른다. 각 라우트가 소유/학생 범위를 다시 확인한다.
  if (under(path, "/concept-blank") || under(path, "/api/concept-blank/scan"))
    return any("conceptBlank");
  // 기출분석(2026-12-07) — 열기 전에는 최고관리자만(`EXAM_ANALYSIS_OPEN`). 각 라우트가 지점 범위를 다시 본다.
  if (isExamAnalysisApiPath(path)) return examAnalysisAllowed(account);
  if (under(path, "/api")) return false; // Newly added resource routes must declare their menu.
  return true; // Images/fonts and established static assets are not feature endpoints.
}
