/** 제작 도구 → 오늘의 개념. DB와 유튜브에 연결하지 않고 완성된 강의 한 벌만 읽는다. */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import {
  productionListSchema,
  productionReceiptSchema,
  type ProductionEntry,
  type ProductionList,
} from "../../src/contracts/conceptProduction.contract";
import { parseLectureMeta } from "../../src/lib/concept/lectureMeta";
import { jobFor } from "../../src/lib/concept/productionPlan";
import { mismatch } from "../../src/lib/concept/unitStatus";
import { signProduction } from "../../src/lib/concept/productionSignature";
import { parseYouTubeId } from "../../src/lib/concept/youtube";

const execute = promisify(execFile);
const uploadsSchema = z.record(
  z.string(),
  z.object({
    videoId: z.string(),
    url: z.string(),
    sha256: z.string(),
    privacyStatus: z.string().optional(),
  }),
);

async function probe(video: string) {
  const { stdout } = await execute(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=nb_frames,avg_frame_rate:format=duration",
      "-of",
      "json",
      video,
    ],
    { timeout: 30_000 },
  );
  const data = JSON.parse(stdout),
    stream = data.streams?.[0];
  const [top, bottom] = (stream?.avg_frame_rate ?? "").split("/").map(Number);
  const fps = top / bottom,
    frames = Number(stream?.nb_frames),
    seconds = Math.round(Number(data.format?.duration));
  if (
    !Number.isFinite(fps) ||
    fps <= 0 ||
    !Number.isSafeInteger(frames) ||
    frames <= 0 ||
    !Number.isSafeInteger(seconds) ||
    seconds <= 0 ||
    seconds !== Math.round(frames / fps)
  ) {
    throw new Error("영상 길이를 확인할 수 없습니다.");
  }
  return seconds;
}

async function exists(file: string) {
  try {
    await lstat(file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

async function stamp(file: string) {
  const s = await lstat(file, { bigint: true });
  if (!s.isFile() || !s.size) throw new Error("강의 파일을 확인하세요.");
  return [s.dev, s.ino, s.size, s.ctimeNs, s.mtimeNs].join("/");
}

/** 영상 판과 업로드 일지의 지문은 별도로 보낸다. 일지가 바뀌는 중에는 전송을 중단한다. */
export async function collectProduction(
  root: string,
  duration = probe,
): Promise<ProductionList> {
  const journal = path.resolve(root, "youtube", "uploads.json");
  const journalStamp = await stamp(journal);
  const uploads = uploadsSchema.parse(
    JSON.parse(await readFile(journal, "utf8")),
  );
  const entries: ProductionEntry[] = [];
  const folders = (await readdir(root, { withFileTypes: true }))
    .filter((f) => f.isDirectory())
    .map((f) => f.name)
    .sort();
  const files = new Map<string, string>();
  for (const id of folders) {
    const folder = path.resolve(root, id);
    const metaPath = path.join(folder, "meta.json");
    if (!(await exists(metaPath))) continue;
    const marker = path.join(folder, ".capture-E-board.html");
    if (await exists(marker)) throw new Error("제작 중인 영상이 있습니다.");
    files.set(metaPath, await stamp(metaPath));
    const meta = JSON.parse(await readFile(metaPath, "utf8"));
    // meta.json에 남은 주소는 이전 판일 수 있다. 주소는 업로드 일지에서만 읽는다.
    const parsed = parseLectureMeta(
      JSON.stringify({ ...meta, video_url: null }),
    );
    if (!parsed.ok || parsed.meta.jobId !== jobFor(id) || !parsed.meta.unitCode)
      throw new Error("강의의 차시 코드와 작업 ID를 확인하세요.");
    const { title, unitCode, disclosure } = parsed.meta;
    const video = path.join(folder, "E-board__mono-clear.mp4");
    files.set(video, await stamp(video));
    const seconds = await duration(video);
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(video)) hash.update(chunk);
    const uploaded = uploads[id];
    if (uploaded && parseYouTubeId(uploaded.url) !== uploaded.videoId)
      throw new Error("업로드 일지를 확인하세요.");
    entries.push({
      lectureId: id,
      title,
      unitCode,
      seconds,
      disclosure,
      videoSha256: hash.digest("hex"),
      upload: uploaded
        ? {
            url: uploaded.url,
            sha256: uploaded.sha256,
            privacyStatus: z
              .enum(["unlisted", "private", "public", "unknown"])
              .catch("unknown")
              .parse(uploaded.privacyStatus),
          }
        : null,
    });
  }
  const ids = new Set(entries.map((e) => e.lectureId));
  if (Object.keys(uploads).some((id) => !ids.has(id)))
    throw new Error("업로드 일지에 있는 강의의 메타 파일이 없습니다.");
  for (const [file, before] of files) {
    if (
      (await stamp(file)) !== before ||
      (await exists(path.join(path.dirname(file), ".capture-E-board.html")))
    )
      throw new Error("제작 중인 강의가 있습니다.");
  }
  if ((await stamp(journal)) !== journalStamp)
    throw new Error("업로드 일지가 바뀌었습니다.");
  return productionListSchema.parse({
    version: 1,
    generatedAt: new Date().toISOString(),
    entries,
  });
}

export async function sendProduction(
  list: ProductionList,
  key: string | undefined,
  origin: string | undefined,
) {
  const url = new URL(origin ?? "");
  if (url.protocol !== "https:" || url.href !== url.origin + "/")
    throw new Error("제작 목록 서버 주소를 확인하세요.");
  const response = await fetch(url.origin + "/api/concept/production", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(signProduction(list, key)),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error("제작 목록을 보내지 못했습니다.");
  return productionReceiptSchema.parse(await response.json()).data;
}

export async function runProduction(
  root: string,
  send: boolean,
  file?: string,
) {
  const list = await collectProduction(root);
  const uploaded = list.entries.filter((e) => e.upload);
  console.log(
    `제작 ${list.entries.length}편 · 업로드 ${uploaded.length}편 · 영상 불일치 ${uploaded.filter(mismatch).length}편`,
  );
  if (send) {
    const result = await sendProduction(
      list,
      process.env.CONCEPT_PRODUCTION_SECRET,
      process.env.CONCEPT_PRODUCTION_ORIGIN,
    );
    console.log(
      `제작 목록 ${result.count}편을 보냈습니다. 등록과 게시는 관리자 화면에서 확정하세요.`,
    );
  } else if (file) {
    const signed = signProduction(list, process.env.CONCEPT_PRODUCTION_SECRET);
    await writeFile(file, JSON.stringify(signed), { flag: "wx", mode: 0o600 });
    console.log(
      "서명한 목록을 저장했습니다. 15분 안에 관리자 화면에서 가져오세요.",
    );
  } else console.log("전송하지 않았습니다. 보내려면 --send를 붙이세요.");
}
