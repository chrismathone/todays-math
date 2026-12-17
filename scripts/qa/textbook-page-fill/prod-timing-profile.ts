/** Local PGlite and Chrome only. Wraps module calls in this process without changing the renderer. */
import Module from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { existsSync } from "node:fs";
import type { Browser, HTTPRequest, Page } from "puppeteer-core";

type Renderer = typeof import("@/lib/textbook/render/server");
type Planner = typeof import("@/lib/textbook/render/chunkPlan.server");
type BrowserModule = typeof import("@/lib/export/pdfServer");
type Count = { calls: number; ms: number };
type Chunk = {
  phase: string;
  variant: string;
  sections: number;
  pages?: number;
};
type Profile = {
  sample: string;
  cpu: number;
  timings: Record<string, Count>;
  plans: number[];
  chunks: Chunk[];
  fontRequests: number;
  imageRequests: number;
  fontRequestMs: number;
  browserWallMs?: number;
  pageDocs: number;
  fill?: unknown;
  wallMs?: number;
};
let active: Profile | undefined;
let phase = "baseline";
const runtime = Module as typeof Module & {
  _load(request: string, parent: NodeModule, isMain: boolean): unknown;
};
const originalLoad = runtime._load;

async function timed<T>(name: string, action: () => Promise<T>): Promise<T> {
  const profile = active;
  if (!profile) return action();
  const started = performance.now();
  try {
    return await action();
  } finally {
    const count = (profile.timings[name] ??= { calls: 0, ms: 0 });
    count.calls++;
    count.ms += performance.now() - started;
  }
}

function wrapPage(page: Page, profile: Profile) {
  const fontStarts = new WeakMap<HTTPRequest, number>();
  const type = (request: HTTPRequest) => {
    if (request.resourceType() === "font") {
      profile.fontRequests++;
      fontStarts.set(request, performance.now());
    }
    if (request.resourceType() === "image") profile.imageRequests++;
  };
  page.on("request", type);
  page.on("requestfinished", (request) => {
    const start = fontStarts.get(request);
    if (start !== undefined) profile.fontRequestMs += performance.now() - start;
  });
  const load = page.setContent.bind(page);
  page.setContent = (html, options) => {
    const laidOut = html.includes('<article class="tb-paper');
    if (laidOut) profile.pageDocs++;
    return timed(laidOut ? "setContentPages" : "setContentMeasure", () =>
      load(html, options),
    );
  };
  const evaluate = page.evaluate.bind(page);
  page.evaluate = (...args) =>
    timed(
      String(args[0]).includes("document.fonts.load")
        ? "fontAndImageReady"
        : "domEvaluate",
      () => evaluate(...args),
    );
  const close = page.close.bind(page);
  page.close = (options) => timed("pageClose", () => close(options));
}

function wrapBrowser(browser: Browser, profile: Profile, launchedAt: number) {
  const open = browser.newPage.bind(browser);
  browser.newPage = async () => {
    const page = await timed("newPage", open);
    if (profile.cpu > 1) {
      // CDP throttles the page's Blink main thread, rather than Node or the entire host.
      await timed("applyCpuThrottle", () =>
        page.emulateCPUThrottling(profile.cpu),
      );
    }
    wrapPage(page, profile);
    return page;
  };
  const close = browser.close.bind(browser);
  browser.close = async () => {
    try {
      await timed("browserClose", close);
    } finally {
      profile.browserWallMs = performance.now() - launchedAt;
    }
  };
  return browser;
}

runtime._load = function (request, parent, isMain) {
  const loaded = originalLoad.call(this, request, parent, isMain);
  if (request === "@/lib/export/pdfServer") {
    const source = loaded as BrowserModule;
    return {
      ...source,
      async launchExportBrowser() {
        const profile = active;
        const launchedAt = performance.now();
        const browser = await timed(
          "browserLaunch",
          source.launchExportBrowser,
        );
        return profile ? wrapBrowser(browser, profile, launchedAt) : browser;
      },
    } satisfies BrowserModule;
  }
  if (
    request.endsWith("/render/server") ||
    (request === "./server" && parent.filename.endsWith("/chunkPlan.server.ts"))
  ) {
    const source = loaded as Renderer;
    return {
      ...source,
      async measureTextbookChunk(
        input: Parameters<Renderer["measureTextbookChunk"]>[0],
      ) {
        const profile = active;
        const chunk: Chunk = {
          phase,
          variant: input.variant,
          sections: input.sectionIndices.length,
        };
        profile?.chunks.push(chunk);
        const result = await timed("measureTextbookChunk", () =>
          source.measureTextbookChunk(input),
        );
        chunk.pages = result.pages.length;
        return result;
      },
    } satisfies Renderer;
  }
  if (request.endsWith("/render/chunkPlan.server")) {
    const source = loaded as Planner;
    return {
      ...source,
      async planMeasuredTextbookChunks(
        ...args: Parameters<Planner["planMeasuredTextbookChunks"]>
      ) {
        if (!active) return source.planMeasuredTextbookChunks(...args);
        const profile = active;
        const index = profile.plans.length;
        phase = index === 0 ? "plan-original" : "plan-final";
        try {
          const result = await timed(phase, () =>
            source.planMeasuredTextbookChunks(...args),
          );
          profile.plans.push(result.length);
          return result;
        } finally {
          phase = index === 0 ? "baseline" : "verify";
        }
      },
    } satisfies Planner;
  }

  return loaded;
};

async function main() {
  const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (process.platform !== "darwin" || !existsSync(chrome))
    throw new Error("Local macOS Chrome is required");
  process.env.PDF_CHROMIUM_EXECUTABLE = chrome;
  process.env.TEXTBOOK_PAGE_FLOW = "on";
  process.env.TEXTBOOK_EXERCISE_FILL = "on";
  process.env.TEXTBOOK_LECTURE_CHECKS = "on";
  process.env.TEXTBOOK_THREE_EDITIONS = "on";
  // Import after installing the wrappers. The SQL world is always an in-memory PGlite fixture.
  const { localFixture, censusCases } = await import("./fixtures");
  const { artifactDirectory } = await import("./prod-timing-options");
  const fixture = await localFixture();
  const results: Profile[] = [];
  try {
    for (const cpu of [1, 2]) {
      for (const sample of ["g3-lecture", "g4-book"]) {
        const spec = censusCases.find(({ id }) => id === sample)!;
        const profile: Profile = {
          sample,
          cpu,
          timings: {},
          plans: [],
          chunks: [],
          fontRequests: 0,
          imageRequests: 0,
          fontRequestMs: 0,
          pageDocs: 0,
        };
        active = profile;
        phase = "baseline";
        const started = performance.now();
        try {
          const { made } = await fixture.assemble(spec, undefined, {
            deadline: performance.now() + 60_000,
          });
          profile.fill = made.pageFill;
          profile.wallMs = performance.now() - started;
          if (!profile.browserWallMs || !profile.chunks.length)
            throw new Error("The fill path was not instrumented");
        } finally {
          active = undefined;
        }
        results.push(profile);
        console.log(
          sample,
          cpu,
          Math.round(profile.browserWallMs!),
          profile.chunks.length,
        );
      }
    }
  } finally {
    await fixture.close();
  }
  await mkdir(artifactDirectory, { recursive: true, mode: 0o700 });
  const file = join(artifactDirectory, "local-fill-profile.json");
  await writeFile(file, JSON.stringify(results, null, 2) + "\n", {
    mode: 0o600,
  });
  console.log(file);
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof Error &&
      error.message === "The fill path was not instrumented"
      ? error.message
      : "로컬 채움 실측에 실패했습니다.",
  );
  process.exitCode = 1;
});
