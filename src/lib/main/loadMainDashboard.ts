import type {
  ClassEntity,
  ProgressEntity,
  ProgressSuggestion,
} from "@/contracts/class.contract";
import {
  canOutputFrom,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import type { WeeklyMetrics } from "@/contracts/metrics.contract";
import type { TestEntity } from "@/contracts/test.contract";
import type { UnitEntity } from "@/contracts/unit.contract";
import { fetchClasses } from "@/lib/class/classApi";

export type ReadStatus = "loading" | "ready" | "error" | "unavailable";
export type MainDashboardData = {
  classes: ClassEntity[];
  tests: TestEntity[];
  progressByClass: Record<string, ProgressEntity | null>;
  suggestByClass: Record<string, ProgressSuggestion | null>;
  units: UnitEntity[];
  metrics: WeeklyMetrics | null;
  progressStatusByClass?: Record<string, ReadStatus>;
  testsStatus?: ReadStatus;
  metricsStatus?: ReadStatus;
};

async function loadContracts() {
  const [test, unit, metrics] = await Promise.all([
    import("@/contracts/test.contract"),
    import("@/contracts/unit.contract"),
    import("@/contracts/metrics.contract"),
  ]);
  return {
    testListResponseSchema: test.testListResponseSchema,
    unitListResponseSchema: unit.unitListResponseSchema,
    metricsResponseSchema: metrics.metricsResponseSchema,
  };
}

async function read(path: string, signal?: AbortSignal): Promise<Response> {
  const deadline = AbortSignal.timeout(20_000);
  return fetch(path, {
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
  });
}

async function parseOk<T>(
  res: Response,
  parse: (json: unknown) => T,
): Promise<T> {
  if (!res.ok) throw new Error("목록을 불러오지 못했습니다");
  return parse(await res.json());
}

/** Each class is an independent read. Failure never erases the other classes. */
export async function loadClassProgress(
  classId: string,
  signal?: AbortSignal,
  inspect?: (response: Response) => void,
) {
  const { progressResponseSchema, progressSuggestResponseSchema } =
    await import("@/contracts/class.contract");
  const response = await read(`/api/progress?classId=${classId}`, signal);
  inspect?.(response);
  if (response.status !== 204 && response.status !== 404) {
    const body = await parseOk(response, (json) =>
      progressResponseSchema.parse(json),
    );
    return { progress: body.data, suggestion: null };
  }
  try {
    const hint = await read(`/api/progress/suggest?classId=${classId}`, signal);
    inspect?.(hint);
    if (!hint.ok) return { progress: null, suggestion: null };
    const body = progressSuggestResponseSchema.parse(await hint.json());
    return { progress: null, suggestion: body.data };
  } catch {
    if (signal?.aborted) throw signal.reason;
    return { progress: null, suggestion: null };
  }
}

export async function loadMainDashboard(
  options: {
    units?: UnitEntity[];
    allowedMenus?: readonly WorkspaceMenu[];
    signal?: AbortSignal;
    onPartial?: (data: MainDashboardData) => void;
    onUnauthorized?: () => void;
  } = {},
): Promise<MainDashboardData> {
  const { signal, onPartial, allowedMenus } = options;
  let loginRequired = false;
  function observe(response: Response) {
    if (response.status === 401 && !loginRequired && !signal?.aborted) {
      loginRequired = true;
      options.onUnauthorized?.();
    }
    return response;
  }
  const loginError = Object.assign(new Error("로그인 확인이 필요합니다."), {
    status: 401,
  });
  const canExport = allowedMenus === undefined || canOutputFrom(allowedMenus);
  const canSeeMetrics =
    allowedMenus === undefined || allowedMenus.includes("home");
  // 반 번호가 필요 없는 두 목록은 반 목록과 함께 출발한다. 실패는 각 칸에서 처리한다.
  const testsRead = canExport
    ? read("/api/tests?page=1&pageSize=100", signal)
        .then(observe)
        .catch(() => null)
    : null;
  const metricsRead = canSeeMetrics
    ? read("/api/metrics", signal)
        .then(observe)
        .catch(() => null)
    : null;
  const [roster, curriculum, schemas] = await Promise.allSettled([
    fetchClasses({ signal }),
    options.units ? null : read("/api/units", signal).then(observe),
    loadContracts(),
  ]);
  if (loginRequired) throw loginError;
  if (roster.status === "rejected") throw roster.reason;
  if (curriculum.status === "rejected") throw curriculum.reason;
  if (schemas.status === "rejected") throw schemas.reason;
  const classes = roster.value;
  const unitsRes = curriculum.value;
  const contracts = schemas.value;
  const units = unitsRes
    ? (
        await parseOk(unitsRes, (json) =>
          contracts.unitListResponseSchema.parse(json),
        )
      ).data
    : options.units!;
  let data: MainDashboardData = {
    classes,
    units,
    tests: [],
    metrics: null,
    progressByClass: {},
    suggestByClass: {},
    progressStatusByClass: Object.fromEntries(
      classes.map((cls) => [cls.id, "loading"]),
    ),
    testsStatus: canExport ? "loading" : "unavailable",
    metricsStatus: canSeeMetrics ? "loading" : "unavailable",
  };
  const publish = () => {
    if (!signal?.aborted && !loginRequired) onPartial?.(data);
  };
  publish(); // First paint does not wait for per-class requests.

  const testsTask = !testsRead
    ? Promise.resolve()
    : (async () => {
        try {
          const response = await testsRead;
          if (!response) throw new Error();
          const body = await parseOk(response, (json) =>
            contracts.testListResponseSchema.parse(json),
          );
          data = { ...data, tests: body.data, testsStatus: "ready" };
        } catch {
          data = { ...data, testsStatus: "error" };
        }
        publish();
      })();
  const metricsTask = !metricsRead
    ? Promise.resolve()
    : (async () => {
        try {
          const response = await metricsRead;
          if (!response) throw new Error();
          const body = await parseOk(response, (json) =>
            contracts.metricsResponseSchema.parse(json),
          );
          data = { ...data, metrics: body.data, metricsStatus: "ready" };
        } catch {
          data = { ...data, metricsStatus: "error" };
        }
        publish();
      })();
  let cursor = 0;
  const progressWorker = async () => {
    while (cursor < classes.length && !signal?.aborted && !loginRequired) {
      const cls = classes[cursor++];
      try {
        const result = await loadClassProgress(cls.id, signal, observe);
        data = {
          ...data,
          progressByClass: {
            ...data.progressByClass,
            [cls.id]: result.progress,
          },
          suggestByClass: {
            ...data.suggestByClass,
            [cls.id]: result.suggestion,
          },
          progressStatusByClass: {
            ...data.progressStatusByClass,
            [cls.id]: "ready",
          },
        };
      } catch {
        data = {
          ...data,
          progressStatusByClass: {
            ...data.progressStatusByClass,
            [cls.id]: "error",
          },
        };
      }
      publish();
    }
  };
  await Promise.all([
    testsTask,
    metricsTask,
    ...Array.from({ length: Math.min(6, classes.length) }, progressWorker),
  ]);
  if (signal?.aborted) throw signal.reason;
  if (loginRequired) throw loginError;
  return data;
}
