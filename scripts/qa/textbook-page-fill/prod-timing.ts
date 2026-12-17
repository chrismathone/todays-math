import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import {
  quickCreateCatalogSchema,
  quickCreateResultSchema,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import { textbookPublishJobSchema } from "@/contracts/textbook.contract";
import { readCredentials } from "../review-account/credentials";
import { timingHttp, type Measurement } from "./prod-timing-http";
import {
  artifactDirectory,
  parseTimingArgs,
  productionTeacher,
  selectTimingUnits,
  TimingError,
  timingSample,
  timingScope,
  type SampleName,
} from "./prod-timing-options";

type Client = ReturnType<typeof timingHttp>;
type Selection = ReturnType<typeof selectTimingUnits>;
const api = "/api/textbook";
const editionDetailSchema = z.object({
  data: z.object({
    edition: z.object({ status: z.string(), revision: z.int().nonnegative() }),
  }),
});
const jobResponse = z.object({ data: textbookPublishJobSchema });
const previewResponse = z.object({
  data: z.object({ pages: z.array(z.unknown()) }),
});
const fillAvailability = "HTTP 로 못 읽음 — DB 영수증을 볼 것";

type Trial = {
  sample: SampleName;
  run: number;
  profile: {
    grade: string;
    semester: number;
    format: string;
    difficulty: string;
    components: string[];
    quota: number;
  };
  expected: Selection["expected"];
  chosen: Selection["units"];
  differences: string[];
  requestId: string;
  bookId?: string;
  editionId?: string;
  create?: Measurement;
  problemCount?: number;
  warningCount?: number;
  revisionRead?: Measurement;
  preview?: Measurement & { pages?: number };
  reserve?: Measurement & {
    outcome: "planned" | "plan-timeout" | "other";
    requestId: string;
  };
  steps?: {
    calls: Measurement[];
    completed: number;
    planned: number;
    elapsedMs: number;
    status: string;
  };
  finalize?: Measurement & { statusName?: string };
  abort?: {
    requestedMs: number;
    reserve: Measurement;
    requestId: string;
    openJob: Measurement & { found?: boolean };
    /** Vercel keeps running after a client disconnect, so the reservation may appear later. */
    lateReservation: {
      polls: number;
      lastPoll?: Measurement;
      appearedAfterMs?: number;
      status?: string;
      found: boolean;
    };
    chromiumClosed: "unobservable";
  };
  finished: boolean;
};

const post = (
  client: Client,
  path: string,
  body: unknown,
  timeout?: number,
  signal?: AbortSignal,
) =>
  client.call(
    path,
    {
      method: "POST",
      body: JSON.stringify(body),
      signal,
      headers: { "content-type": "application/json" },
    },
    timeout,
  );
async function createDraft(
  client: Client,
  trial: Trial,
  request: QuickCreateInput,
) {
  const createPath = `${api}/quick-create`;
  const created = await post(client, createPath, request, 68_000);
  trial.create = created.measurement;
  const result = quickCreateResultSchema.safeParse(created.json);
  if (result.success) {
    trial.bookId = result.data.book.id;
    trial.editionId = result.data.book.draftEditionId ?? undefined;
    trial.problemCount = result.data.problemCount;
    trial.warningCount = result.data.warnings.length;
  }
  if (!trial.bookId || !trial.editionId) return;
  const editionPath = `${api}/editions/${trial.editionId}`;
  const draft = await client.call(editionPath, {}, 20_000);
  trial.revisionRead = draft.measurement;
  const parsed = editionDetailSchema.safeParse(draft.json);
  if (!parsed.success || parsed.data.data.edition.status !== "draft") return;
  return { editionPath, revision: parsed.data.data.edition.revision };
}

async function publishTrial(
  client: Client,
  trial: Trial,
  draft: { editionPath: string; revision: number },
) {
  const { editionPath, revision } = draft;
  // This must precede reservation and publication to exercise the draft measured-plan path.
  const preview = await client.call(
    `${editionPath}/solutions-preview?revision=${revision}`,
    {},
    307_000,
  );
  const result = previewResponse.safeParse(preview.json);
  trial.preview = {
    ...preview.measurement,
    ...(result.success ? { pages: result.data.data.pages.length } : {}),
  };

  const requestId = randomUUID();
  const reserved = await post(
    client,
    `${editionPath}/publish/reserve`,
    {
      requestId,
      expectedRevision: revision,
      seenOpenRequestId: null,
    },
    200_000,
  );
  const job = jobResponse.safeParse(reserved.json);
  trial.reserve = {
    ...reserved.measurement,
    requestId,
    outcome: job.success
      ? "planned"
      : reserved.measurement.status === 422 &&
          reserved.measurement.issues?.includes("page-plan-timeout")
        ? "plan-timeout"
        : "other",
  };
  if (!job.success) return;
  let current = job.data.data;
  const calls: Measurement[] = [];
  const stepStart = performance.now();
  trial.steps = {
    calls,
    planned: current.totalSteps,
    completed: current.completedSteps,
    elapsedMs: 0,
    status: current.status,
  };
  for (
    let attempt = 0;
    attempt < trial.steps.planned * 3 + 3 &&
    ["reserved", "rendering", "verifying"].includes(current.status);
    attempt++
  ) {
    const next = await post(client, `${editionPath}/publish/steps/next`, {
      requestId,
    });
    calls.push(next.measurement);
    const parsed = jobResponse.safeParse(next.json);
    if (!parsed.success) {
      trial.steps.status = "request-failed";
      break;
    }
    if (
      parsed.data.data.completedSteps === current.completedSteps &&
      parsed.data.data.status === current.status
    )
      await wait(350);
    current = parsed.data.data;
    trial.steps.completed = current.completedSteps;
    trial.steps.status = current.status;
  }
  trial.steps.elapsedMs = Math.round(performance.now() - stepStart);
  if (current.status !== "ready") return;
  const final = await post(client, `${editionPath}/publish/finalize`, {
    requestId,
  });
  const published = jobResponse.safeParse(final.json);
  trial.finalize = {
    ...final.measurement,
    statusName: published.success ? published.data.data.status : undefined,
  };
  trial.finished =
    published.success && published.data.data.status === "published";
}

async function abortTrial(
  client: Client,
  trial: Trial,
  draft: { editionPath: string; revision: number },
  abortMs: number,
) {
  const requestId = randomUUID();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), abortMs);
  let aborted;
  try {
    aborted = await post(
      client,
      `${draft.editionPath}/publish/reserve`,
      {
        requestId,
        expectedRevision: draft.revision,
        seenOpenRequestId: null,
      },
      200_000,
      controller.signal,
    );
  } finally {
    clearTimeout(timer);
  }
  if (aborted.measurement.error === "aborted") await wait(2_000);
  const open = await client.call(
    `${draft.editionPath}/publish/open`,
    {},
    20_000,
  );
  const observed = z
    .object({ data: textbookPublishJobSchema.nullable() })
    .safeParse(open.json);
  // The open-job view hides stale requests and a disconnected reserve keeps running on the server,
  // so poll the request itself until the reserve function's 300-second limit has surely passed.
  const lateReservation: NonNullable<Trial["abort"]>["lateReservation"] = {
    polls: 0,
    found: false,
  };
  const startedAt = Date.parse(aborted.measurement.startedAt);
  const pollUntil = startedAt + 320_000;
  while (Date.now() < pollUntil) {
    const job = await client.call(
      `${draft.editionPath}/publish/${requestId}`,
      {},
      20_000,
    );
    lateReservation.polls += 1;
    lateReservation.lastPoll = job.measurement;
    if (job.measurement.status === 200) {
      const parsed = z
        .object({ data: textbookPublishJobSchema })
        .safeParse(job.json);
      lateReservation.found = true;
      lateReservation.appearedAfterMs = Date.now() - startedAt;
      lateReservation.status = parsed.success
        ? parsed.data.data.status
        : undefined;
      break;
    }
    if (job.measurement.status !== 404) break;
    await wait(10_000);
  }
  trial.abort = {
    requestedMs: abortMs,
    reserve: aborted.measurement,
    requestId,
    openJob: {
      ...open.measurement,
      found: observed.success
        ? observed.data.data?.requestId === requestId
        : undefined,
    },
    lateReservation,
    chromiumClosed: "unobservable",
  };
}

function rowFor(sample: SampleName, run: number, selected: Selection): Trial {
  const spec = timingSample(sample);
  return {
    sample,
    run,
    expected: selected.expected,
    chosen: selected.units,
    differences: selected.differences,
    profile: {
      grade: spec.grade,
      semester: 1,
      format: spec.format,
      difficulty: spec.difficulty,
      quota: spec.quota,
      components: Object.entries(selected.request.components ?? {})
        .filter(([, enabled]) => enabled)
        .map(([key]) => key),
    },
    requestId: selected.request.requestId,
    finished: false,
  };
}

function seconds(measurement?: Measurement) {
  return measurement
    ? `${(measurement.elapsedMs / 1000).toFixed(2)}초 / ${measurement.status ?? measurement.error ?? "미응답"}`
    : "—";
}

async function main() {
  const options = parseTimingArgs(process.argv.slice(2));
  const credentials = await readCredentials(
    options.credentialsFile ??
      join(homedir(), ".config/todays-math/review-account.json"),
  );
  if (
    !credentials ||
    (!options.local && credentials.teacher.id !== productionTeacher)
  )
    throw new TimingError("지정된 검수 교사 계정 파일을 확인해 주세요.");
  const client = timingHttp(options.origin);
  const login = await client.authenticate(credentials.teacher);
  const catalogs = new Map<
    SampleName,
    z.infer<typeof quickCreateCatalogSchema>
  >();
  for (const sample of options.samples) {
    const scope = timingScope(timingSample(sample));
    const query = new URLSearchParams({
      schoolLevel: scope.schoolLevel,
      grade: String(scope.grade),
      semester: String(scope.semester),
    });
    const reply = await client.call(`${api}/quick-create?${query}`, {}, 30_000);
    const parsed = quickCreateCatalogSchema.safeParse(reply.json);
    if (!parsed.success || parsed.data.writerReady === false)
      throw new TimingError(
        "교재 생성 목록 또는 작성 가능 상태를 확인해 주세요.",
      );
    catalogs.set(sample, parsed.data);
  }

  const trials: Trial[] = [];
  let abortedTrial: Trial | undefined;
  const runTag = `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`;
  await mkdir(artifactDirectory, { recursive: true, mode: 0o700 });
  async function save() {
    const createMs = trials.flatMap(({ create }) =>
      create ? [create.elapsedMs] : [],
    );
    const max = createMs.length ? Math.max(...createMs) : null;
    const report = {
      origin: options.origin,
      requestedGapMs: options.gapMs,
      login,
      coldStartVerified: false,
      evaluation: {
        slowestCreateMs: max,
        fill: fillAvailability,
      },
      bookIds: [
        ...new Set(
          [...trials, ...(abortedTrial ? [abortedTrial] : [])].flatMap(
            ({ bookId }) => (bookId ? [bookId] : []),
          ),
        ),
      ],
      trials,
      abortTrial: abortedTrial,
    };
    const table = [
      "| 표본 | 실행 | 직전 HTTP 요청과 간격 | 생성 | 채움 | 예약 | 발행 걸음 | 확정 | 초안 별책 |",
      "| --- | ---: | ---: | --- | --- | --- | --- | --- | --- |",
      ...trials.map(
        (t) =>
          `| ${t.sample} | ${t.run} | ${t.create?.gapMs == null ? "—" : (t.create.gapMs / 1000).toFixed(2) + "초"} | ${seconds(t.create)} | ${fillAvailability} | ${seconds(t.reserve)} | ${t.steps ? `${t.steps.completed}/${t.steps.planned} · ${(t.steps.elapsedMs / 1000).toFixed(2)}초` : "—"} | ${seconds(t.finalize)} | ${seconds(t.preview)} |`,
      ),
    ].join("\n");
    await writeFile(
      join(artifactDirectory, `${runTag}.json`),
      JSON.stringify(report, null, 2) + "\n",
      { mode: 0o600 },
    );
    await writeFile(join(artifactDirectory, `${runTag}.md`), table + "\n", {
      mode: 0o600,
    });
  }

  try {
    for (let run = 1; run <= options.runs; run++) {
      for (const sample of options.samples) {
        const selected = selectTimingUnits(
          timingSample(sample),
          catalogs.get(sample)!,
        );
        const trial = rowFor(sample, run, selected);
        trials.push(trial);
        await wait(options.gapMs);
        const draft = await createDraft(client, trial, selected.request);
        await save();
        if (draft) await publishTrial(client, trial, draft);
        await save();
        console.log(
          `${sample} ${run} · 생성 ${seconds(trial.create)} · 발행 ${trial.finished ? "완료" : "미완료"}`,
        );
      }
    }
    if (options.abortTest) {
      const sample = options.samples.at(-1)!;
      const selected = selectTimingUnits(
        timingSample(sample),
        catalogs.get(sample)!,
      );
      abortedTrial = rowFor(sample, 1, selected);
      const draft = await createDraft(client, abortedTrial, selected.request);
      await save();
      if (draft) await abortTrial(client, abortedTrial, draft, options.abortMs);
    }
  } finally {
    await save();
    console.log(join(artifactDirectory, `${runTag}.json`));
  }
  if (trials.some(({ finished }) => !finished)) process.exitCode = 1;
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof TimingError
      ? error.message
      : "실측 도구가 중단됐습니다. 로컬 설정과 결과 파일을 확인해 주세요.",
  );
  process.exitCode = 1;
});
