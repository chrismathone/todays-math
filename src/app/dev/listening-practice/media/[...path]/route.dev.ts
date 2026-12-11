/**
 * `/dev/listening-practice` 의 음원 · 그림 — 개발 서버 전용(`route.dev.ts` — 운영 빌드는 이 파일을 모른다).
 *
 *   GET /dev/listening-practice/media/audio/{assetId}   회차 음원(Range 받음 — 구간 재생이 앞뒤로 건너뛴다)
 *   GET /dev/listening-practice/media/image/{열쇠…}      그림 — 아직 없으면 «그림 자리» 빈 틀
 *
 * 🔴 `devPageVisible()` 가 먼저다(운영에서는 404). 파일은 세트를 읽어 지은 표에 든 것만 내 주고, 그 파일이 뿌리 안인지
 *    한 번 더 본다 — 요청의 경로를 파일 경로로 쓰지 않는다.
 */
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { devPageVisible } from "@/lib/devPageAccess";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  FAKE_ASSET_ID,
  fakePracticeWav,
  isFakePracticeImageKey,
  fileSize,
  insideRoot,
  placeholderSvg,
  practiceDevLibrary,
} from "@/lib/english/listening/practiceDevLibrary.server";

const NOT_FOUND = () => new Response(null, { status: 404 });

/** `bytes=a-b` 하나만 받는다 — 브라우저 음원 요청이 쓰는 꼴 */
function range(header: string | null, size: number) {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : "bad";
}

function serveFile(request: Request, file: string, type: string): Response {
  const size = fileSize(file);
  const headers = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=300",
  };
  const r = range(request.headers.get("range"), size);
  if (r === "bad")
    return new Response(null, {
      status: 416,
      headers: { ...headers, "Content-Range": `bytes */${size}` },
    });
  const { start, end } = r ?? { start: 0, end: size - 1 };
  const body = Readable.toWeb(
    createReadStream(file, { start, end }),
  ) as ReadableStream;
  return new Response(body, {
    status: r ? 206 : 200,
    headers: {
      ...headers,
      "Content-Length": String(end - start + 1),
      ...(r ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
    },
  });
}

function serveBytes(request: Request, bytes: Uint8Array, type: string) {
  const r = range(request.headers.get("range"), bytes.byteLength);
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes" };
  if (r === "bad") return new Response(null, { status: 416, headers });
  const { start, end } = r ?? { start: 0, end: bytes.byteLength - 1 };
  return new Response(bytes.slice(start, end + 1), {
    status: r ? 206 : 200,
    headers: {
      ...headers,
      "Content-Length": String(end - start + 1),
      ...(r
        ? { "Content-Range": `bytes ${start}-${end}/${bytes.byteLength}` }
        : {}),
    },
  });
}

export const GET = withErrorLog(
  "/dev/listening-practice/media",
  async (
    request: Request,
    context: { params: Promise<{ path: string[] }> },
  ) => {
    if (process.env.NODE_ENV === "production" || !(await devPageVisible()))
      return NOT_FOUND();
    const [kind, ...rest] = (await context.params).path;
    const lib = practiceDevLibrary();
    if (kind === "audio" && rest.length === 1) {
      const assetId = rest[0]!;
      // 지어낸 세트의 소리는 늘 낸다(`?fake=1` 은 뿌리가 있어도 지어낸 세트로 연다)
      if (assetId === FAKE_ASSET_ID)
        return serveBytes(request, fakePracticeWav(), "audio/wav");
      const file = lib.audio.get(assetId);
      if (!file || !insideRoot(file, lib.root)) return NOT_FOUND();
      return serveFile(request, file, "audio/mpeg");
    }
    if (kind === "image" && rest.length) {
      const key = rest.join("/");
      const file = lib.images.get(key);
      if (file && insideRoot(file, lib.root))
        return serveFile(
          request,
          file,
          file.endsWith(".webp") ? "image/webp" : "image/png",
        );
      const known = lib.sets.some((s) =>
        s.items.some(
          (i) =>
            i.stemImage?.key === key ||
            i.choices.some((c) => c.kind === "image" && c.image.key === key),
        ),
      );
      if (!known && !isFakePracticeImageKey(key)) return NOT_FOUND();
      return new Response(placeholderSvg(key.split("/").pop() ?? ""), {
        headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
      });
    }
    return NOT_FOUND();
  },
);
