/**
 * 기출분석(mathlab 이식)의 버킷 둘(앱 Supabase 프로젝트) — 원장님 «이어서 진행 · 일단 전부 진행»(2026-12-07)의 이식 범위.
 *   - `exam-analysis-private` — 시험지 원본. 비공개 · PDF/PNG/JPEG/WebP · 한 파일 20MiB(`src/lib/exam-analysis/storage.ts` 의 상한과 같다).
 *   - `exam-analysis-public`  — 블로그 섹션 그림 `naver-sections/{시험지id}/{섹션}.png`. 공개(네이버가 주소로 긁어 간다) · PNG 만 · 5MiB.
 *
 *   npx tsx --env-file=<main>/.env scripts/qa/create-exam-analysis-buckets.mts            # 드라이런 — 있는지 보기만
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<main>/.env scripts/qa/create-exam-analysis-buckets.mts --apply
 *
 * 만들기만 한다 — 버킷을 비우거나 지우거나 고치지 않는다. 있으면 설정이 맞는지 확인만 하고, 다르면 멈춘다.
 * 키 · 주소는 출력하지 않는다.
 */
type Spec = {
  id: string;
  public: boolean;
  file_size_limit: number;
  allowed_mime_types: string[];
};
const MiB = 1024 * 1024;
const SPECS: Spec[] = [
  {
    id: "exam-analysis-private",
    public: false,
    file_size_limit: 20 * MiB,
    allowed_mime_types: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
  },
  {
    id: "exam-analysis-public",
    public: true,
    file_size_limit: 5 * MiB,
    allowed_mime_types: ["image/png"],
  },
];
const APPLY = process.argv.includes("--apply");

if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error("공유 저장소 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.");
  process.exit(1);
}
const url = process.env.SUPABASE_URL ?? "";
const key = process.env.SUPABASE_SECRET_KEY ?? "";
if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) || !key) {
  console.error("SUPABASE_URL · SUPABASE_SECRET_KEY 가 없다(값은 출력하지 않는다).");
  process.exit(1);
}
const headers: Record<string, string> = /^sb_secret_/.test(key)
  ? { apikey: key }
  : { apikey: key, Authorization: `Bearer ${key}` };

type Bucket = {
  id?: string;
  public?: boolean;
  file_size_limit?: number | null;
  allowed_mime_types?: string[] | null;
};
async function read(id: string): Promise<Bucket | null> {
  const response = await fetch(`${url}/storage/v1/bucket/${id}`, { headers });
  if (response.status === 404 || response.status === 400) {
    const body = (await response.json().catch(() => ({}))) as { statusCode?: string; error?: string };
    if (String(body.statusCode) === "404" || /not.?found/i.test(String(body.error))) return null;
    throw new Error(`버킷 조회 실패 ${response.status}`);
  }
  if (!response.ok) throw new Error(`버킷 조회 실패 ${response.status}`);
  return (await response.json()) as Bucket;
}
const sorted = (v: readonly string[] | null | undefined) => JSON.stringify([...(v ?? [])].sort());
function sound(b: Bucket, spec: Spec) {
  return (
    b.id === spec.id &&
    b.public === spec.public &&
    b.file_size_limit === spec.file_size_limit &&
    sorted(b.allowed_mime_types) === sorted(spec.allowed_mime_types)
  );
}
const describe = (b: Bucket) =>
  `공개 ${b.public} · 상한 ${b.file_size_limit} · 형식 ${JSON.stringify(b.allowed_mime_types)}`;

for (const spec of SPECS) {
  const before = await read(spec.id);
  console.log(`버킷 ${spec.id}: ${before ? `있음 · ${describe(before)}` : "없음"}`);
  if (before) {
    if (!sound(before, spec)) throw new Error(`있는 버킷 ${spec.id} 의 설정이 기대와 다르다 — 고치지 않고 멈춘다.`);
    console.log("  이미 맞게 있다. 아무것도 하지 않는다.");
    continue;
  }
  if (!APPLY) {
    console.log("  드라이런 — 만들지 않았다.");
    continue;
  }
  const response = await fetch(`${url}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ name: spec.id, ...spec }),
  });
  if (!response.ok) throw new Error(`버킷 ${spec.id} 만들기 실패 ${response.status}`);
  const after = await read(spec.id);
  if (!after || !sound(after, spec)) throw new Error(`버킷 ${spec.id} 를 만든 뒤 확인이 기대와 다르다`);
  console.log(`  만들었다 · ${describe(after)} 확인.`);
}
