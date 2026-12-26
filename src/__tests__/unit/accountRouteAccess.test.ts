import { afterEach, describe, expect, it, vi } from "vitest";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import {
  ALL_WORKSPACE_MENUS,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
const account: AccountAccess = {
  id: "u1",
  name: "교사",
  email: "teacher@example.test",
  isAdmin: false,
  role: "director",
  approvalStatus: "approved",
  menus: [...ALL_WORKSPACE_MENUS],
};
describe("account approval and menu route policy", () => {
  it("«오늘 작업»의 시간표는 홈과 수업 메뉴가 둘 다 켜진 계정의 읽기만 연다", () => {
    const path = "/api/home/lessons";
    const allowed = (menus: AccountAccess["menus"], method = "GET") =>
      accountRouteAllowed({ ...account, menus }, method, path);
    expect(allowed(["home", "teaching"])).toBe(true);
    expect(allowed(["home"])).toBe(false);
    expect(allowed(["teaching"])).toBe(false);
    expect(allowed(["home", "teaching"], "POST")).toBe(false);
  });
  it("keeps scan issuance and photos behind the existing conceptBlank menu", () => {
    for (const path of [
      "/concept-blank/print",
      "/concept-blank/scan",
      "/api/concept-blank/scan/issued",
      "/api/concept-blank/scan/submissions/s1/photos",
    ]) {
      expect(
        accountRouteAllowed(
          { ...account, menus: ["conceptBlank"] },
          "POST",
          path,
        ),
      ).toBe(true);
      expect(
        accountRouteAllowed(
          { ...account, menus: ["teaching", "library"] },
          "POST",
          path,
        ),
      ).toBe(false);
      expect(accountRouteAllowed({ ...account, menus: [] }, "GET", path)).toBe(
        false,
      );
    }
    expect(
      accountRouteAllowed(account, "POST", "/api/concept-blank/scan-other"),
    ).toBe(false);
  });
  it("keeps commercial workbook keys, marks and print behind teaching access", () => {
    const paths = [
      "/api/commercial-workbooks",
      "/api/commercial-workbooks/editions/book-1",
      "/api/commercial-workbooks/assignments/assignment-1/marks",
      "/api/commercial-workbooks/wrong-notes/print",
    ];
    for (const path of paths) {
      for (const method of ["GET", "POST", "PATCH"]) {
        expect(
          accountRouteAllowed(
            { ...account, menus: ["teaching"] },
            method,
            path,
          ),
        ).toBe(true);
        expect(
          accountRouteAllowed(
            { ...account, menus: ["textbook", "library", "srs"] },
            method,
            path,
          ),
        ).toBe(false);
        expect(
          accountRouteAllowed(
            { ...account, approvalStatus: "pending" },
            method,
            path,
          ),
        ).toBe(false);
      }
    }
    expect(
      accountRouteAllowed(account, "GET", "/api/commercial-workbooks-other"),
    ).toBe(false);
  });

  // 사용 표시(읽기 전용)는 시험지 만들기(bank)와 연산대장이 같이 쓴다 — 문제은행을 끈 지점(인재원 침산)의
  // 연산대장이 열 때마다 403 이었다(2026-11-11 운영 기록). 문제은행의 다른 경로는 그대로 bank 만.
  it("opens usage labels to arithmetic accounts without opening the problem bank", () => {
    const arithmetic = {
      ...account,
      menus: ["arithmetic"] as AccountAccess["menus"],
    };
    expect(
      accountRouteAllowed(arithmetic, "POST", "/api/studio/problems/labels"),
    ).toBe(true);
    expect(accountRouteAllowed(arithmetic, "GET", "/api/studio/problems")).toBe(
      false,
    );
    expect(
      accountRouteAllowed(
        { ...account, menus: ["library"] as AccountAccess["menus"] },
        "POST",
        "/api/studio/problems/labels",
      ),
    ).toBe(false);
  });

  // 문제 추출 시연 녹화본(원장님 2026-11-11) — 작업실 AI 와 같은 메뉴(studio)다. 시연 계정인지는 라우트가 본다.
  it("opens the studio demo recording only to studio accounts", () => {
    for (const method of ["GET", "POST"]) {
      expect(
        accountRouteAllowed(
          { ...account, menus: ["studio"] },
          method,
          "/api/studio/demo",
        ),
      ).toBe(true);
      expect(
        accountRouteAllowed(
          { ...account, menus: ["bank", "library"] },
          method,
          "/api/studio/demo",
        ),
      ).toBe(false);
    }
  });

  it("opens only GET/POST of exact teacher insight endpoint to SRS accounts or superadmin", () => {
    const path = "/api/students/student/math-srs/insight";
    for (const method of ["GET", "POST"]) {
      expect(
        accountRouteAllowed({ ...account, menus: ["srs"] }, method, path),
      ).toBe(true);
      expect(
        accountRouteAllowed({ ...account, menus: ["teaching"] }, method, path),
      ).toBe(false);
      expect(
        accountRouteAllowed(
          { ...account, menus: [], isSuperAdmin: true },
          method,
          path,
        ),
      ).toBe(true);
    }
    for (const method of ["DELETE", "PUT", "PATCH", "HEAD"])
      expect(accountRouteAllowed(account, method, path)).toBe(false);
    expect(
      accountRouteAllowed(
        { ...account, menus: ["srs"] },
        "POST",
        path + "/write",
      ),
    ).toBe(false);
  });

  it("성적표 화면과 모든 읽기·쓰기·PDF는 출력 단계가 있는 메뉴를 따른다", () => {
    for (const [method, path] of [
      ["GET", "/exam-reports/test-1"],
      ["GET", "/api/exam-reports/test-1"],
      ["GET", "/api/exam-reports/test-1/students/student-1"],
      ["PUT", "/api/exam-reports/test-1/students/student-1"],
      ["POST", "/api/exam-reports/test-1/students/student-1/confirm"],
      ["GET", "/api/exam-reports/test-1/students/student-1/pdf"],
      ["PATCH", "/api/exam-reports/test-1/settings"],
      ["POST", "/api/exam-reports/test-1/print"],
    ]) {
      expect(
        accountRouteAllowed({ ...account, menus: ["library"] }, method!, path!),
      ).toBe(true);
      expect(
        accountRouteAllowed(
          { ...account, menus: ["export", "teaching"] },
          method!,
          path!,
        ),
      ).toBe(false);
    }
  });
  // 2026-12-08 — 영어 작업 · ④ 시험지가 계정 자료(`/api/library/documents` 의 영어 종류)가 됐다. 영어 «내 시험지»만 있는
  // 계정도 그 목록 · 열기 · 이름 · 삭제에 닿아야 한다(처리기가 영어 종류만 열어 준다). 원본 파일 길은 열지 않는다.
  it("opens the document routes, not the file routes, to an English-library-only account", () => {
    const english = {
      ...account,
      menus: ["english-library"] as AccountAccess["menus"],
    };
    for (const [method, path] of [
      ["GET", "/api/library/documents"],
      ["HEAD", "/api/library/documents"],
      ...["GET", "HEAD", "PUT", "POST", "PATCH", "DELETE"].map((method) => [
        method,
        "/api/library/documents/en-1",
      ]),
    ])
      expect(accountRouteAllowed(english, method!, path!), path).toBe(true);
    for (const [method, path] of [
      ["POST", "/api/library/documents"],
      ["GET", "/api/library/assets/a"],
      ["PUT", "/api/library/assets/a"],
      ["GET", "/api/library/documents/en-1/unknown"],
    ])
      expect(accountRouteAllowed(english, method!, path!), path).toBe(false);
    // 영어 «문제 추출»은 수학과 같은 studio 메뉴라 원본 · 크롭 그림(자산)까지 지금처럼 닿는다
    const extract = {
      ...account,
      isSuperAdmin: true,
      menus: ["studio", "english-library"] as AccountAccess["menus"],
    };
    expect(accountRouteAllowed(extract, "PUT", "/api/library/assets/a")).toBe(
      true,
    );
    expect(accountRouteAllowed(extract, "GET", "/api/library/assets/a")).toBe(
      true,
    );
    // 영어 메뉴가 없는 계정에는 여전히 닫혀 있다
    expect(
      accountRouteAllowed(
        { ...account, menus: ["english-school"] },
        "GET",
        "/api/library/documents",
      ),
    ).toBe(false);
  });
  it("declares only arithmetic-menu catalog/generation and document routes for arithmetic", () => {
    const bank = {
      ...account,
      menus: ["arithmetic"] as AccountAccess["menus"],
    };
    for (const [method, path] of [
      ["GET", "/api/arithmetic/catalog"],
      ["HEAD", "/api/arithmetic/catalog"],
      ["POST", "/api/arithmetic/generate"],
      ["GET", "/api/library/documents"],
      ...["GET", "HEAD", "PUT", "POST", "PATCH", "DELETE"].map((method) => [
        method,
        "/api/library/documents/sheet-1",
      ]),
    ])
      expect(accountRouteAllowed(bank, method!, path!)).toBe(true);
    for (const [method, path] of [
      ["POST", "/api/arithmetic/catalog"],
      ["GET", "/api/arithmetic/generate"],
      ["PUT", "/api/arithmetic/generate"],
      ["POST", "/api/arithmetic/unknown"],
      ["POST", "/api/library/documents"],
      ["GET", "/api/library/assets/a"],
      ["PUT", "/api/library/assets/a"],
      ["GET", "/api/library/documents/sheet-1/unknown"],
    ])
      expect(accountRouteAllowed(bank, method!, path!)).toBe(false);
    for (const menus of [
      [],
      ["library"],
      ["export"],
      ["studio"],
      // 2026-10-16 — 연산대장은 더는 «시험지 만들기»에 딸리지 않는다.
      ["bank"],
    ] as AccountAccess["menus"][])
      expect(
        accountRouteAllowed(
          { ...account, menus },
          "POST",
          "/api/arithmetic/generate",
        ),
      ).toBe(false);
    expect(
      accountRouteAllowed(
        { ...bank, approvalStatus: "pending" },
        "GET",
        "/api/arithmetic/catalog",
      ),
    ).toBe(false);
  });
  it.each(["/dev/unified", "/api/dev/unified/ai"])(
    "keeps privileged path %s admin-only",
    (path) => {
      expect(accountRouteAllowed(account, "GET", path)).toBe(false);
      expect(
        accountRouteAllowed(
          { ...account, isAdmin: true, isSuperAdmin: true },
          "GET",
          path,
        ),
      ).toBe(true);
    },
  );
  it("separates branch management from top-level administration", () => {
    const manager = { ...account, isAdmin: true };
    const superAdmin = { ...manager, isSuperAdmin: true };
    for (const path of ["/admin", "/api/admin/users", "/admin/math-srs"]) {
      expect(accountRouteAllowed(account, "GET", path)).toBe(false);
      expect(accountRouteAllowed(manager, "GET", path)).toBe(false);
      expect(accountRouteAllowed(superAdmin, "GET", path)).toBe(true);
    }
    expect(accountRouteAllowed(account, "GET", "/branch")).toBe(false);
    expect(accountRouteAllowed(manager, "GET", "/branch")).toBe(true);
    expect(accountRouteAllowed(superAdmin, "GET", "/branch")).toBe(true);
  });
  it.each([
    "/api/library/documents",
    "/api/problems",
    "/api/studio/ai",
    "/classes",
    "/api/tests",
  ])("blocks pending accounts from %s", (path) =>
    expect(
      accountRouteAllowed(
        { ...account, approvalStatus: "pending" },
        "GET",
        path,
      ),
    ).toBe(false),
  );
  it.each([
    "/approval-pending",
    "/api/account/access",
    "/api/account/activity",
    "/api/auth/signout",
  ])("retains pending account recovery %s", (path) =>
    expect(
      accountRouteAllowed(
        { ...account, approvalStatus: "pending" },
        "GET",
        path,
      ),
    ).toBe(true),
  );
  it("blocks disabled API menus and unknown API features", () => {
    const limited = {
      ...account,
      menus: ["library"] as AccountAccess["menus"],
    };
    expect(accountRouteAllowed(limited, "GET", "/api/library/documents")).toBe(
      true,
    );
    for (const path of ["/api/problems", "/api/studio/ai", "/api/new-feature"])
      expect(accountRouteAllowed(limited, "GET", path)).toBe(false);
    expect(accountRouteAllowed(limited, "GET", "/api/tests")).toBe(true);
    // 수학 «내 시험지»의 «오늘의 테스트»(2026-12-09) — 시험 화면과 같은 관문(출력 메뉴)
    expect(accountRouteAllowed(limited, "GET", "/api/tests/library")).toBe(
      true,
    );
    expect(
      accountRouteAllowed(
        { ...account, menus: ["english-library"] },
        "GET",
        "/api/tests/library",
      ),
    ).toBe(false);
    expect(accountRouteAllowed({ ...account, menus: [] }, "GET", "/")).toBe(
      true,
    );
  });
  it.each([false, true])(
    "keeps management reachable with zero menus, superadmin=%s",
    (isSuperAdmin) => {
      const manager = { ...account, isAdmin: true, isSuperAdmin, menus: [] };
      for (const path of [
        "/branch",
        "/api/branch/accounts",
        "/account",
        "/api/account/access",
        "/api/auth/signout",
        "/",
      ])
        expect(accountRouteAllowed(manager, "GET", path), path).toBe(true);
      for (const path of [
        "/admin/branches",
        "/api/admin/users",
        "/dev/unified",
        "/api/dev/unified/problems",
      ])
        expect(accountRouteAllowed(manager, "GET", path), path).toBe(
          isSuperAdmin,
        );
      for (const path of [
        "/api/problems",
        "/api/studio/ai",
        "/api/library/documents",
        "/api/tests",
        "/classes",
        "/api/english/exams",
        "/english/sets/set/print",
        "/concept-blank/print",
        "/api/new-feature",
      ])
        expect(accountRouteAllowed(manager, "GET", path), path).toBe(false);
      expect(accountRouteAllowed(manager, "GET", "/api/math-srs/course")).toBe(
        isSuperAdmin,
      );
    },
  );
  it("수학 학습실 과제의 교사 API 넷은 «srs» 메뉴로만 · 그 밖의 메서드 · 하위 길은 닫힌다", () => {
    const open = [
      ["GET", "/api/math-study/classes"],
      ["GET", "/api/math-study/homeworks"],
      ["POST", "/api/math-study/homeworks"],
      ["POST", "/api/math-study/homeworks/h1/cancel"],
    ];
    for (const [method, path] of open) {
      expect(
        accountRouteAllowed({ ...account, menus: ["srs"] }, method!, path!),
        `${method} ${path}`,
      ).toBe(true);
      expect(
        accountRouteAllowed(
          { ...account, menus: ["teaching"] },
          method!,
          path!,
        ),
        `${method} ${path}`,
      ).toBe(false);
      expect(
        accountRouteAllowed(
          { ...account, approvalStatus: "pending" },
          method!,
          path!,
        ),
      ).toBe(false);
    }
    for (const [method, path] of [
      ["POST", "/api/math-study/classes"],
      ["DELETE", "/api/math-study/homeworks"],
      ["GET", "/api/math-study/homeworks/h1/cancel"],
      ["PUT", "/api/math-study/homeworks/h1"],
      ["GET", "/api/math-study/other"],
      ["POST", "/api/math-study/homeworks/h1/cancel/x"],
    ])
      expect(
        accountRouteAllowed(account, method!, path!),
        `${method} ${path}`,
      ).toBe(false);
  });
  it("limits menu-disabled superadmin SRS access to the established management methods", () => {
    const paths = [
      ["GET", "/api/math-srs/course"],
      ["GET", "/api/students/student/math-srs/course"],
      ["POST", "/api/students/student/math-srs/course"],
      ["GET", "/api/students/student/math-srs/explorers"],
      ["GET", "/api/students/student/math-srs/arcade"],
    ];
    for (const [method, path] of paths) {
      expect(
        accountRouteAllowed(
          { ...account, isAdmin: true, isSuperAdmin: true, menus: [] },
          method,
          path,
        ),
      ).toBe(true);
      expect(
        accountRouteAllowed(
          { ...account, isAdmin: true, isSuperAdmin: false, menus: [] },
          method,
          path,
        ),
      ).toBe(false);
      expect(
        accountRouteAllowed(
          {
            ...account,
            isSuperAdmin: true,
            menus: [],
            approvalStatus: "pending",
          },
          method,
          path,
        ),
      ).toBe(false);
    }
    for (const [method, path] of [
      ["POST", "/api/math-srs/course"],
      ["POST", "/api/students/student/math-srs/explorers"],
      ["POST", "/api/students/student/math-srs/arcade"],
      ["PUT", "/api/students/student/math-srs/arcade"],
      ["DELETE", "/api/students/student/math-srs/course"],
      ["GET", "/api/math-srs/unrelated"],
    ]) {
      expect(
        accountRouteAllowed(
          { ...account, isSuperAdmin: true, menus: [] },
          method,
          path,
        ),
      ).toBe(false);
    }
  });
  /**
   * dev 빌드의 작업실 AI 는 구독 CLI 다리 `/api/dev/unified/ai` 로 간다(`studio-ai/endpoints.ts`).
   * 관리자만 열어 두면 관리자 아닌 계정의 상태판이 «연결 확인 중»에서 403 으로 멈춘다(2026-09-18 test_t 계정).
   * 운영의 `/api/studio/ai` 와 같은 기능이라 같은 메뉴(studio)로 연다 — **이 한 경로 · development 빌드만.**
   */
  describe("dev 작업실 AI 다리", () => {
    afterEach(() => vi.unstubAllEnvs());
    it("development 에서는 studio 메뉴가 있는 계정에 열린다", () => {
      vi.stubEnv("NODE_ENV", "development");
      for (const method of ["GET", "POST"])
        expect(
          accountRouteAllowed(account, method, "/api/dev/unified/ai"),
        ).toBe(true);
      expect(
        accountRouteAllowed(
          { ...account, menus: ["library"] },
          "GET",
          "/api/dev/unified/ai",
        ),
      ).toBe(false);
      expect(
        accountRouteAllowed(
          { ...account, approvalStatus: "pending" },
          "GET",
          "/api/dev/unified/ai",
        ),
      ).toBe(false);
    });
    it("development 에서도 나머지 dev 경로는 관리자만", () => {
      vi.stubEnv("NODE_ENV", "development");
      for (const path of [
        "/dev/unified",
        "/api/dev/unified/problems",
        "/api/dev/unified/overview",
        "/api/dev/unified/ai/extra",
      ])
        expect(accountRouteAllowed(account, "GET", path)).toBe(false);
    });
    it("운영 빌드에서는 관리자만 그대로", () => {
      vi.stubEnv("NODE_ENV", "production");
      expect(accountRouteAllowed(account, "GET", "/api/dev/unified/ai")).toBe(
        false,
      );
    });
  });
  it("opens named exam conditions (W5) to the 시험지 만들기 menu only", () => {
    for (const [method, path] of [
      ["GET", "/api/studio/exam-conditions"],
      ["POST", "/api/studio/exam-conditions"],
      ["PATCH", "/api/studio/exam-conditions/c1"],
      ["DELETE", "/api/studio/exam-conditions/c1"],
    ]) {
      expect(
        accountRouteAllowed({ ...account, menus: ["bank"] }, method!, path!),
      ).toBe(true);
      for (const menus of [
        [],
        ["library"],
        ["studio", "export"],
      ] as AccountAccess["menus"][])
        expect(accountRouteAllowed({ ...account, menus }, method!, path!)).toBe(
          false,
        );
    }
  });
  it("opens saved print layouts (W6) through each menu that owns output", () => {
    for (const [method, path] of [
      ["GET", "/api/studio/print-presets"],
      ["POST", "/api/studio/print-presets"],
      ["PATCH", "/api/studio/print-presets/p1"],
      ["DELETE", "/api/studio/print-presets/p1"],
    ]) {
      for (const menus of [
        ["library"],
        ["bank"],
        ["studio"],
        ["arithmetic"],
        ["textbook"],
        ["conceptBlank"],
      ] as AccountAccess["menus"][])
        expect(accountRouteAllowed({ ...account, menus }, method!, path!)).toBe(
          true,
        );
      for (const menus of [
        [],
        ["export"],
        ["home", "teaching"],
      ] as AccountAccess["menus"][])
        expect(accountRouteAllowed({ ...account, menus }, method!, path!)).toBe(
          false,
        );
    }
  });
  it("requires both bank and studio for AI problem transformations", () => {
    expect(
      accountRouteAllowed(
        { ...account, menus: ["bank"] },
        "POST",
        "/api/problems/transform/adopt",
      ),
    ).toBe(false);
    expect(
      accountRouteAllowed(
        { ...account, menus: ["bank", "studio"] },
        "POST",
        "/api/problems/transform/adopt",
      ),
    ).toBe(true);
  });
});

/**
 * 오늘 영어 «문제 추출»의 도형(2026-12-08 — 수학 도형 경로). ③ 의 도형 다시 그리기 · 수정은 수학과 같은 길(`/api/studio/ai`
 * `figure-redraw` — 감사 `ai.execute` 도 같다)로 간다. 영어 «문제 추출»이 열리는 계정은 그 길도 열려야 한다 — 수학 메뉴가
 * 하나도 없는(영어 메뉴 + `studio` 만) 계정에서. 영어 관문을 따로 두지 않으니, 두 문이 같은 메뉴를 보는지를 박는다.
 */
describe("영어 «문제 추출»만 켜진 계정의 도형 다시 그리기", () => {
  const englishOnly: AccountAccess = {
    ...account,
    isSuperAdmin: true, // 열기 전(`ENGLISH_EXTRACT_OPEN`)에는 최고관리자만 영어 «문제 추출»이 열린다
    menus: ["english", "english-library", "studio"],
  };
  afterEach(() => vi.unstubAllEnvs());

  it("영어 «문제 추출»이 열리면 작업실 AI(도형 다시 그리기)도 열린다", () => {
    expect(
      accountRouteAllowed(englishOnly, "POST", "/api/english/extract/page"),
    ).toBe(true);
    // ③ 해설(2026-12-08)도 같은 메뉴로 — 관문 허용 목록에 같이 든다
    expect(
      accountRouteAllowed(englishOnly, "POST", "/api/english/extract/solution"),
    ).toBe(true);
    expect(accountRouteAllowed(englishOnly, "POST", "/api/studio/ai")).toBe(
      true,
    );
    expect(accountRouteAllowed(englishOnly, "GET", "/api/studio/ai")).toBe(
      true,
    );
  });

  it("dev 빌드의 작업실 AI 다리도 같은 메뉴로 연다", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(
      accountRouteAllowed(englishOnly, "POST", "/api/dev/unified/ai"),
    ).toBe(true);
  });

  it("`studio` 가 꺼진 영어 계정은 둘 다 닫힌다 — 도형만 따로 새지 않는다", () => {
    const closed = { ...englishOnly, menus: ["english", "english-library"] };
    expect(
      accountRouteAllowed(
        closed as AccountAccess,
        "POST",
        "/api/english/extract/page",
      ),
    ).toBe(false);
    expect(
      accountRouteAllowed(closed as AccountAccess, "POST", "/api/studio/ai"),
    ).toBe(false);
    expect(
      accountRouteAllowed(
        closed as AccountAccess,
        "POST",
        "/api/english/extract/solution",
      ),
    ).toBe(false);
  });
});
