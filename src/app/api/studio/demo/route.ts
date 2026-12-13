import {
  authorizeStudio,
  STUDIO_HEADERS as headers,
} from "@/lib/studio-ai/guard";
import { isStudioDemoAccount } from "@/lib/studio-demo/accounts";
import {
  findStudioDemoSource,
  STUDIO_DEMO_SOURCES,
} from "@/lib/studio-demo/source";
import {
  readStudioDemo,
  readStudioDemoPdf,
  writeStudioDemo,
} from "@/lib/studio-demo/store";
import {
  STUDIO_DEMO_MAX_BODY_BYTES,
  StudioDemoSaveSchema,
} from "@/contracts/studioDemo.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
export const runtime = "nodejs";

/**
 * 문제 추출 시연의 녹화본(원장님 2026-11-11). 시연 계정이 시연 PDF 를 열었을 때만 읽고 쓴다 —
 * 둘 중 하나라도 아니면 없는 것처럼 404 다(다른 계정의 화면은 평소와 같이 실제로 분석한다).
 */
const notFound = () =>
  Response.json({ error: "시연 자료가 없습니다." }, { status: 404, headers });
const demoSource = (email: string, sha256: unknown) =>
  isStudioDemoAccount(email) ? findStudioDemoSource(sha256) : null;

/** 올려 둔 시연 PDF 가운데 목록의 맨 앞 것(2026-12-13 — 새 PDF 가 기본, 아직 안 올렸으면 옛 것). */
async function firstUploadedPdf() {
  for (const source of STUDIO_DEMO_SOURCES) {
    const pdf = await readStudioDemoPdf(source.sha256);
    if (pdf) return pdf;
  }
  return null;
}

/**
 * `?file=info` · `?file=pdf` — 시연 시험지 파일(원장님 2026-11-11 «어디서든 아이디로 접속해 시연»).
 * 원본이 여럿이면(2026-12-13) 올려 둔 것 가운데 목록의 맨 앞 하나만 — 화면의 단추는 그대로 하나다.
 * 시연 계정만 받는다. 다른 계정 · 올려 둔 파일이 없으면 404.
 */
async function demoFile(email: string, kind: string) {
  if (!isStudioDemoAccount(email)) return notFound();
  const pdf = await firstUploadedPdf();
  if (!pdf) return notFound();
  if (kind === "info")
    return Response.json(
      { name: pdf.name, bytes: pdf.bytes.byteLength },
      { headers },
    );
  return new Response(pdf.bytes as BodyInit, {
    headers: {
      ...headers,
      "Content-Type": "application/pdf",
      "Content-Length": String(pdf.bytes.byteLength),
    },
  });
}

async function handleGet(request: Request) {
  const access = await authorizeStudio(request);
  if (access.response) return access.response;
  const params = new URL(request.url).searchParams;
  const kind = params.get("file");
  if (kind === "info" || kind === "pdf")
    return demoFile(access.user!.email, kind);
  const source = demoSource(access.user!.email, params.get("sha256"));
  if (!source) return notFound();
  return Response.json(
    { entries: await readStudioDemo(source.sha256) },
    { headers },
  );
}

async function handlePost(request: Request) {
  const access = await authorizeStudio(request);
  if (access.response) return access.response;
  if (
    Number(request.headers.get("content-length")) > STUDIO_DEMO_MAX_BODY_BYTES
  )
    return Response.json(
      { error: "시연 자료가 너무 큽니다." },
      { status: 413, headers },
    );
  const raw = await request.text();
  if (raw.length > STUDIO_DEMO_MAX_BODY_BYTES)
    return Response.json(
      { error: "시연 자료가 너무 큽니다." },
      { status: 413, headers },
    );
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json(
      { error: "시연 자료를 읽지 못했습니다." },
      { status: 400, headers },
    );
  }
  const sha256 = (body as { sha256?: unknown } | null)?.sha256;
  if (!demoSource(access.user!.email, sha256)) return notFound();
  const parsed = StudioDemoSaveSchema.safeParse(body);
  if (!parsed.success)
    return Response.json(
      { error: "시연 자료의 모양이 올바르지 않습니다." },
      { status: 400, headers },
    );
  await writeStudioDemo(
    parsed.data.sha256,
    parsed.data.entries,
    access.user!.id,
  );
  return Response.json({ saved: parsed.data.entries.length }, { headers });
}

export const GET = withErrorLog("/api/studio/demo", handleGet);
export const POST = withErrorLog("/api/studio/demo", handlePost);
