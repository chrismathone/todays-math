import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";

/**
 * 운영 빌드 산출물 예산 (P3a — `docs/planning/build-memory-plan-20261128.md`).
 *
 * 2026-11-28 의 Vercel OOM 은 데이터가 코드로 묶여 서버 청크가 11MB 씩 두 벌, 그 위에
 * 서버 소스맵 336MB 가 얹힌 모양이었다. 그 모양(큰 청크 · 소스맵 · 새 큰 청크)이 다시
 * 생기면 빌드가 끝난 자리에서 운다. 한도와 기준선은 `build-budget.json`.
 * 시험: `src/__tests__/unit/buildBudget.test.ts`.
 */
export function measureBuild(dist, { largeChunkBytes = 3_000_000 } = {}) {
  const side = (name) => {
    const root = join(dist, name);
    let bytes = 0;
    let maps = 0;
    const chunks = [];
    for (const item of readdirSync(root, {
      recursive: true,
      withFileTypes: true,
    })) {
      if (!item.isFile()) continue;
      const path = join(item.parentPath, item.name);
      if (item.name.endsWith(".js.map")) maps++;
      if (!item.name.endsWith(".js")) continue;
      const size = statSync(path).size;
      bytes += size;
      chunks.push({ path: relative(dist, path), bytes: size });
    }
    if (chunks.length === 0) throw new Error(`No JS to measure at ${root}`);
    chunks.sort((a, b) => b.bytes - a.bytes);
    return { bytes, maps, chunks };
  };
  const server = side("server");
  const browser = side("static");
  // This prefix covers the named reasoning chunks. Shared helpers also appear
  // in root or broader src chunks, where the global max and large-chunk count apply.
  const reasoning = server.chunks.filter(
    (chunk) =>
      chunk.path.startsWith(`server${sep}chunks${sep}`) &&
      basename(chunk.path).startsWith("src_lib_examStudy_families_reasoning_"),
  );
  // 경로마다 같은 내용으로 나온 청크는 한 번만 센다 — 새 데이터가 아니다.
  // 다만 그 벌 수(`copies`)는 따로 잰다: 벌마다 서버 JS · 빌드 일이 그만큼 는다(judgeBuild).
  const large = new Map();
  for (const chunk of server.chunks) {
    if (chunk.bytes <= largeChunkBytes) break;
    const digest = createHash("sha256")
      .update(readFileSync(join(dist, chunk.path)))
      .digest("hex");
    if (large.has(digest)) large.get(digest).copies.push(chunk.path);
    else large.set(digest, { ...chunk, copies: [chunk.path] });
  }
  for (const chunk of large.values()) chunk.copies.sort();
  return {
    serverJsBytes: server.bytes,
    serverMaxChunk: server.chunks[0],
    serverMaps: server.maps,
    staticJsBytes: browser.bytes,
    staticMaxChunk: browser.chunks[0],
    largeServerChunks: [...large.values()],
    reasoningChunkCount: reasoning.length,
    reasoningChunkBytes: reasoning.reduce(
      (total, chunk) => total + chunk.bytes,
      0,
    ),
    reasoningMaxChunk: reasoning[0] ?? null,
  };
}

const mb = (bytes) => `${(bytes / 1e6).toFixed(2)}MB`;

export function judgeBuild(measured, { limits, baseline, warnGrowth }) {
  const failures = [];
  const warnings = [];
  if (measured.serverMaps > limits.serverMaps)
    failures.push(
      `서버 소스맵 ${measured.serverMaps}개 — 2026-11-28 OOM 의 한 원인이다(한도 ${limits.serverMaps})`,
    );
  if (measured.serverJsBytes > limits.serverJsBytes)
    failures.push(
      `서버 JS 합계 ${mb(measured.serverJsBytes)} > 한도 ${mb(limits.serverJsBytes)}`,
    );
  if (measured.serverMaxChunk.bytes > limits.serverMaxChunkBytes)
    failures.push(
      `서버 청크 ${measured.serverMaxChunk.path} ${mb(measured.serverMaxChunk.bytes)} > 한도 ${mb(limits.serverMaxChunkBytes)} — 데이터가 코드로 묶이지 않았나`,
    );
  if (limits.reasoningMaxChunkBytes !== undefined) {
    const largest = measured.reasoningMaxChunk;
    if (!largest)
      failures.push(
        "추론 청크를 찾지 못했습니다. Turbopack 파일 이름과 로더 출력을 확인하세요.",
      );
    else if (largest.bytes > limits.reasoningMaxChunkBytes)
      failures.push(
        `추론 청크 ${largest.path} ${largest.bytes} B > 한도 ${limits.reasoningMaxChunkBytes} B — 저작 파일 또는 공통 자료의 크기를 확인하세요`,
      );
  }
  if (measured.staticJsBytes > limits.staticJsBytes)
    failures.push(
      `브라우저 JS 합계 ${mb(measured.staticJsBytes)} > 한도 ${mb(limits.staticJsBytes)}`,
    );
  if (measured.staticMaxChunk.bytes > limits.staticMaxChunkBytes)
    failures.push(
      `브라우저 청크 ${measured.staticMaxChunk.path} ${mb(measured.staticMaxChunk.bytes)} > 한도 ${mb(limits.staticMaxChunkBytes)}`,
    );
  if (measured.largeServerChunks.length > limits.largeServerChunks)
    failures.push(
      `${mb(limits.largeChunkBytes)} 넘는 큰 서버 청크 ${measured.largeServerChunks.length}개 > 한도 ${limits.largeServerChunks}: ` +
        measured.largeServerChunks
          .map((c) => `${c.path} ${mb(c.bytes)}`)
          .join(", ") +
        " — 새 데이터라면 trace 된 파일로, 정말 코드라면 build-budget.json 을 고쳐 커밋한다",
    );
  // 2026-12-21 — 온톨로지 질의 엔진 4.6MB 청크가 이름만 다른 같은 내용으로 네 벌이었다(13.85MB).
  // 라우트가 같은 의존성을 서로 다른 진입 모듈로 부르면 Turbopack 이 진입마다 따로 낸다.
  if (limits.largeChunkCopies !== undefined)
    for (const chunk of measured.largeServerChunks)
      if (chunk.copies.length > limits.largeChunkCopies)
        failures.push(
          `같은 내용의 큰 서버 청크 ${chunk.copies.length}벌 > 한도 ${limits.largeChunkCopies}: ` +
            `${chunk.copies.join(", ")} (${mb(chunk.bytes)}씩) — 라우트들이 그 의존성을 한 진입 모듈로 ` +
            "부르게 모은다(예: src/lib/math-ontology/routeHandlers.server.ts)",
        );
  for (const [key, value] of [
    ["serverJsBytes", measured.serverJsBytes],
    ["serverMaxChunkBytes", measured.serverMaxChunk.bytes],
    ["staticJsBytes", measured.staticJsBytes],
    ["staticMaxChunkBytes", measured.staticMaxChunk.bytes],
  ])
    if (value > baseline[key] * (1 + warnGrowth))
      warnings.push(
        `${key} ${mb(value)} — 기준선 ${mb(baseline[key])} 보다 ${Math.round((value / baseline[key] - 1) * 100)}% 늘었다`,
      );
  return { failures, warnings };
}
