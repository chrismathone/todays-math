import { z } from "zod";

/**
 * 제품 — 옆 메뉴 맨 위 브랜드 자리의 «고르기 단추»가 오가는 단위(D-148 · 05 §8.23).
 * 메뉴는 제품 하나에 딸린다(`product` 없음 = 수학). 제품은 뷰에서 파생하고 따로 저장하지 않는다.
 */
export const WORKSPACE_PRODUCTS = [
  { id: "math", label: "오늘 수학" },
  { id: "english", label: "오늘 영어" },
] as const;
export type WorkspaceProduct = (typeof WORKSPACE_PRODUCTS)[number]["id"];

export const WORKSPACE_MENUS = [
  { id: "home", label: "오늘의 작업" },
  { id: "bank", label: "시험지 만들기" },
  { id: "studio", label: "문제 추출" },
  // 2026-12-07 — mathlab 기출분석 이식. 원장님: 옆 메뉴 금 위(두 과목 공용 — 영어에도 생길 메뉴) ·
  // «문제 추출» 바로 다음, 보관함(시험지 · 내보내기 / 내 시험지) 앞. 🔴 열기 전에는 최고관리자만 — 아래 `EXAM_ANALYSIS_OPEN`.
  { id: "examAnalysis", label: "기출분석" },
  // 저장된 메뉴 값과 DB CHECK 호환용. 출력 권한·관리 선택·옆 메뉴에는 쓰지 않는다.
  { id: "export", label: "시험지 · 내보내기" },
  { id: "library", label: "내 시험지" },
  // 원장님 2026-10-16 메뉴로 섬(그동안 bank 에 얹혀 관리 콘솔이 켜고 끌 수 없었다). 2026-12-07 구분선 기준 —
  // 수학만의 메뉴라 금 아래 첫 줄로 내렸다(전에는 «시험지 만들기» 바로 아래).
  // 관문 `/api/arithmetic/**` · 연산 학습지 자료 경로가 이 메뉴를 본다(두 CHECK 는 `20261016120000_menu_arithmetic`).
  { id: "arithmetic", label: "연산대장" },
  { id: "textbook", label: "교재 제작" },
  { id: "teaching", label: "수업 · 학생 관리" },
  // D-124 ⑽ — «수업 · 학생 관리» 바로 아래. 강의 목록은 서비스 공용, 쓰기는 isAdmin 만(⑼).
  { id: "concept", label: "오늘 개념" },
  // D-150 — «오늘 개념» 바로 아래(원장님 캡처). 고정 문항 개념 백지 · 인쇄 페이지 관문 `/concept-blank`.
  { id: "conceptBlank", label: "개념 백지" },
  { id: "srs", label: "오늘의 기억 · SRS" },
  { id: "english-school", label: "학교별 내신 대비", product: "english" },
  { id: "english-library", label: "문제 보관함", product: "english" },
  // 2026-12-07 구분선 기준 — 영어만의 메뉴라 금 아래 첫 줄(이름은 옆 메뉴와 같은 «문제 제작» — 원장님 2026-12-22)
  { id: "english-maker", label: "문제 제작", product: "english" },
  { id: "english-listening", label: "영어듣기", product: "english" },
  { id: "english-bank", label: "자료은행", product: "english" },
] as const;
// ⚠️ 아래 enum 은 위 배열에서 파생되지 않는다 — 메뉴를 더하면 두 곳을 같이 고친다.
export const workspaceMenuSchema = z.enum([
  "home",
  "bank",
  "studio",
  "examAnalysis",
  "export",
  "library",
  "arithmetic",
  "textbook",
  "teaching",
  "concept",
  "conceptBlank",
  "srs",
  "english",
  "english-school",
  "english-library",
  "english-maker",
  "english-listening",
  "english-bank",
]);
export type WorkspaceMenu = z.infer<typeof workspaceMenuSchema>;
export const ALL_WORKSPACE_MENUS: WorkspaceMenu[] = WORKSPACE_MENUS.map(
  (menu) => menu.id,
);
/**
 * 기출분석을 모두에게 열었나 — **열었다(원장님 2026-12-13 «기능이 있잖아. 강제로 두지마»)**: 이제 다른 메뉴처럼
 * 지점 메뉴 · 원장이 고르는 메뉴 · 선생님별 메뉴 스위치대로 켜고 끈다(코드 명단 없음).
 * 아래는 열기 전(2026-12-07) 규칙이다. 꺼져 있는 동안 옆 메뉴 · 화면 · API 를 여는 사람은 최고관리자뿐이다
 * (개발 서버도 같다) — 일반 원장 · 강사 · 검수 계정에는 메뉴가 없고 `/api/exam-analysis/**` 는 404 다.
 * 메뉴 값은 «끄는 목록»이라 코드에 메뉴를 넣는 순간 모든 계정에 켜진다 — 그래서 이 값으로 막아 둔다.
 * **여는 것은 이 값을 true 로 바꾸는 커밋 하나다**(그 뒤로는 개인 메뉴 ∩ 지점 메뉴대로). 시험 `examAnalysisGate.test.ts`.
 */
export const EXAM_ANALYSIS_OPEN = true;

/** 열기 전 기출분석을 쓰는 사람인가 — 최고관리자뿐(연 뒤로는 묻지 않는다) */
export function examAnalysisPreviewer(account: {
  isSuperAdmin?: boolean | null;
}): boolean {
  return account.isSuperAdmin === true;
}

/**
 * 오늘 영어 «문제 추출»(뷰 `english-studio` · API `/api/english/extract/*`)을 모두에게 열었나(2026-12-07).
 * 메뉴 값은 수학 «문제 추출»과 같은 `studio` 라 메뉴로는 가를 수 없다 — 그래서 이 값으로 막는다. 꺼져 있는 동안 옆 메뉴 ·
 * 화면 · API 를 여는 사람은 최고관리자뿐이다(② 잘라내기까지 선 화면을 원장님이 운영에서 먼저 확인하신다).
 * **여는 것은 이 값을 true 로 바꾸는 커밋 하나다.** 시험 `englishExtractRoutes.test.ts` · `UnifiedWorkspace.access.test.tsx`.
 */
export const ENGLISH_EXTRACT_OPEN = false;
/**
 * 모두에게 열기 전에 먼저 쓰는 계정의 번호(원장님 2026-12-23). 이 계정은 영어 메뉴만 있으면 된다 — 메뉴 `studio` 를 켜면
 * 수학 «문제 추출»까지 열려 오늘 수학이 보인다(«오늘영어만 열고 싶어 … 오늘수학은 닫혀있어야함»). 그래서 `studio` 를 묻지 않는다.
 * `ENGLISH_EXTRACT_OPEN` 을 true 로 바꾸면 이 목록은 지운다.
 */
export const ENGLISH_EXTRACT_EARLY_ACCOUNTS: readonly string[] = [
  "e8b1d2d9-8dcf-4e2d-be69-8bea2fb09948",
];
export function englishExtractOpenFor(
  account: { id?: string | null; isSuperAdmin?: boolean | null },
  open: boolean = ENGLISH_EXTRACT_OPEN,
): boolean {
  return (
    open ||
    account.isSuperAdmin === true ||
    (!!account.id && ENGLISH_EXTRACT_EARLY_ACCOUNTS.includes(account.id))
  );
}

/**
 * 영어 «문제 추출»을 쓸 수 있나 — 열렸고(또는 최고관리자) · 메뉴 `studio`(먼저 쓰는 계정은 없어도 된다) · 영어 메뉴가 하나는 있다.
 * 셸의 `can("english-studio")` 와 같은 판정이다. 영어 작업 · ④ 시험지를 계정에 저장하는 길(`/api/library/documents` 의
 * 영어 종류)이 이것으로 쓰기를 연다(2026-12-08).
 */
export function englishExtractUsable(
  account: {
    id?: string | null;
    isSuperAdmin?: boolean | null;
    menus: readonly WorkspaceMenu[];
  },
  open: boolean = ENGLISH_EXTRACT_OPEN,
): boolean {
  return (
    englishExtractOpenFor(account, open) &&
    (account.menus.includes("studio") ||
      (!!account.id && ENGLISH_EXTRACT_EARLY_ACCOUNTS.includes(account.id))) &&
    account.menus.some(
      (menu) => menu.startsWith("english-") || menu === "english",
    )
  );
}

/** 아직 모두에게 열지 않은 메뉴 — 최고관리자(· 미리 쓰는 계정)가 아니면 서비스에서 끈 메뉴로 본다(지점 원장의 메뉴 고르기에도 안 보인다). */
export function workspacePreviewMenusUnavailable(
  account: {
    id?: string | null;
    branchId?: string | null;
    isSuperAdmin?: boolean | null;
  },
  open: boolean = EXAM_ANALYSIS_OPEN,
): WorkspaceMenu[] {
  return open || examAnalysisPreviewer(account) ? [] : ["examAnalysis"];
}
/** 지점 원장 · 에이와가 고르지 않는 메뉴(열기 전 메뉴) — 지난 값은 보존한다. */
export function workspacePreviewMenus(
  open: boolean = EXAM_ANALYSIS_OPEN,
): WorkspaceMenu[] {
  return open ? [] : ["examAnalysis"];
}

/** 관리 화면에서 고르는 메뉴. 저장된 export 값은 지우지 않는다. */
export const WORKSPACE_SELECTABLE_MENUS = WORKSPACE_MENUS.filter(
  (menu) => menu.id !== "export",
);

/** 출력 단계가 있는 수학 메뉴. 영어는 기존 전용 메뉴 관문을 유지한다. */
export const WORKSPACE_OUTPUT_MENUS = [
  "bank",
  "arithmetic",
  "studio",
  "library",
  "textbook",
  "conceptBlank",
] as const satisfies readonly WorkspaceMenu[];
export type WorkspaceOutputSource = (typeof WORKSPACE_OUTPUT_MENUS)[number];

/** 화면과 서버가 함께 쓰는 출력 판정. 공용 양식·내보내기는 출처 중 하나면 된다. */
export function canOutputFrom(
  menus: readonly WorkspaceMenu[],
  source?: WorkspaceOutputSource,
): boolean {
  return source
    ? menus.includes(source)
    : WORKSPACE_OUTPUT_MENUS.some((menu) => menus.includes(menu));
}

export function countWorkspaceMenus(menus: readonly string[]): number {
  return normalizeWorkspaceMenus(menus).filter((menu) => menu !== "export")
    .length;
}
/** 이전 english 허용/차단 값은 세 권한으로 확장한다. 새 저장값에는 통합 키를 남기지 않는다. */
export function normalizeWorkspaceMenus(
  menus: readonly string[],
): WorkspaceMenu[] {
  return [
    ...new Set(
      menus.flatMap((menu) =>
        menu === "english"
          ? ([
              "english-school",
              "english-maker",
              "english-library",
            ] as WorkspaceMenu[])
          : ALL_WORKSPACE_MENUS.filter((item) => item === menu),
      ),
    ),
  ];
}

/** 영어 전체 차단 의도는 새 듣기 메뉴에도 적용한다. 허용 목록의 옛 english 값은 확장하지 않는다. */
export function workspaceMenusFromDisabled(
  disabledMenus: readonly string[],
): WorkspaceMenu[] {
  const disabled = new Set(normalizeWorkspaceMenus(disabledMenus));
  // 옛 값(듣기 · 자료은행 메뉴가 생기기 전에 저장)만 넓힌다 — 듣기나 자료은행을 적어 둔 값은 그 두 메뉴를 이미 정한 것이다
  // («영어듣기만» 계정 — 2026-12-14. 운영 계정 중 이 규칙에 걸리는 13개는 두 메뉴를 다 적어 두어 결과가 같다)
  const decided =
    disabledMenus.includes("english-listening") ||
    disabledMenus.includes("english-bank");
  if (
    !decided &&
    (disabledMenus.includes("english") ||
      ["english-school", "english-maker", "english-library"].every((menu) =>
        disabledMenus.includes(menu),
      ))
  ) {
    disabled.add("english-listening");
    disabled.add("english-bank");
  }
  return ALL_WORKSPACE_MENUS.filter((menu) => !disabled.has(menu));
}
/** Branch policy uses exact current menu IDs, without personal legacy English inference. */
export function workspaceMenusFromBranchDisabled(
  disabledMenus: readonly string[],
): WorkspaceMenu[] {
  return ALL_WORKSPACE_MENUS.filter((menu) => !disabledMenus.includes(menu));
}

/** A personal allow list must survive the existing deny-list compatibility rules unchanged. */
export function isPersonalMenuSelectionRepresentable(
  menus: readonly string[],
): boolean {
  const configured = normalizeWorkspaceMenus(menus);
  const restored = workspaceMenusFromDisabled(
    ALL_WORKSPACE_MENUS.filter((menu) => !configured.includes(menu)),
  );
  return (
    configured.length === restored.length &&
    configured.every((menu) => restored.includes(menu))
  );
}
/** 메뉴가 딸린 제품 — `product` 가 없으면 수학 */
export function workspaceMenuProduct(menu: WorkspaceMenu): WorkspaceProduct {
  if (menu === "english") return "english";
  const found = WORKSPACE_MENUS.find((item) => item.id === menu);
  return found && "product" in found ? found.product : "math";
}
/** 한 제품의 메뉴만(옆 메뉴 순서 그대로) */
export function workspaceMenusOf(product: WorkspaceProduct): WorkspaceMenu[] {
  return ALL_WORKSPACE_MENUS.filter(
    (menu) => menu !== "export" && workspaceMenuProduct(menu) === product,
  );
}

export function workspaceLibraryLabel(branchId?: string | null): string {
  return branchId ? "우리학원 시험지" : "내 시험지";
}

/** 표시 항목과 저장 권한을 연결한다. 학교별 내신 대비의 기존 화면 주소는 english이다. */
export function workspaceMenuOptionsOf(
  product: WorkspaceProduct,
  branchId?: string | null,
): { id: string; label: string; permission: WorkspaceMenu }[] {
  if (product === "english") {
    return [
      {
        id: "english",
        label: "학교별 내신 대비",
        permission: "english-school",
      },
      {
        id: "english-library",
        label: "문제 보관함",
        permission: "english-library",
      },
      {
        id: "english-maker",
        label: "문제 제작",
        permission: "english-maker",
      },
      {
        id: "english-listening",
        label: "영어듣기",
        permission: "english-listening",
      },
      {
        id: "english-bank",
        label: "자료은행",
        permission: "english-bank",
      },
    ];
  }
  return WORKSPACE_SELECTABLE_MENUS.filter(
    (menu) => workspaceMenuProduct(menu.id) === product,
  ).map((menu) => ({
    id: menu.id,
    label: menu.id === "library" ? workspaceLibraryLabel(branchId) : menu.label,
    permission: menu.id,
  }));
}

/** export는 공통 출력 단계의 화면 ID만 남긴다. 별도 메뉴로는 표시하지 않는다. */
export function workspaceMenuInSidebar(menu: WorkspaceMenu): boolean {
  return menu !== "export";
}
export const approvalStatusSchema = z.enum(["pending", "approved", "rejected"]);
export type ApprovalStatus = z.infer<typeof approvalStatusSchema>;
export type AccountAccess = {
  id: string;
  name: string;
  email: string;
  role: "director" | "reviewer";
  isAdmin: boolean;
  /** 최고관리자. 기존 isAdmin 은 지점 관리 권한이다. */
  isSuperAdmin?: boolean;
  branchId?: string | null;
  branchRole?: "owner" | "manager" | "teacher" | null;
  approvalStatus: ApprovalStatus;
  menus: WorkspaceMenu[];
};
/** Display-only summary; source identities and control data stay on the server. */
export type AccountSyncStatus = {
  status: "linked" | "unlinked";
  branchName: string | null;
  reason: string | null;
};
export type ManagedAccount = AccountAccess & {
  branchName?: string | null;
  /** Stored personal policy; editors submit this through the existing menus input. */
  configuredMenus?: WorkspaceMenu[];
  /** Exact branch cap; null only for unassigned accounts. */
  branchMenus?: WorkspaceMenu[] | null;
  branchMenuRevision?: number | null;
  /** Independent rollout restrictions, without personal or branch policy applied. */
  unavailableMenus?: WorkspaceMenu[];
  eywaSync?: AccountSyncStatus;
  /** Current managed identity owns branch assignment, even when sync is inactive. */
  branchAssignmentLocked?: boolean;
  /** Local password recovery versus source-only recovery. */
  authSource?: "local" | "eywa";
  createdAt: string;
  updatedAt: string;
  suspendedAt: string | null;
  deletedAt: string | null;
};
export type AdminAccountsResponse = {
  data: ManagedAccount[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    counts: Record<ApprovalStatus | "all", number>;
    lifecycleCounts?: { suspended: number; deleted: number };
  };
};
export const accountUpdateSchema = z
  .strictObject({
    approvalStatus: approvalStatusSchema.optional(),
    isAdmin: z.boolean().optional(),
    branchId: z.uuid().nullable().optional(),
    expectedBranchId: z.uuid().nullable().optional(),
    branchRole: z.enum(["owner", "manager", "teacher"]).optional(),
    name: z.string().trim().min(1).max(50).optional(),
    email: z
      .email()
      .max(255)
      .transform((value) => value.trim().toLowerCase())
      .optional(),
    suspended: z.boolean().optional(),
    deleted: z.boolean().optional(),
    menus: z
      .array(workspaceMenuSchema)
      // 손으로 적은 6 은 메뉴가 늘면 «전부 켜기»를 거절한다 — 메뉴 목록에서 센다.
      .max(workspaceMenuSchema.options.length)
      .refine((menus) => new Set(menus).size === menus.length)
      .transform(normalizeWorkspaceMenus)
      .refine(isPersonalMenuSelectionRepresentable, {
        message:
          "기존 개인 권한 정책상 영어 앞의 세 메뉴를 모두 끄면 영어듣기와 자료은행도 꺼집니다. 개인 메뉴 선택을 다시 확인해 주세요.",
      })
      .optional(),
    expectedUpdatedAt: z.iso.datetime(),
  })
  .refine(
    (input) =>
      input.approvalStatus !== undefined ||
      input.menus !== undefined ||
      input.isAdmin !== undefined ||
      input.branchId !== undefined ||
      input.branchRole !== undefined ||
      input.name !== undefined ||
      input.email !== undefined ||
      input.suspended !== undefined ||
      input.deleted !== undefined,
  );
