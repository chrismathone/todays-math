/**
 * 모든 요청이 지나는 관문 — 로그인 확인과 **역할 게이트**.
 *
 * 역할 규칙: src/lib/routeAccess.ts (허용 목록)
 *
 * ⚠️ Next 16 은 `middleware` 를 `proxy` 로 바꿨다. 둘 다 있으면 **서버가 안 뜬다**
 *    (2026-08-20 에 실제로 그랬다 — 단위 테스트 148파일이 전부 초록인데 앱이 안 켜졌다).
 *    관문은 **이 파일 하나**다. `src/middleware.ts` 를 새로 만들지 말 것.
 *
 * 왜 관문 하나인가: 라우트마다 검사를 넣으면 **새 라우트에서 넣는 걸 잊는다.**
 * 그리고 잊었을 때 열려 버린다. 관문이 하나면 잊을 자리가 없다.
 */
import { after, NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import { PRODUCTION_MAX_BYTES } from "@/contracts/conceptProduction.contract";
import { jsonError } from "@/lib/apiResponse";
import { requestedCallbackUrl } from "@/lib/callbackUrl";
import {
  normalizeStudentReturnTo,
  studentLoginHref,
  studentPasswordHref,
} from "@/lib/learn/studentReturnTo";
import { routeAccessFor } from "@/lib/routeAccess";
import { isTextbookEditorialRead } from "@/lib/textbook/render/editorialAssets";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { canUseDevLauncher } from "@/lib/devLauncher/access";
import { isListeningDemoViewer } from "@/lib/listeningDemoViewer";
import {
  LISTENING_PRACTICE_DEV_PATH,
  PRACTICE_DIRECTOR_PREVIEW_BASE,
} from "@/lib/english/listening/practice/mediaPaths";
import {
  listeningPracticeEnabled,
  listeningServiceEnabled,
} from "@/lib/listeningPilot";
import {
  examAnalysisHiddenStatus,
  isExamAnalysisApiPath,
} from "@/lib/exam-analysis/gate";
import { ontologyMachineRoute } from "@/lib/math-ontology/access/readPolicy";
import { recordAudit } from "@/lib/audit";
import { isLabPath } from "@/lib/labPath";
import { isBlockedCrawler, isHiddenDevDocPath } from "@/lib/crawlerBlock";
import { EYWA_SSO_PATH } from "@/lib/eywaSso";
import {
  anonymousLearnGate,
  studentGateFor,
  type LearnGate,
} from "@/lib/studentRouteAccess";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { CLIENT_LOG_ENDPOINT } from "@/contracts/errorLogValues";
import { logRejectedResponse } from "@/lib/errorLog/withErrorLog";
import { getStudentLearningMenus } from "@/lib/learn/studentLearningMenusStore";
import { getStudentHomeWithoutMath } from "@/lib/learn/studentMathHidden";
import {
  studentOptionalMenuAllowed,
  studentOptionalMenuForPath,
} from "@/lib/learn/studentLearningMenuPolicy";

/** 수학을 숨긴 학생을 제 첫 화면으로 넘기는 수학 주소 — 세 화면의 page 도 같은 판정으로 넘긴다(관문이 못 읽었을 때의 뒷문) */
const STUDENT_MATH_HOMES: ReadonlySet<string> = new Set([
  "/learn",
  "/learn/arcade",
  "/learn/fading",
]);

/**
 * 요청 기록은 응답을 붙잡지 않는다 — 화면 하나가 API 를 여러 번 부르므로 기다리면 그만큼 다 늦는다
 * (2026-12-26). 요청 밖(시험 · 스크립트)에서는 `after()` 가 없어 바로 쓴다.
 */
function recordRequest(input: Parameters<typeof recordAudit>[0]): void {
  try {
    after(() => recordAudit(input));
  } catch {
    void recordAudit(input);
  }
}

/** 학생 관문의 판정 → 응답. 막힌 API 는 403 **JSON**(화면용 되돌림을 fetch 가 파싱하다 죽는다). */
function learnGateResponse(gate: LearnGate, url: URL): Response {
  if (gate.kind === "allow") return NextResponse.next();
  if (gate.kind === "redirect") {
    const requested = normalizeStudentReturnTo(`${url.pathname}${url.search}`);
    const callback =
      requested !== "/learn"
        ? requested
        : normalizeStudentReturnTo(
            url.searchParams.get("returnTo") ??
              url.searchParams.get("callbackUrl"),
          );
    const destination =
      gate.to === "/learn/password"
        ? studentPasswordHref(callback)
        : gate.to === "/learn/login"
          ? studentLoginHref(callback)
          : gate.to === "/learn" &&
              (url.pathname === "/login" || url.pathname === "/learn/login")
            ? callback
            : gate.to;
    return NextResponse.redirect(new URL(destination, url));
  }
  return NextResponse.json(
    { error: { code: "FORBIDDEN", message: gate.message } },
    { status: 403 },
  );
}

/**
 * 관문이 낸 **API 거절**도 오류 기록에 남긴다 — 라우트 틀(`withErrorLog`)은 관문 뒤에 있어 이 거절을 못 본다
 * (원장님 2026-09-22 «거절되었을 때 로그를 전부»). 응답(문구·상태)은 그대로다. 화면 되돌림(307)은 거절이 아니다.
 * 🔴 브라우저 오류를 받는 곳에 대한 거절은 기록하지 않는다 — 되먹임 고리 금지.
 */
function rejected(
  req: NextRequest,
  response: Response,
  who: { userId?: string; student?: string } = {},
): Response {
  const { pathname } = req.nextUrl;
  if (
    response.status < 400 ||
    !pathname.startsWith("/api/") ||
    pathname === CLIENT_LOG_ENDPOINT
  )
    return response;
  const privateInsight = /^\/api\/students\/[^/]+\/math-srs\/insight$/.test(
    pathname,
  );
  const scanSummary =
    /^\/api\/concept-blank\/scan\/submissions\/[^/]+\/summary$/.test(pathname);
  const privateScanRecords =
    (req.method === "GET" || req.method === "HEAD") &&
    (pathname === "/api/concept-blank/scan/submissions" ||
      pathname === "/api/concept-blank/scan/records/choices" ||
      scanSummary);
  const privateScanRequest =
    privateScanRecords ||
    pathname === "/api/concept-blank/scan/assignments" ||
    pathname === "/api/concept-blank/scan/submissions" ||
    pathname.startsWith("/api/concept-blank/scan/name-captures") ||
    pathname.startsWith("/api/concept-blank/scan/print-batches");
  if (privateScanRequest)
    response.headers.set("Cache-Control", "private, no-store");
  return logRejectedResponse({
    route: privateInsight
      ? "/api/students/[id]/math-srs/insight"
      : scanSummary
        ? "/api/concept-blank/scan/submissions/[id]/summary"
        : pathname,
    ...(privateInsight || privateScanRequest ? { metadataOnly: true } : {}),
    request: req,
    response,
    userId: who.userId,
    context: {
      stage: "proxy",
      ...(who.student ? { student: who.student } : {}),
    },
  });
}

/**
 * 수학 랩실 읽기 — `/lab` 과 그 아래의 GET·HEAD.
 * 경로 판정은 활동 기록기와 같은 `isLabPath` 하나다(src/lib/labPath.ts) — 관문은 읽기 조건만 더한다.
 */
function isLabRead(method: string, pathname: string): boolean {
  return (method === "GET" || method === "HEAD") && isLabPath(pathname);
}

export const proxy = auth(async (req) => {
  const { pathname } = req.nextUrl;
  /**
   * 외부 수집 차단(원장님 2026-12-23 — src/lib/crawlerBlock.ts). 어느 갈래보다 먼저.
   * robots.txt 는 누구든(수집기도) 읽는다 — 거기서 «전부 막힘»을 알아야 한다.
   */
  if (pathname === "/robots.txt") return NextResponse.next();
  if (isBlockedCrawler(req.headers.get("user-agent")))
    return new NextResponse(null, {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  if (isHiddenDevDocPath(pathname))
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  // 제작 도구의 수신 POST만 먼저 끊는다. 분할 전송과 실제 바이트 한도는 라우트에서 검사한다.
  if (
    req.method === "POST" &&
    pathname === "/api/concept/production" &&
    Number(req.headers.get("content-length")) > PRODUCTION_MAX_BYTES
  ) {
    return jsonError(
      "PAYLOAD_TOO_LARGE",
      "제작 목록 요청 크기가 1MiB를 넘습니다.",
      413,
    );
  }
  // User cookies do not authenticate machine work. Each exact endpoint requires
  // its own protocol-bound HMAC and durable job lease before any side effect.
  if (ontologyMachineRoute(req.method, pathname)) return NextResponse.next();
  /**
   * 수학 랩실은 **누구든** 읽는다 — 로그인 안 한 사람 · 원장 · 선생님 · 검수 · 승인 대기 · 학생 세션
   * (원장님 2026-09-21, D-135 ⑻⑼). 랩실은 서버·DB 를 안 부르고 진도는 브라우저에만 있다.
   * 그래서 학생 갈래·역할 갈래보다 **먼저** 보내고, 운영 데이터를 안 보니 요청 감사 기록도 안 남긴다.
   * 쓰기와 `/lab` 밖은 아래 규칙 그대로다 — 학생 세션이 `/lab` 밖에서 얻는 것은 늘지 않는다.
   */
  if (isLabRead(req.method, pathname)) return NextResponse.next();
  // 원장 시연은 페이지와 매체를 같은 조건으로 숨긴다. 일반 역할 리다이렉트나 요청 기록을 거치지 않는다.
  // 듣기 시연 계정(`LISTENING_DEMO_VIEWER_IDS` · 검수 · 승인 전 제외)도 들인다 — 화면 · 길 안의 문
  // (`devPageVisible` 의 `listeningDemo`)과 같은 사람. 이 갈래가 빠져 12-22 까지 학생 화면이 빈 404 였다.
  if (
    process.env.NODE_ENV === "production" &&
    (req.method === "GET" || req.method === "HEAD") &&
    (pathname === LISTENING_PRACTICE_DEV_PATH ||
      pathname.startsWith(`${PRACTICE_DIRECTOR_PREVIEW_BASE}/`))
  ) {
    const user = req.auth?.user;
    if (
      user?.id &&
      (canUseDevLauncher(user) ||
        (user.role !== "reviewer" &&
          user.approvalStatus === "approved" &&
          isListeningDemoViewer(user.id))) &&
      listeningPracticeEnabled() &&
      listeningServiceEnabled()
    )
      return NextResponse.next();
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  // Only the enumerated published illustrations, fonts and license are public.
  if (isTextbookEditorialRead(req.method, pathname)) return NextResponse.next();
  /**
   * eywa 자동 로그인 입구 — 로그인 안 한 사람·다른 원장·학생 세션 누구든 지나간다(원장님 2026-09-26).
   * 누른 사람을 표의 계정으로 **바꿔** 들이는 곳이라, 학생 갈래나 승인 대기 갈래에 걸리면 안 된다.
   * 표가 틀리면 라우트가 `/login` 으로 돌려보낸다 — 이 경로가 주는 것은 로그인 시도뿐이다.
   */
  if (
    (req.method === "GET" &&
      (pathname === EYWA_SSO_PATH ||
        pathname === "/api/sso/eywa/v2/start" ||
        pathname === "/api/sso/eywa/v2/callback" ||
        pathname === "/account/eywa-switch")) ||
    (req.method === "POST" && pathname === "/api/sso/eywa/v2/complete") ||
    pathname.startsWith("/api/integrations/eywa/v2/")
  )
    return NextResponse.next();
  /**
   * 🔴 학생 세션 — **원장 갈래보다 먼저** 가둔다 (D-124 ⑶ · D-125 ⑷).
   * 학생 세션에는 `user` 가 없다(src/lib/learn/studentSession.ts). 아래로 흘러가면 «로그인 안 한
   * 사람»으로 읽혀 `/` · `/api/**` · 공개 그림이 열린다 — 그래서 허용 목록
   * (src/lib/studentRouteAccess.ts)으로 여기서 끝낸다. 학생 요청은 아래 줄을 하나도 타지 않는다.
   */
  const student = req.auth?.student;
  if (student) {
    const gate = studentGateFor(
      student.mustChangePassword,
      req.method,
      pathname,
    );
    const optionalMenu = studentOptionalMenuForPath(pathname);
    if (gate.kind === "allow" && optionalMenu !== null) {
      const menus = await getStudentLearningMenus(student.studentId).catch(
        () => ({
          enabled: [],
        }),
      );
      if (!studentOptionalMenuAllowed(menus.enabled, pathname)) {
        const response = pathname.startsWith("/api/")
          ? NextResponse.json(
              {
                error: {
                  code: "FORBIDDEN",
                  message:
                    "지점장이 이 학생에게 열어 준 기능만 이용할 수 있습니다.",
                },
              },
              { status: 403 },
            )
          : NextResponse.redirect(new URL("/learn", req.nextUrl));
        return rejected(req, response, { student: student.accountId });
      }
    }
    // 영어만 하는 학생이 수학 첫 화면에 오면(로그인 뒤 · 막힌 주소에서 되돌아올 때) **그리기 전에** 그 학생의 첫 화면으로 보낸다.
    // 화면이 넘기면(각 page 의 redirect) 틀이 먼저 그려져 «수학 학습실 · 오늘 수학»이 파랗게 잠깐 보였다(원장님 2026-12-24)
    if (
      gate.kind === "allow" &&
      (req.method === "GET" || req.method === "HEAD") &&
      STUDENT_MATH_HOMES.has(pathname)
    ) {
      const home = await getStudentHomeWithoutMath(student.studentId);
      if (home) return NextResponse.redirect(new URL(home, req.nextUrl));
    }
    return rejected(req, learnGateResponse(gate, req.nextUrl), {
      student: student.accountId,
    });
  }
  // 로그인 안 한 사람의 /learn — 원장님 /login 이 아니라 학생 로그인으로(D-125 ⑷). /learn 밖은 null.
  if (!req.auth?.user?.id) {
    const learn = anonymousLearnGate(req.method, pathname);
    if (learn) return learnGateResponse(learn, req.nextUrl);
  }
  // Public shared figures must also load in the cookie-free PDF renderer.
  // Personal materials stay behind their /api/library authorization.
  if (
    (req.method === "GET" || req.method === "HEAD") &&
    (pathname === "/favicon.ico" ||
      pathname === "/icon.svg" ||
      pathname === "/apple-icon.png" ||
      pathname.startsWith("/brand/") ||
      // 진도판 테마 그림(판 · 탈것) — 학생 화면 · 관리자 미리보기가 같이 쓰는 공개 그림(2026-09-30)
      pathname.startsWith("/images/journey/") ||
      // 단계별 풀이의 칠판 · 화이트보드 그림(장식) — /dev 시안이 로그인 없이 읽는다(2026-11-26)
      pathname.startsWith("/images/stepwise/") ||
      pathname.startsWith("/audio/math-learning/") ||
      // 성적표 PDF 의 자체 글꼴(OFL) — 쿠키 없는 렌더러가 읽는다. 이름으로만 연다.
      pathname === "/fonts/NotoSerifKR-subset.woff2" ||
      pathname === "/fonts/PretendardVariable.woff2" ||
      pathname === "/fonts/NotoSerifKR-OFL.txt" ||
      pathname === "/fonts/ReportSymbols-subset.woff2" ||
      pathname === "/fonts/ReportSymbols-OFL.txt" ||
      pathname === "/fonts/Gaegu-Bold.woff2" ||
      pathname === "/fonts/Gaegu-OFL.txt" ||
      /^\/fonts\/katex\/KaTeX_[A-Za-z0-9-]+\.woff2$/.test(pathname) ||
      pathname.startsWith("/figures/") ||
      pathname.startsWith("/figures-svg/") ||
      pathname.startsWith("/api/shared-figures/"))
  )
    return NextResponse.next();
  const isPublic =
    ((req.method === "GET" || req.method === "HEAD") && pathname === "/") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/dev/") ||
    pathname === "/favicon.ico";

  if (!req.auth?.user?.id && !isPublic) {
    const login = new URL("/login", req.nextUrl);
    login.searchParams.set(
      "callbackUrl",
      requestedCallbackUrl(pathname, req.nextUrl.search),
    );
    return NextResponse.redirect(login);
  }

  /**
   * 역할 게이트. 로그인 안 한 요청은 여기서 판정하지 않는다 —
   * 화면은 위에서 로그인으로 보냈고, API 는 각 라우트가 401 을 낸다.
   *
   * ⚠️ `role` 이 **없는** 세션은 원장으로 본다. DB 기본값이 director 이고,
   *    이 기능이 나가기 전에 발급된 토큰은 전부 원장 것이다.
   *    반대로 읽으면 배포 순간 **원장이 자기 서비스에서 잠긴다.**
   */
  if (req.auth?.user?.id) {
    const user = req.auth.user;
    const account: AccountAccess = {
      id: user.id,
      name: user.name ?? "",
      email: user.email ?? "",
      role: user.role,
      isAdmin: user.isAdmin === true,
      isSuperAdmin: user.isSuperAdmin === true,
      branchId: user.branchId ?? null,
      branchRole: user.branchRole ?? null,
      approvalStatus: user.approvalStatus ?? "pending",
      menus: user.menus ?? [],
    };
    const allowed = accountRouteAllowed(account, req.method, pathname);
    const bypassLegacy =
      account.isAdmin ||
      pathname === "/approval-pending" ||
      pathname.startsWith("/api/account/") ||
      (pathname === "/" && !account.menus.includes("bank"));
    const role = user.role === "reviewer" ? "reviewer" : "director";
    const legacyDenied =
      !bypassLegacy && routeAccessFor(role, req.method, pathname) === "deny";
    // Record requested/denied operations without query strings, credentials or bodies.
    // 브라우저 오류 보고(`/api/logs/`)도 뺀다 — 오류 한 번 보낼 때마다 «request» 한 줄이 쌓이면 안 된다
    if (
      !pathname.startsWith("/api/auth/") &&
      !pathname.startsWith("/api/account/") &&
      !pathname.startsWith("/api/logs/") &&
      (pathname.startsWith("/api/") || !pathname.includes("."))
    )
      recordRequest({
        userId: user.id,
        actorId: user.id,
        action: "request",
        outcome: allowed && !legacyDenied ? "requested" : "denied",
        details: {
          method: req.method,
          path: /^\/api\/students\/[^/]+\/math-srs\/insight$/.test(pathname)
            ? "/api/students/[id]/math-srs/insight"
            : pathname,
        },
      });
    if (!allowed) {
      // 기출분석은 열기 전(`EXAM_ANALYSIS_OPEN`) 최고관리자 밖에는 있는 줄도 모르게 404(2026-12-07).
      if (
        account.approvalStatus === "approved" &&
        isExamAnalysisApiPath(pathname) &&
        examAnalysisHiddenStatus() === 404
      )
        return rejected(
          req,
          NextResponse.json(
            { error: { code: "NOT_FOUND", message: "찾을 수 없습니다." } },
            { status: 404 },
          ),
          { userId: user.id },
        );
      if (pathname.startsWith("/api/"))
        return rejected(
          req,
          NextResponse.json(
            {
              error: {
                code: "FORBIDDEN",
                message:
                  account.approvalStatus !== "approved"
                    ? "관리자의 가입 승인이 필요합니다."
                    : "사용 권한이 없는 메뉴입니다.",
              },
            },
            { status: 403 },
          ),
          { userId: user.id },
        );
      return NextResponse.redirect(
        new URL(
          account.approvalStatus !== "approved" ? "/approval-pending" : "/",
          req.nextUrl,
        ),
      );
    }
    if (legacyDenied) {
      if (pathname.startsWith("/api/")) {
        // 화면용 리다이렉트를 API 에 주면 fetch 가 HTML 을 파싱하다 죽는다.
        return rejected(
          req,
          NextResponse.json(
            {
              error: {
                code: "FORBIDDEN",
                message: "검수 전용 계정은 이 기능을 쓸 수 없습니다.",
              },
            },
            { status: 403 },
          ),
          { userId: user.id },
        );
      }
      // 화면이면 검수 콘솔로 되돌린다 — 빈 「권한 없음」 화면보다 낫다.
      const url = req.nextUrl.clone();
      url.pathname = "/review";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
