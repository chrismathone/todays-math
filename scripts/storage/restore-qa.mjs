// Restore the 2026-12-14 QA snapshot only. Never replace a newer local capture.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as wait } from "node:timers/promises";

const root = fileURLToPath(new URL("../../", import.meta.url));
const snapshot =
  "92e33b5f0585d43aba9416952f8e14e875fc4a122673de982ee917491872636c";
const digest = (data) => createHash("sha256").update(data).digest("hex");
const mode = process.argv[2] ?? "--git";
if (
  !["--git", "--storage", "--check"].includes(mode) ||
  process.argv.length > 3
)
  throw Error(
    "node scripts/storage/restore-qa.mjs [--git | --storage | --check]",
  );

const raw = (
  await readFile(join(root, "docs/qa/archive-20261214.json"), "utf8")
).replaceAll("\r\n", "\n");
if (digest(raw) !== snapshot) throw Error("보관 목록 지문이 다릅니다.");
const { source, files } = JSON.parse(raw);

async function download(hash) {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url ?? "") ||
    !key?.startsWith("sb_secret_")
  )
    throw Error("프로젝트의 SUPABASE_URL과 SUPABASE_SECRET_KEY가 필요합니다.");
  const path =
    "/storage/v1/object/authenticated/todays-math-qa-private/sha256/";
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url + path + hash, {
      headers: { apikey: key },
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    await res.body?.cancel();
    if (res.status !== 429 && res.status < 500)
      throw Error("보관 파일 조회 실패 " + res.status);
    await wait(500 * 2 ** i);
  }
  throw Error("저장소 응답을 확인할 수 없습니다.");
}

async function inspect(path) {
  // The pinned manifest defines all paths. Reject links even inside the checkout.
  let current = resolve(root);
  for (const part of path.split("/")) {
    current = join(current, part);
    const stat = await lstat(current).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (!stat) return false;
    if (stat.isSymbolicLink()) throw Error("링크를 따라가지 않습니다. " + path);
  }
  if (digest(await readFile(current)) !== files[path])
    throw Error("기존 파일을 보존했습니다. 다른 내용입니다. " + path);
  return true;
}

const missing = new Map();
for (const [path, hash] of Object.entries(files)) {
  if (await inspect(path)) continue;
  if (!missing.has(hash)) missing.set(hash, []);
  missing.get(hash).push(path);
}
if (mode === "--check" && missing.size)
  throw Error("복원되지 않은 파일이 있습니다.");
const queue = [...missing];
let restored = 0;
async function restore() {
  while (queue.length) {
    const [hash, paths] = queue.pop();
    const bytes =
      mode === "--storage"
        ? await download(hash)
        : execFileSync("git", ["cat-file", "blob", source + ":" + paths[0]], {
            cwd: root,
            maxBuffer: 2000000,
          });
    if (digest(bytes) !== hash)
      throw Error("원본 지문이 다릅니다. " + paths[0]);
    for (const path of paths) {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, bytes, { flag: "wx", mode: 0o600 });
      await inspect(path);
      restored++;
    }
  }
}
await Promise.all(Array.from({ length: 6 }, restore));
console.log(
  "복원 " + restored + "개 · 원본 대조 " + Object.keys(files).length + "개",
);
